import express from 'express';
import { register, login, getProfile, logout, getRewardStatus } from '../controllers/authController.js';
import { protect } from '../middlewares/authMiddleware.js';

const router = express.Router();

// Public routes
router.post('/register', register);
router.post('/login', login);

// Protected routes (require authentication)
router.get('/profile', protect, getProfile);
router.get('/rewards', protect, getRewardStatus);
router.post('/logout', protect, logout);

export default router;
