import jwt from 'jsonwebtoken';

export function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('JWT_SECRET environment variable is required in production');
    }
    return 'dev-only-jwt-secret-change-in-env';
  }
  return secret;
}

export function extractBearerToken(req) {
  const authHeader = req.headers.authorization;
  return authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
}

export function authenticateToken(req, res, next) {
  const token = extractBearerToken(req);

  if (!token) {
    if (req.originalUrl?.startsWith('/api/v1')) {
      return res.status(401).json({
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'Authentication required. Please log in.' },
      });
    }
    return res.status(401).json({ error: 'Authentication required. Please log in.' });
  }

  try {
    const decoded = jwt.verify(token, getJwtSecret());
    req.user = decoded;
    return next();
  } catch {
    if (req.originalUrl?.startsWith('/api/v1')) {
      return res.status(403).json({
        success: false,
        error: { code: 'INVALID_TOKEN', message: 'Invalid or expired session token.' },
      });
    }
    return res.status(403).json({ error: 'Invalid or expired session token.' });
  }
}

export function optionalAuthenticate(req, _res, next) {
  const token = extractBearerToken(req);
  if (token) {
    try {
      req.user = jwt.verify(token, getJwtSecret());
    } catch {
      req.user = null;
    }
  }
  return next();
}

export function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      if (req.originalUrl?.startsWith('/api/v1')) {
        return res.status(403).json({
          success: false,
          error: { code: 'FORBIDDEN', message: 'Access denied for your account role.' },
        });
      }
      return res.status(403).json({ error: 'Access denied for your account role.' });
    }
    return next();
  };
}
