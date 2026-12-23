const buckets = new Map();

// Prune expired buckets periodically to keep in-memory store bounded
function pruneExpired(now) {
  if (buckets.size < 500) return;
  for (const [key, entry] of buckets.entries()) {
    if (now > entry.resetAt) {
      buckets.delete(key);
    }
  }
}

export function createRateLimiter({ windowMs, maxRequests, message }) {
  return (req, res, next) => {
    const key = `${req.ip || 'unknown'}:${req.baseUrl}`;
    const now = Date.now();
    pruneExpired(now);

    const record = buckets.get(key) || { count: 0, resetAt: now + windowMs };
    if (now > record.resetAt) {
      record.count = 0;
      record.resetAt = now + windowMs;
    }

    record.count += 1;
    buckets.set(key, record);

    const remaining = Math.max(0, maxRequests - record.count);
    res.setHeader('X-RateLimit-Limit', String(maxRequests));
    res.setHeader('X-RateLimit-Remaining', String(remaining));
    res.setHeader('X-RateLimit-Reset', String(Math.ceil(record.resetAt / 1000)));

    if (record.count > maxRequests) {
      if (req.originalUrl?.startsWith('/api/v1')) {
        return res.status(429).json({
          success: false,
          error: {
            code: 'RATE_LIMITED',
            message: message || 'Too many requests. Please try again later.',
          },
        });
      }
      return res.status(429).json({
        error: message || 'Too many requests. Please try again later.',
      });
    }
    return next();
  };
}

export const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 30,
  message: 'Too many authentication attempts. Please wait 15 minutes and try again.',
});

export const uploadLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 40,
  message: 'Too many file uploads. Please wait before uploading again.',
});

export const apiLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 150,
  message: 'Rate limit exceeded. Please slow down your requests.',
});

export function securityHeaders(_req, res, next) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-XSS-Protection', '0');
  next();
}
