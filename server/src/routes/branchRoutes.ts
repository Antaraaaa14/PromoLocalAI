import { Router } from 'express';
import { z } from 'zod';
import { Branch } from '../models/Branch.js';
import { Promotion } from '../models/Promotion.js';
import { User } from '../models/User.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

const branchSchema = z.object({
  branchId: z.string().min(3).max(32).optional(),
  name: z.string().min(3),
  city: z.string().min(2),
  address: z.string().min(5),
  availableLanguages: z.array(z.enum(['English', 'Hindi', 'Marathi'])).min(1),
  managerUserId: z.string().min(2),
  storeTimings: z.string().min(3),
  branchSpecificDetails: z.string().min(3),
  restrictions: z.array(z.string()).default([]),
  isActive: z.boolean().default(true),
});

router.get('/', requireAuth, async (_req, res) => {
  const [branches, promoCounts] = await Promise.all([
    Branch.find({}).sort({ branchId: 1 }).lean(),
    Promotion.aggregate([{ $group: { _id: '$branchId', count: { $sum: 1 } } }]),
  ]);

  const countMap = new Map<string, number>();
  for (const row of promoCounts) {
    countMap.set(row._id as string, row.count as number);
  }

  res.json({
    branches: branches.map((b) => ({
      ...b,
      promotionCount: countMap.get(b.branchId) || 0,
    })),
  });
});

router.get('/meta/managers', requireAuth, async (_req, res) => {
  const managers = await User.find({ role: 'branch_manager', isActive: true })
    .select('userId name email title assignedBranchIds -_id')
    .lean();
  res.json({ managers });
});

router.get('/:branchId', requireAuth, async (req, res) => {
  const branch = await Branch.findOne({ branchId: req.params.branchId }).lean();
  if (!branch) {
    res.status(404).json({ error: 'Branch not found.' });
    return;
  }
  const promotions = await Promotion.find({ branchId: branch.branchId })
    .sort({ updatedAt: -1 })
    .lean();
  res.json({ branch, promotions });
});

router.post('/', requireAuth, requireRole('administrator'), async (req, res) => {
  const parsed = branchSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid branch payload.' });
    return;
  }

  const manager = await User.findOne({
    userId: parsed.data.managerUserId,
    role: 'branch_manager',
    isActive: true,
  });
  if (!manager) {
    res.status(400).json({ error: 'Assigned branch manager user not found.' });
    return;
  }

  const cityPrefix = parsed.data.city.slice(0, 3).toUpperCase().replace(/[^A-Z]/g, 'X');
  const existingCount = await Branch.countDocuments();
  const branchId =
    parsed.data.branchId?.trim().toUpperCase() ||
    `BR-${cityPrefix}-${String(existingCount + 1).padStart(2, '0')}`;

  const duplicate = await Branch.findOne({ branchId });
  if (duplicate) {
    res.status(409).json({ error: `Branch ID ${branchId} already exists.` });
    return;
  }

  const created = await Branch.create({
    ...parsed.data,
    branchId,
    managerName: manager.name,
    managerEmail: manager.email,
    isDemoData: false,
  });

  if (!manager.assignedBranchIds.includes(branchId)) {
    manager.assignedBranchIds.push(branchId);
    await manager.save();
  }

  res.status(201).json({ branch: created });
});

router.put('/:branchId', requireAuth, requireRole('administrator'), async (req, res) => {
  const parsed = branchSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid branch payload.' });
    return;
  }

  const branch = await Branch.findOne({ branchId: req.params.branchId });
  if (!branch) {
    res.status(404).json({ error: 'Branch not found.' });
    return;
  }

  const manager = await User.findOne({
    userId: parsed.data.managerUserId,
    role: 'branch_manager',
    isActive: true,
  });
  if (!manager) {
    res.status(400).json({ error: 'Assigned branch manager user not found.' });
    return;
  }

  // Update branch assignment if manager changed
  if (branch.managerUserId !== manager.userId) {
    await User.updateOne(
      { userId: branch.managerUserId },
      { $pull: { assignedBranchIds: branch.branchId } }
    );
    if (!manager.assignedBranchIds.includes(branch.branchId)) {
      manager.assignedBranchIds.push(branch.branchId);
      await manager.save();
    }
  }

  branch.name = parsed.data.name;
  branch.city = parsed.data.city;
  branch.address = parsed.data.address;
  branch.availableLanguages = parsed.data.availableLanguages;
  branch.managerUserId = manager.userId;
  branch.managerName = manager.name;
  branch.managerEmail = manager.email;
  branch.storeTimings = parsed.data.storeTimings;
  branch.branchSpecificDetails = parsed.data.branchSpecificDetails;
  branch.restrictions = parsed.data.restrictions;
  branch.isActive = parsed.data.isActive;
  await branch.save();

  res.json({ branch });
});

export default router;
