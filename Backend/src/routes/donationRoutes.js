import express from 'express';
import { confirmDonation, getMyDonationHistory } from '../controllers/donationController.js';
import { protect } from '../middlewares/authMiddleware.js';

const router = express.Router();

// All donation routes require authentication
router.use(protect);

// Confirm a donation (Requester confirms that donor actually donated)
router.post('/confirm', confirmDonation);

// Get my personal donation history (I donated to others)
router.get('/my-history', getMyDonationHistory);

export default router;
