import express from 'express';
import {
  getAllPosts,
  getTrendingPosts,
  getPostBySlug,
  createPost,
  updatePost,
  toggleLikePost,
  toggleDislikePost,
  softDeletePost,
  restorePost,
  permanentDeletePost,
  duplicatePost,
  getVersionHistory,
  restoreVersion,
} from '../controllers/post.js';
import { protect, restrictTo } from '../middleware/auth.js';

const router = express.Router();

router.get('/', getAllPosts);
router.get('/trending', getTrendingPosts);
router.get('/slug/:slug', getPostBySlug);

// Protected routes (Author+)
router.post('/', protect, restrictTo('Admin', 'Editor', 'Author'), createPost);
router.put('/:id', protect, updatePost);
router.post('/:id/like', protect, toggleLikePost);
router.post('/:id/dislike', protect, toggleDislikePost);
router.delete('/:id', protect, softDeletePost);
router.post('/:id/restore', protect, restorePost);
router.post('/:id/duplicate', protect, duplicatePost);

// Version history routes
router.get('/:id/versions', protect, getVersionHistory);
router.post('/:id/versions/:versionId/restore', protect, restoreVersion);

// Admin Only routes
router.delete('/:id/permanent', protect, restrictTo('Admin'), permanentDeletePost);

export default router;
