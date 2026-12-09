import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { Promotion } from '../models/Promotion.js';
import { Offer, computeOfferStatus } from '../models/Offer.js';
import { getAiStatus } from '../config/env.js';

const router = Router();

router.get('/summary', requireAuth, async (_req, res) => {
  const now = new Date();
  const sevenDaysFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  const [promotions, offers] = await Promise.all([
    Promotion.find({}).sort({ updatedAt: -1 }).lean(),
    Offer.find({}).sort({ expirationDate: 1 }).lean(),
  ]);

  const totalPromotions = promotions.length;
  const pendingApprovalList = promotions.filter((p) => p.status === 'Pending Approval');
  const approvedPromotions = promotions.filter(
    (p) => p.status === 'Approved' || p.status === 'Published'
  ).length;

  const enrichedOffers = offers.map((o) => ({
    ...o,
    computedStatus: computeOfferStatus(o, now),
  }));

  const expiringOffersList = enrichedOffers.filter(
    (o) =>
      o.computedStatus === 'Active' &&
      new Date(o.expirationDate).getTime() <= sevenDaysFromNow.getTime()
  );

  const recentPromotions = promotions.slice(0, 8).map((p) => ({
    campaignId: p.campaignId,
    promotionName: p.promotionName,
    branchId: p.branchId,
    branchName: p.branchSnapshot?.name || p.branchId,
    language: p.language,
    marketingChannel: p.marketingChannel,
    status: p.status,
    latestValidationStatus: p.latestValidationStatus,
    updatedAt: p.updatedAt,
  }));

  res.json({
    metrics: {
      totalPromotions,
      pendingApprovals: pendingApprovalList.length,
      approvedPromotions,
      offersExpiringSoon: expiringOffersList.length,
    },
    recentPromotions,
    pendingApprovals: pendingApprovalList.slice(0, 5),
    expiringOffers: expiringOffersList.slice(0, 5),
    aiStatus: getAiStatus(),
  });
});

export default router;
