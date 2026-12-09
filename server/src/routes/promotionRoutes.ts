import { Router } from 'express';
import { z } from 'zod';
import { Branch } from '../models/Branch.js';
import { Offer, computeOfferStatus } from '../models/Offer.js';
import { Promotion } from '../models/Promotion.js';
import { ValidationReport } from '../models/ValidationReport.js';
import { ApprovalRecord } from '../models/ApprovalRecord.js';
import {
  AuthenticatedRequest,
  canManagerApproveBranch,
  requireAuth,
  requireRole,
} from '../middleware/auth.js';
import { compileLocalizationPrompt } from '../services/promptService.js';
import { generateLocalizedDraft } from '../services/aiService.js';
import { validatePromotionDraft } from '../services/validationService.js';

const router = Router();

const generateSchema = z.object({
  promotionName: z.string().min(3).optional(),
  branchId: z.string().min(2),
  offerId: z.string().min(2),
  language: z.enum(['English', 'Hindi', 'Marathi']),
  audience: z.enum(['Families', 'Students', 'Working professionals', 'General customers']),
  marketingChannel: z.enum(['WhatsApp', 'Instagram', 'SMS', 'Email']),
  creatorNotes: z.string().max(500).optional(),
});

function buildCampaignId(branchId: string): string {
  const shortBranch = branchId.replace('BR-', '').replace(/-/g, '');
  const rand = Math.floor(100 + Math.random() * 900);
  const ts = String(Date.now()).slice(-3);
  return `CMP-${shortBranch}-${ts}${rand}`;
}

router.get('/', requireAuth, async (req, res) => {
  const { branchId, language, marketingChannel, status, search, dateFrom, dateTo } = req.query;
  const query: Record<string, unknown> = {};

  if (branchId && typeof branchId === 'string') query.branchId = branchId;
  if (language && typeof language === 'string') query.language = language;
  if (marketingChannel && typeof marketingChannel === 'string') {
    query.marketingChannel = marketingChannel;
  }
  if (status && typeof status === 'string') query.status = status;

  if (dateFrom || dateTo) {
    const dateFilter: Record<string, Date> = {};
    if (dateFrom && typeof dateFrom === 'string') dateFilter.$gte = new Date(dateFrom);
    if (dateTo && typeof dateTo === 'string') {
      const end = new Date(dateTo);
      end.setHours(23, 59, 59, 999);
      dateFilter.$lte = end;
    }
    query.createdAt = dateFilter;
  }

  let promotions = await Promotion.find(query).sort({ updatedAt: -1 }).lean();

  if (search && typeof search === 'string' && search.trim()) {
    const q = search.trim().toLowerCase();
    promotions = promotions.filter(
      (p) =>
        p.campaignId.toLowerCase().includes(q) ||
        p.promotionName.toLowerCase().includes(q) ||
        p.offerId.toLowerCase().includes(q) ||
        (p.branchSnapshot?.name || '').toLowerCase().includes(q) ||
        (p.offerSnapshot?.offerName || '').toLowerCase().includes(q) ||
        p.currentDraftMessage.toLowerCase().includes(q)
    );
  }

  res.json({ promotions });
});

router.get('/:campaignId', requireAuth, async (req, res) => {
  const promotion = await Promotion.findOne({ campaignId: req.params.campaignId }).lean();
  if (!promotion) {
    res.status(404).json({ error: 'Promotion not found.' });
    return;
  }
  const [validationReports, approvalHistory] = await Promise.all([
    ValidationReport.find({ campaignId: promotion.campaignId }).sort({ validatedAt: -1 }).lean(),
    ApprovalRecord.find({ campaignId: promotion.campaignId }).sort({ timestamp: 1 }).lean(),
  ]);
  res.json({
    promotion,
    latestValidation: validationReports[0] || null,
    validationHistory: validationReports,
    approvalHistory,
  });
});

router.post('/preview-prompt', requireAuth, async (req, res) => {
  const parsed = generateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid preview parameters.' });
    return;
  }

  const [branch, offer] = await Promise.all([
    Branch.findOne({ branchId: parsed.data.branchId }).lean(),
    Offer.findOne({ offerId: parsed.data.offerId }).lean(),
  ]);

  if (!branch || !offer) {
    res.status(404).json({ error: 'Selected branch or offer not found.' });
    return;
  }

  const compiled = compileLocalizationPrompt({
    branch,
    offer,
    language: parsed.data.language,
    audience: parsed.data.audience,
    marketingChannel: parsed.data.marketingChannel,
    assignedCampaignId: 'CMP-PREVIEW-ID',
    creatorNotes: parsed.data.creatorNotes,
  });

  res.json(compiled);
});

router.post(
  '/generate',
  requireAuth,
  requireRole('administrator', 'promotion_creator'),
  async (req: AuthenticatedRequest, res) => {
    const parsed = generateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid generation input.' });
      return;
    }

    const [branch, offer] = await Promise.all([
      Branch.findOne({ branchId: parsed.data.branchId }),
      Offer.findOne({ offerId: parsed.data.offerId }),
    ]);

    if (!branch || !branch.isActive) {
      res.status(404).json({ error: 'Selected branch was not found or is inactive.' });
      return;
    }

    if (!branch.availableLanguages.includes(parsed.data.language)) {
      res.status(400).json({
        error: `Language '${parsed.data.language}' is not configured for ${branch.name}. Supported: ${branch.availableLanguages.join(', ')}.`,
      });
      return;
    }

    if (!offer) {
      res.status(404).json({ error: 'Selected offer was not found.' });
      return;
    }

    const offerStatus = computeOfferStatus(offer);
    if (offerStatus !== 'Active') {
      res.status(400).json({
        error: `Cannot generate promotion for offer ${offer.offerId}: offer status is '${offerStatus}'. Expired, upcoming, inactive, or unapproved offers are blocked.`,
      });
      return;
    }

    if (offer.eligibleBranchIds.length > 0 && !offer.eligibleBranchIds.includes(branch.branchId)) {
      res.status(400).json({
        error: `Offer ${offer.offerId} is not eligible for branch ${branch.name} (${branch.branchId}).`,
      });
      return;
    }

    const campaignId = buildCampaignId(branch.branchId);
    const compiled = compileLocalizationPrompt({
      branch,
      offer,
      language: parsed.data.language,
      audience: parsed.data.audience,
      marketingChannel: parsed.data.marketingChannel,
      assignedCampaignId: campaignId,
      creatorNotes: parsed.data.creatorNotes,
    });

    const draft = await generateLocalizedDraft({
      systemPrompt: compiled.systemPrompt,
      userPrompt: compiled.userPrompt,
      branch,
      offer,
      language: parsed.data.language,
      audience: parsed.data.audience,
      marketingChannel: parsed.data.marketingChannel,
      assignedCampaignId: campaignId,
    });

    const validation = await validatePromotionDraft({
      draftText: draft.promotionalMessage,
      campaignId,
      language: parsed.data.language,
      branch,
      offer,
      isApprovedByManager: false,
    });

    const validationId = `VAL-${Date.now().toString().slice(-6)}`;
    const validationReport = await ValidationReport.create({
      validationId,
      campaignId,
      offerId: offer.offerId,
      branchId: branch.branchId,
      overallStatus: validation.overallStatus,
      canSubmitForApproval: validation.canSubmitForApproval,
      checks: validation.checks,
      checklist: validation.checklist,
      aiReviewMode: validation.aiReviewMode,
      aiReviewSummary: validation.aiReviewSummary,
      validatedByUserId: req.user!.userId,
      validatedByName: req.user!.name,
      draftSnapshot: draft.promotionalMessage,
      validatedAt: new Date(),
    });

    const promoName =
      parsed.data.promotionName?.trim() ||
      `${branch.city} ${offer.offerName} (${parsed.data.language} ${parsed.data.marketingChannel})`;

    const promotion = await Promotion.create({
      campaignId,
      promotionName: promoName,
      branchId: branch.branchId,
      branchSnapshot: {
        branchId: branch.branchId,
        name: branch.name,
        city: branch.city,
        address: branch.address,
        managerUserId: branch.managerUserId,
        managerName: branch.managerName,
        storeTimings: branch.storeTimings,
        branchSpecificDetails: branch.branchSpecificDetails,
        restrictions: branch.restrictions,
      },
      offerId: offer.offerId,
      offerSnapshot: {
        offerId: offer.offerId,
        offerName: offer.offerName,
        productOrCategory: offer.productOrCategory,
        originalPrice: offer.originalPrice,
        discountPercentage: offer.discountPercentage,
        promotionalPrice: offer.promotionalPrice,
        startDate: offer.startDate,
        expirationDate: offer.expirationDate,
        applicableExclusions: offer.applicableExclusions,
        stockConditions: offer.stockConditions,
        termsAndConditions: offer.termsAndConditions,
        campaignIdentifier: offer.campaignIdentifier,
      },
      language: parsed.data.language,
      audience: parsed.data.audience,
      marketingChannel: parsed.data.marketingChannel,
      creatorNotes: parsed.data.creatorNotes || '',
      generatedTitle: draft.promotionTitle,
      generatedMessage: draft.promotionalMessage,
      currentDraftMessage: draft.promotionalMessage,
      finalApprovedCopy: '',
      promptVersion: compiled.promptVersion,
      compiledSystemPrompt: compiled.systemPrompt,
      compiledUserPrompt: compiled.userPrompt,
      generationMode: draft.generationMode,
      generationModel: draft.generationModel,
      status: validation.canSubmitForApproval ? 'Validated' : 'Validation Failed',
      latestValidationId: validationId,
      latestValidationStatus: validation.overallStatus,
      createdByUserId: req.user!.userId,
      createdByName: req.user!.name,
      isDemoData: false,
    });

    res.status(201).json({
      promotion,
      validationReport,
      warning: draft.warning,
      complianceNotes: draft.complianceNotes,
    });
  }
);

router.post(
  '/:campaignId/regenerate',
  requireAuth,
  requireRole('administrator', 'promotion_creator'),
  async (req: AuthenticatedRequest, res) => {
    const promotion = await Promotion.findOne({ campaignId: req.params.campaignId });
    if (!promotion) {
      res.status(404).json({ error: 'Promotion not found.' });
      return;
    }
    if (promotion.status === 'Approved' || promotion.status === 'Published') {
      res.status(400).json({ error: 'Approved or Published promotions cannot be regenerated.' });
      return;
    }

    const [branch, offer] = await Promise.all([
      Branch.findOne({ branchId: promotion.branchId }),
      Offer.findOne({ offerId: promotion.offerId }),
    ]);

    if (!branch || !offer) {
      res.status(404).json({ error: 'Source branch or offer record not found.' });
      return;
    }

    const offerStatus = computeOfferStatus(offer);
    if (offerStatus !== 'Active') {
      res.status(400).json({
        error: `Cannot regenerate: source offer ${offer.offerId} is now '${offerStatus}'.`,
      });
      return;
    }

    const compiled = compileLocalizationPrompt({
      branch,
      offer,
      language: promotion.language,
      audience: promotion.audience,
      marketingChannel: promotion.marketingChannel,
      assignedCampaignId: promotion.campaignId,
      creatorNotes: promotion.creatorNotes,
    });

    const draft = await generateLocalizedDraft({
      systemPrompt: compiled.systemPrompt,
      userPrompt: compiled.userPrompt,
      branch,
      offer,
      language: promotion.language,
      audience: promotion.audience,
      marketingChannel: promotion.marketingChannel,
      assignedCampaignId: promotion.campaignId,
    });

    const validation = await validatePromotionDraft({
      draftText: draft.promotionalMessage,
      campaignId: promotion.campaignId,
      language: promotion.language,
      branch,
      offer,
      isApprovedByManager: false,
    });

    const validationId = `VAL-${Date.now().toString().slice(-6)}`;
    const validationReport = await ValidationReport.create({
      validationId,
      campaignId: promotion.campaignId,
      offerId: offer.offerId,
      branchId: branch.branchId,
      overallStatus: validation.overallStatus,
      canSubmitForApproval: validation.canSubmitForApproval,
      checks: validation.checks,
      checklist: validation.checklist,
      aiReviewMode: validation.aiReviewMode,
      aiReviewSummary: validation.aiReviewSummary,
      validatedByUserId: req.user!.userId,
      validatedByName: req.user!.name,
      draftSnapshot: draft.promotionalMessage,
      validatedAt: new Date(),
    });

    promotion.generatedTitle = draft.promotionTitle;
    promotion.generatedMessage = draft.promotionalMessage;
    promotion.currentDraftMessage = draft.promotionalMessage;
    promotion.promptVersion = compiled.promptVersion;
    promotion.compiledSystemPrompt = compiled.systemPrompt;
    promotion.compiledUserPrompt = compiled.userPrompt;
    promotion.generationMode = draft.generationMode;
    promotion.generationModel = draft.generationModel;
    promotion.latestValidationId = validationId;
    promotion.latestValidationStatus = validation.overallStatus;
    promotion.status = validation.canSubmitForApproval ? 'Validated' : 'Validation Failed';
    await promotion.save();

    res.json({
      promotion,
      validationReport,
      warning: draft.warning,
      complianceNotes: draft.complianceNotes,
    });
  }
);

router.put(
  '/:campaignId/draft',
  requireAuth,
  requireRole('administrator', 'promotion_creator'),
  async (req, res) => {
    const bodySchema = z.object({
      generatedTitle: z.string().min(3).optional(),
      currentDraftMessage: z.string().min(10),
    });
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid draft content.' });
      return;
    }

    const promotion = await Promotion.findOne({ campaignId: req.params.campaignId });
    if (!promotion) {
      res.status(404).json({ error: 'Promotion not found.' });
      return;
    }
    if (promotion.status === 'Approved' || promotion.status === 'Published') {
      res.status(400).json({ error: 'Approved or Published promotions cannot be edited.' });
      return;
    }

    if (parsed.data.generatedTitle) {
      promotion.generatedTitle = parsed.data.generatedTitle;
    }
    promotion.currentDraftMessage = parsed.data.currentDraftMessage;
    // Editing invalidates prior validation until re-validated!
    promotion.status = 'Draft';
    promotion.latestValidationStatus = 'Not Validated';
    await promotion.save();

    res.json({ promotion });
  }
);

router.post('/:campaignId/validate', requireAuth, async (req: AuthenticatedRequest, res) => {
  const promotion = await Promotion.findOne({ campaignId: req.params.campaignId });
  if (!promotion) {
    res.status(404).json({ error: 'Promotion not found.' });
    return;
  }

  const [branch, offer] = await Promise.all([
    Branch.findOne({ branchId: promotion.branchId }),
    Offer.findOne({ offerId: promotion.offerId }),
  ]);

  if (!branch || !offer) {
    res.status(404).json({ error: 'Source branch or offer record not found for validation.' });
    return;
  }

  const validation = await validatePromotionDraft({
    draftText: promotion.currentDraftMessage,
    campaignId: promotion.campaignId,
    language: promotion.language,
    branch,
    offer,
    isApprovedByManager: promotion.status === 'Approved' || promotion.status === 'Published',
  });

  const validationId = `VAL-${Date.now().toString().slice(-6)}`;
  const validationReport = await ValidationReport.create({
    validationId,
    campaignId: promotion.campaignId,
    offerId: offer.offerId,
    branchId: branch.branchId,
    overallStatus: validation.overallStatus,
    canSubmitForApproval: validation.canSubmitForApproval,
    checks: validation.checks,
    checklist: validation.checklist,
    aiReviewMode: validation.aiReviewMode,
    aiReviewSummary: validation.aiReviewSummary,
    validatedByUserId: req.user!.userId,
    validatedByName: req.user!.name,
    draftSnapshot: promotion.currentDraftMessage,
    validatedAt: new Date(),
  });

  promotion.latestValidationId = validationId;
  promotion.latestValidationStatus = validation.overallStatus;
  if (promotion.status !== 'Approved' && promotion.status !== 'Published') {
    promotion.status = validation.canSubmitForApproval ? 'Validated' : 'Validation Failed';
  }
  await promotion.save();

  res.json({ promotion, validationReport });
});

router.post(
  '/:campaignId/submit',
  requireAuth,
  requireRole('administrator', 'promotion_creator'),
  async (req: AuthenticatedRequest, res) => {
    const promotion = await Promotion.findOne({ campaignId: req.params.campaignId });
    if (!promotion) {
      res.status(404).json({ error: 'Promotion not found.' });
      return;
    }
    if (promotion.status === 'Approved' || promotion.status === 'Published') {
      res.status(400).json({ error: 'Promotion is already approved or published.' });
      return;
    }

    const [branch, offer] = await Promise.all([
      Branch.findOne({ branchId: promotion.branchId }),
      Offer.findOne({ offerId: promotion.offerId }),
    ]);

    if (!branch || !offer) {
      res.status(404).json({ error: 'Source branch or offer record missing.' });
      return;
    }

    // Re-run validation on submit to guarantee edited drafts or newly expired offers cannot slip through!
    const validation = await validatePromotionDraft({
      draftText: promotion.currentDraftMessage,
      campaignId: promotion.campaignId,
      language: promotion.language,
      branch,
      offer,
      isApprovedByManager: false,
    });

    const validationId = `VAL-${Date.now().toString().slice(-6)}`;
    const validationReport = await ValidationReport.create({
      validationId,
      campaignId: promotion.campaignId,
      offerId: offer.offerId,
      branchId: branch.branchId,
      overallStatus: validation.overallStatus,
      canSubmitForApproval: validation.canSubmitForApproval,
      checks: validation.checks,
      checklist: validation.checklist,
      aiReviewMode: validation.aiReviewMode,
      aiReviewSummary: validation.aiReviewSummary,
      validatedByUserId: req.user!.userId,
      validatedByName: req.user!.name,
      draftSnapshot: promotion.currentDraftMessage,
      validatedAt: new Date(),
    });

    promotion.latestValidationId = validationId;
    promotion.latestValidationStatus = validation.overallStatus;

    if (!validation.canSubmitForApproval) {
      promotion.status = 'Validation Failed';
      await promotion.save();
      res.status(400).json({
        error: 'Submission blocked: promotion failed mandatory offer validation checks.',
        promotion,
        validationReport,
      });
      return;
    }

    promotion.status = 'Pending Approval';
    promotion.submittedAt = new Date();
    promotion.rejectionReason = null;
    await promotion.save();

    await ApprovalRecord.create({
      approvalId: `APR-${Date.now().toString().slice(-6)}`,
      campaignId: promotion.campaignId,
      branchId: promotion.branchId,
      action: 'submitted',
      actorUserId: req.user!.userId,
      actorName: req.user!.name,
      actorRole: req.user!.role,
      decision: 'Pending',
      reason: 'Passed mandatory validation checks and submitted for branch manager approval.',
      validationId,
      timestamp: new Date(),
    });

    res.json({ promotion, validationReport });
  }
);

router.post(
  '/:campaignId/approve',
  requireAuth,
  requireRole('branch_manager'),
  async (req: AuthenticatedRequest, res) => {
    const promotion = await Promotion.findOne({ campaignId: req.params.campaignId });
    if (!promotion) {
      res.status(404).json({ error: 'Promotion not found.' });
      return;
    }

    if (!canManagerApproveBranch(req.user!, promotion.branchId)) {
      res.status(403).json({
        error: `Authorization denied: You are not the assigned Branch Manager for ${promotion.branchId}.`,
      });
      return;
    }

    if (promotion.status !== 'Pending Approval') {
      res.status(400).json({
        error: `Only promotions in 'Pending Approval' status can be approved (current: ${promotion.status}).`,
      });
      return;
    }

    const [branch, offer] = await Promise.all([
      Branch.findOne({ branchId: promotion.branchId }),
      Offer.findOne({ offerId: promotion.offerId }),
    ]);

    if (!branch || !offer) {
      res.status(404).json({ error: 'Source branch or offer missing.' });
      return;
    }

    const validation = await validatePromotionDraft({
      draftText: promotion.currentDraftMessage,
      campaignId: promotion.campaignId,
      language: promotion.language,
      branch,
      offer,
      isApprovedByManager: true,
    });

    if (!validation.canSubmitForApproval) {
      promotion.status = 'Validation Failed';
      promotion.latestValidationStatus = 'Failed';
      await promotion.save();
      res.status(400).json({
        error: 'Approval blocked: offer validation failed (e.g., offer expired or terms altered).',
      });
      return;
    }

    const validationId = `VAL-${Date.now().toString().slice(-6)}`;
    await ValidationReport.create({
      validationId,
      campaignId: promotion.campaignId,
      offerId: offer.offerId,
      branchId: branch.branchId,
      overallStatus: validation.overallStatus,
      canSubmitForApproval: validation.canSubmitForApproval,
      checks: validation.checks,
      checklist: validation.checklist,
      aiReviewMode: validation.aiReviewMode,
      aiReviewSummary: validation.aiReviewSummary,
      validatedByUserId: req.user!.userId,
      validatedByName: req.user!.name,
      draftSnapshot: promotion.currentDraftMessage,
      validatedAt: new Date(),
    });

    promotion.status = 'Approved';
    promotion.latestValidationId = validationId;
    promotion.latestValidationStatus = validation.overallStatus;
    promotion.finalApprovedCopy = promotion.currentDraftMessage;
    promotion.approvedByUserId = req.user!.userId;
    promotion.approvedByName = req.user!.name;
    promotion.approvedAt = new Date();
    promotion.rejectionReason = null;
    await promotion.save();

    await ApprovalRecord.create({
      approvalId: `APR-${Date.now().toString().slice(-6)}`,
      campaignId: promotion.campaignId,
      branchId: promotion.branchId,
      action: 'approved',
      actorUserId: req.user!.userId,
      actorName: req.user!.name,
      actorRole: req.user!.role,
      decision: 'Approved',
      reason: (req.body?.note as string) || 'Approved by authorized branch manager.',
      validationId,
      timestamp: new Date(),
    });

    res.json({ promotion });
  }
);

router.post(
  '/:campaignId/reject',
  requireAuth,
  requireRole('branch_manager'),
  async (req: AuthenticatedRequest, res) => {
    const reasonSchema = z.object({
      reason: z.string().min(5, 'Rejection reason must be at least 5 characters.'),
    });
    const parsed = reasonSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Rejection reason is required.' });
      return;
    }

    const promotion = await Promotion.findOne({ campaignId: req.params.campaignId });
    if (!promotion) {
      res.status(404).json({ error: 'Promotion not found.' });
      return;
    }

    if (!canManagerApproveBranch(req.user!, promotion.branchId)) {
      res.status(403).json({
        error: `Authorization denied: You are not the assigned Branch Manager for ${promotion.branchId}.`,
      });
      return;
    }

    if (promotion.status !== 'Pending Approval') {
      res.status(400).json({
        error: `Only promotions in 'Pending Approval' status can be rejected (current: ${promotion.status}).`,
      });
      return;
    }

    promotion.status = 'Rejected';
    promotion.rejectionReason = parsed.data.reason.trim();
    await promotion.save();

    await ApprovalRecord.create({
      approvalId: `APR-${Date.now().toString().slice(-6)}`,
      campaignId: promotion.campaignId,
      branchId: promotion.branchId,
      action: 'rejected',
      actorUserId: req.user!.userId,
      actorName: req.user!.name,
      actorRole: req.user!.role,
      decision: 'Rejected',
      reason: parsed.data.reason.trim(),
      validationId: promotion.latestValidationId,
      timestamp: new Date(),
    });

    res.json({ promotion });
  }
);

router.post(
  '/:campaignId/publish',
  requireAuth,
  requireRole('administrator', 'branch_manager'),
  async (req: AuthenticatedRequest, res) => {
    const promotion = await Promotion.findOne({ campaignId: req.params.campaignId });
    if (!promotion) {
      res.status(404).json({ error: 'Promotion not found.' });
      return;
    }

    if (
      req.user!.role === 'branch_manager' &&
      !canManagerApproveBranch(req.user!, promotion.branchId)
    ) {
      res.status(403).json({
        error: `Authorization denied: You cannot publish promotions for branch ${promotion.branchId}.`,
      });
      return;
    }

    if (promotion.status !== 'Approved') {
      res.status(400).json({
        error: `Publishing blocked: Promotion must be 'Approved' by a branch manager first (current status: '${promotion.status}').`,
      });
      return;
    }

    if (promotion.latestValidationStatus === 'Failed' || !promotion.approvedByUserId) {
      res.status(400).json({
        error: 'Publishing blocked: Mandatory validation pass and branch manager approval are required.',
      });
      return;
    }

    const offer = await Offer.findOne({ offerId: promotion.offerId });
    if (!offer || computeOfferStatus(offer) !== 'Active') {
      res.status(400).json({
        error: 'Publishing blocked: Source offer is no longer active or has expired.',
      });
      return;
    }

    promotion.status = 'Published';
    promotion.publishedAt = new Date();
    if (!promotion.finalApprovedCopy) {
      promotion.finalApprovedCopy = promotion.currentDraftMessage;
    }
    await promotion.save();

    await ApprovalRecord.create({
      approvalId: `APR-${Date.now().toString().slice(-6)}`,
      campaignId: promotion.campaignId,
      branchId: promotion.branchId,
      action: 'published',
      actorUserId: req.user!.userId,
      actorName: req.user!.name,
      actorRole: req.user!.role,
      decision: 'Published',
      reason: 'Approved copy archived in Promotion Library as Published (no external messaging gateway configured).',
      validationId: promotion.latestValidationId,
      timestamp: new Date(),
    });

    res.json({ promotion });
  }
);

export default router;
