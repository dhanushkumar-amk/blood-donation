import express from 'express';
import {
  createRequest,
  getAllRequests,
  getRequestById,
  getMyRequests,
  updateRequest,
  deleteRequest
} from '../controllers/requestController.js';
import { protect } from '../middlewares/authMiddleware.js';

const router = express.Router();

// Public routes
router.get('/', getAllRequests);
router.get('/:id', getRequestById);

// Protected routes (require authentication)
router.post('/', protect, createRequest);
router.get('/user/my', protect, getMyRequests);
router.put('/:id', protect, updateRequest);
router.delete('/:id', protect, deleteRequest);

export default router;
