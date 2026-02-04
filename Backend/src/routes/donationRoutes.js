import express from 'express';
import { verifyDonation, getMyDonationHistory } from '../controllers/donationController.js';
import { protect, authorize } from '../middlewares/authMiddleware.js';

const router = express.Router();

// All donation routes require authentication
router.use(protect);

// Hospital verifies that a donor has completed their scheduled donation
router.post('/verify', authorize('hospital', 'admin'), verifyDonation);

// Donor views their own donation history
router.get('/my-history', getMyDonationHistory);

export default router;
