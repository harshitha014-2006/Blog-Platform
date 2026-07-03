import Post from '../models/Post.js';
import Category from '../models/Category.js';
import User from '../models/User.js';
import { AppError } from '../middleware/error.js';
import { logAudit } from '../utils/auditLogger.js';

/**
 * Get all public published posts (with searching, paging, filtering, and sorting)
 */
export const getAllPosts = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const skip = (page - 1) * limit;

    // Base query: only non-deleted, published, and public posts
    const queryObj = {
      isSoftDeleted: false,
      status: 'Published',
      isPrivate: false,
    };

    // Text Search
    if (req.query.search) {
      queryObj.$text = { $search: req.query.search };
    }

    // Category Filter
    if (req.query.category) {
      const cat = await Category.findOne({ slug: req.query.category });
      if (cat) queryObj.category = cat._id;
    }

    // Tag Filter
    if (req.query.tag) {
      queryObj.tags = req.query.tag;
    }

    // Author Filter
    if (req.query.author) {
      const author = await User.findOne({ username: req.query.author });
      if (author) queryObj.author = author._id;
    }

    let query = Post.find(queryObj).populate('author', 'name username profile.avatar');

    // Sorting
    if (req.query.sort) {
      const sortBy = req.query.sort.split(',').join(' ');
      query = query.sort(sortBy);
    } else {
      query = query.sort('-createdAt'); // Default
    }

    // Pagination
    query = query.skip(skip).limit(limit);

    const posts = await query;
    const total = await Post.countDocuments(queryObj);

    res.status(200).json({
      status: 'success',
      results: posts.length,
      total,
      page,
      pages: Math.ceil(total / limit),
      data: { posts },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Get Trending posts (Views + Likes weightage)
 */
export const getTrendingPosts = async (req, res, next) => {
  try {
    // Trending formula: views + (likes * 5). Capped to last 30 days.
    const oneMonthAgo = new Date();
    oneMonthAgo.setDate(oneMonthAgo.getDate() - 30);

    const posts = await Post.aggregate([
      {
        $match: {
          status: 'Published',
          isSoftDeleted: false,
          isPrivate: false,
          createdAt: { $gte: oneMonthAgo },
        },
      },
      {
        $addFields: {
          likesCount: { $size: { $ifNull: ['$likes', []] } },
        },
      },
      {
        $addFields: {
          trendingScore: {
            $add: ['$views', { $multiply: ['$likesCount', 5] }],
          },
        },
      },
      { $sort: { trendingScore: -1 } },
      { $limit: 5 },
      {
        $lookup: {
          from: 'users',
          localField: 'author',
          foreignField: '_id',
          as: 'authorDetails',
        },
      },
      { $unwind: '$authorDetails' },
      {
        $project: {
          title: 1,
          slug: 1,
          summary: 1,
          featuredImage: 1,
          views: 1,
          createdAt: 1,
          estimatedReadingTime: 1,
          'authorDetails.name': 1,
          'authorDetails.username': 1,
          'authorDetails.profile.avatar': 1,
        },
      },
    ]);

    res.status(200).json({
      status: 'success',
      data: { posts },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Get single post details (with password validation check)
 */
export const getPostBySlug = async (req, res, next) => {
  try {
    const { slug } = req.params;
    const { password } = req.query; // For password protected blogs

    const post = await Post.findOne({ slug, isSoftDeleted: false })
      .populate('author', 'name username profile.avatar profile.bio followers')
      .populate('category', 'name slug');

    if (!post) {
      return next(new AppError('Post not found', 404));
    }

    // Handle password protected blogs
    if (post.isPrivate && post.password) {
      if (!password) {
        return res.status(200).json({
          status: 'success',
          passwordRequired: true,
          title: post.title,
          slug: post.slug,
          featuredImage: post.featuredImage,
          author: post.author,
        });
      }

      // Check password
      const match = await post.comparePassword(password, post.password);
      if (!match) {
        return next(new AppError('Incorrect password for this article', 403));
      }
    }

    // Increment views
    post.views += 1;
    await post.save({ validateBeforeSave: false });

    // Remove password hash from response
    post.password = undefined;

    res.status(200).json({
      status: 'success',
      data: { post },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Create a draft blog
 */
export const createPost = async (req, res, next) => {
  try {
    const { title, content, category, subCategory, tags, featuredImage, status, scheduledAt, isPrivate, password } = req.body;

    const newPost = await Post.create({
      title,
      content,
      category,
      subCategory: subCategory || null,
      tags: tags || [],
      featuredImage: featuredImage || '',
      isPrivate: !!isPrivate,
      password: password || undefined,
      author: req.user.id,
      status: status || 'Draft',
      scheduledAt: status === 'Scheduled' ? scheduledAt : undefined,
    });

    await logAudit({
      userId: req.user.id,
      action: 'POST_DRAFT_CREATED',
      req,
      details: { postId: newPost._id, title },
    });

    res.status(201).json({
      status: 'success',
      data: { post: newPost },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Update post (and manage version control)
 */
export const updatePost = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { title, content, summary, category, subCategory, tags, featuredImage, status, scheduledAt, isPrivate, password, isPinned } = req.body;

    const post = await Post.findById(id).select('+password');
    if (!post || post.isSoftDeleted) {
      return next(new AppError('Post not found', 404));
    }

    // Authorization check: Author or Editor/Admin
    if (post.author.toString() !== req.user.id && !['Admin', 'Editor'].includes(req.user.role)) {
      return next(new AppError('You do not have permission to edit this post', 403));
    }

    // Save previous version if content/title changes and it was already published/drafted
    if (title !== post.title || content !== post.content) {
      const nextVersionNum = post.versionHistory.length + 1;
      post.versionHistory.push({
        version: nextVersionNum,
        title: post.title,
        content: post.content,
        summary: post.summary,
        updatedBy: req.user.id,
      });
    }

    // Apply updates
    if (title) post.title = title;
    if (content) post.content = content;
    if (summary !== undefined) post.summary = summary;
    if (category) post.category = category;
    if (subCategory !== undefined) post.subCategory = subCategory || null;
    if (tags) post.tags = tags;
    if (featuredImage) post.featuredImage = featuredImage;
    if (status) post.status = status;
    if (scheduledAt) post.scheduledAt = scheduledAt;
    if (isPrivate !== undefined) post.isPrivate = isPrivate;
    if (password !== undefined) post.password = password || undefined;
    if (isPinned !== undefined && ['Admin', 'Editor'].includes(req.user.role)) {
      post.isPinned = isPinned;
    }

    await post.save();

    await logAudit({
      userId: req.user.id,
      action: `POST_UPDATED_${status || post.status}`,
      req,
      details: { postId: post._id, title: post.title },
    });

    res.status(200).json({
      status: 'success',
      message: 'Post updated successfully',
      data: { post },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Toggle Like/Dislike on a post
 */
export const toggleLikePost = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const post = await Post.findById(id);
    if (!post || post.isSoftDeleted) {
      return next(new AppError('Post not found', 404));
    }

    const hasLiked = post.likes.includes(userId);
    if (hasLiked) {
      post.likes.pull(userId);
    } else {
      post.likes.push(userId);
      post.dislikes.pull(userId); // remove dislike if any
    }

    await post.save({ validateBeforeSave: false });

    res.status(200).json({
      status: 'success',
      likesCount: post.likes.length,
      dislikesCount: post.dislikes.length,
      liked: !hasLiked,
    });
  } catch (err) {
    next(err);
  }
};

export const toggleDislikePost = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const post = await Post.findById(id);
    if (!post || post.isSoftDeleted) {
      return next(new AppError('Post not found', 404));
    }

    const hasDisliked = post.dislikes.includes(userId);
    if (hasDisliked) {
      post.dislikes.pull(userId);
    } else {
      post.dislikes.push(userId);
      post.likes.pull(userId); // remove like if any
    }

    await post.save({ validateBeforeSave: false });

    res.status(200).json({
      status: 'success',
      likesCount: post.likes.length,
      dislikesCount: post.dislikes.length,
      disliked: !hasDisliked,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Soft Delete Post
 */
export const softDeletePost = async (req, res, next) => {
  try {
    const { id } = req.params;

    const post = await Post.findById(id);
    if (!post) {
      return next(new AppError('Post not found', 404));
    }

    if (post.author.toString() !== req.user.id && !['Admin', 'Editor'].includes(req.user.role)) {
      return next(new AppError('You are not authorized to delete this post', 403));
    }

    post.isSoftDeleted = true;
    await post.save({ validateBeforeSave: false });

    await logAudit({
      userId: req.user.id,
      action: 'POST_SOFT_DELETED',
      req,
      details: { postId: id },
    });

    res.status(200).json({
      status: 'success',
      message: 'Post successfully moved to bin.',
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Restore Soft Deleted Post
 */
export const restorePost = async (req, res, next) => {
  try {
    const { id } = req.params;

    const post = await Post.findById(id);
    if (!post) {
      return next(new AppError('Post not found', 404));
    }

    if (post.author.toString() !== req.user.id && !['Admin', 'Editor'].includes(req.user.role)) {
      return next(new AppError('You are not authorized to restore this post', 403));
    }

    post.isSoftDeleted = false;
    await post.save({ validateBeforeSave: false });

    await logAudit({
      userId: req.user.id,
      action: 'POST_RESTORED',
      req,
      details: { postId: id },
    });

    res.status(200).json({
      status: 'success',
      message: 'Post successfully restored.',
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Permanent Delete Post (Admin Only)
 */
export const permanentDeletePost = async (req, res, next) => {
  try {
    const { id } = req.params;

    const post = await Post.findById(id);
    if (!post) {
      return next(new AppError('Post not found', 404));
    }

    await Post.findByIdAndDelete(id);

    await logAudit({
      userId: req.user.id,
      action: 'POST_PERMANENTLY_DELETED',
      req,
      details: { postId: id, title: post.title },
    });

    res.status(200).json({
      status: 'success',
      message: 'Post deleted permanently.',
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Duplicate an existing post as a draft copy
 */
export const duplicatePost = async (req, res, next) => {
  try {
    const { id } = req.params;

    const post = await Post.findById(id);
    if (!post) {
      return next(new AppError('Original post not found', 404));
    }

    const duplicate = await Post.create({
      title: `Copy of - ${post.title}`,
      content: post.content,
      summary: post.summary,
      category: post.category,
      subCategory: post.subCategory,
      tags: post.tags,
      featuredImage: post.featuredImage,
      author: req.user.id,
      status: 'Draft',
    });

    await logAudit({
      userId: req.user.id,
      action: 'POST_DUPLICATED',
      req,
      details: { originalPostId: id, duplicatedPostId: duplicate._id },
    });

    res.status(201).json({
      status: 'success',
      message: 'Post successfully duplicated as a draft.',
      data: { post: duplicate },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Get Version History
 */
export const getVersionHistory = async (req, res, next) => {
  try {
    const { id } = req.params;

    const post = await Post.findById(id)
      .select('versionHistory')
      .populate('versionHistory.updatedBy', 'name username');

    if (!post) {
      return next(new AppError('Post not found', 404));
    }

    res.status(200).json({
      status: 'success',
      data: { versions: post.versionHistory },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Restore a specific version
 */
export const restoreVersion = async (req, res, next) => {
  try {
    const { id, versionId } = req.params;

    const post = await Post.findById(id);
    if (!post) {
      return next(new AppError('Post not found', 404));
    }

    // Ownership check
    if (post.author.toString() !== req.user.id && !['Admin', 'Editor'].includes(req.user.role)) {
      return next(new AppError('You are not authorized to restore this post version', 403));
    }

    const versionToRestore = post.versionHistory.id(versionId);
    if (!versionToRestore) {
      return next(new AppError('Version not found in history', 404));
    }

    // Push CURRENT state to version history before restoring
    const nextVersionNum = post.versionHistory.length + 1;
    post.versionHistory.push({
      version: nextVersionNum,
      title: post.title,
      content: post.content,
      summary: post.summary,
      updatedBy: req.user.id,
    });

    // Restore historic fields
    post.title = versionToRestore.title;
    post.content = versionToRestore.content;
    post.summary = versionToRestore.summary;

    await post.save();

    await logAudit({
      userId: req.user.id,
      action: 'POST_VERSION_RESTORED',
      req,
      details: { postId: id, versionNumber: versionToRestore.version },
    });

    res.status(200).json({
      status: 'success',
      message: `Restored back to version ${versionToRestore.version} successfully.`,
      data: { post },
    });
  } catch (err) {
    next(err);
  }
};
