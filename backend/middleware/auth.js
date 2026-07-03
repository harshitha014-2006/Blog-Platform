import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { AppError } from './error.js';

/**
 * Authentication protector middleware
 */
export const protect = async (req, res, next) => {
  try {
    let token;
    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith('Bearer')
    ) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return next(
        new AppError('You are not logged in! Please log in to get access.', 401)
      );
    }

    // Verify access token
    const decoded = jwt.verify(
      token,
      process.env.JWT_ACCESS_SECRET || 'local_access_secret_1234567890_abcdefghij'
    );

    // Check if user still exists
    const currentUser = await User.findById(decoded.id);
    if (!currentUser) {
      return next(
        new AppError('The user belonging to this token no longer exists.', 401)
      );
    }

    // Check if user account is locked/inactive
    if (currentUser.isLocked()) {
      return next(
        new AppError('This account is locked. Please try again later.', 403)
      );
    }

    // Grant access to protected route
    req.user = currentUser;
    next();
  } catch (err) {
    next(err);
  }
};

/**
 * Role authorization restriction middleware
 * @param {...string} roles - Permitted roles ('Admin', 'Editor', 'Author', 'Reader')
 */
export const restrictTo = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return next(
        new AppError('You do not have permission to perform this action.', 403)
      );
    }
    next();
  };
};
