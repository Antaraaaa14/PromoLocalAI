import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { User } from '../models/User.js';
import { AuthenticatedRequest, requireAuth, signToken } from '../middleware/auth.js';

const router = Router();

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

router.post('/login', async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please provide a valid email and password.' });
    return;
  }

  const email = parsed.data.email.toLowerCase().trim();
  const user = await User.findOne({ email, isActive: true });
  if (!user) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  const valid = await bcrypt.compare(parsed.data.password, user.passwordHash);
  if (!valid) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  const authUser = {
    userId: user.userId,
    name: user.name,
    email: user.email,
    role: user.role,
    title: user.title,
    assignedBranchIds: user.assignedBranchIds || [],
  };

  const token = signToken(authUser);
  res.json({ token, user: authUser });
});

router.get('/me', requireAuth, (req: AuthenticatedRequest, res) => {
  res.json({ user: req.user });
});

router.get('/demo-users', async (_req, res) => {
  const users = await User.find({ isActive: true })
    .select('userId name email role title assignedBranchIds -_id')
    .sort({ role: 1, name: 1 })
    .lean();
  res.json({ users });
});

export default router;
