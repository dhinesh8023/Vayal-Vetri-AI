import { Router } from 'express';
import {
  authenticateToken,
  authorizeRoles,
  optionalAuthenticate,
} from '../../middleware/auth.js';
import { authLimiter, uploadLimiter } from '../../middleware/rateLimit.js';
import { uploadSingleMiddleware } from '../../middleware/upload.js';
import { validateRequest, validators } from '../../middleware/validate.js';
import { asyncHandler } from '../../middleware/errorHandler.js';
import { authV1Controller } from '../../controllers/authV1Controller.js';
import { profileController } from '../../controllers/profileController.js';
import { farmController } from '../../controllers/farmController.js';
import { cropController } from '../../controllers/cropController.js';
import { marketplaceV1Controller } from '../../controllers/marketplaceV1Controller.js';
import { notificationController } from '../../controllers/notificationController.js';
import { uploadController } from '../../controllers/uploadController.js';
import { intelligenceV1Controller } from '../../controllers/intelligenceV1Controller.js';
import smartFarmingRouter from './smartFarming.js';
import marketIntelligenceRouter from './marketIntelligence.js';
import ordersRouter from './orders.js';
import farmerServicesRouter from './farmerServices.js';
import assistantRouter from '../assistant.js';
import { ensurePhase2Middleware } from '../../db/ensureMigrations.js';
import { sendSuccess } from '../../utils/apiResponse.js';

const router = Router();
router.use(ensurePhase2Middleware);
router.use('/smart-farming', smartFarmingRouter);
router.use('/market-intelligence', marketIntelligenceRouter);
router.use('/orders', ordersRouter);
router.use('/farmer-services', farmerServicesRouter);
router.use('/assistant', assistantRouter);

// 1. Health & Versioned Docs
router.get('/health', asyncHandler(intelligenceV1Controller.health));
router.get('/docs', (_req, res) => {
  return sendSuccess(res, {
    data: {
      name: 'VayalVetri AI REST API',
      version: 'v1',
      clients: ['web-react', 'mobile-react-native-expo'],
      endpoints: [
        'GET /api/v1/health',
        'POST /api/v1/auth/register',
        'POST /api/v1/auth/login',
        'POST /api/v1/auth/refresh',
        'POST /api/v1/auth/logout',
        'GET /api/v1/auth/me',
        'GET /api/v1/profiles/me',
        'PUT /api/v1/profiles/farmer',
        'PUT /api/v1/profiles/buyer',
        'GET|POST /api/v1/farms',
        'GET|PUT|DELETE /api/v1/farms/:id',
        'GET|POST /api/v1/farms/:id/crops',
        'PATCH|DELETE /api/v1/farms/crops/:cropCycleId',
        'GET|POST /api/v1/crops',
        'GET|PUT /api/v1/crops/:id',
        'GET /api/v1/markets',
        'GET /api/v1/forecast',
        'POST /api/v1/net-return/calculate',
        'GET|POST /api/v1/marketplace/listings',
        'GET|PUT|DELETE /api/v1/marketplace/listings/:id',
        'POST /api/v1/marketplace/listings/:id/enquiries',
        'GET /api/v1/marketplace/enquiries',
        'PATCH /api/v1/marketplace/enquiries/:id/status',
        'GET|POST /api/v1/notifications',
        'PATCH /api/v1/notifications/read-all',
        'PATCH|DELETE /api/v1/notifications/:id',
        'POST /api/v1/uploads',
        'GET /api/v1/uploads/:id',
      ],
    },
  });
});

// 2. Authentication v1 (JWT + Refresh Token Rotation)
router.post(
  '/auth/register',
  authLimiter,
  validateRequest([
    { field: 'role', required: true },
    {
      field: 'mobileNumber',
      required: true,
      check: validators.isMobile,
      message: 'Please provide a valid 10-15 digit mobile number.',
    },
    {
      field: 'password',
      required: true,
      check: (v) => String(v).length >= 6,
      message: 'Password must be at least 6 characters long.',
    },
    {
      field: 'email',
      required: false,
      check: validators.isEmail,
      message: 'Invalid email address format.',
    },
  ]),
  asyncHandler(authV1Controller.register)
);

router.post(
  '/auth/login',
  authLimiter,
  validateRequest([
    { field: 'identifier', required: true, message: 'Mobile number or email is required.' },
    { field: 'password', required: true, message: 'Password is required.' },
  ]),
  asyncHandler(authV1Controller.login)
);

router.post(
  '/auth/refresh',
  authLimiter,
  validateRequest([{ field: 'refreshToken', required: true }]),
  asyncHandler(authV1Controller.refresh)
);

router.post('/auth/logout', asyncHandler(authV1Controller.logout));
router.get('/auth/me', authenticateToken, asyncHandler(authV1Controller.me));

// 3. Farmer & Buyer Profiles
router.get('/profiles/me', authenticateToken, asyncHandler(profileController.getMe));
router.put(
  '/profiles/farmer',
  authenticateToken,
  authorizeRoles('farmer', 'admin'),
  validateRequest([
    {
      field: 'preferredLanguage',
      required: false,
      check: validators.isOneOf(['en', 'ta']),
      message: 'preferredLanguage must be en or ta.',
    },
    {
      field: 'farmingExperienceYears',
      required: false,
      check: validators.isNonNegativeNumber,
    },
  ]),
  asyncHandler(profileController.updateFarmer)
);
router.put(
  '/profiles/buyer',
  authenticateToken,
  authorizeRoles('buyer', 'admin'),
  validateRequest([
    {
      field: 'preferredLanguage',
      required: false,
      check: validators.isOneOf(['en', 'ta']),
    },
  ]),
  asyncHandler(profileController.updateBuyer)
);

// 4. Farms & Cultivation Cycles (Farmer-owned)
router.get(
  '/farms',
  authenticateToken,
  authorizeRoles('farmer', 'admin'),
  asyncHandler(farmController.listFarms)
);
router.post(
  '/farms',
  authenticateToken,
  authorizeRoles('farmer', 'admin'),
  validateRequest([
    { field: 'farmName', required: true },
    { field: 'areaAcres', required: true, check: validators.isPositiveNumber },
    { field: 'village', required: true },
    { field: 'district', required: true },
  ]),
  asyncHandler(farmController.createFarm)
);
router.get(
  '/farms/:id',
  authenticateToken,
  authorizeRoles('farmer', 'admin'),
  validateRequest([{ target: 'params', field: 'id', required: true, check: validators.isPositiveInt }]),
  asyncHandler(farmController.getFarm)
);
router.put(
  '/farms/:id',
  authenticateToken,
  authorizeRoles('farmer', 'admin'),
  validateRequest([
    { target: 'params', field: 'id', required: true, check: validators.isPositiveInt },
    { field: 'areaAcres', required: false, check: validators.isPositiveNumber },
  ]),
  asyncHandler(farmController.updateFarm)
);
router.delete(
  '/farms/:id',
  authenticateToken,
  authorizeRoles('farmer', 'admin'),
  validateRequest([{ target: 'params', field: 'id', required: true, check: validators.isPositiveInt }]),
  asyncHandler(farmController.deleteFarm)
);

router.get(
  '/farms/:id/crops',
  authenticateToken,
  authorizeRoles('farmer', 'admin'),
  validateRequest([{ target: 'params', field: 'id', required: true, check: validators.isPositiveInt }]),
  asyncHandler(farmController.listFarmCrops)
);
router.post(
  '/farms/:id/crops',
  authenticateToken,
  authorizeRoles('farmer', 'admin'),
  validateRequest([
    { target: 'params', field: 'id', required: true, check: validators.isPositiveInt },
    { field: 'cropId', required: true, check: validators.isPositiveInt },
    { field: 'areaAcres', required: false, check: validators.isPositiveNumber },
  ]),
  asyncHandler(farmController.addFarmCrop)
);
router.patch(
  '/farms/crops/:cropCycleId',
  authenticateToken,
  authorizeRoles('farmer', 'admin'),
  validateRequest([
    { target: 'params', field: 'cropCycleId', required: true, check: validators.isPositiveInt },
    {
      field: 'status',
      required: false,
      check: validators.isOneOf(['planned', 'active', 'harvested', 'cancelled']),
    },
  ]),
  asyncHandler(farmController.updateFarmCrop)
);
router.delete(
  '/farms/crops/:cropCycleId',
  authenticateToken,
  authorizeRoles('farmer', 'admin'),
  validateRequest([
    { target: 'params', field: 'cropCycleId', required: true, check: validators.isPositiveInt },
  ]),
  asyncHandler(farmController.deleteFarmCrop)
);

// 5. Crops Catalog API
router.get('/crops', asyncHandler(cropController.listCrops));
router.get(
  '/crops/:id',
  validateRequest([{ target: 'params', field: 'id', required: true, check: validators.isPositiveInt }]),
  asyncHandler(cropController.getCrop)
);
router.post(
  '/crops',
  authenticateToken,
  authorizeRoles('admin'),
  validateRequest([
    { field: 'nameEn', required: true },
    { field: 'nameTa', required: true },
  ]),
  asyncHandler(cropController.createCrop)
);
router.put(
  '/crops/:id',
  authenticateToken,
  authorizeRoles('admin'),
  validateRequest([{ target: 'params', field: 'id', required: true, check: validators.isPositiveInt }]),
  asyncHandler(cropController.updateCrop)
);

// 6. Intelligence Endpoints
router.get('/markets', asyncHandler(intelligenceV1Controller.listMarkets));
router.get('/forecast', asyncHandler(intelligenceV1Controller.getForecast));
router.post('/net-return/calculate', intelligenceV1Controller.calculateNetReturn);

// 7. Marketplace Foundations
router.get(
  '/marketplace/listings',
  optionalAuthenticate,
  asyncHandler(marketplaceV1Controller.listListings)
);
router.get(
  '/marketplace/listings/:id',
  optionalAuthenticate,
  validateRequest([{ target: 'params', field: 'id', required: true, check: validators.isPositiveInt }]),
  asyncHandler(marketplaceV1Controller.getListing)
);
router.post(
  '/marketplace/listings',
  authenticateToken,
  authorizeRoles('farmer'),
  validateRequest([
    { field: 'cropId', required: true, check: validators.isPositiveInt },
    { field: 'quantity', required: true, check: validators.isPositiveNumber },
    { field: 'expectedPrice', required: true, check: validators.isPositiveNumber },
    { field: 'village', required: true },
    { field: 'district', required: true },
  ]),
  asyncHandler(marketplaceV1Controller.createListing)
);
router.put(
  '/marketplace/listings/:id',
  authenticateToken,
  authorizeRoles('farmer'),
  validateRequest([
    { target: 'params', field: 'id', required: true, check: validators.isPositiveInt },
    { field: 'quantity', required: false, check: validators.isPositiveNumber },
    { field: 'expectedPrice', required: false, check: validators.isPositiveNumber },
  ]),
  asyncHandler(marketplaceV1Controller.updateListing)
);
router.delete(
  '/marketplace/listings/:id',
  authenticateToken,
  authorizeRoles('farmer', 'admin'),
  validateRequest([{ target: 'params', field: 'id', required: true, check: validators.isPositiveInt }]),
  asyncHandler(marketplaceV1Controller.deleteListing)
);
router.post(
  '/marketplace/listings/:id/enquiries',
  authenticateToken,
  authorizeRoles('buyer'),
  validateRequest([
    { target: 'params', field: 'id', required: true, check: validators.isPositiveInt },
    { field: 'message', required: true },
    { field: 'offeredPrice', required: false, check: validators.isPositiveNumber },
    { field: 'requestedQuantity', required: false, check: validators.isPositiveNumber },
  ]),
  asyncHandler(marketplaceV1Controller.createEnquiry)
);
router.get(
  '/marketplace/enquiries',
  authenticateToken,
  authorizeRoles('farmer', 'buyer', 'admin'),
  asyncHandler(marketplaceV1Controller.listEnquiries)
);
router.patch(
  '/marketplace/enquiries/:id/status',
  authenticateToken,
  authorizeRoles('farmer'),
  validateRequest([
    { target: 'params', field: 'id', required: true, check: validators.isPositiveInt },
    { field: 'status', required: true, check: validators.isOneOf(['accepted', 'declined']) },
  ]),
  asyncHandler(marketplaceV1Controller.updateEnquiryStatus)
);

// 8. Notifications API Foundation
router.get('/notifications', authenticateToken, asyncHandler(notificationController.list));
router.post(
  '/notifications',
  authenticateToken,
  authorizeRoles('admin'),
  validateRequest([
    { field: 'title', required: true },
    { field: 'message', required: true },
    {
      field: 'type',
      required: false,
      check: validators.isOneOf(['price_alert', 'marketplace', 'system', 'weather', 'farming']),
    },
  ]),
  asyncHandler(notificationController.create)
);
router.patch(
  '/notifications/read-all',
  authenticateToken,
  asyncHandler(notificationController.markAllRead)
);
router.patch(
  '/notifications/:id/read',
  authenticateToken,
  validateRequest([{ target: 'params', field: 'id', required: true, check: validators.isPositiveInt }]),
  asyncHandler(notificationController.markRead)
);
router.delete(
  '/notifications/:id',
  authenticateToken,
  validateRequest([{ target: 'params', field: 'id', required: true, check: validators.isPositiveInt }]),
  asyncHandler(notificationController.remove)
);

// 9. Secure File Uploads API
router.post(
  '/uploads',
  uploadLimiter,
  authenticateToken,
  uploadSingleMiddleware,
  asyncHandler(uploadController.uploadFile)
);
router.get(
  '/uploads/:id',
  authenticateToken,
  validateRequest([{ target: 'params', field: 'id', required: true, check: validators.isPositiveInt }]),
  asyncHandler(uploadController.getFileRecord)
);
router.get(
  '/uploads/file/:entityType/:uploaderId/:filename',
  asyncHandler(uploadController.serveTempFile)
);

export default router;
