import { Router } from 'express';
import { checkDbConnection } from '../config/db.js';

const router = Router();

router.get('/health', async (_req, res) => {
  const dbStatus = await checkDbConnection();
  res.json({
    service: 'vayalvetri-backend',
    status: 'ok',
    timestamp: new Date().toISOString(),
    database: dbStatus.connected ? 'connected' : 'disconnected',
  });
});

export default router;
