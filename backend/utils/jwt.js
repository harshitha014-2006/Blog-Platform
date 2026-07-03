import jwt from 'jsonwebtoken';

/**
 * Generate Access Token
 * @param {Object} user 
 * @returns {string} token
 */
export const generateAccessToken = (user) => {
  return jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_ACCESS_SECRET || 'local_access_secret_1234567890_abcdefghij',
    { expiresIn: process.env.JWT_ACCESS_EXPIRE || '15m' }
  );
};

/**
 * Generate Refresh Token
 * @param {Object} user 
 * @returns {string} token
 */
export const generateRefreshToken = (user) => {
  return jwt.sign(
    { id: user._id },
    process.env.JWT_REFRESH_SECRET || 'local_refresh_secret_1234567890_abcdefghij',
    { expiresIn: process.env.JWT_REFRESH_EXPIRE || '7d' }
  );
};

/**
 * Send access token and set refresh token in cookie
 * @param {Object} user 
 * @param {number} statusCode 
 * @param {Object} req 
 * @param {Object} res 
 */
export const sendTokens = async (user, statusCode, req, res) => {
  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);

  // Save refresh token to database
  user.refreshToken = refreshToken;
  await user.save({ validateBeforeSave: false });

  // Cookie options
  const cookieOptions = {
    expires: new Date(
      Date.now() + 7 * 24 * 60 * 60 * 1000 // 7 days (matching JWT_REFRESH_EXPIRE)
    ),
    httpOnly: true,
    secure: req.secure || req.headers['x-forwarded-proto'] === 'https' || process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
  };

  // Remove password and refreshToken from output
  user.password = undefined;
  user.refreshToken = undefined;
  user.verificationOTP = undefined;
  user.otpExpires = undefined;

  res.cookie('refreshToken', refreshToken, cookieOptions);

  res.status(statusCode).json({
    status: 'success',
    accessToken,
    data: {
      user,
    },
  });
};
