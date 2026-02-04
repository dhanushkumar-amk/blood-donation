import express from 'express';
import { expressInterest, getVolunteersForRequest } from '../controllers/volunteerController.js';
import { protect } from '../middlewares/authMiddleware.js';

const router = express.Router();

// All volunteer routes require authentication
router.use(protect);

// Express interest in a request
router.post('/express-interest', expressInterest);

// Get list of volunteers for a specific request (Only for the person who requested)
router.get('/request/:requestId', getVolunteersForRequest);

export default router;
