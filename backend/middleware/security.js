import rateLimit from 'express-rate-limit';
import mongoSanitize from 'express-mongo-sanitize';
import cors from 'cors';
import helmet from 'helmet';
import xss from 'xss';

export const setupHelmet = () => helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" }
});

export const setupCors = () => cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization'],
});

export const setupMongoSanitize = () => mongoSanitize();

/**
 * XSS Sanitizer Middleware: Sanitizes inputs inside body, query, and params
 */
export const xssSanitizer = (req, res, next) => {
  const sanitizeValue = (obj) => {
    if (!obj || typeof obj !== 'object') return;
    for (const key in obj) {
      if (Object.prototype.hasOwnProperty.call(obj, key)) {
        if (typeof obj[key] === 'string') {
          obj[key] = xss(obj[key]);
        } else if (typeof obj[key] === 'object') {
          sanitizeValue(obj[key]);
        }
      }
    }
  };
  if (req.body) sanitizeValue(req.body);
  if (req.query) sanitizeValue(req.query);
  if (req.params) sanitizeValue(req.params);
  next();
};

// Global rate limiter: 500 requests per 15 minutes
export const globalRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 500,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    status: 'fail',
    message: 'Too many requests from this IP. Please try again in 15 minutes.',
  },
});

// Auth rate limiter: 15 attempts per 15 minutes (login, register, verification)
export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    status: 'fail',
    message: 'Too many security-sensitive attempts. Please wait 15 minutes before retrying.',
  },
});
