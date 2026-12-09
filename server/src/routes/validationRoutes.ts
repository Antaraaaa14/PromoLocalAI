import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { ValidationReport } from '../models/ValidationReport.js';

const router = Router();

router.get('/', requireAuth, async (req, res) => {
  const { status, branchId, campaignId } = req.query;
  const query: Record<string, unknown> = {};
  if (status && typeof status === 'string') query.overallStatus = status;
  if (branchId && typeof branchId === 'string') query.branchId = branchId;
  if (campaignId && typeof campaignId === 'string') query.campaignId = campaignId;

  const reports = await ValidationReport.find(query).sort({ validatedAt: -1 }).lean();
  res.json({ reports });
});

router.get('/:validationId', requireAuth, async (req, res) => {
  const report = await ValidationReport.findOne({ validationId: req.params.validationId }).lean();
  if (!report) {
    res.status(404).json({ error: 'Validation report not found.' });
    return;
  }
  res.json({ report });
});

export default router;
