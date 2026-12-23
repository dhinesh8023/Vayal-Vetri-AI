import { Router } from 'express';
import { authenticateToken, optionalAuthenticate } from '../../middleware/auth.js';
import { uploadLimiter } from '../../middleware/rateLimit.js';
import { uploadSingleMiddleware } from '../../middleware/upload.js';
import { validateRequest, validators } from '../../middleware/validate.js';
import { asyncHandler } from '../../middleware/errorHandler.js';
import { smartFarmingController } from '../../controllers/smartFarmingController.js';

const router = Router();

router.post(
  '/disease-detect',
  uploadLimiter,
  optionalAuthenticate,
  uploadSingleMiddleware,
  asyncHandler(smartFarmingController.diseaseDetect)
);
router.get(
  '/disease-reports',
  authenticateToken,
  asyncHandler(smartFarmingController.listDiseaseReports)
);

router.post(
  '/crop-recommend',
  optionalAuthenticate,
  validateRequest([
    {
      field: 'soil_ph',
      required: false,
      check: (v) => Number(v) >= 3 && Number(v) <= 10.5,
      message: 'soil_ph must be between 3.0 and 10.5.',
    },
  ]),
  asyncHandler(smartFarmingController.cropRecommend)
);

router.post(
  '/soil-analyze',
  optionalAuthenticate,
  validateRequest([
    { field: 'ph', required: true, check: (v) => Number(v) >= 3 && Number(v) <= 10.5 },
    { field: 'nitrogen', required: true, check: validators.isNonNegativeNumber },
    { field: 'phosphorus', required: true, check: validators.isNonNegativeNumber },
    { field: 'potassium', required: true, check: validators.isNonNegativeNumber },
  ]),
  asyncHandler(smartFarmingController.soilAnalyze)
);
router.get(
  '/soil-reports',
  authenticateToken,
  asyncHandler(smartFarmingController.listSoilReports)
);

router.post(
  '/fertilizer-recommend',
  validateRequest([
    { field: 'area_acres', required: false, check: validators.isPositiveNumber },
  ]),
  asyncHandler(smartFarmingController.fertilizerRecommend)
);

router.post(
  '/irrigation-recommend',
  asyncHandler(smartFarmingController.irrigationRecommend)
);

router.post(
  '/pest-identify',
  validateRequest([{ field: 'symptoms', required: true }]),
  asyncHandler(smartFarmingController.pestIdentify)
);

router.get('/crop-calendar', asyncHandler(smartFarmingController.cropCalendar));

router.post(
  '/yield-predict',
  validateRequest([
    { field: 'area_acres', required: false, check: validators.isPositiveNumber },
  ]),
  asyncHandler(smartFarmingController.yieldPredict)
);

export default router;
