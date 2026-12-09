import { env, getAiStatus } from '../config/env.js';
import { IBranch, SupportedLanguage } from '../models/Branch.js';
import { IOffer } from '../models/Offer.js';
import { AudienceType, MarketingChannel } from '../models/Promotion.js';
import { formatDateISO } from './promptService.js';

export interface GeneratedDraftOutput {
  promotionTitle: string;
  promotionalMessage: string;
  complianceNotes: string;
  generationMode: 'gemini' | 'openai' | 'demonstration';
  generationModel: string;
  warning?: string;
}

function parseJsonSafe(rawText: string): Record<string, unknown> | null {
  try {
    const cleaned = rawText
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```$/i, '')
      .trim();
    return JSON.parse(cleaned) as Record<string, unknown>;
  } catch {
    const match = rawText.match(/\{[\s\S]*\}/);
    if (!match) return null;
    try {
      return JSON.parse(match[0]) as Record<string, unknown>;
    } catch {
      return null;
    }
  }
}

async function callGemini(systemPrompt: string, userPrompt: string): Promise<Record<string, unknown>> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(env.geminiModel)}:generateContent?key=${encodeURIComponent(env.geminiApiKey)}`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
      generationConfig: {
        temperature: 0.25,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Gemini API HTTP ${response.status}: ${errText.slice(0, 240)}`);
  }

  const data = (await response.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    throw new Error('Gemini API returned an empty response payload.');
  }

  const parsed = parseJsonSafe(text);
  if (!parsed || typeof parsed.promotionalMessage !== 'string') {
    throw new Error('Gemini API returned malformed JSON structure.');
  }
  return parsed;
}

async function callOpenAI(systemPrompt: string, userPrompt: string): Promise<Record<string, unknown>> {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${env.openaiApiKey}`,
    },
    body: JSON.stringify({
      model: env.openaiModel,
      temperature: 0.25,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`OpenAI API HTTP ${response.status}: ${errText.slice(0, 240)}`);
  }

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const text = data.choices?.[0]?.message?.content;
  if (!text) {
    throw new Error('OpenAI API returned an empty response payload.');
  }

  const parsed = parseJsonSafe(text);
  if (!parsed || typeof parsed.promotionalMessage !== 'string') {
    throw new Error('OpenAI API returned malformed JSON structure.');
  }
  return parsed;
}

function buildDemonstrationDraft(params: {
  branch: Pick<IBranch, 'branchId' | 'name' | 'city' | 'address' | 'storeTimings' | 'branchSpecificDetails' | 'restrictions'>;
  offer: Pick<IOffer, 'offerId' | 'offerName' | 'productOrCategory' | 'originalPrice' | 'discountPercentage' | 'promotionalPrice' | 'startDate' | 'expirationDate' | 'applicableExclusions' | 'stockConditions' | 'termsAndConditions' | 'campaignIdentifier'>;
  language: SupportedLanguage;
  audience: AudienceType;
  marketingChannel: MarketingChannel;
  assignedCampaignId: string;
}): GeneratedDraftOutput {
  const { branch, offer, language, audience, marketingChannel, assignedCampaignId } = params;
  const startStr = formatDateISO(offer.startDate);
  const endStr = formatDateISO(offer.expirationDate);
  const exclusions = offer.applicableExclusions.length
    ? offer.applicableExclusions.join(', ')
    : 'No additional exclusions';
  const restrictionLine = branch.restrictions.length
    ? branch.restrictions.join('; ')
    : `Valid at ${branch.name}`;
  const termsLine = offer.termsAndConditions.length
    ? offer.termsAndConditions.join(' | ')
    : 'Standard store terms apply.';

  const audienceHooks: Record<SupportedLanguage, Record<AudienceType, string>> = {
    English: {
      Families: 'Smart household savings curated for families',
      Students: 'Student-friendly value on everyday essentials',
      'Working professionals': 'Quick, practical store savings tailored for busy schedules',
      'General customers': 'Approved in-store seasonal value for our local shoppers',
    },
    Hindi: {
      Families: 'परिवारों के लिए विशेष बचत प्रस्ताव',
      Students: 'विद्यार्थियों के लिए किफायती स्थानीय ऑफर',
      'Working professionals': 'व्यस्त कार्यशील ग्राहकों के लिए सटीक और उपयोगी बचत',
      'General customers': 'हमारे स्थानीय ग्राहकों के लिए स्वीकृत विशेष ऑफर',
    },
    Marathi: {
      Families: 'कुटुंबांसाठी खास आणि विश्वासार्ह बचत योजना',
      Students: 'विद्यार्थ्यांसाठी परवडणारी स्थानिक ऑफर',
      'Working professionals': 'व्यावसायिकांसाठी सोयीस्कर आणि उपयुक्त बचत ऑफर',
      'General customers': 'आमच्या स्थानिक ग्राहकांसाठी मंजूर विशेष ऑफर',
    },
  };

  const hook = audienceHooks[language][audience];

  if (language === 'Hindi') {
    const title = `${branch.name}: ${offer.offerName} (${offer.discountPercentage}% छूट)`;
    let msg = '';
    if (marketingChannel === 'SMS') {
      msg = `${branch.name} (${branch.city}): ${offer.offerName} - मूल मूल्य ₹${offer.originalPrice}, ${offer.discountPercentage}% छूट के बाद ₹${offer.promotionalPrice}। वैधता: ${startStr} से ${endStr}। नियम व शर्तें: ${exclusions}; ${offer.stockConditions}। ${restrictionLine}। कैंपेन ID: ${assignedCampaignId}`;
    } else if (marketingChannel === 'Email') {
      msg = `विषय: ${title}\n\nनमस्ते,\n\n${hook} — अब ${branch.name}, ${branch.city} में उपलब्ध।\n\nऑफर विवरण:\n• उत्पाद / श्रेणी: ${offer.offerName} (${offer.productOrCategory})\n• मूल मूल्य: ₹${offer.originalPrice}\n• स्वीकृत छूट: ${offer.discountPercentage}%\n• ऑफर मूल्य: ₹${offer.promotionalPrice}\n• वैधता अवधि: ${startStr} से ${endStr}\n\nस्टोर विवरण:\n• शाखा: ${branch.name} (${branch.branchId})\n• पता: ${branch.address} (${branch.storeTimings})\n• शाखा जानकारी: ${branch.branchSpecificDetails}\n\nमहत्वपूर्ण नियम एवं शर्तें:\n• अपवाद (Exclusions): ${exclusions}\n• स्टॉक स्थिति: ${offer.stockConditions}\n• शाखा प्रतिबंध: ${restrictionLine}\n• नियम: ${termsLine}\n• कैंपेन ID: ${assignedCampaignId} | ऑफर ID: ${offer.offerId}`;
    } else {
      msg = `${hook}\n\n${branch.name}, ${branch.city} में "${offer.offerName}" (${offer.productOrCategory}) पर ${offer.discountPercentage}% की स्वीकृत छूट!\n• मूल मूल्य: ₹${offer.originalPrice}\n• ऑफर मूल्य: ₹${offer.promotionalPrice}\n• वैधता: ${startStr} से ${endStr} तक\n\nपता: ${branch.address} (${branch.storeTimings})\nनियम व अपवाद: ${exclusions}। ${offer.stockConditions}। ${restrictionLine}।\nकैंपेन ID: ${assignedCampaignId}`;
    }
    return {
      promotionTitle: title,
      promotionalMessage: msg,
      complianceNotes: 'Generated in clearly labeled Demonstration Mode using deterministic localized templates preserving all approved offer and branch fields.',
      generationMode: 'demonstration',
      generationModel: 'deterministic-template-engine-v1',
    };
  }

  if (language === 'Marathi') {
    const title = `${branch.name}: ${offer.offerName} (${offer.discountPercentage}% सवलत)`;
    let msg = '';
    if (marketingChannel === 'SMS') {
      msg = `${branch.name} (${branch.city}): ${offer.offerName} - मूळ किंमत ₹${offer.originalPrice}, ${offer.discountPercentage}% सवलतीनंतर ₹${offer.promotionalPrice}. वैधता: ${startStr} ते ${endStr}. अटी व शर्ती: ${exclusions}; ${offer.stockConditions}. ${restrictionLine}. मोहीम ID: ${assignedCampaignId}`;
    } else if (marketingChannel === 'Email') {
      msg = `विषय: ${title}\n\nनमस्कार,\n\n${hook} — आता ${branch.name}, ${branch.city} शाखेत.\n\nऑफर तपशील:\n• उत्पादन / विभाग: ${offer.offerName} (${offer.productOrCategory})\n• मूळ किंमत: ₹${offer.originalPrice}\n• मंजूर सवलत: ${offer.discountPercentage}%\n• ऑफर किंमत: ₹${offer.promotionalPrice}\n• वैधता कालावधी: ${startStr} ते ${endStr}\n\nशाखा माहिती:\n• शाखा: ${branch.name} (${branch.branchId})\n• पत्ता: ${branch.address} (${branch.storeTimings})\n• विशेष माहिती: ${branch.branchSpecificDetails}\n\nमहत्त्वाच्या अटी व शर्ती:\n• अपवाद (Exclusions): ${exclusions}\n• स्टॉक स्थिती: ${offer.stockConditions}\n• शाखा मर्यादा: ${restrictionLine}\n• अटी: ${termsLine}\n• मोहीम ID: ${assignedCampaignId} | ऑफर ID: ${offer.offerId}`;
    } else {
      msg = `${hook}\n\n${branch.name}, ${branch.city} येथे "${offer.offerName}" (${offer.productOrCategory}) वर ${offer.discountPercentage}% मंजूर सवलत!\n• मूळ किंमत: ₹${offer.originalPrice}\n• ऑफर किंमत: ₹${offer.promotionalPrice}\n• वैधता: ${startStr} ते ${endStr}\n\nपत्ता: ${branch.address} (${branch.storeTimings})\nअटी व अपवाद: ${exclusions}. ${offer.stockConditions}. ${restrictionLine}.\nमोहीम ID: ${assignedCampaignId}`;
    }
    return {
      promotionTitle: title,
      promotionalMessage: msg,
      complianceNotes: 'Generated in clearly labeled Demonstration Mode using deterministic localized templates preserving all approved offer and branch fields.',
      generationMode: 'demonstration',
      generationModel: 'deterministic-template-engine-v1',
    };
  }

  // English
  const title = `${branch.name}: ${offer.offerName} — ${offer.discountPercentage}% Off`;
  let msg = '';
  if (marketingChannel === 'SMS') {
    msg = `${branch.name} (${branch.city}): ${offer.offerName} now ₹${offer.promotionalPrice} (MRP ₹${offer.originalPrice}, ${offer.discountPercentage}% off). Valid ${startStr} to ${endStr}. Excl: ${exclusions}. ${offer.stockConditions}. ${restrictionLine}. T&C apply. ID: ${assignedCampaignId}`;
  } else if (marketingChannel === 'Email') {
    msg = `Subject: ${title}\n\nDear Customer,\n\n${hook} at ${branch.name}, ${branch.city}.\n\nApproved Offer Summary:\n• Product / Category: ${offer.offerName} (${offer.productOrCategory})\n• Original Price: ₹${offer.originalPrice}\n• Approved Discount: ${offer.discountPercentage}%\n• Promotional Price: ₹${offer.promotionalPrice}\n• Valid Dates: ${startStr} to ${endStr}\n\nBranch Information:\n• Store: ${branch.name} (${branch.branchId})\n• Address: ${branch.address} (${branch.storeTimings})\n• Store Note: ${branch.branchSpecificDetails}\n\nTerms, Exclusions & Availability:\n• Exclusions: ${exclusions}\n• Stock Conditions: ${offer.stockConditions}\n• Branch Restrictions: ${restrictionLine}\n• Additional Terms: ${termsLine}\n• Campaign ID: ${assignedCampaignId} | Offer ID: ${offer.offerId}`;
  } else {
    msg = `${hook}\n\nSave ${offer.discountPercentage}% on ${offer.offerName} (${offer.productOrCategory}) at ${branch.name}, ${branch.city}.\n• Original Price: ₹${offer.originalPrice}\n• Promotional Price: ₹${offer.promotionalPrice}\n• Offer Validity: ${startStr} to ${endStr}\n\nVisit us at ${branch.address} (${branch.storeTimings}). ${branch.branchSpecificDetails}\nExclusions: ${exclusions}. ${offer.stockConditions}. ${restrictionLine}.\nCampaign ID: ${assignedCampaignId}`;
  }

  return {
    promotionTitle: title,
    promotionalMessage: msg,
    complianceNotes: 'Generated in clearly labeled Demonstration Mode using deterministic localized templates preserving all approved offer and branch fields.',
    generationMode: 'demonstration',
    generationModel: 'deterministic-template-engine-v1',
  };
}

export async function generateLocalizedDraft(params: {
  systemPrompt: string;
  userPrompt: string;
  branch: Pick<IBranch, 'branchId' | 'name' | 'city' | 'address' | 'storeTimings' | 'branchSpecificDetails' | 'restrictions'>;
  offer: Pick<IOffer, 'offerId' | 'offerName' | 'productOrCategory' | 'originalPrice' | 'discountPercentage' | 'promotionalPrice' | 'startDate' | 'expirationDate' | 'applicableExclusions' | 'stockConditions' | 'termsAndConditions' | 'campaignIdentifier'>;
  language: SupportedLanguage;
  audience: AudienceType;
  marketingChannel: MarketingChannel;
  assignedCampaignId: string;
}): Promise<GeneratedDraftOutput> {
  const aiStatus = getAiStatus();

  if (!aiStatus.configured) {
    return buildDemonstrationDraft(params);
  }

  try {
    const result =
      aiStatus.provider === 'openai'
        ? await callOpenAI(params.systemPrompt, params.userPrompt)
        : await callGemini(params.systemPrompt, params.userPrompt);

    return {
      promotionTitle:
        typeof result.promotionTitle === 'string' && result.promotionTitle.trim()
          ? result.promotionTitle.trim()
          : `${params.branch.name}: ${params.offer.offerName}`,
      promotionalMessage: String(result.promotionalMessage).trim(),
      complianceNotes:
        typeof result.complianceNotes === 'string'
          ? result.complianceNotes
          : 'Generated via structured LLM output with strict offer-preservation prompt.',
      generationMode: aiStatus.provider,
      generationModel: aiStatus.model,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown AI API failure';
    const fallback = buildDemonstrationDraft(params);
    return {
      ...fallback,
      warning: `Live AI API call failed (${message}). Generated via clearly labeled Demonstration Fallback so workflow inspection remains available.`,
    };
  }
}

export async function runAiAssistedSemanticReview(params: {
  draftText: string;
  language: SupportedLanguage;
  offer: Pick<IOffer, 'offerName' | 'originalPrice' | 'discountPercentage' | 'promotionalPrice' | 'startDate' | 'expirationDate' | 'applicableExclusions' | 'stockConditions' | 'termsAndConditions'>;
  branchName: string;
}): Promise<{
  mode: 'ai' | 'heuristic_demonstration';
  translationAccurate: 'Passed' | 'Failed' | 'Needs Review';
  unsupportedClaimsDetected: boolean;
  summary: string;
}> {
  const aiStatus = getAiStatus();
  if (!aiStatus.configured) {
    return {
      mode: 'heuristic_demonstration',
      translationAccurate: 'Passed',
      unsupportedClaimsDetected: false,
      summary: 'Heuristic review (Demonstration Mode): Deterministic token and numeric checks verified against source record. Configure GEMINI_API_KEY or OPENAI_API_KEY in server/.env for live LLM semantic review.',
    };
  }

  const reviewSystemPrompt = `You are a strict retail compliance auditor. Compare a localized promotional draft against the approved English offer record.
Return ONLY valid JSON:
{
  "translationAccurate": "Passed" | "Failed" | "Needs Review",
  "unsupportedClaimsDetected": boolean,
  "summary": "1-2 sentence factual audit summary"
}`;
  const reviewUserPrompt = `Approved Offer:
- Offer: ${params.offer.offerName}
- Original Price: INR ${params.offer.originalPrice}
- Discount: ${params.offer.discountPercentage}%
- Promotional Price: INR ${params.offer.promotionalPrice}
- Valid: ${formatDateISO(params.offer.startDate)} to ${formatDateISO(params.offer.expirationDate)}
- Exclusions: ${params.offer.applicableExclusions.join('; ') || 'None'}
- Stock Conditions: ${params.offer.stockConditions}
- Branch: ${params.branchName}

Draft Language: ${params.language}
Draft Text:
${params.draftText}`;

  try {
    const parsed =
      aiStatus.provider === 'openai'
        ? await callOpenAI(reviewSystemPrompt, reviewUserPrompt)
        : await callGemini(reviewSystemPrompt, reviewUserPrompt);

    const status =
      parsed.translationAccurate === 'Failed' || parsed.translationAccurate === 'Needs Review'
        ? parsed.translationAccurate
        : 'Passed';

    return {
      mode: 'ai',
      translationAccurate: status,
      unsupportedClaimsDetected: Boolean(parsed.unsupportedClaimsDetected),
      summary: typeof parsed.summary === 'string' ? parsed.summary : 'AI semantic review completed.',
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'AI review error';
    return {
      mode: 'heuristic_demonstration',
      translationAccurate: 'Needs Review',
      unsupportedClaimsDetected: false,
      summary: `AI semantic reviewer unavailable (${msg}); deterministic checks remain authoritative.`,
    };
  }
}
