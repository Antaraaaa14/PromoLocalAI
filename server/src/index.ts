import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env, getAiStatus } from './config/env.js';
import { connectDatabase } from './config/db.js';
import { seedDatabaseIfEmpty } from './seed/seedData.js';
import authRoutes from './routes/authRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import branchRoutes from './routes/branchRoutes.js';
import offerRoutes from './routes/offerRoutes.js';
import promotionRoutes from './routes/promotionRoutes.js';
import validationRoutes from './routes/validationRoutes.js';
import settingsRoutes from './routes/settingsRoutes.js';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: [env.clientOrigin, 'http://localhost:5173', 'http://127.0.0.1:5173'],
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'PromoLocal AI API',
      aiStatus: getAiStatus(),
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/dashboard', dashboardRoutes);
  app.use('/api/branches', branchRoutes);
  app.use('/api/offers', offerRoutes);
  app.use('/api/promotions', promotionRoutes);
  app.use('/api/validations', validationRoutes);
  app.use('/api/settings', settingsRoutes);

  app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error('[API Error]', err);
    res.status(500).json({ error: err.message || 'Internal server error.' });
  });

  return app;
}

const isDirectExecution = process.argv[1] && process.argv[1].endsWith('index.ts') || process.argv[1]?.endsWith('index.js');
if (isDirectExecution) {
  connectDatabase()
    .then(async () => {
      await seedDatabaseIfEmpty(false);
      const app = createApp();
      app.listen(env.port, () => {
        console.log(`[API] PromoLocal AI server running on http://localhost:${env.port}`);
      });
    })
    .catch((err) => {
      console.error('[Startup Failed]', err);
      process.exit(1);
    });
}
