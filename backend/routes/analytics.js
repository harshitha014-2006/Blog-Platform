import express from 'express';
import {
  getAuthorDashboardStats,
  getPlatformStats,
} from '../controllers/analytics.js';
import { protect, restrictTo } from '../middleware/auth.js';

const router = express.Router();

router.get('/dashboard', protect, getAuthorDashboardStats);
router.get('/platform', protect, restrictTo('Admin', 'Editor'), getPlatformStats);

export default router;
