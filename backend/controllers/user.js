import User from '../models/User.js';
import Notification from '../models/Notification.js';
import Post from '../models/Post.js';
import { AppError } from '../middleware/error.js';
import { uploadImage } from '../config/cloudinary.js';
import { logAudit } from '../utils/auditLogger.js';

/**
 * Get current authenticated user profile
 */
export const getProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    res.status(200).json({
      status: 'success',
      data: { user },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Update user profile details and handle image uploads (avatar/cover photo)
 */
export const updateProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return next(new AppError('User not found', 404));
    }

    const { name, bio, socialLinks, skills, theme, notificationSettings, privacySettings } = req.body;

    // Handle files if uploaded
    if (req.files) {
      if (req.files.avatar) {
        const avatarUrl = await uploadImage(req.files.avatar[0].buffer, 'avatars', req);
        user.profile.avatar = avatarUrl;
      }
      if (req.files.coverPhoto) {
        const coverUrl = await uploadImage(req.files.coverPhoto[0].buffer, 'covers', req);
        user.profile.coverPhoto = coverUrl;
      }
    }

    // Update simple fields
    if (name) user.name = name;
    if (bio) user.profile.bio = bio;
    if (skills) {
      user.profile.skills = Array.isArray(skills) ? skills : JSON.parse(skills);
    }

    // Update social links
    if (socialLinks) {
      const parsedLinks = typeof socialLinks === 'string' ? JSON.parse(socialLinks) : socialLinks;
      user.profile.socialLinks = { ...user.profile.socialLinks, ...parsedLinks };
    }

    // Preferences & Settings
    if (theme) user.profile.theme = theme;
    if (notificationSettings) {
      const parsedNotifs = typeof notificationSettings === 'string' ? JSON.parse(notificationSettings) : notificationSettings;
      user.notificationSettings = { ...user.notificationSettings, ...parsedNotifs };
    }
    if (privacySettings) {
      const parsedPrivacy = typeof privacySettings === 'string' ? JSON.parse(privacySettings) : privacySettings;
      user.privacySettings = { ...user.privacySettings, ...parsedPrivacy };
    }

    await user.save();

    await logAudit({
      userId: user._id,
      action: 'USER_PROFILE_UPDATED',
      req,
    });

    res.status(200).json({
      status: 'success',
      message: 'Profile updated successfully',
      data: { user },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Get public profile of any user by username
 */
export const getPublicProfile = async (req, res, next) => {
  try {
    const { username } = req.params;

    const user = await User.findOne({ username: username.toLowerCase() })
      .populate('followers', 'name username profile.avatar')
      .populate('following', 'name username profile.avatar');

    if (!user) {
      return next(new AppError('No user found with that username', 404));
    }

    // Check privacy settings
    if (!user.privacySettings.profilePublic && (!req.user || req.user.role !== 'Admin')) {
      return res.status(200).json({
        status: 'success',
        data: {
          profilePrivate: true,
          name: user.name,
          username: user.username,
          avatar: user.profile.avatar,
        },
      });
    }

    res.status(200).json({
      status: 'success',
      data: { user },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Toggle follow an author
 */
export const toggleFollow = async (req, res, next) => {
  try {
    const targetUserId = req.params.id;
    const currentUserId = req.user.id;

    if (targetUserId === currentUserId) {
      return next(new AppError('You cannot follow yourself', 400));
    }

    const targetUser = await User.findById(targetUserId);
    if (!targetUser) {
      return next(new AppError('Author not found', 404));
    }

    const currentUser = await User.findById(currentUserId);

    const isFollowing = targetUser.followers.includes(currentUserId);

    if (isFollowing) {
      // Unfollow
      targetUser.followers.pull(currentUserId);
      currentUser.following.pull(targetUserId);
      targetUser.reputation = Math.max(0, targetUser.reputation - 5); // Subtract reputation
    } else {
      // Follow
      targetUser.followers.push(currentUserId);
      currentUser.following.push(targetUserId);
      targetUser.reputation += 5; // Add reputation

      // Create notification
      await Notification.create({
        recipient: targetUserId,
        sender: currentUserId,
        type: 'Follow',
        message: `${currentUser.name} started following you.`,
      });
    }

    await targetUser.save({ validateBeforeSave: false });
    await currentUser.save({ validateBeforeSave: false });

    await logAudit({
      userId: currentUserId,
      action: isFollowing ? 'USER_UNFOLLOWED' : 'USER_FOLLOWED',
      req,
      details: { targetUserId },
    });

    res.status(200).json({
      status: 'success',
      message: isFollowing ? 'Successfully unfollowed' : 'Successfully followed',
      following: !isFollowing,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Toggle bookmark a post
 */
export const toggleBookmark = async (req, res, next) => {
  try {
    const postId = req.params.id;
    const userId = req.user.id;

    const post = await Post.findById(postId);
    if (!post || post.isSoftDeleted) {
      return next(new AppError('Post not found', 404));
    }

    const user = await User.findById(userId);
    const isBookmarked = user.bookmarks.includes(postId);

    if (isBookmarked) {
      user.bookmarks.pull(postId);
    } else {
      user.bookmarks.push(postId);
    }

    await user.save({ validateBeforeSave: false });

    res.status(200).json({
      status: 'success',
      message: isBookmarked ? 'Bookmark removed' : 'Bookmark added',
      bookmarked: !isBookmarked,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Get bookmarked posts
 */
export const getBookmarks = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const skip = (page - 1) * limit;

    const user = await User.findById(req.user.id).populate({
      path: 'bookmarks',
      match: { isSoftDeleted: false, status: 'Published' },
      options: { skip, limit },
      populate: { path: 'author', select: 'name username profile.avatar' },
    });

    const total = await User.findById(req.user.id).then(u => u.bookmarks.length);

    res.status(200).json({
      status: 'success',
      results: user.bookmarks.length,
      total,
      data: {
        bookmarks: user.bookmarks,
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Get user reading history
 */
export const getReadingHistory = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const skip = (page - 1) * limit;

    const user = await User.findById(req.user.id).populate({
      path: 'readingHistory.post',
      match: { isSoftDeleted: false, status: 'Published' },
      populate: { path: 'author', select: 'name username profile.avatar' },
    });

    // Handle pagination manually
    const history = user.readingHistory
      .filter(h => h.post !== null)
      .sort((a, b) => b.lastRead - a.lastRead)
      .slice(skip, skip + limit);

    res.status(200).json({
      status: 'success',
      results: history.length,
      data: { history },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Record or update reading progress on a post
 */
export const updateReadingHistory = async (req, res, next) => {
  try {
    const { postId, progress } = req.body;
    const userId = req.user.id;

    if (!postId) {
      return next(new AppError('Post ID is required', 400));
    }

    const user = await User.findById(userId);
    const existingIndex = user.readingHistory.findIndex(
      item => item.post.toString() === postId.toString()
    );

    if (existingIndex > -1) {
      // Update existing record
      user.readingHistory[existingIndex].progress = progress || 0;
      user.readingHistory[existingIndex].lastRead = Date.now();
    } else {
      // Add new record
      user.readingHistory.push({
        post: postId,
        progress: progress || 0,
        lastRead: Date.now(),
      });
    }

    // Keep history size capped at 100 entries
    if (user.readingHistory.length > 100) {
      user.readingHistory.shift();
    }

    await user.save({ validateBeforeSave: false });

    res.status(200).json({
      status: 'success',
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Delete User Account (Permanent)
 */
export const deleteAccount = async (req, res, next) => {
  try {
    const userId = req.user.id;

    await User.findByIdAndDelete(userId);

    // Remove user references in notifications and audit logs?
    // We typically keep audit logs for compliance, but delete personal details
    await logAudit({
      userId: null,
      action: 'USER_ACCOUNT_DELETED',
      req,
      details: { deletedUserId: userId },
    });

    res.clearCookie('refreshToken');
    res.status(200).json({
      status: 'success',
      message: 'Account deleted successfully.',
    });
  } catch (err) {
    next(err);
  }
};
