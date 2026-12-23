/**
 * Operational application error with HTTP status and machine-readable code.
 */
export class AppError extends Error {
  constructor(message, statusCode = 500, code = 'INTERNAL_ERROR', details = undefined) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.isOperational = true;
  }
}

/**
 * Standardized v1 success response envelope.
 */
export function sendSuccess(res, { data = null, message, meta, status = 200 } = {}) {
  const payload = {
    success: true,
    data,
  };
  if (message) payload.message = message;
  if (meta) payload.meta = meta;
  return res.status(status).json(payload);
}

/**
 * Standardized v1 error response envelope.
 */
export function sendError(
  res,
  { status = 500, code = 'INTERNAL_ERROR', message = 'Internal server error.', details } = {}
) {
  const payload = {
    success: false,
    error: {
      code,
      message,
      ...(details ? { details } : {}),
    },
  };
  return res.status(status).json(payload);
}
