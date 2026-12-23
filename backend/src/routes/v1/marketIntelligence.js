import { Router } from 'express';
import { authenticateToken, authorizeRoles } from '../../middleware/auth.js';
import { validateRequest, validators } from '../../middleware/validate.js';
import { asyncHandler } from '../../middleware/errorHandler.js';
import { marketIntelligenceController } from '../../controllers/marketIntelligenceController.js';

const router = Router();

router.get('/demand', asyncHandler(marketIntelligenceController.getDemand));

router.post(
  '/transport-estimate',
  validateRequest([
    { field: 'distanceKm', required: true, check: validators.isNonNegativeNumber },
    { field: 'quantityKg', required: true, check: validators.isPositiveNumber },
  ]),
  marketIntelligenceController.estimateTransport
);

router.post(
  '/alerts/evaluate',
  authenticateToken,
  authorizeRoles('farmer', 'admin'),
  asyncHandler(marketIntelligenceController.evaluateAlerts)
);

router.get(
  '/insights',
  authenticateToken,
  authorizeRoles('farmer', 'admin'),
  asyncHandler(marketIntelligenceController.getFarmerInsights)
);

export default router;
