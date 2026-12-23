import { AppError } from '../utils/apiResponse.js';

export const validators = {
  isNonEmptyString: (val) => typeof val === 'string' && val.trim().length > 0,
  isPositiveNumber: (val) => {
    const n = Number(val);
    return Number.isFinite(n) && n > 0;
  },
  isNonNegativeNumber: (val) => {
    const n = Number(val);
    return Number.isFinite(n) && n >= 0;
  },
  isPositiveInt: (val) => {
    const n = Number(val);
    return Number.isInteger(n) && n > 0;
  },
  isMobile: (val) => /^[0-9]{10,15}$/.test(String(val || '').trim()),
  isEmail: (val) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(val || '').trim()),
  isOneOf: (allowed) => (val) => allowed.includes(val),
};

/**
 * Builds validation middleware checking request body, query, or params against field rules.
 * Each rule entry: { field, required?, check?, message?, target? ('body'|'query'|'params') }
 */
export function validateRequest(rules) {
  return (req, _res, next) => {
    const errors = [];

    for (const rule of rules) {
      const targetObj = req[rule.target || 'body'] || {};
      const val = targetObj[rule.field];
      const missing = val === undefined || val === null || String(val).trim() === '';

      if (rule.required && missing) {
        errors.push({
          field: rule.field,
          message: rule.message || `${rule.field} is required.`,
        });
        continue;
      }

      if (!missing && rule.check && !rule.check(val, req)) {
        errors.push({
          field: rule.field,
          message: rule.message || `${rule.field} is invalid.`,
        });
      }
    }

    if (errors.length > 0) {
      return next(
        new AppError(errors[0].message, 400, 'VALIDATION_ERROR', errors)
      );
    }
    return next();
  };
}
