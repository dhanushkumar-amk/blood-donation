import express from 'express';
import { searchDonors } from '../controllers/donorController.js';

const router = express.Router();

// Search for donors (Public)
router.get('/', searchDonors);

export default router;
