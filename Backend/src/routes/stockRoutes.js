import express from 'express';
import { getStock, updateStock } from '../controllers/stockController.js';
import { protect, authorize } from '../middlewares/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/', authorize('hospital', 'admin'), getStock);
router.put('/', authorize('hospital', 'admin'), updateStock);

export default router;
