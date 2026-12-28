import { Router } from 'express';
import { authenticateToken, authorizeRoles } from '../../middleware/auth.js';
import { validateRequest, validators } from '../../middleware/validate.js';
import { asyncHandler } from '../../middleware/errorHandler.js';
import { orderController } from '../../controllers/orderController.js';

const router = Router();

router.use(authenticateToken);

// Farmer earnings summary
router.get(
  '/earnings/me',
  authorizeRoles('farmer', 'admin'),
  asyncHandler(orderController.farmerEarnings)
);

// Negotiation threads (scoped to buyer enquiries)
router.get(
  '/negotiations/:enquiryId',
  validateRequest([{ target: 'params', field: 'enquiryId', required: true, check: validators.isPositiveInt }]),
  asyncHandler(orderController.listNegotiation)
);
router.post(
  '/negotiations/:enquiryId',
  validateRequest([
    { target: 'params', field: 'enquiryId', required: true, check: validators.isPositiveInt },
    { field: 'message', required: true },
    { field: 'proposedPrice', required: false, check: validators.isPositiveNumber },
    { field: 'proposedQuantity', required: false, check: validators.isPositiveNumber },
  ]),
  asyncHandler(orderController.postNegotiation)
);

// Complaints & Disputes
router.get('/complaints', asyncHandler(orderController.listComplaints));
router.post(
  '/complaints',
  validateRequest([
    { field: 'description', required: true },
    {
      field: 'category',
      required: false,
      check: validators.isOneOf(['quality', 'payment', 'delivery', 'fraud', 'other']),
    },
  ]),
  asyncHandler(orderController.createComplaint)
);
router.patch(
  '/complaints/:id/resolve',
  authorizeRoles('admin'),
  validateRequest([
    { target: 'params', field: 'id', required: true, check: validators.isPositiveInt },
    { field: 'status', required: true, check: validators.isOneOf(['in_review', 'resolved', 'dismissed']) },
  ]),
  asyncHandler(orderController.resolveComplaint)
);

// Orders CRUD & Lifecycle
router.get('/', asyncHandler(orderController.listOrders));
router.post(
  '/',
  authorizeRoles('buyer'),
  validateRequest([
    { field: 'listingId', required: true, check: validators.isPositiveInt },
    { field: 'quantity', required: true, check: validators.isPositiveNumber },
    { field: 'unitPrice', required: false, check: validators.isPositiveNumber },
    {
      field: 'paymentMethod',
      required: false,
      check: validators.isOneOf(['cash_on_delivery', 'upi_direct', 'bank_transfer']),
    },
  ]),
  asyncHandler(orderController.createOrder)
);
router.get(
  '/:id',
  validateRequest([{ target: 'params', field: 'id', required: true, check: validators.isPositiveInt }]),
  asyncHandler(orderController.getOrder)
);
router.patch(
  '/:id/status',
  validateRequest([
    { target: 'params', field: 'id', required: true, check: validators.isPositiveInt },
    {
      field: 'status',
      required: true,
      check: validators.isOneOf([
        'accepted',
        'processing',
        'ready_for_delivery',
        'delivered',
        'completed',
        'cancelled',
        'disputed',
      ]),
    },
  ]),
  asyncHandler(orderController.updateStatus)
);

// Cash / UPI / Bank Transfer Payments
router.post(
  '/:id/payments',
  validateRequest([
    { target: 'params', field: 'id', required: true, check: validators.isPositiveInt },
    {
      field: 'method',
      required: true,
      check: validators.isOneOf(['cash_on_delivery', 'upi_direct', 'bank_transfer']),
    },
  ]),
  asyncHandler(orderController.recordPayment)
);
router.patch(
  '/:id/payments/:paymentId/confirm',
  authorizeRoles('farmer', 'admin'),
  validateRequest([
    { target: 'params', field: 'id', required: true, check: validators.isPositiveInt },
    { target: 'params', field: 'paymentId', required: true, check: validators.isPositiveInt },
  ]),
  asyncHandler(orderController.confirmPayment)
);

// Completed Order Reviews
router.post(
  '/:id/review',
  authorizeRoles('buyer'),
  validateRequest([
    { target: 'params', field: 'id', required: true, check: validators.isPositiveInt },
    {
      field: 'rating',
      required: true,
      check: (v) => Number.isInteger(Number(v)) && Number(v) >= 1 && Number(v) <= 5,
      message: 'Rating must be an integer between 1 and 5.',
    },
  ]),
  asyncHandler(orderController.addReview)
);

export default router;
