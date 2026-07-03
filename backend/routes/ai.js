import express from 'express';
import {
  generateBlogOutline,
  generateBlogDraft,
  rewriteBlog,
  summarizeBlog,
  analyzeSEO,
  checkToxicity,
  translateContent,
} from '../controllers/ai.js';
import { protect, restrictTo } from '../middleware/auth.js';

const router = express.Router();

router.post('/outline', protect, restrictTo('Admin', 'Editor', 'Author'), generateBlogOutline);
router.post('/draft', protect, restrictTo('Admin', 'Editor', 'Author'), generateBlogDraft);
router.post('/rewrite', protect, restrictTo('Admin', 'Editor', 'Author'), rewriteBlog);
router.post('/summarize', protect, summarizeBlog);
router.post('/analyze-seo', protect, restrictTo('Admin', 'Editor', 'Author'), analyzeSEO);
router.post('/toxicity', protect, checkToxicity);
router.post('/translate', protect, translateContent);

export default router;
