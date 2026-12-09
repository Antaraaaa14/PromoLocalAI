import { IBranch } from '../models/Branch.js';
import { computeOfferStatus, IOffer } from '../models/Offer.js';
import { IChecklistItem, IValidationCheckItem, ValidationStatusType } from '../models/ValidationReport.js';
import { formatDateISO } from './promptService.js';
import { runAiAssistedSemanticReview } from './aiService.js';
import { SupportedLanguage } from '../models/Branch.js';

function normalizeDigits(text: string): string {
  const devanagariDigits = '०१२३४५६७८९';
  return text.replace(/[०-९]/g, (d) => String(devanagariDigits.indexOf(d)));
}

function extractNumbersNearCurrencyOrGeneral(text: string): number[] {
  const normalized = normalizeDigits(text).replace(/,/g, '');
  const matches = normalized.match(/\b\d+(?:\.\d+)?\b/g) || [];
  return matches.map((m) => Number(m)).filter((n) => !Number.isNaN(n));
}

function extractPercentages(text: string): number[] {
  const normalized = normalizeDigits(text);
  const matches = normalized.match(/(\d+(?:\.\d+)?)\s*%/g) || [];
  return matches.map((m) => Number(m.replace('%', '').trim())).filter((n) => !Number.isNaN(n));
}

function extractIsoDates(text: string): string[] {
  const normalized = normalizeDigits(text);
  const matches = normalized.match(/\b20\d{2}-\d{2}-\d{2}\b/g) || [];
  return matches;
}

export interface ValidationExecutionResult {
  overallStatus: ValidationStatusType;
  canSubmitForApproval: boolean;
  checks: IValidationCheckItem[];
  checklist: IChecklistItem[];
  aiReviewMode: 'ai' | 'heuristic_demonstration';
  aiReviewSummary: string;
}

export async function validatePromotionDraft(params: {
  draftText: string;
  campaignId: string;
  language: SupportedLanguage;
  branch: IBranch;
  offer: IOffer;
  isApprovedByManager?: boolean;
}): Promise<ValidationExecutionResult> {
  const { draftText, campaignId, language, branch, offer, isApprovedByManager = false } = params;
  const now = new Date();
  const normalizedText = normalizeDigits(draftText);
  const lowerText = normalizedText.toLowerCase();
  const numbersInDraft = extractNumbersNearCurrencyOrGeneral(draftText);
  const percentagesInDraft = extractPercentages(draftText);
  const datesInDraft = extractIsoDates(draftText);

  const computedOfferStatus = computeOfferStatus(offer, now);
  const startStr = formatDateISO(offer.startDate);
  const endStr = formatDateISO(offer.expirationDate);

  const checks: IValidationCheckItem[] = [];

  const approvedContextNumbers = new Set(
    extractNumbersNearCurrencyOrGeneral(
      `${branch.branchSpecificDetails} ${offer.termsAndConditions.join(' ')} ${offer.applicableExclusions.join(' ')}`
    )
  );

  // 1. Original Price Check
  const hasOriginalPrice = numbersInDraft.includes(offer.originalPrice);
  const expectedPromoMath = Math.round(offer.originalPrice * (1 - offer.discountPercentage / 100));
  const suspiciousHigherOrWrongPrices = numbersInDraft.filter((n) => {
    if (
      n === offer.originalPrice ||
      n === offer.promotionalPrice ||
      n === offer.discountPercentage ||
      approvedContextNumbers.has(n)
    ) {
      return false;
    }
    if (n >= 100 && n !== 2025 && n !== 2026 && n !== 2027) {
      // Check if it looks like a price mention near ₹ / Rs / INR / मूल्य / किंमत
      const priceContextRegex = new RegExp(`(?:₹|rs\\.?|inr|price|mrp|मूल्य|किंमत)\\s*${n}\\b`, 'i');
      return priceContextRegex.test(normalizedText.replace(/,/g, ''));
    }
    return false;
  });

  checks.push({
    checkKey: 'original_price',
    label: 'Original Price Accuracy',
    category: 'deterministic',
    status: !hasOriginalPrice || suspiciousHigherOrWrongPrices.length > 0 ? 'Failed' : 'Passed',
    field: 'Original Price',
    originalApprovedInfo: `₹${offer.originalPrice}`,
    detectedIssue: !hasOriginalPrice
      ? `Approved original price ₹${offer.originalPrice} is missing from the draft.`
      : suspiciousHigherOrWrongPrices.length > 0
      ? `Conflicting price figure(s) detected: ₹${suspiciousHigherOrWrongPrices.join(', ₹')}.`
      : 'None',
    requiredCorrection:
      !hasOriginalPrice || suspiciousHigherOrWrongPrices.length > 0
        ? `State the exact original price as ₹${offer.originalPrice} and remove altered price figures.`
        : 'None',
    mandatory: true,
  });

  // 2. Approved Discount Percentage Check
  const hasApprovedDiscount = percentagesInDraft.includes(offer.discountPercentage);
  const unexpectedDiscounts = percentagesInDraft.filter((p) => p !== offer.discountPercentage);
  const bogoOrFreePattern = /\b(buy\s*1\s*get\s*1|bogo|100%\s*free|free\s*gift|flat\s*free)\b/i;
  const hasInventedBogo = bogoOrFreePattern.test(lowerText) && !offer.offerName.toLowerCase().includes('free');

  checks.push({
    checkKey: 'discount_percentage',
    label: 'Approved Discount Percentage',
    category: 'deterministic',
    status: !hasApprovedDiscount || unexpectedDiscounts.length > 0 || hasInventedBogo ? 'Failed' : 'Passed',
    field: 'Approved Discount Percentage',
    originalApprovedInfo: `${offer.discountPercentage}%`,
    detectedIssue: !hasApprovedDiscount
      ? `Approved discount ${offer.discountPercentage}% is not explicitly stated.`
      : unexpectedDiscounts.length > 0
      ? `Unauthorized discount percentage(s) detected: ${unexpectedDiscounts.join('%, ')}%.`
      : hasInventedBogo
      ? 'Unauthorized BOGO or freebie discount claim detected.'
      : 'None',
    requiredCorrection:
      !hasApprovedDiscount || unexpectedDiscounts.length > 0 || hasInventedBogo
        ? `Use strictly the approved discount of ${offer.discountPercentage}% without adding BOGO or higher discounts.`
        : 'None',
    mandatory: true,
  });

  // 3. Promotional Price Check
  const hasPromoPrice = numbersInDraft.includes(offer.promotionalPrice);
  const mathConsistent = Math.abs(offer.promotionalPrice - expectedPromoMath) <= 2;

  checks.push({
    checkKey: 'promotional_price',
    label: 'Promotional Price Accuracy',
    category: 'deterministic',
    status: !hasPromoPrice || !mathConsistent ? 'Failed' : 'Passed',
    field: 'Promotional Price',
    originalApprovedInfo: `₹${offer.promotionalPrice} (${offer.discountPercentage}% off ₹${offer.originalPrice})`,
    detectedIssue: !mathConsistent
      ? `Source offer record math mismatch: ${offer.discountPercentage}% off ₹${offer.originalPrice} should be ~₹${expectedPromoMath}, record has ₹${offer.promotionalPrice}.`
      : !hasPromoPrice
      ? `Approved promotional price ₹${offer.promotionalPrice} is missing or altered in the draft.`
      : 'None',
    requiredCorrection: !mathConsistent
      ? 'Fix the source offer pricing record before generating promotions.'
      : !hasPromoPrice
      ? `Include exact promotional price ₹${offer.promotionalPrice}.`
      : 'None',
    mandatory: true,
  });

  // 4. Offer Start Date Check
  const startDateObj = new Date(offer.startDate);
  const hasStartDate = normalizedText.includes(startStr);
  const invalidEarlierDate = datesInDraft.some((d) => new Date(d).getTime() < startDateObj.getTime() - 86400000);

  checks.push({
    checkKey: 'start_date',
    label: 'Offer Start Date',
    category: 'deterministic',
    status:
      computedOfferStatus === 'Upcoming' || invalidEarlierDate
        ? 'Failed'
        : !hasStartDate
        ? 'Needs Review'
        : 'Passed',
    field: 'Offer Start Date',
    originalApprovedInfo: startStr,
    detectedIssue:
      computedOfferStatus === 'Upcoming'
        ? `Offer has not started yet (starts ${startStr}).`
        : invalidEarlierDate
        ? `Draft contains a date earlier than approved start date ${startStr}.`
        : !hasStartDate
        ? `Exact start date (${startStr}) is not explicitly shown in draft.`
        : 'None',
    requiredCorrection:
      computedOfferStatus === 'Upcoming'
        ? `Wait until ${startStr} or select an Active offer.`
        : invalidEarlierDate || !hasStartDate
        ? `Include exact start date ${startStr}.`
        : 'None',
    mandatory: true,
  });

  // 5. Offer Expiration Date Check
  const endDateObj = new Date(offer.expirationDate);
  const isExpired = computedOfferStatus === 'Expired' || endDateObj.getTime() < now.getTime();
  const isInactive = computedOfferStatus === 'Inactive';
  const hasEndDate = normalizedText.includes(endStr);
  const extendedEndDate = datesInDraft.some((d) => new Date(d).getTime() > endDateObj.getTime() + 86400000);

  checks.push({
    checkKey: 'expiration_date',
    label: 'Offer Expiration Date & Active Status',
    category: 'deterministic',
    status: isExpired || isInactive || extendedEndDate || !hasEndDate ? 'Failed' : 'Passed',
    field: 'Offer Expiration Date',
    originalApprovedInfo: `${endStr} (Status: ${computedOfferStatus})`,
    detectedIssue: isExpired
      ? `Offer expired on ${endStr}. Expired offers are strictly blocked from promotion.`
      : isInactive
      ? 'Offer is inactive or unapproved in source records.'
      : extendedEndDate
      ? `Draft states a date later than approved expiration date ${endStr}.`
      : !hasEndDate
      ? `Approved expiration date ${endStr} is missing from the draft.`
      : 'None',
    requiredCorrection: isExpired || isInactive
      ? 'Select an active, non-expired approved offer.'
      : `Include the exact expiration date ${endStr} and remove any extended dates.`,
    mandatory: true,
  });

  // 6. Applicable Exclusions Check
  const hasExclusions = offer.applicableExclusions.length > 0;
  const deniesExclusions =
    /\b(no exclusions|valid on all items|applicable on everything|all brands included|no terms apply)\b/i.test(lowerText);
  const exclusionsMentioned =
    !hasExclusions ||
    offer.applicableExclusions.some((ex) => {
      const keywords = ex
        .toLowerCase()
        .split(/\s+/)
        .filter((w) => w.length > 3);
      return keywords.some((kw) => lowerText.includes(kw));
    }) ||
    /(exclusion|excl|अपवाद|शर्त|अटी)/i.test(draftText);

  checks.push({
    checkKey: 'applicable_exclusions',
    label: 'Applicable Exclusions Preserved',
    category: 'deterministic',
    status: deniesExclusions || !exclusionsMentioned ? 'Failed' : 'Passed',
    field: 'Applicable Exclusions',
    originalApprovedInfo: offer.applicableExclusions.join('; ') || 'None',
    detectedIssue: deniesExclusions
      ? 'Draft falsely claims "valid on all items" or "no exclusions", contradicting approved exclusions.'
      : !exclusionsMentioned
      ? 'Approved exclusions are omitted from the promotional message.'
      : 'None',
    requiredCorrection:
      deniesExclusions || !exclusionsMentioned
        ? `Explicitly preserve exclusions: ${offer.applicableExclusions.join('; ')}.`
        : 'None',
    mandatory: true,
  });

  // 7. Stock Conditions & Scarcity Claims Check
  const scarcityRegex =
    /\b(only\s*\d+\s*left|last\s*\d+\s*(?:pieces|units|items)|almost\s*sold\s*out|running\s*out\s*fast|few\s*left|hurry\s*only\s*\d+|limited\s*to\s*first\s*\d+)\b/i;
  const sourceAllowsScarcity = scarcityRegex.test(offer.stockConditions);
  const draftHasUnsupportedScarcity = scarcityRegex.test(lowerText) && !sourceAllowsScarcity;
  const stockKeywordsPresent =
    lowerText.includes('stock') ||
    lowerText.includes('स्टॉक') ||
    lowerText.includes('while supplies') ||
    lowerText.includes('in-store') ||
    lowerText.includes('शाख');

  checks.push({
    checkKey: 'stock_conditions',
    label: 'Stock Conditions & No Scarcity Fabrication',
    category: 'deterministic',
    status: draftHasUnsupportedScarcity ? 'Failed' : !stockKeywordsPresent ? 'Needs Review' : 'Passed',
    field: 'Stock Conditions',
    originalApprovedInfo: offer.stockConditions,
    detectedIssue: draftHasUnsupportedScarcity
      ? 'Unsupported scarcity claim detected (e.g., "Only X left" / "Almost sold out") not supported by source stock conditions.'
      : !stockKeywordsPresent
      ? 'Stock condition context is not explicitly referenced in draft.'
      : 'None',
    requiredCorrection: draftHasUnsupportedScarcity
      ? `Remove fabricated scarcity claims and reflect approved condition: "${offer.stockConditions}".`
      : !stockKeywordsPresent
      ? `Include approved stock condition: "${offer.stockConditions}".`
      : 'None',
    mandatory: true,
  });

  // 8. Branch-Specific Restrictions Check
  const hasBranchName = lowerText.includes(branch.name.toLowerCase()) || lowerText.includes(branch.city.toLowerCase());
  const allBranchesClaim = /\b(valid at all branches|all india stores|all locations nationwide|every store)\b/i.test(lowerText);
  const branchEligible =
    offer.eligibleBranchIds.length === 0 || offer.eligibleBranchIds.includes(branch.branchId);

  checks.push({
    checkKey: 'branch_restrictions',
    label: 'Branch-Specific Restrictions & Eligibility',
    category: 'deterministic',
    status: !branchEligible || !hasBranchName || allBranchesClaim ? 'Failed' : 'Passed',
    field: 'Branch & Restrictions',
    originalApprovedInfo: `${branch.name} (${branch.branchId}) — ${branch.restrictions.join('; ') || 'Branch specific'}`,
    detectedIssue: !branchEligible
      ? `Offer ${offer.offerId} is not approved for branch ${branch.branchId}.`
      : allBranchesClaim
      ? 'Draft claims nationwide/all-branch validity, violating branch-specific restrictions.'
      : !hasBranchName
      ? `Branch name "${branch.name}" or city "${branch.city}" is missing from the draft.`
      : 'None',
    requiredCorrection: !branchEligible
      ? 'Choose an offer eligible for the selected branch.'
      : `Specify "${branch.name}, ${branch.city}" and preserve branch restrictions.`,
    mandatory: true,
  });

  // 9. Unsupported Promotional Claims Check
  const promoCodeRegex = /\b(?:use\s*code|promo\s*code|coupon\s*code|code\s*:)\s*[A-Z0-9]{3,}/i;
  const unsupportedGuaranteeRegex = /\b(100%\s*cashback|guaranteed\s*gift|free\s*home\s*delivery\s*forever|double\s*discount|extra\s*\d+%\s*off)\b/i;
  const hasInventedCode =
    promoCodeRegex.test(draftText) && !offer.termsAndConditions.join(' ').toLowerCase().includes('code');
  const hasUnsupportedGuarantee = unsupportedGuaranteeRegex.test(lowerText);

  // Run AI-assisted semantic review
  const aiReview = await runAiAssistedSemanticReview({
    draftText,
    language,
    offer,
    branchName: branch.name,
  });

  checks.push({
    checkKey: 'unsupported_claims',
    label: 'No Unsupported Promotional Claims',
    category: 'ai_assisted',
    status:
      hasInventedCode || hasUnsupportedGuarantee || aiReview.unsupportedClaimsDetected
        ? 'Failed'
        : 'Passed',
    field: 'Promotional Claims & Codes',
    originalApprovedInfo: 'Only approved offer terms; no promo codes or extra guarantees.',
    detectedIssue: hasInventedCode
      ? 'Invented promotional/coupon code detected.'
      : hasUnsupportedGuarantee
      ? 'Unsupported cashback, freebie, or extra discount claim detected.'
      : aiReview.unsupportedClaimsDetected
      ? `AI semantic audit flagged unsupported claims: ${aiReview.summary}`
      : 'None',
    requiredCorrection:
      hasInventedCode || hasUnsupportedGuarantee || aiReview.unsupportedClaimsDetected
        ? 'Remove invented promo codes, extra discounts, or unsupported guarantees.'
        : 'None',
    mandatory: true,
  });

  // 10. Translation Accuracy Check
  const scriptOk =
    language === 'English' ||
    /[\u0900-\u097F]/.test(draftText); // Devanagari script check for Hindi/Marathi

  const translationStatus: ValidationStatusType = !scriptOk
    ? 'Failed'
    : aiReview.translationAccurate;

  checks.push({
    checkKey: 'translation_accuracy',
    label: 'Translation Accuracy of Offer Terms',
    category: 'ai_assisted',
    status: translationStatus,
    field: `Language (${language})`,
    originalApprovedInfo: `${language} localization preserving ₹${offer.originalPrice}, ${offer.discountPercentage}%, ₹${offer.promotionalPrice}, ${startStr} to ${endStr}`,
    detectedIssue: !scriptOk
      ? `Draft was requested in ${language} but does not contain ${language} (Devanagari) script.`
      : translationStatus !== 'Passed'
      ? aiReview.summary
      : 'None',
    requiredCorrection: !scriptOk
      ? `Regenerate the promotional draft in proper ${language}.`
      : translationStatus !== 'Passed'
      ? 'Review translated phrasing against original English terms.'
      : 'None',
    mandatory: true,
  });

  // 11. Required Terms & Conditions Check
  const hasTermsIndicator =
    offer.termsAndConditions.length === 0 ||
    /(terms|t&c|conditions|नियम|शर्त|अटी|शर्ती)/i.test(draftText);

  checks.push({
    checkKey: 'terms_and_conditions',
    label: 'Required Terms & Conditions',
    category: 'deterministic',
    status: hasTermsIndicator ? 'Passed' : 'Needs Review',
    field: 'Terms & Conditions',
    originalApprovedInfo: offer.termsAndConditions.join('; ') || 'Standard store terms',
    detectedIssue: hasTermsIndicator ? 'None' : 'Terms and conditions summary is missing from the draft.',
    requiredCorrection: hasTermsIndicator
      ? 'None'
      : `Include terms summary: ${offer.termsAndConditions.join('; ')}`,
    mandatory: false,
  });

  // 12. Campaign & Branch Identifiers Check
  const hasCampaignId = normalizedText.includes(campaignId) || normalizedText.includes(offer.campaignIdentifier);
  checks.push({
    checkKey: 'identifiers',
    label: 'Campaign & Branch Identifiers',
    category: 'deterministic',
    status: hasCampaignId && hasBranchName ? 'Passed' : 'Failed',
    field: 'Campaign & Branch Identifiers',
    originalApprovedInfo: `Campaign: ${campaignId} (Offer Ref: ${offer.campaignIdentifier}) | Branch: ${branch.branchId} (${branch.name})`,
    detectedIssue: !hasCampaignId
      ? `Campaign ID (${campaignId}) is missing from the draft.`
      : !hasBranchName
      ? `Branch identifier (${branch.name}) is missing.`
      : 'None',
    requiredCorrection: !hasCampaignId || !hasBranchName
      ? `Include Campaign ID ${campaignId} and branch ${branch.name}.`
      : 'None',
    mandatory: true,
  });

  // Build the exact 12-item Offer Validation & Approval Checklist (Section 15)
  const findStatus = (key: string): ValidationStatusType =>
    checks.find((c) => c.checkKey === key)?.status || 'Needs Review';

  const offerActiveStatus: ValidationStatusType =
    computedOfferStatus === 'Active' ? 'Passed' : 'Failed';

  const origAndDiscountStatus: ValidationStatusType =
    findStatus('original_price') === 'Passed' && findStatus('discount_percentage') === 'Passed'
      ? 'Passed'
      : 'Failed';

  const datesStatus: ValidationStatusType =
    findStatus('start_date') === 'Failed' || findStatus('expiration_date') === 'Failed'
      ? 'Failed'
      : findStatus('start_date') === 'Needs Review'
      ? 'Needs Review'
      : 'Passed';

  const hasAnyFailure = checks.some((c) => c.status === 'Failed') || offerActiveStatus === 'Failed';
  const hasNeedsReview = checks.some((c) => c.status === 'Needs Review');
  const overallStatus: ValidationStatusType = hasAnyFailure
    ? 'Failed'
    : hasNeedsReview
    ? 'Needs Review'
    : 'Passed';

  const canSubmitForApproval = !hasAnyFailure;

  const checklist: IChecklistItem[] = [
    {
      id: 1,
      question: 'Is the offer active and approved?',
      status: offerActiveStatus,
      note: `Computed offer status is ${computedOfferStatus}; approvalStatus is ${offer.approvalStatus}.`,
      mandatory: true,
    },
    {
      id: 2,
      question: 'Are the original price and discount correct?',
      status: origAndDiscountStatus,
      note: origAndDiscountStatus === 'Passed' ? `Verified ₹${offer.originalPrice} and ${offer.discountPercentage}%.` : 'Price or discount mismatch detected.',
      mandatory: true,
    },
    {
      id: 3,
      question: 'Is the promotional price correct?',
      status: findStatus('promotional_price'),
      note: `Expected approved promotional price ₹${offer.promotionalPrice}.`,
      mandatory: true,
    },
    {
      id: 4,
      question: 'Are the start and expiration dates correct?',
      status: datesStatus,
      note: `Approved window: ${startStr} to ${endStr}.`,
      mandatory: true,
    },
    {
      id: 5,
      question: 'Are all exclusions preserved?',
      status: findStatus('applicable_exclusions'),
      note: offer.applicableExclusions.join('; ') || 'No exclusions.',
      mandatory: true,
    },
    {
      id: 6,
      question: 'Are stock conditions accurate?',
      status: findStatus('stock_conditions'),
      note: offer.stockConditions,
      mandatory: true,
    },
    {
      id: 7,
      question: 'Are branch-specific restrictions preserved?',
      status: findStatus('branch_restrictions'),
      note: branch.restrictions.join('; ') || branch.name,
      mandatory: true,
    },
    {
      id: 8,
      question: 'Are all claims supported by the source record?',
      status: findStatus('unsupported_claims'),
      note: 'Checked for invented promo codes, extra freebies, and unsupported claims.',
      mandatory: true,
    },
    {
      id: 9,
      question: 'Is the translated content accurate?',
      status: findStatus('translation_accuracy'),
      note: aiReview.summary,
      mandatory: true,
    },
    {
      id: 10,
      question: 'Are the campaign and branch identifiers correct?',
      status: findStatus('identifiers'),
      note: `${campaignId} / ${branch.branchId}`,
      mandatory: true,
    },
    {
      id: 11,
      question: 'Has validation passed?',
      status: overallStatus,
      note: canSubmitForApproval
        ? 'All mandatory validation checks passed.'
        : 'One or more mandatory validation checks failed; submission blocked.',
      mandatory: true,
    },
    {
      id: 12,
      question: 'Has the authorized branch manager approved the promotion?',
      status: isApprovedByManager ? 'Passed' : 'Needs Review',
      note: isApprovedByManager
        ? `Approved by authorized manager (${branch.managerName}).`
        : `Awaiting approval from assigned Branch Manager (${branch.managerName}).`,
      mandatory: true,
    },
  ];

  return {
    overallStatus,
    canSubmitForApproval,
    checks,
    checklist,
    aiReviewMode: aiReview.mode,
    aiReviewSummary: aiReview.summary,
  };
}
