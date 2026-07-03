import express from 'express';
import {
  getAllUsers,
  updateUserRole,
  getAllReports,
  resolveReport,
  getSystemLogs,
  backupDatabase,
  restoreDatabase,
} from '../controllers/admin.js';
import { protect, restrictTo } from '../middleware/auth.js';

const router = express.Router();

// Admin only routes
router.get('/users', protect, restrictTo('Admin'), getAllUsers);
router.put('/users/role', protect, restrictTo('Admin'), updateUserRole);
router.get('/logs', protect, restrictTo('Admin'), getSystemLogs);
router.post('/backup', protect, restrictTo('Admin'), backupDatabase);
router.post('/restore', protect, restrictTo('Admin'), restoreDatabase);

// Admin & Editor routes
router.get('/reports', protect, restrictTo('Admin', 'Editor'), getAllReports);
router.post('/reports/resolve', protect, restrictTo('Admin', 'Editor'), resolveReport);

export default router;
