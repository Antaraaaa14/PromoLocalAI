import { Router } from 'express';
import { z } from 'zod';
import { Offer, computeOfferStatus } from '../models/Offer.js';
import { AuthenticatedRequest, requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

const offerSchema = z.object({
  offerId: z.string().min(3).max(32).optional(),
  offerName: z.string().min(3),
  productOrCategory: z.string().min(2),
  originalPrice: z.number().positive(),
  discountPercentage: z.number().min(1).max(95),
  promotionalPrice: z.number().nonnegative(),
  startDate: z.string().min(8),
  expirationDate: z.string().min(8),
  applicableExclusions: z.array(z.string()).default([]),
  stockConditions: z.string().min(3),
  termsAndConditions: z.array(z.string()).default([]),
  campaignIdentifier: z.string().min(3),
  eligibleBranchIds: z.array(z.string()).default([]),
  approvalStatus: z.enum(['approved', 'pending', 'rejected']).default('approved'),
  isActive: z.boolean().default(true),
});

router.get('/', requireAuth, async (req, res) => {
  const now = new Date();
  const { activeOnly, branchId } = req.query;
  const offers = await Offer.find({}).sort({ expirationDate: 1 }).lean();

  let enriched = offers.map((o) => ({
    ...o,
    computedStatus: computeOfferStatus(o, now),
  }));

  if (branchId && typeof branchId === 'string') {
    enriched = enriched.filter(
      (o) => o.eligibleBranchIds.length === 0 || o.eligibleBranchIds.includes(branchId)
    );
  }

  if (activeOnly === 'true') {
    enriched = enriched.filter((o) => o.computedStatus === 'Active');
  }

  res.json({ offers: enriched });
});

router.get('/:offerId', requireAuth, async (req, res) => {
  const offer = await Offer.findOne({ offerId: req.params.offerId }).lean();
  if (!offer) {
    res.status(404).json({ error: 'Offer not found.' });
    return;
  }
  res.json({ offer: { ...offer, computedStatus: computeOfferStatus(offer) } });
});

router.post('/', requireAuth, requireRole('administrator'), async (req: AuthenticatedRequest, res) => {
  const parsed = offerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid offer payload.' });
    return;
  }

  const start = new Date(parsed.data.startDate);
  const end = new Date(parsed.data.expirationDate);
  end.setHours(23, 59, 59, 0);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
    res.status(400).json({ error: 'Expiration date must be after start date.' });
    return;
  }

  const expectedPromo = Math.round(
    parsed.data.originalPrice * (1 - parsed.data.discountPercentage / 100)
  );
  if (Math.abs(parsed.data.promotionalPrice - expectedPromo) > 5) {
    res.status(400).json({
      error: `Promotional price ₹${parsed.data.promotionalPrice} does not match ${parsed.data.discountPercentage}% off ₹${parsed.data.originalPrice} (expected ~₹${expectedPromo}).`,
    });
    return;
  }

  const count = await Offer.countDocuments();
  const offerId =
    parsed.data.offerId?.trim().toUpperCase() || `OFF-2026-${String(105 + count)}`;

  const exists = await Offer.findOne({ offerId });
  if (exists) {
    res.status(409).json({ error: `Offer ID ${offerId} already exists.` });
    return;
  }

  const created = await Offer.create({
    ...parsed.data,
    offerId,
    startDate: start,
    expirationDate: end,
    createdBy: req.user!.userId,
    isDemoData: false,
  });

  res.status(201).json({
    offer: { ...created.toObject(), computedStatus: computeOfferStatus(created) },
  });
});

router.put('/:offerId', requireAuth, requireRole('administrator'), async (req, res) => {
  const parsed = offerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid offer payload.' });
    return;
  }

  const offer = await Offer.findOne({ offerId: req.params.offerId });
  if (!offer) {
    res.status(404).json({ error: 'Offer not found.' });
    return;
  }

  const start = new Date(parsed.data.startDate);
  const end = new Date(parsed.data.expirationDate);
  end.setHours(23, 59, 59, 0);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
    res.status(400).json({ error: 'Expiration date must be after start date.' });
    return;
  }

  const expectedPromo = Math.round(
    parsed.data.originalPrice * (1 - parsed.data.discountPercentage / 100)
  );
  if (Math.abs(parsed.data.promotionalPrice - expectedPromo) > 5) {
    res.status(400).json({
      error: `Promotional price ₹${parsed.data.promotionalPrice} does not match ${parsed.data.discountPercentage}% off ₹${parsed.data.originalPrice} (expected ~₹${expectedPromo}).`,
    });
    return;
  }

  offer.offerName = parsed.data.offerName;
  offer.productOrCategory = parsed.data.productOrCategory;
  offer.originalPrice = parsed.data.originalPrice;
  offer.discountPercentage = parsed.data.discountPercentage;
  offer.promotionalPrice = parsed.data.promotionalPrice;
  offer.startDate = start;
  offer.expirationDate = end;
  offer.applicableExclusions = parsed.data.applicableExclusions;
  offer.stockConditions = parsed.data.stockConditions;
  offer.termsAndConditions = parsed.data.termsAndConditions;
  offer.campaignIdentifier = parsed.data.campaignIdentifier;
  offer.eligibleBranchIds = parsed.data.eligibleBranchIds;
  offer.approvalStatus = parsed.data.approvalStatus;
  offer.isActive = parsed.data.isActive;
  await offer.save();

  res.json({
    offer: { ...offer.toObject(), computedStatus: computeOfferStatus(offer) },
  });
});

router.patch(
  '/:offerId/toggle-active',
  requireAuth,
  requireRole('administrator'),
  async (req, res) => {
    const offer = await Offer.findOne({ offerId: req.params.offerId });
    if (!offer) {
      res.status(404).json({ error: 'Offer not found.' });
      return;
    }
    offer.isActive = !offer.isActive;
    await offer.save();
    res.json({
      offer: { ...offer.toObject(), computedStatus: computeOfferStatus(offer) },
    });
  }
);

export default router;
