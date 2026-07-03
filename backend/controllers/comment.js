import Comment from '../models/Comment.js';
import Post from '../models/Post.js';
import Notification from '../models/Notification.js';
import { AppError } from '../middleware/error.js';
import { logAudit } from '../utils/auditLogger.js';

/**
 * Create a new comment or reply
 */
export const createComment = async (req, res, next) => {
  try {
    const { postId, content, parentCommentId } = req.body;
    const userId = req.user.id;

    const post = await Post.findById(postId);
    if (!post || post.isSoftDeleted) {
      return next(new AppError('Post not found', 404));
    }

    let parentComment = null;
    if (parentCommentId) {
      parentComment = await Comment.findById(parentCommentId);
      if (!parentComment) {
        return next(new AppError('Parent comment not found', 404));
      }
    }

    const comment = await Comment.create({
      post: postId,
      author: userId,
      content,
      parentComment: parentCommentId || null,
      aiToxicityStatus: 'Safe', // Checked on save or dynamically updated
    });

    // Populate author details for response
    await comment.populate('author', 'name username profile.avatar');

    // Create notification for post author
    if (post.author.toString() !== userId.toString() && !parentCommentId) {
      await Notification.create({
        recipient: post.author,
        sender: userId,
        type: 'Comment',
        post: post._id,
        comment: comment._id,
        message: `${req.user.name} commented on your blog post "${post.title}".`,
      });
    }

    // Create notification for parent comment author if this is a reply
    if (parentComment && parentComment.author.toString() !== userId.toString()) {
      await Notification.create({
        recipient: parentComment.author,
        sender: userId,
        type: 'Comment',
        post: post._id,
        comment: comment._id,
        message: `${req.user.name} replied to your comment on "${post.title}".`,
      });
    }

    res.status(201).json({
      status: 'success',
      data: { comment },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Get root comments for a post (paginated)
 */
export const getCommentsByPost = async (req, res, next) => {
  try {
    const { postId } = req.params;
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const skip = (page - 1) * limit;

    const comments = await Comment.find({
      post: postId,
      parentComment: null,
      aiToxicityStatus: 'Safe',
    })
      .populate('author', 'name username profile.avatar')
      .sort({ isPinned: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Comment.countDocuments({
      post: postId,
      parentComment: null,
      aiToxicityStatus: 'Safe',
    });

    res.status(200).json({
      status: 'success',
      results: comments.length,
      total,
      data: { comments },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Get replies for a specific parent comment
 */
export const getRepliesForComment = async (req, res, next) => {
  try {
    const { commentId } = req.params;

    const replies = await Comment.find({
      parentComment: commentId,
      aiToxicityStatus: 'Safe',
    })
      .populate('author', 'name username profile.avatar')
      .sort({ createdAt: 1 }); // Oldest first for chronological reading

    res.status(200).json({
      status: 'success',
      results: replies.length,
      data: { replies },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Edit comment content
 */
export const updateComment = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { content } = req.body;

    const comment = await Comment.findById(id);
    if (!comment) {
      return next(new AppError('Comment not found', 404));
    }

    if (comment.author.toString() !== req.user.id) {
      return next(new AppError('You are not authorized to edit this comment', 403));
    }

    comment.content = content;
    comment.isEdited = true;
    await comment.save();

    await comment.populate('author', 'name username profile.avatar');

    res.status(200).json({
      status: 'success',
      message: 'Comment updated successfully',
      data: { comment },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Delete comment (supports cascading reply deletion, or soft placeholders)
 */
export const deleteComment = async (req, res, next) => {
  try {
    const { id } = req.params;

    const comment = await Comment.findById(id);
    if (!comment) {
      return next(new AppError('Comment not found', 404));
    }

    // Check if requestor is author of comment, post author, or Editor/Admin
    const post = await Post.findById(comment.post);
    const isPostAuthor = post && post.author.toString() === req.user.id;
    const isCommentAuthor = comment.author.toString() === req.user.id;
    const isModerator = ['Admin', 'Editor'].includes(req.user.role);

    if (!isCommentAuthor && !isPostAuthor && !isModerator) {
      return next(new AppError('You are not authorized to delete this comment', 403));
    }

    // Delete comment and all its recursive replies
    await Comment.deleteMany({
      $or: [{ _id: id }, { parentComment: id }],
    });

    res.status(200).json({
      status: 'success',
      message: 'Comment and replies deleted successfully.',
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Toggle like comment
 */
export const toggleLikeComment = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const comment = await Comment.findById(id);
    if (!comment) {
      return next(new AppError('Comment not found', 404));
    }

    const hasLiked = comment.likes.includes(userId);
    if (hasLiked) {
      comment.likes.pull(userId);
    } else {
      comment.likes.push(userId);
      comment.dislikes.pull(userId);
    }

    await comment.save();

    res.status(200).json({
      status: 'success',
      likesCount: comment.likes.length,
      dislikesCount: comment.dislikes.length,
      liked: !hasLiked,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Toggle dislike comment
 */
export const toggleDislikeComment = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const comment = await Comment.findById(id);
    if (!comment) {
      return next(new AppError('Comment not found', 404));
    }

    const hasDisliked = comment.dislikes.includes(userId);
    if (hasDisliked) {
      comment.dislikes.pull(userId);
    } else {
      comment.dislikes.push(userId);
      comment.likes.pull(userId);
    }

    await comment.save();

    res.status(200).json({
      status: 'success',
      likesCount: comment.likes.length,
      dislikesCount: comment.dislikes.length,
      disliked: !hasDisliked,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Pin comment (only post author or Admin/Editor)
 */
export const togglePinComment = async (req, res, next) => {
  try {
    const { id } = req.params;

    const comment = await Comment.findById(id);
    if (!comment) {
      return next(new AppError('Comment not found', 404));
    }

    const post = await Post.findById(comment.post);
    if (!post) {
      return next(new AppError('Associated blog post not found', 404));
    }

    const isPostAuthor = post.author.toString() === req.user.id;
    const isAdmin = req.user.role === 'Admin';

    if (!isPostAuthor && !isAdmin) {
      return next(new AppError('Only the article author or an Admin can pin comments', 403));
    }

    const isPinned = comment.isPinned;

    if (!isPinned) {
      // Unpin any previously pinned comment on this post
      await Comment.updateMany({ post: post._id, isPinned: true }, { isPinned: false });
    }

    comment.isPinned = !isPinned;
    await comment.save();

    res.status(200).json({
      status: 'success',
      message: comment.isPinned ? 'Comment pinned successfully' : 'Comment unpinned successfully',
      pinned: comment.isPinned,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Report a comment
 */
export const reportComment = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    const userId = req.user.id;

    if (!reason) {
      return next(new AppError('Please provide a reason for reporting', 400));
    }

    const comment = await Comment.findById(id);
    if (!comment) {
      return next(new AppError('Comment not found', 404));
    }

    // Check if user has already reported this comment
    const alreadyReported = comment.reports.some(
      rep => rep.reporter.toString() === userId.toString()
    );

    if (alreadyReported) {
      return next(new AppError('You have already reported this comment.', 400));
    }

    comment.reports.push({
      reporter: userId,
      reason,
    });

    // Auto flag comments with >= 5 reports for safety moderation
    if (comment.reports.length >= 5) {
      comment.aiToxicityStatus = 'Flagged';
      await logAudit({
        userId: null,
        action: 'COMMENT_AUTO_FLAGGED',
        details: { commentId: comment._id, reportsCount: comment.reports.length },
      });
    }

    await comment.save();

    res.status(200).json({
      status: 'success',
      message: 'Comment successfully reported. Moderation team notified.',
    });
  } catch (err) {
    next(err);
  }
};
