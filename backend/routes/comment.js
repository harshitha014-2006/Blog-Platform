import express from 'express';
import {
  createComment,
  getCommentsByPost,
  getRepliesForComment,
  updateComment,
  deleteComment,
  toggleLikeComment,
  toggleDislikeComment,
  togglePinComment,
  reportComment,
} from '../controllers/comment.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.get('/post/:postId', getCommentsByPost);
router.get('/:commentId/replies', getRepliesForComment);

// Protected routes
router.post('/', protect, createComment);
router.put('/:id', protect, updateComment);
router.delete('/:id', protect, deleteComment);
router.post('/:id/like', protect, toggleLikeComment);
router.post('/:id/dislike', protect, toggleDislikeComment);
router.post('/:id/pin', protect, togglePinComment);
router.post('/:id/report', protect, reportComment);

export default router;
