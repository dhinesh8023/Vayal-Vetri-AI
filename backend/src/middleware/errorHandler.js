import { AppError, sendError } from '../utils/apiResponse.js';
import { recordSystemEvent } from '../services/auditLogger.js';

export function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

export function notFoundHandler(req, res) {
  if (req.originalUrl.startsWith('/api/v1')) {
    return sendError(res, {
      status: 404,
      code: 'NOT_FOUND',
      message: `API endpoint ${req.method} ${req.originalUrl} not found.`,
    });
  }
  return res.status(404).json({ error: 'API endpoint not found.' });
}

export function globalErrorHandler(err, req, res, _next) {
  const isProd = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);
  const isV1 = req.originalUrl?.startsWith('/api/v1');

  let status = err.statusCode || 500;
  let code = err.code || 'INTERNAL_ERROR';
  let message = err.message || 'Internal server error.';
  let details = err.details;

  if (err.message?.includes('CORS')) {
    status = 403;
    code = 'CORS_FORBIDDEN';
  } else if (err.name === 'MulterError') {
    status = 400;
    code = 'UPLOAD_ERROR';
    message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Uploaded file exceeds the 5 MB size limit.'
        : err.message;
  } else if (err.code === '23505') {
    status = 409;
    code = 'CONFLICT';
    message = 'A conflicting record already exists.';
  } else if (err.code === '23503') {
    status = 400;
    code = 'INVALID_REFERENCE';
    message = 'Referenced resource does not exist.';
  } else if (err.code === '22P02') {
    status = 400;
    code = 'INVALID_IDENTIFIER';
    message = 'Invalid identifier or value format.';
  }

  if (status >= 500) {
    console.error('[Error]', err.message);
    if (typeof recordSystemEvent === 'function') {
      Promise.resolve(
        recordSystemEvent({
          level: 'error',
          category: 'http_500',
          message: err.message,
          details: { path: req.originalUrl, method: req.method, code },
        })
      ).catch(() => {});
    }
    if (isProd && !(err instanceof AppError)) {
      message = 'Internal server error.';
      details = undefined;
    }
  }

  if (isV1) {
    return sendError(res, { status, code, message, details });
  }
  return res.status(status).json({ error: message });
}
