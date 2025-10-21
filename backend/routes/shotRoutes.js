import express from 'express';
import { upload, predictShot, saveShot, getShots } from '../controllers/shotController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/predict', protect, upload.single('video'), predictShot);
router.post('/save', protect, saveShot);
router.get('/', protect, getShots);

export default router;
