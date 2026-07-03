import User from '../models/User.js';
import Comment from '../models/Comment.js';
import AuditLog from '../models/AuditLog.js';
import { AppError } from '../middleware/error.js';
import { logAudit } from '../utils/auditLogger.js';

/**
 * Get all users with searching and role filters (Admin Only)
 */
export const getAllUsers = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const skip = (page - 1) * limit;

    const queryObj = {};

    if (req.query.role) {
      queryObj.role = req.query.role;
    }

    if (req.query.search) {
      const searchRegex = new RegExp(req.query.search, 'i');
      queryObj.$or = [
        { name: searchRegex },
        { email: searchRegex },
        { username: searchRegex },
      ];
    }

    const users = await User.find(queryObj)
      .select('-password')
      .skip(skip)
      .limit(limit)
      .sort('-createdAt');

    const total = await User.countDocuments(queryObj);

    res.status(200).json({
      status: 'success',
      results: users.length,
      total,
      data: { users },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Update user role (Admin Only)
 */
export const updateUserRole = async (req, res, next) => {
  try {
    const { userId, role } = req.body;

    if (!userId || !role) {
      return next(new AppError('Please provide userId and role', 400));
    }

    const validRoles = ['Admin', 'Editor', 'Author', 'Reader'];
    if (!validRoles.includes(role)) {
      return next(new AppError('Invalid role specified', 400));
    }

    const user = await User.findById(userId);
    if (!user) {
      return next(new AppError('User not found', 404));
    }

    const oldRole = user.role;
    user.role = role;
    await user.save();

    await logAudit({
      userId: req.user.id,
      action: 'ADMIN_USER_ROLE_CHANGED',
      req,
      details: { changedUserId: userId, oldRole, newRole: role },
    });

    res.status(200).json({
      status: 'success',
      message: `User role successfully updated to ${role}`,
      data: { user },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Get all reported comments (Admin/Editor Only)
 */
export const getAllReports = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const skip = (page - 1) * limit;

    // Comments having reports array size > 0
    const reportedComments = await Comment.find({ 'reports.0': { $exists: true } })
      .populate('author', 'name username profile.avatar')
      .populate('post', 'title slug')
      .populate('reports.reporter', 'name username')
      .skip(skip)
      .limit(limit)
      .sort('-updatedAt');

    const total = await Comment.countDocuments({ 'reports.0': { $exists: true } });

    res.status(200).json({
      status: 'success',
      results: reportedComments.length,
      total,
      data: { reports: reportedComments },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Resolve report (either delete comment or dismiss reports)
 */
export const resolveReport = async (req, res, next) => {
  try {
    const { commentId, action } = req.body; // action: 'delete' or 'dismiss'

    if (!commentId || !action) {
      return next(new AppError('Please provide commentId and action', 400));
    }

    const comment = await Comment.findById(commentId);
    if (!comment) {
      return next(new AppError('Comment not found', 404));
    }

    if (action === 'delete') {
      await Comment.findByIdAndDelete(commentId);
      await logAudit({
        userId: req.user.id,
        action: 'ADMIN_REPORT_COMMENT_DELETED',
        req,
        details: { commentId },
      });
      return res.status(200).json({
        status: 'success',
        message: 'Comment deleted successfully.',
      });
    } else if (action === 'dismiss') {
      comment.reports = [];
      comment.aiToxicityStatus = 'Safe';
      await comment.save();

      await logAudit({
        userId: req.user.id,
        action: 'ADMIN_REPORT_DISMISSED',
        req,
        details: { commentId },
      });

      return res.status(200).json({
        status: 'success',
        message: 'Reports dismissed successfully.',
      });
    } else {
      return next(new AppError('Invalid action specified', 400));
    }
  } catch (err) {
    next(err);
  }
};

/**
 * Get system audit logs (Admin Only)
 */
export const getSystemLogs = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 20;
    const skip = (page - 1) * limit;

    const logs = await AuditLog.find()
      .populate('user', 'name username email')
      .sort('-timestamp')
      .skip(skip)
      .limit(limit);

    const total = await AuditLog.countDocuments();

    res.status(200).json({
      status: 'success',
      results: logs.length,
      total,
      data: { logs },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Backup Database (Simulated operation)
 */
export const backupDatabase = async (req, res, next) => {
  try {
    const backupName = `backup-${Date.now()}-blogger.gz`;

    await logAudit({
      userId: req.user.id,
      action: 'ADMIN_DB_BACKUP',
      req,
      details: { backupName },
    });

    res.status(200).json({
      status: 'success',
      message: 'Database backup compiled successfully.',
      data: {
        filename: backupName,
        size: '14.2 MB',
        downloadUrl: `/backups/${backupName}`,
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Restore Database (Simulated operation)
 */
export const restoreDatabase = async (req, res, next) => {
  try {
    const { filename } = req.body;
    if (!filename) {
      return next(new AppError('Backup filename is required', 400));
    }

    await logAudit({
      userId: req.user.id,
      action: 'ADMIN_DB_RESTORE',
      req,
      details: { backupName: filename },
    });

    res.status(200).json({
      status: 'success',
      message: `Database successfully restored from ${filename}.`,
    });
  } catch (err) {
    next(err);
  }
};
