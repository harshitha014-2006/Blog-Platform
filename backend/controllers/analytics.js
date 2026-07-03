import Post from '../models/Post.js';
import Comment from '../models/Comment.js';
import User from '../models/User.js';
import mongoose from 'mongoose';

/**
 * Get analytics stats for the Author/Creator Dashboard
 */
export const getAuthorDashboardStats = async (req, res, next) => {
  try {
    const authorId = new mongoose.Types.ObjectId(req.user.id);

    // 1. Core Post Metrics (views, count, likes)
    const postStats = await Post.aggregate([
      { $match: { author: authorId, isSoftDeleted: false } },
      {
        $group: {
          _id: null,
          totalPosts: { $sum: 1 },
          totalViews: { $sum: '$views' },
          totalLikes: { $sum: { $size: { $ifNull: ['$likes', []] } } },
          totalShares: { $sum: '$sharesCount' },
        },
      },
    ]);

    const stats = postStats[0] || { totalPosts: 0, totalViews: 0, totalLikes: 0, totalShares: 0 };

    // 2. Count comments on author's posts
    const authorPosts = await Post.find({ author: authorId, isSoftDeleted: false }).select('_id');
    const postIds = authorPosts.map(p => p._id);

    const totalComments = await Comment.countDocuments({ post: { $in: postIds } });

    // 3. Top viewed posts
    const topPosts = await Post.find({ author: authorId, isSoftDeleted: false, status: 'Published' })
      .select('title slug views likes sharesCount createdAt')
      .sort('-views')
      .limit(5);

    // 4. Monthly Post breakdown (Last 6 months)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const monthlyBreakdown = await Post.aggregate([
      {
        $match: {
          author: authorId,
          isSoftDeleted: false,
          createdAt: { $gte: sixMonthsAgo },
        },
      },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
          },
          count: { $sum: 1 },
          views: { $sum: '$views' },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]);

    res.status(200).json({
      status: 'success',
      data: {
        totalPosts: stats.totalPosts,
        totalViews: stats.totalViews,
        totalLikes: stats.totalLikes,
        totalShares: stats.totalShares,
        totalComments,
        topPosts,
        monthlyBreakdown,
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Get global Platform Stats (Admin/Editor Only)
 */
export const getPlatformStats = async (req, res, next) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalPosts = await Post.countDocuments({ isSoftDeleted: false });
    const totalComments = await Comment.countDocuments();

    // Sum of views
    const viewStats = await Post.aggregate([
      { $match: { isSoftDeleted: false } },
      { $group: { _id: null, totalViews: { $sum: '$views' } } },
    ]);
    const totalViews = viewStats[0]?.totalViews || 0;

    // Users growth breakdown
    const userGrowth = await User.aggregate([
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
      { $limit: 12 },
    ]);

    // Categories breakdown
    const categoryBreakdown = await Post.aggregate([
      { $match: { isSoftDeleted: false } },
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 },
        },
      },
      {
        $lookup: {
          from: 'categories',
          localField: '_id',
          foreignField: '_id',
          as: 'categoryDetails',
        },
      },
      { $unwind: '$categoryDetails' },
      {
        $project: {
          categoryName: '$categoryDetails.name',
          postCount: '$count',
        },
      },
    ]);

    res.status(200).json({
      status: 'success',
      data: {
        totalUsers,
        totalPosts,
        totalComments,
        totalViews,
        userGrowth,
        categoryBreakdown,
      },
    });
  } catch (err) {
    next(err);
  }
};
