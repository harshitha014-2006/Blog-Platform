import express from 'express';
import {
  getProfile,
  updateProfile,
  getPublicProfile,
  toggleFollow,
  toggleBookmark,
  getBookmarks,
  getReadingHistory,
  updateReadingHistory,
  deleteAccount,
} from '../controllers/user.js';
import { protect } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';

const router = express.Router();

router.get('/profile', protect, getProfile);
router.put(
  '/profile',
  protect,
  upload.fields([
    { name: 'avatar', maxCount: 1 },
    { name: 'coverPhoto', maxCount: 1 },
  ]),
  updateProfile
);
router.get('/profile/:username', getPublicProfile);
router.post('/follow/:id', protect, toggleFollow);
router.post('/bookmark/:id', protect, toggleBookmark);
router.get('/bookmarks', protect, getBookmarks);
router.get('/reading-history', protect, getReadingHistory);
router.post('/reading-history', protect, updateReadingHistory);
router.delete('/delete-account', protect, deleteAccount);

export default router;
