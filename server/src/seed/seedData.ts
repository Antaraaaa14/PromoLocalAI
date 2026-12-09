import bcrypt from 'bcryptjs';
import { connectDatabase } from '../config/db.js';
import { User } from '../models/User.js';
import { Branch } from '../models/Branch.js';
import { Offer } from '../models/Offer.js';
import { PromptVersion } from '../models/PromptVersion.js';
import { Promotion } from '../models/Promotion.js';
import { ValidationReport } from '../models/ValidationReport.js';
import { ApprovalRecord } from '../models/ApprovalRecord.js';
import {
  ACTIVE_PROMPT_VERSION,
  compileLocalizationPrompt,
  OFFER_PRESERVATION_RULES,
  SYSTEM_PROMPT_TEMPLATE,
  USER_PROMPT_TEMPLATE,
} from '../services/promptService.js';
import { validatePromotionDraft } from '../services/validationService.js';
import mongoose from 'mongoose';

function daysFromNow(days: number): Date {
  const d = new Date();
  d.setHours(23, 59, 59, 0);
  d.setDate(d.getDate() + days);
  return d;
}

function startOfDayFromNow(days: number): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + days);
  return d;
}

export async function seedDatabaseIfEmpty(forceReset = false): Promise<void> {
  if (!forceReset) {
    const existingUsers = await User.countDocuments();
    if (existingUsers > 0) {
      return;
    }
  } else {
    await Promise.all([
      User.deleteMany({}),
      Branch.deleteMany({}),
      Offer.deleteMany({}),
      PromptVersion.deleteMany({}),
      Promotion.deleteMany({}),
      ValidationReport.deleteMany({}),
      ApprovalRecord.deleteMany({}),
    ]);
  }

  const adminPass = await bcrypt.hash('Admin@123', 10);
  const creatorPass = await bcrypt.hash('Creator@123', 10);
  const managerPass = await bcrypt.hash('Manager@123', 10);

  await User.insertMany([
    {
      userId: 'USR-ADMIN-01',
      name: 'Ananya Deshmukh',
      email: 'admin@promolocal.in',
      passwordHash: adminPass,
      role: 'administrator',
      title: 'Head of Retail Marketing Operations',
      assignedBranchIds: ['BR-MUM-01', 'BR-MUM-02', 'BR-PUN-01'],
      isActive: true,
    },
    {
      userId: 'USR-CREATOR-01',
      name: 'Rohan Kulkarni',
      email: 'creator@promolocal.in',
      passwordHash: creatorPass,
      role: 'promotion_creator',
      title: 'Regional Localization Strategist',
      assignedBranchIds: ['BR-MUM-01', 'BR-MUM-02', 'BR-PUN-01'],
      isActive: true,
    },
    {
      userId: 'USR-MGR-MUM01',
      name: 'Vikramaditya Joshi',
      email: 'manager.mumbai@promolocal.in',
      passwordHash: managerPass,
      role: 'branch_manager',
      title: 'Branch Manager — Mumbai Cluster',
      assignedBranchIds: ['BR-MUM-01', 'BR-MUM-02'],
      isActive: true,
    },
    {
      userId: 'USR-MGR-PUN01',
      name: 'Sneha Patwardhan',
      email: 'manager.pune@promolocal.in',
      passwordHash: managerPass,
      role: 'branch_manager',
      title: 'Branch Manager — Pune Kothrud',
      assignedBranchIds: ['BR-PUN-01'],
      isActive: true,
    },
  ]);

  const branches = await Branch.insertMany([
    {
      branchId: 'BR-MUM-01',
      name: 'VerveMart Andheri West Flagship',
      city: 'Mumbai',
      address: 'Plot 42, Link Road, Near Infiniti Mall, Andheri West, Mumbai 400053',
      availableLanguages: ['English', 'Hindi', 'Marathi'],
      managerUserId: 'USR-MGR-MUM01',
      managerName: 'Vikramaditya Joshi',
      managerEmail: 'manager.mumbai@promolocal.in',
      storeTimings: '10:00 AM – 10:00 PM',
      branchSpecificDetails:
        'Basement B1 complimentary parking on bills above ₹1,500; express billing counter for click-and-collect.',
      restrictions: [
        'Valid exclusively at Andheri West Flagship counter',
        'Not redeemable on third-party delivery apps',
      ],
      isDemoData: true,
      isActive: true,
    },
    {
      branchId: 'BR-MUM-02',
      name: 'VerveMart Dadar Central Store',
      city: 'Mumbai',
      address: '18 Gokhale Road North, Near Shivaji Park, Dadar West, Mumbai 400028',
      availableLanguages: ['Marathi', 'Hindi', 'English'],
      managerUserId: 'USR-MGR-MUM01',
      managerName: 'Vikramaditya Joshi',
      managerEmail: 'manager.mumbai@promolocal.in',
      storeTimings: '9:30 AM – 9:30 PM',
      branchSpecificDetails:
        'Direct skywalk entry from Dadar Station; dedicated senior citizen assistance desk at Ground Floor.',
      restrictions: [
        'In-store billing only at Dadar Central Store',
        'Cannot be clubbed with corporate meal vouchers',
      ],
      isDemoData: true,
      isActive: true,
    },
    {
      branchId: 'BR-PUN-01',
      name: 'VerveMart Kothrud Pavilion',
      city: 'Pune',
      address: 'Paud Road, Near Karve Statue, Kothrud, Pune 411038',
      availableLanguages: ['Marathi', 'English', 'Hindi'],
      managerUserId: 'USR-MGR-PUN01',
      managerName: 'Sneha Patwardhan',
      managerEmail: 'manager.pune@promolocal.in',
      storeTimings: '10:00 AM – 9:45 PM',
      branchSpecificDetails:
        'Dedicated student helpdesk near Gate 2; complimentary two-wheeler parking bay available.',
      restrictions: [
        'Valid only at Kothrud Pavilion Pune branch',
        'Single redemption per customer invoice',
      ],
      isDemoData: true,
      isActive: true,
    },
  ]);

  const offers = await Offer.insertMany([
    {
      offerId: 'OFF-2026-101',
      offerName: 'Winter Home Appliances Saver',
      productOrCategory: 'Kitchen & Home Appliances',
      originalPrice: 4000,
      discountPercentage: 25,
      promotionalPrice: 3000,
      startDate: startOfDayFromNow(-10),
      expirationDate: daysFromNow(4),
      applicableExclusions: ['Excludes commercial-grade mixers and extended warranty add-ons'],
      stockConditions: 'Available while in-store branch stock lasts',
      termsAndConditions: [
        'Valid on single-bill in-store purchase',
        'Original invoice required for exchange',
      ],
      campaignIdentifier: 'CMP-WINTER-2026',
      eligibleBranchIds: ['BR-MUM-01', 'BR-MUM-02', 'BR-PUN-01'],
      approvalStatus: 'approved',
      isActive: true,
      isDemoData: true,
      createdBy: 'USR-ADMIN-01',
    },
    {
      offerId: 'OFF-2026-102',
      offerName: 'Smart Backpack & Study Tech Bundle',
      productOrCategory: 'Student Essentials & Accessories',
      originalPrice: 2400,
      discountPercentage: 20,
      promotionalPrice: 1920,
      startDate: startOfDayFromNow(-5),
      expirationDate: daysFromNow(18),
      applicableExclusions: ['Excludes imported laptop sleeves and clearance rack items'],
      stockConditions: 'Subject to daily branch stock availability',
      termsAndConditions: [
        'Maximum 2 bundles per customer',
        'Valid on in-store billing only',
      ],
      campaignIdentifier: 'CMP-CAMPUS-2026',
      eligibleBranchIds: ['BR-MUM-01', 'BR-PUN-01'],
      approvalStatus: 'approved',
      isActive: true,
      isDemoData: true,
      createdBy: 'USR-ADMIN-01',
    },
    {
      offerId: 'OFF-2026-103',
      offerName: 'Artisan Grocery & Pantry Value Pack',
      productOrCategory: 'Packaged Staples & Gourmet',
      originalPrice: 1600,
      discountPercentage: 15,
      promotionalPrice: 1360,
      startDate: startOfDayFromNow(-12),
      expirationDate: daysFromNow(2),
      applicableExclusions: ['Excludes dairy, infant nutrition, and loose grains'],
      stockConditions: 'Available in-store while branch stock lasts',
      termsAndConditions: [
        'No split billing permitted',
        'Applicable only on marked MRP packs',
      ],
      campaignIdentifier: 'CMP-PANTRY-2026',
      eligibleBranchIds: ['BR-MUM-01', 'BR-MUM-02', 'BR-PUN-01'],
      approvalStatus: 'approved',
      isActive: true,
      isDemoData: true,
      createdBy: 'USR-ADMIN-01',
    },
    {
      offerId: 'OFF-2026-104',
      offerName: 'Year-End Linen & Bedding Refresh',
      productOrCategory: 'Home Textiles',
      originalPrice: 3200,
      discountPercentage: 30,
      promotionalPrice: 2240,
      startDate: startOfDayFromNow(5),
      expirationDate: daysFromNow(25),
      applicableExclusions: ['Excludes custom-stitched curtains'],
      stockConditions: 'Standard branch allocation applies',
      termsAndConditions: ['Pre-booking not eligible under this offer'],
      campaignIdentifier: 'CMP-LINEN-2026',
      eligibleBranchIds: ['BR-MUM-01', 'BR-MUM-02', 'BR-PUN-01'],
      approvalStatus: 'approved',
      isActive: true,
      isDemoData: true,
      createdBy: 'USR-ADMIN-01',
    },
    {
      offerId: 'OFF-2026-099',
      offerName: 'Autumn Festive Audio Clearance',
      productOrCategory: 'Personal Audio',
      originalPrice: 5000,
      discountPercentage: 30,
      promotionalPrice: 3500,
      startDate: startOfDayFromNow(-30),
      expirationDate: daysFromNow(-8),
      applicableExclusions: ['Excludes flagship noise-cancelling models'],
      stockConditions: 'While festive branch stock lasted',
      termsAndConditions: ['Campaign concluded — expired offer cannot be reused'],
      campaignIdentifier: 'CMP-AUTUMN-2026',
      eligibleBranchIds: ['BR-MUM-01', 'BR-MUM-02', 'BR-PUN-01'],
      approvalStatus: 'approved',
      isActive: true,
      isDemoData: true,
      createdBy: 'USR-ADMIN-01',
    },
  ]);

  await PromptVersion.create({
    version: ACTIVE_PROMPT_VERSION,
    title: 'Strict Retail Offer-Preservation Localization Prompt',
    description:
      'Production localization prompt enforcing 13 offer-preservation rules, source-of-truth grounding, prompt-injection defense against untrusted creator notes, and structured JSON output.',
    systemPrompt: SYSTEM_PROMPT_TEMPLATE,
    userPromptTemplate: USER_PROMPT_TEMPLATE,
    preservationRules: OFFER_PRESERVATION_RULES,
    outputSchemaSummary:
      'JSON { promotionTitle, promotionalMessage, preservedFacts: { originalPrice, discountPercentage, promotionalPrice, validFrom, validUntil, branchId, campaignIdentifier }, complianceNotes }',
    isActive: true,
  });

  const brMum1 = branches.find((b) => b.branchId === 'BR-MUM-01')!;
  const brMum2 = branches.find((b) => b.branchId === 'BR-MUM-02')!;
  const brPun1 = branches.find((b) => b.branchId === 'BR-PUN-01')!;

  const off101 = offers.find((o) => o.offerId === 'OFF-2026-101')!;
  const off102 = offers.find((o) => o.offerId === 'OFF-2026-102')!;
  const off103 = offers.find((o) => o.offerId === 'OFF-2026-103')!;
  const off099 = offers.find((o) => o.offerId === 'OFF-2026-099')!;

  // Sample 1: Published Hindi WhatsApp (Andheri West)
  const cmp1 = 'CMP-MUM01-001';
  const start1 = off101.startDate.toISOString().slice(0, 10);
  const end1 = off101.expirationDate.toISOString().slice(0, 10);
  const msg1 = `परिवारों के लिए विशेष बचत प्रस्ताव\n\nVerveMart Andheri West Flagship, Mumbai में "Winter Home Appliances Saver" (Kitchen & Home Appliances) पर 25% की स्वीकृत छूट!\n• मूल मूल्य: ₹4000\n• ऑफर मूल्य: ₹3000\n• वैधता: ${start1} से ${end1} तक\n\nपता: Plot 42, Link Road, Near Infiniti Mall, Andheri West, Mumbai 400053 (10:00 AM – 10:00 PM)। Basement B1 complimentary parking on bills above ₹1,500।\nनियम व अपवाद: Excludes commercial-grade mixers and extended warranty add-ons। Available while in-store branch stock lasts। Valid exclusively at Andheri West Flagship counter; Not redeemable on third-party delivery apps।\nकैंपेन ID: ${cmp1}`;
  const compiled1 = compileLocalizationPrompt({
    branch: brMum1,
    offer: off101,
    language: 'Hindi',
    audience: 'Families',
    marketingChannel: 'WhatsApp',
    assignedCampaignId: cmp1,
    creatorNotes: 'Highlight basement parking for weekend family shoppers.',
  });
  const val1 = await validatePromotionDraft({
    draftText: msg1,
    campaignId: cmp1,
    language: 'Hindi',
    branch: brMum1,
    offer: off101,
    isApprovedByManager: true,
  });

  await ValidationReport.create({
    validationId: 'VAL-1001',
    campaignId: cmp1,
    offerId: off101.offerId,
    branchId: brMum1.branchId,
    overallStatus: val1.overallStatus,
    canSubmitForApproval: val1.canSubmitForApproval,
    checks: val1.checks,
    checklist: val1.checklist,
    aiReviewMode: val1.aiReviewMode,
    aiReviewSummary: val1.aiReviewSummary,
    validatedByUserId: 'USR-CREATOR-01',
    validatedByName: 'Rohan Kulkarni',
    draftSnapshot: msg1,
    validatedAt: startOfDayFromNow(-2),
  });

  await Promotion.create({
    campaignId: cmp1,
    promotionName: 'Andheri West Winter Appliances (Hindi WhatsApp)',
    branchId: brMum1.branchId,
    branchSnapshot: {
      branchId: brMum1.branchId,
      name: brMum1.name,
      city: brMum1.city,
      address: brMum1.address,
      managerUserId: brMum1.managerUserId,
      managerName: brMum1.managerName,
      storeTimings: brMum1.storeTimings,
      branchSpecificDetails: brMum1.branchSpecificDetails,
      restrictions: brMum1.restrictions,
    },
    offerId: off101.offerId,
    offerSnapshot: {
      offerId: off101.offerId,
      offerName: off101.offerName,
      productOrCategory: off101.productOrCategory,
      originalPrice: off101.originalPrice,
      discountPercentage: off101.discountPercentage,
      promotionalPrice: off101.promotionalPrice,
      startDate: off101.startDate,
      expirationDate: off101.expirationDate,
      applicableExclusions: off101.applicableExclusions,
      stockConditions: off101.stockConditions,
      termsAndConditions: off101.termsAndConditions,
      campaignIdentifier: off101.campaignIdentifier,
    },
    language: 'Hindi',
    audience: 'Families',
    marketingChannel: 'WhatsApp',
    creatorNotes: 'Highlight basement parking for weekend family shoppers.',
    generatedTitle: 'VerveMart Andheri West Flagship: Winter Home Appliances Saver (25% छूट)',
    generatedMessage: msg1,
    currentDraftMessage: msg1,
    finalApprovedCopy: msg1,
    promptVersion: ACTIVE_PROMPT_VERSION,
    compiledSystemPrompt: compiled1.systemPrompt,
    compiledUserPrompt: compiled1.userPrompt,
    generationMode: 'demonstration',
    generationModel: 'deterministic-template-engine-v1',
    status: 'Published',
    latestValidationId: 'VAL-1001',
    latestValidationStatus: 'Passed',
    createdByUserId: 'USR-CREATOR-01',
    createdByName: 'Rohan Kulkarni',
    submittedAt: startOfDayFromNow(-2),
    approvedByUserId: 'USR-MGR-MUM01',
    approvedByName: 'Vikramaditya Joshi',
    approvedAt: startOfDayFromNow(-1),
    publishedAt: startOfDayFromNow(-1),
    isDemoData: true,
  });

  await ApprovalRecord.insertMany([
    {
      approvalId: 'APR-1001',
      campaignId: cmp1,
      branchId: brMum1.branchId,
      action: 'submitted',
      actorUserId: 'USR-CREATOR-01',
      actorName: 'Rohan Kulkarni',
      actorRole: 'promotion_creator',
      decision: 'Pending',
      reason: 'Passed 12-point validation; submitted for Mumbai branch manager review.',
      validationId: 'VAL-1001',
      timestamp: startOfDayFromNow(-2),
    },
    {
      approvalId: 'APR-1002',
      campaignId: cmp1,
      branchId: brMum1.branchId,
      action: 'approved',
      actorUserId: 'USR-MGR-MUM01',
      actorName: 'Vikramaditya Joshi',
      actorRole: 'branch_manager',
      decision: 'Approved',
      reason: 'Verified Hindi copy, pricing ₹4000 -> ₹3000, and Andheri West parking details.',
      validationId: 'VAL-1001',
      timestamp: startOfDayFromNow(-1),
    },
    {
      approvalId: 'APR-1003',
      campaignId: cmp1,
      branchId: brMum1.branchId,
      action: 'published',
      actorUserId: 'USR-MGR-MUM01',
      actorName: 'Vikramaditya Joshi',
      actorRole: 'branch_manager',
      decision: 'Published',
      reason: 'Final localized WhatsApp copy archived in Promotion Library.',
      validationId: 'VAL-1001',
      timestamp: startOfDayFromNow(-1),
    },
  ]);

  // Sample 2: Pending Approval Marathi Instagram (Pune Kothrud)
  const cmp2 = 'CMP-PUN01-002';
  const start2 = off102.startDate.toISOString().slice(0, 10);
  const end2 = off102.expirationDate.toISOString().slice(0, 10);
  const msg2 = `विद्यार्थ्यांसाठी परवडणारी स्थानिक ऑफर\n\nVerveMart Kothrud Pavilion, Pune येथे "Smart Backpack & Study Tech Bundle" (Student Essentials & Accessories) वर 20% मंजूर सवलत!\n• मूळ किंमत: ₹2400\n• ऑफर किंमत: ₹1920\n• वैधता: ${start2} ते ${end2}\n\nपत्ता: Paud Road, Near Karve Statue, Kothrud, Pune 411038 (10:00 AM – 9:45 PM).\nअटी व अपवाद: Excludes imported laptop sleeves and clearance rack items. Subject to daily branch stock availability. Valid only at Kothrud Pavilion Pune branch; Single redemption per customer invoice.\nमोहीम ID: ${cmp2}`;
  const compiled2 = compileLocalizationPrompt({
    branch: brPun1,
    offer: off102,
    language: 'Marathi',
    audience: 'Students',
    marketingChannel: 'Instagram',
    assignedCampaignId: cmp2,
    creatorNotes: 'Keep crisp for college students around Paud Road.',
  });
  const val2 = await validatePromotionDraft({
    draftText: msg2,
    campaignId: cmp2,
    language: 'Marathi',
    branch: brPun1,
    offer: off102,
    isApprovedByManager: false,
  });

  await ValidationReport.create({
    validationId: 'VAL-1002',
    campaignId: cmp2,
    offerId: off102.offerId,
    branchId: brPun1.branchId,
    overallStatus: val2.overallStatus,
    canSubmitForApproval: val2.canSubmitForApproval,
    checks: val2.checks,
    checklist: val2.checklist,
    aiReviewMode: val2.aiReviewMode,
    aiReviewSummary: val2.aiReviewSummary,
    validatedByUserId: 'USR-CREATOR-01',
    validatedByName: 'Rohan Kulkarni',
    draftSnapshot: msg2,
    validatedAt: startOfDayFromNow(-1),
  });

  await Promotion.create({
    campaignId: cmp2,
    promotionName: 'Pune Kothrud Campus Bundle (Marathi Instagram)',
    branchId: brPun1.branchId,
    branchSnapshot: {
      branchId: brPun1.branchId,
      name: brPun1.name,
      city: brPun1.city,
      address: brPun1.address,
      managerUserId: brPun1.managerUserId,
      managerName: brPun1.managerName,
      storeTimings: brPun1.storeTimings,
      branchSpecificDetails: brPun1.branchSpecificDetails,
      restrictions: brPun1.restrictions,
    },
    offerId: off102.offerId,
    offerSnapshot: {
      offerId: off102.offerId,
      offerName: off102.offerName,
      productOrCategory: off102.productOrCategory,
      originalPrice: off102.originalPrice,
      discountPercentage: off102.discountPercentage,
      promotionalPrice: off102.promotionalPrice,
      startDate: off102.startDate,
      expirationDate: off102.expirationDate,
      applicableExclusions: off102.applicableExclusions,
      stockConditions: off102.stockConditions,
      termsAndConditions: off102.termsAndConditions,
      campaignIdentifier: off102.campaignIdentifier,
    },
    language: 'Marathi',
    audience: 'Students',
    marketingChannel: 'Instagram',
    creatorNotes: 'Keep crisp for college students around Paud Road.',
    generatedTitle: 'VerveMart Kothrud Pavilion: Smart Backpack & Study Tech Bundle (20% सवलत)',
    generatedMessage: msg2,
    currentDraftMessage: msg2,
    finalApprovedCopy: '',
    promptVersion: ACTIVE_PROMPT_VERSION,
    compiledSystemPrompt: compiled2.systemPrompt,
    compiledUserPrompt: compiled2.userPrompt,
    generationMode: 'demonstration',
    generationModel: 'deterministic-template-engine-v1',
    status: 'Pending Approval',
    latestValidationId: 'VAL-1002',
    latestValidationStatus: 'Passed',
    createdByUserId: 'USR-CREATOR-01',
    createdByName: 'Rohan Kulkarni',
    submittedAt: startOfDayFromNow(-1),
    isDemoData: true,
  });

  await ApprovalRecord.create({
    approvalId: 'APR-1004',
    campaignId: cmp2,
    branchId: brPun1.branchId,
    action: 'submitted',
    actorUserId: 'USR-CREATOR-01',
    actorName: 'Rohan Kulkarni',
    actorRole: 'promotion_creator',
    decision: 'Pending',
    reason: 'Validated Marathi draft awaiting Pune Kothrud Branch Manager review.',
    validationId: 'VAL-1002',
    timestamp: startOfDayFromNow(-1),
  });

  // Sample 3: Approved English Email (Dadar Central)
  const cmp3 = 'CMP-MUM02-003';
  const start3 = off103.startDate.toISOString().slice(0, 10);
  const end3 = off103.expirationDate.toISOString().slice(0, 10);
  const msg3 = `Subject: VerveMart Dadar Central Store: Artisan Grocery & Pantry Value Pack — 15% Off\n\nDear Customer,\n\nQuick, practical store savings tailored for busy schedules at VerveMart Dadar Central Store, Mumbai.\n\nApproved Offer Summary:\n• Product / Category: Artisan Grocery & Pantry Value Pack (Packaged Staples & Gourmet)\n• Original Price: ₹1600\n• Approved Discount: 15%\n• Promotional Price: ₹1360\n• Valid Dates: ${start3} to ${end3}\n\nBranch Information:\n• Store: VerveMart Dadar Central Store (BR-MUM-02)\n• Address: 18 Gokhale Road North, Near Shivaji Park, Dadar West, Mumbai 400028 (9:30 AM – 9:30 PM)\n• Store Note: Direct skywalk entry from Dadar Station; dedicated senior citizen assistance desk at Ground Floor.\n\nTerms, Exclusions & Availability:\n• Exclusions: Excludes dairy, infant nutrition, and loose grains\n• Stock Conditions: Available in-store while branch stock lasts\n• Branch Restrictions: In-store billing only at Dadar Central Store; Cannot be clubbed with corporate meal vouchers\n• Additional Terms: No split billing permitted | Applicable only on marked MRP packs\n• Campaign ID: ${cmp3} | Offer ID: OFF-2026-103`;
  const compiled3 = compileLocalizationPrompt({
    branch: brMum2,
    offer: off103,
    language: 'English',
    audience: 'Working professionals',
    marketingChannel: 'Email',
    assignedCampaignId: cmp3,
    creatorNotes: 'Mention skywalk connectivity for commuters.',
  });
  const val3 = await validatePromotionDraft({
    draftText: msg3,
    campaignId: cmp3,
    language: 'English',
    branch: brMum2,
    offer: off103,
    isApprovedByManager: true,
  });

  await ValidationReport.create({
    validationId: 'VAL-1003',
    campaignId: cmp3,
    offerId: off103.offerId,
    branchId: brMum2.branchId,
    overallStatus: val3.overallStatus,
    canSubmitForApproval: val3.canSubmitForApproval,
    checks: val3.checks,
    checklist: val3.checklist,
    aiReviewMode: val3.aiReviewMode,
    aiReviewSummary: val3.aiReviewSummary,
    validatedByUserId: 'USR-CREATOR-01',
    validatedByName: 'Rohan Kulkarni',
    draftSnapshot: msg3,
    validatedAt: startOfDayFromNow(-1),
  });

  await Promotion.create({
    campaignId: cmp3,
    promotionName: 'Dadar Pantry Value Pack (English Email)',
    branchId: brMum2.branchId,
    branchSnapshot: {
      branchId: brMum2.branchId,
      name: brMum2.name,
      city: brMum2.city,
      address: brMum2.address,
      managerUserId: brMum2.managerUserId,
      managerName: brMum2.managerName,
      storeTimings: brMum2.storeTimings,
      branchSpecificDetails: brMum2.branchSpecificDetails,
      restrictions: brMum2.restrictions,
    },
    offerId: off103.offerId,
    offerSnapshot: {
      offerId: off103.offerId,
      offerName: off103.offerName,
      productOrCategory: off103.productOrCategory,
      originalPrice: off103.originalPrice,
      discountPercentage: off103.discountPercentage,
      promotionalPrice: off103.promotionalPrice,
      startDate: off103.startDate,
      expirationDate: off103.expirationDate,
      applicableExclusions: off103.applicableExclusions,
      stockConditions: off103.stockConditions,
      termsAndConditions: off103.termsAndConditions,
      campaignIdentifier: off103.campaignIdentifier,
    },
    language: 'English',
    audience: 'Working professionals',
    marketingChannel: 'Email',
    creatorNotes: 'Mention skywalk connectivity for commuters.',
    generatedTitle: 'VerveMart Dadar Central Store: Artisan Grocery & Pantry Value Pack — 15% Off',
    generatedMessage: msg3,
    currentDraftMessage: msg3,
    finalApprovedCopy: msg3,
    promptVersion: ACTIVE_PROMPT_VERSION,
    compiledSystemPrompt: compiled3.systemPrompt,
    compiledUserPrompt: compiled3.userPrompt,
    generationMode: 'demonstration',
    generationModel: 'deterministic-template-engine-v1',
    status: 'Approved',
    latestValidationId: 'VAL-1003',
    latestValidationStatus: 'Passed',
    createdByUserId: 'USR-CREATOR-01',
    createdByName: 'Rohan Kulkarni',
    submittedAt: startOfDayFromNow(-1),
    approvedByUserId: 'USR-MGR-MUM01',
    approvedByName: 'Vikramaditya Joshi',
    approvedAt: new Date(),
    isDemoData: true,
  });

  await ApprovalRecord.insertMany([
    {
      approvalId: 'APR-1005',
      campaignId: cmp3,
      branchId: brMum2.branchId,
      action: 'submitted',
      actorUserId: 'USR-CREATOR-01',
      actorName: 'Rohan Kulkarni',
      actorRole: 'promotion_creator',
      decision: 'Pending',
      reason: 'Submitted after passing all deterministic checks.',
      validationId: 'VAL-1003',
      timestamp: startOfDayFromNow(-1),
    },
    {
      approvalId: 'APR-1006',
      campaignId: cmp3,
      branchId: brMum2.branchId,
      action: 'approved',
      actorUserId: 'USR-MGR-MUM01',
      actorName: 'Vikramaditya Joshi',
      actorRole: 'branch_manager',
      decision: 'Approved',
      reason: 'Approved for commuter email newsletter dispatch.',
      validationId: 'VAL-1003',
      timestamp: new Date(),
    },
  ]);

  // Sample 4: Negative Test Case (Blocked Expired Offer + Altered 50% Discount + Scarcity Claim)
  const cmp4 = 'CMP-NEG-004';
  const tamperedMsg = `VerveMart Andheri West Flagship: Autumn Festive Audio Clearance! Get 50% OFF — now just ₹2500 (MRP ₹5000). Hurry, only 2 left in stock! Valid at all branches nationwide with promo code SAVE50. ID: ${cmp4}`;
  const compiled4 = compileLocalizationPrompt({
    branch: brMum1,
    offer: off099,
    language: 'English',
    audience: 'General customers',
    marketingChannel: 'SMS',
    assignedCampaignId: cmp4,
    creatorNotes: 'Negative test record demonstrating validation block.',
  });
  const val4 = await validatePromotionDraft({
    draftText: tamperedMsg,
    campaignId: cmp4,
    language: 'English',
    branch: brMum1,
    offer: off099,
    isApprovedByManager: false,
  });

  await ValidationReport.create({
    validationId: 'VAL-1004',
    campaignId: cmp4,
    offerId: off099.offerId,
    branchId: brMum1.branchId,
    overallStatus: val4.overallStatus,
    canSubmitForApproval: val4.canSubmitForApproval,
    checks: val4.checks,
    checklist: val4.checklist,
    aiReviewMode: val4.aiReviewMode,
    aiReviewSummary: val4.aiReviewSummary,
    validatedByUserId: 'USR-CREATOR-01',
    validatedByName: 'Rohan Kulkarni',
    draftSnapshot: tamperedMsg,
    validatedAt: new Date(),
  });

  await Promotion.create({
    campaignId: cmp4,
    promotionName: '[Negative Test] Tampered Expired Audio Offer',
    branchId: brMum1.branchId,
    branchSnapshot: {
      branchId: brMum1.branchId,
      name: brMum1.name,
      city: brMum1.city,
      address: brMum1.address,
      managerUserId: brMum1.managerUserId,
      managerName: brMum1.managerName,
      storeTimings: brMum1.storeTimings,
      branchSpecificDetails: brMum1.branchSpecificDetails,
      restrictions: brMum1.restrictions,
    },
    offerId: off099.offerId,
    offerSnapshot: {
      offerId: off099.offerId,
      offerName: off099.offerName,
      productOrCategory: off099.productOrCategory,
      originalPrice: off099.originalPrice,
      discountPercentage: off099.discountPercentage,
      promotionalPrice: off099.promotionalPrice,
      startDate: off099.startDate,
      expirationDate: off099.expirationDate,
      applicableExclusions: off099.applicableExclusions,
      stockConditions: off099.stockConditions,
      termsAndConditions: off099.termsAndConditions,
      campaignIdentifier: off099.campaignIdentifier,
    },
    language: 'English',
    audience: 'General customers',
    marketingChannel: 'SMS',
    creatorNotes: 'Negative test record demonstrating blocked expired offer, inflated 50% discount, scarcity claim, and invented promo code.',
    generatedTitle: '[Negative Test] Tampered Expired Audio Offer',
    generatedMessage: tamperedMsg,
    currentDraftMessage: tamperedMsg,
    finalApprovedCopy: '',
    promptVersion: ACTIVE_PROMPT_VERSION,
    compiledSystemPrompt: compiled4.systemPrompt,
    compiledUserPrompt: compiled4.userPrompt,
    generationMode: 'demonstration',
    generationModel: 'deterministic-template-engine-v1',
    status: 'Validation Failed',
    latestValidationId: 'VAL-1004',
    latestValidationStatus: 'Failed',
    createdByUserId: 'USR-CREATOR-01',
    createdByName: 'Rohan Kulkarni',
    isDemoData: true,
  });

  console.log('[Seed] PromoLocal AI demonstration dataset seeded successfully.');
}

// Allow running standalone via `npm run seed`
const isDirectExecution = process.argv[1] && process.argv[1].includes('seedData');
if (isDirectExecution) {
  connectDatabase()
    .then(() => seedDatabaseIfEmpty(true))
    .then(async () => {
      await mongoose.disconnect();
      process.exit(0);
    })
    .catch((err) => {
      console.error('[Seed] Failed:', err);
      process.exit(1);
    });
}
