import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

export const env = {
  port: Number(process.env.PORT || 5001),
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/promolocal_ai',
  jwtSecret: process.env.JWT_SECRET || 'promolocal-ai-dev-secret-change-in-production',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  aiProvider: (process.env.AI_PROVIDER || 'gemini').toLowerCase() as 'gemini' | 'openai',
  geminiApiKey: (process.env.GEMINI_API_KEY || '').trim(),
  geminiModel: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
  openaiApiKey: (process.env.OPENAI_API_KEY || '').trim(),
  openaiModel: process.env.OPENAI_MODEL || 'gpt-4o-mini',
};

export function getAiStatus() {
  if (env.aiProvider === 'openai' && env.openaiApiKey) {
    return { configured: true, provider: 'openai' as const, model: env.openaiModel, mode: 'live_ai' as const };
  }
  if (env.aiProvider === 'gemini' && env.geminiApiKey) {
    return { configured: true, provider: 'gemini' as const, model: env.geminiModel, mode: 'live_ai' as const };
  }
  if (env.geminiApiKey) {
    return { configured: true, provider: 'gemini' as const, model: env.geminiModel, mode: 'live_ai' as const };
  }
  if (env.openaiApiKey) {
    return { configured: true, provider: 'openai' as const, model: env.openaiModel, mode: 'live_ai' as const };
  }
  return {
    configured: false,
    provider: 'demonstration' as const,
    model: 'deterministic-template-engine-v1',
    mode: 'demonstration' as const,
  };
}
