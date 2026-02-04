import express from 'express';
import { getAvailableSlots, bookSlot, getMyBookings, getPendingVerifications } from '../controllers/bookingController.js';
import { protect, authorize } from '../middlewares/authMiddleware.js';

const router = express.Router();

// Public: Get slots for a specific request
router.get('/slots/:requestId', getAvailableSlots);

// Private: Manage bookings
router.use(protect);
router.post('/', authorize('donor'), bookSlot);
router.get('/my', authorize('donor'), getMyBookings);

// Hospital verification queue
router.get('/pending-verification', authorize('hospital', 'admin'), getPendingVerifications);

export default router;
