import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { PromptVersion } from '../models/PromptVersion.js';
import { getAiStatus } from '../config/env.js';
import { OFFER_PRESERVATION_RULES } from '../services/promptService.js';

const router = Router();

router.get('/prompts', requireAuth, async (_req, res) => {
  const prompts = await PromptVersion.find({}).sort({ createdAt: -1 }).lean();
  res.json({
    prompts,
    preservationRules: OFFER_PRESERVATION_RULES,
    aiStatus: getAiStatus(),
  });
});

router.post('/prompts', requireAuth, requireRole('administrator'), async (req, res) => {
  const schema = z.object({
    version: z.string().min(3),
    title: z.string().min(3),
    description: z.string().min(5),
    systemPrompt: z.string().min(20),
    userPromptTemplate: z.string().min(20),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid prompt version.' });
    return;
  }

  const exists = await PromptVersion.findOne({ version: parsed.data.version });
  if (exists) {
    res.status(409).json({ error: `Prompt version ${parsed.data.version} already exists.` });
    return;
  }

  await PromptVersion.updateMany({}, { $set: { isActive: false } });
  const created = await PromptVersion.create({
    ...parsed.data,
    preservationRules: OFFER_PRESERVATION_RULES,
    outputSchemaSummary:
      'JSON { promotionTitle, promotionalMessage, preservedFacts, complianceNotes }',
    isActive: true,
  });

  res.status(201).json({ prompt: created });
});

export default router;
