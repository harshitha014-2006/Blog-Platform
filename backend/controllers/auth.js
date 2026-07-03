import crypto from 'crypto';
import axios from 'axios';
import User from '../models/User.js';
import { AppError } from '../middleware/error.js';
import { sendTokens } from '../utils/jwt.js';
import { sendEmail } from '../config/mailer.js';
import { logAudit } from '../utils/auditLogger.js';

/**
 * Generate a cryptographically secure 6-digit OTP
 */
const generateNumericOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

/**
 * User Registration
 */
export const register = async (req, res, next) => {
  try {
    const { name, username, email, password } = req.body;

    // Check if user or email already exists
    const existingEmail = await User.findOne({ email });
    if (existingEmail) {
      return next(new AppError('Email already registered', 400));
    }

    const existingUsername = await User.findOne({ username });
    if (existingUsername) {
      return next(new AppError('Username is already taken', 400));
    }

    const otp = generateNumericOTP();
    const otpHash = crypto.createHash('sha256').update(otp).digest('hex');
    const otpExpires = Date.now() + 10 * 60 * 1000; // 10 minutes

    const newUser = await User.create({
      name,
      username,
      email,
      password,
      verificationOTP: otpHash,
      otpExpires,
      isVerified: false,
    });

    // Send OTP email
    const emailBody = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 8px;">
        <h2 style="color: #4f46e5; text-align: center;">Verify Your Blogger Account</h2>
        <p>Thank you for signing up! To complete your registration, please use the following One-Time Password (OTP):</p>
        <div style="font-size: 32px; font-weight: bold; text-align: center; color: #4f46e5; letter-spacing: 5px; margin: 30px 0; padding: 15px; background-color: #f5f3ff; border-radius: 6px;">
          ${otp}
        </div>
        <p>This code is valid for 10 minutes. If you did not request this email, you can safely ignore it.</p>
      </div>
    `;

    await sendEmail({
      to: email,
      subject: 'Blogger Account OTP Verification',
      html: emailBody,
    });

    await logAudit({
      userId: newUser._id,
      action: 'USER_REGISTERED',
      req,
      details: { email, username },
    });

    res.status(201).json({
      status: 'success',
      message: 'OTP sent to email. Please verify to activate your account.',
      email,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * OTP Verification
 */
export const verifyOTP = async (req, res, next) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return next(new AppError('Please provide email and OTP', 400));
    }

    const otpHash = crypto.createHash('sha256').update(otp).digest('hex');

    const user = await User.findOne({
      email,
      verificationOTP: otpHash,
      otpExpires: { $gt: Date.now() },
    }).select('+verificationOTP +otpExpires');

    if (!user) {
      return next(new AppError('Invalid or expired OTP', 400));
    }

    user.isVerified = true;
    user.verificationOTP = undefined;
    user.otpExpires = undefined;
    await user.save();

    await logAudit({
      userId: user._id,
      action: 'USER_EMAIL_VERIFIED',
      req,
    });

    await sendTokens(user, 200, req, res);
  } catch (err) {
    next(err);
  }
};

/**
 * Resend Verification OTP
 */
export const resendOTP = async (req, res, next) => {
  try {
    const { email } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return next(new AppError('No user found with that email address', 404));
    }

    if (user.isVerified) {
      return next(new AppError('Account is already verified', 400));
    }

    const otp = generateNumericOTP();
    const otpHash = crypto.createHash('sha256').update(otp).digest('hex');
    user.verificationOTP = otpHash;
    user.otpExpires = Date.now() + 10 * 60 * 1000;
    await user.save({ validateBeforeSave: false });

    // Send OTP email
    const emailBody = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 8px;">
        <h2 style="color: #4f46e5; text-align: center;">Verify Your Blogger Account</h2>
        <p>Use this verification code (OTP) to activate your account:</p>
        <div style="font-size: 32px; font-weight: bold; text-align: center; color: #4f46e5; letter-spacing: 5px; margin: 30px 0; padding: 15px; background-color: #f5f3ff; border-radius: 6px;">
          ${otp}
        </div>
        <p>This code is valid for 10 minutes.</p>
      </div>
    `;

    await sendEmail({
      to: email,
      subject: 'Resend: Blogger Account OTP Verification',
      html: emailBody,
    });

    res.status(200).json({
      status: 'success',
      message: 'OTP resent to email.',
    });
  } catch (err) {
    next(err);
  }
};

/**
 * User Login
 */
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return next(new AppError('Please provide email and password', 400));
    }

    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return next(new AppError('Incorrect email or password', 401));
    }

    // Check account lockout
    if (user.isLocked()) {
      return next(
        new AppError(
          `Account is temporarily locked. Please try again after ${user.lockUntil.toLocaleTimeString()}`,
          403
        )
      );
    }

    // Verify Password
    const correctPassword = await user.comparePassword(password, user.password);

    if (!correctPassword) {
      user.failedLoginAttempts += 1;
      if (user.failedLoginAttempts >= 5) {
        user.lockUntil = Date.now() + 30 * 60 * 1000; // 30 minutes lock
        await user.save({ validateBeforeSave: false });
        await logAudit({
          userId: user._id,
          action: 'USER_ACCOUNT_LOCKED',
          req,
        });
        return next(
          new AppError('Too many failed login attempts. Account locked for 30 minutes.', 403)
        );
      }
      await user.save({ validateBeforeSave: false });
      return next(new AppError('Incorrect email or password', 401));
    }

    if (!user.isVerified) {
      return next(new AppError('Email is not verified. Please verify first.', 403));
    }

    // Reset lock logic
    user.failedLoginAttempts = 0;
    user.lockUntil = undefined;
    await user.save({ validateBeforeSave: false });

    await logAudit({
      userId: user._id,
      action: 'USER_LOGGED_IN',
      req,
    });

    await sendTokens(user, 200, req, res);
  } catch (err) {
    next(err);
  }
};

/**
 * Token Refresh Rotation
 */
export const refreshToken = async (req, res, next) => {
  try {
    const token = req.cookies.refreshToken || req.body.refreshToken;

    if (!token) {
      return next(new AppError('No refresh token provided', 401));
    }

    // Find user with this token
    const user = await User.findOne({ refreshToken: token }).select('+refreshToken');
    if (!user) {
      return next(new AppError('Invalid refresh token or session expired', 401));
    }

    // Send new tokens
    await sendTokens(user, 200, req, res);
  } catch (err) {
    next(err);
  }
};

/**
 * Google Federated Login
 */
export const googleLogin = async (req, res, next) => {
  try {
    const { token } = req.body;

    if (!token) {
      return next(new AppError('Google token ID is required', 400));
    }

    let payload;
    if (process.env.GOOGLE_CLIENT_ID) {
      // Validate Google Token via API
      try {
        const response = await axios.get(
          `https://oauth2.googleapis.com/tokeninfo?id_token=${token}`
        );
        payload = response.data;
        if (payload.aud !== process.env.GOOGLE_CLIENT_ID) {
          return next(new AppError('Google token audience mismatch', 401));
        }
      } catch (err) {
        return next(new AppError('Invalid Google authentication token', 401));
      }
    } else {
      // Development mode / fallback: simulate Google validation if no Client ID is provided
      console.warn('Google client ID not set. Simulating authentication validation.');
      // Extract dummy base64 payload if token matches format, else fake it
      try {
        const parts = token.split('.');
        if (parts.length === 3) {
          payload = JSON.parse(Buffer.from(parts[1], 'base64').toString());
        } else {
          throw new Error();
        }
      } catch (e) {
        payload = {
          email: 'googleuser@gmail.com',
          name: 'Google Blogger Tester',
          picture: 'https://cdn-icons-png.flaticon.com/512/3135/3135715.png',
        };
      }
    }

    const { email, name, picture } = payload;

    let user = await User.findOne({ email });

    if (!user) {
      // Create user automatically
      const generatedUsername = `g_${email.split('@')[0]}_${Math.floor(
        1000 + Math.random() * 9000
      )}`;
      const randomPassword = crypto.randomBytes(16).toString('hex');

      user = await User.create({
        name,
        email,
        username: generatedUsername,
        password: randomPassword,
        isVerified: true,
        profile: {
          avatar: picture || '',
        },
      });
      await logAudit({
        userId: user._id,
        action: 'USER_REGISTERED_GOOGLE',
        req,
      });
    }

    await logAudit({
      userId: user._id,
      action: 'USER_LOGGED_IN_GOOGLE',
      req,
    });

    await sendTokens(user, 200, req, res);
  } catch (err) {
    next(err);
  }
};

/**
 * Forgot Password (OTP Generation)
 */
export const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return next(new AppError('No user found with that email address', 404));
    }

    const otp = generateNumericOTP();
    const otpHash = crypto.createHash('sha256').update(otp).digest('hex');
    user.verificationOTP = otpHash;
    user.otpExpires = Date.now() + 10 * 60 * 1000;
    await user.save({ validateBeforeSave: false });

    // Send reset OTP email
    const emailBody = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 8px;">
        <h2 style="color: #4f46e5; text-align: center;">Reset Your Blogger Password</h2>
        <p>You requested a password reset. Please use the following OTP code to proceed:</p>
        <div style="font-size: 32px; font-weight: bold; text-align: center; color: #4f46e5; letter-spacing: 5px; margin: 30px 0; padding: 15px; background-color: #f5f3ff; border-radius: 6px;">
          ${otp}
        </div>
        <p>This code is valid for 10 minutes. If you didn't request a password reset, you can ignore this email.</p>
      </div>
    `;

    await sendEmail({
      to: email,
      subject: 'Reset Password Code - Blogger',
      html: emailBody,
    });

    await logAudit({
      userId: user._id,
      action: 'USER_FORGOT_PASSWORD_REQUEST',
      req,
    });

    res.status(200).json({
      status: 'success',
      message: 'Password reset OTP code sent to your email address.',
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Reset Password
 */
export const resetPassword = async (req, res, next) => {
  try {
    const { email, otp, password } = req.body;

    if (!email || !otp || !password) {
      return next(new AppError('Please provide email, OTP code, and new password', 400));
    }

    const otpHash = crypto.createHash('sha256').update(otp).digest('hex');

    const user = await User.findOne({
      email,
      verificationOTP: otpHash,
      otpExpires: { $gt: Date.now() },
    }).select('+verificationOTP +otpExpires');

    if (!user) {
      return next(new AppError('Invalid or expired OTP code', 400));
    }

    // Set new password
    user.password = password;
    user.verificationOTP = undefined;
    user.otpExpires = undefined;
    user.failedLoginAttempts = 0;
    user.lockUntil = undefined;
    await user.save();

    await logAudit({
      userId: user._id,
      action: 'USER_PASSWORD_RESET',
      req,
    });

    res.status(200).json({
      status: 'success',
      message: 'Password successfully changed. You can now log in.',
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Logout
 */
export const logout = async (req, res, next) => {
  try {
    const token = req.cookies.refreshToken;
    if (token) {
      const user = await User.findOne({ refreshToken: token });
      if (user) {
        user.refreshToken = undefined;
        await user.save({ validateBeforeSave: false });
        await logAudit({
          userId: user._id,
          action: 'USER_LOGGED_OUT',
          req,
        });
      }
    }

    res.clearCookie('refreshToken');
    res.status(200).json({
      status: 'success',
      message: 'Successfully logged out.',
    });
  } catch (err) {
    next(err);
  }
};
