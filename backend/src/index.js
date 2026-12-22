import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import healthRouter from './routes/health.js';
import authRouter from './routes/auth.js';
import farmerRouter from './routes/farmer.js';
import mandiRouter from './routes/mandi.js';
import forecastRouter from './routes/forecast.js';
import netReturnRouter from './routes/netReturn.js';
import assistantRouter from './routes/assistant.js';
import marketplaceRouter from './routes/marketplace.js';
import adminRouter from './routes/admin.js';
import { securityHeaders, apiLimiter, authLimiter } from './middleware/rateLimit.js';
import { recordSystemEvent } from './services/auditLogger.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const isProd = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);

const allowedOrigins = (process.env.CORS_ORIGINS || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (
        !origin ||
        allowedOrigins.includes(origin) ||
        origin.endsWith('.vercel.app')
      ) {
        return callback(null, true);
      }
      return callback(new Error(`Origin ${origin} not allowed by CORS`));
    },
    credentials: true,
  })
);

app.use(securityHeaders);
app.use(express.json({ limit: '1mb' }));
app.use('/api', apiLimiter);

// Request logging
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl} ${res.statusCode} ${duration}ms`);
  });
  next();
});

app.use('/api', healthRouter);
app.use('/api/auth', authLimiter, authRouter);
app.use('/api/farmer', farmerRouter);
app.use('/api/mandi', mandiRouter);
app.use('/api/forecast', forecastRouter);
app.use('/api/net-return', netReturnRouter);
app.use('/api/assistant', assistantRouter);
app.use('/api/marketplace', marketplaceRouter);
app.use('/api/admin', adminRouter);

app.get('/', (_req, res) => {
  res.json({
    name: 'VayalVetri AI API',
    tagline: 'Grow Smart. Sell Smart. Earn Better.',
    version: '1.0.0',
    environment: isProd ? 'production' : 'development',
  });
});

// 404 handler
app.use((_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

// Global error handler
app.use((err, req, res, _next) => {
  console.error('[Error]', err.message);
  const status = err.message?.includes('CORS') ? 403 : 500;
  if (status === 500) {
    recordSystemEvent({
      level: 'error',
      category: 'http_500',
      message: err.message,
      details: { path: req.originalUrl, method: req.method },
    });
  }
  res.status(status).json({
    error: isProd && status === 500 ? 'Internal server error.' : err.message,
  });
});

if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`VayalVetri AI backend running on port ${PORT} (${isProd ? 'production' : 'development'})`);
  });
}

export default app;
