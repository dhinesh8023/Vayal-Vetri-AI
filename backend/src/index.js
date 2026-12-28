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
import v1Router from './routes/v1/index.js';
import { securityHeaders, apiLimiter, authLimiter } from './middleware/rateLimit.js';
import { notFoundHandler, globalErrorHandler } from './middleware/errorHandler.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const isProd = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);

const defaultDevOrigins = [
  'http://localhost:5173',
  'http://localhost:5174',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:5174',
  'http://localhost:3000',
  'http://localhost:8081',
  'http://localhost:19006',
];

const configuredOrigins = (process.env.CORS_ORIGINS || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

const allowedOrigins = new Set([
  'https://vayal-vetri-ai.vercel.app',
  ...defaultDevOrigins,
  ...configuredOrigins,
]);

// Restrict Vercel preview origins strictly to this project's Vercel preview URL patterns
const projectVercelPreviewRegex =
  /^https:\/\/vayal-vetri(-ai)?-[a-z0-9-]+(-dhinesh8023s-projects)?\.vercel\.app$/;

app.use(
  cors({
    origin(origin, callback) {
      // Allow native mobile clients (React Native/Expo) and server-to-server requests with no browser Origin
      if (
        !origin ||
        allowedOrigins.has(origin) ||
        projectVercelPreviewRegex.test(origin) ||
        origin.startsWith('exp://')
      ) {
        return callback(null, true);
      }
      return callback(new Error(`Origin ${origin} not allowed by CORS`));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'X-Client-Platform',
      'X-App-Version',
    ],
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
    console.log(
      `[${new Date().toISOString()}] ${req.method} ${req.originalUrl} ${res.statusCode} ${duration}ms`
    );
  });
  next();
});

// Versioned REST API (/api/v1) for Web and Mobile clients
app.use('/api/v1', v1Router);

// Preserved Phase 1 API routes (/api/*) for full backward compatibility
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
    version: '2.0.0',
    apiVersions: ['v1'],
    docs: '/api/v1/docs',
    environment: isProd ? 'production' : 'development',
  });
});

app.use(notFoundHandler);
app.use(globalErrorHandler);

if (
  !process.env.VERCEL &&
  !process.env.VITEST &&
  !process.env.NODE_TEST_CONTEXT &&
  process.env.NODE_ENV !== 'test'
) {
  app.listen(PORT, () => {
    console.log(
      `VayalVetri AI backend running on port ${PORT} (${isProd ? 'production' : 'development'})`
    );
  });
}

export default app;
