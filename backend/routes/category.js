import express from 'express';
import {
  createCategory,
  getAllCategories,
  getCategoryBySlug,
} from '../controllers/category.js';
import { protect, restrictTo } from '../middleware/auth.js';

const router = express.Router();

router.get('/', getAllCategories);
router.get('/:slug', getCategoryBySlug);
router.post('/', protect, restrictTo('Admin', 'Editor'), createCategory);

export default router;
