import express from 'express';
import dotenv from 'dotenv';
import cookieParser from 'cookie-parser';
import path from 'path';

// Database & Config
import connectDB from './config/db.js';
import { startScheduler } from './utils/scheduler.js';

// Security Middlewares
import {
  setupHelmet,
  setupCors,
  setupMongoSanitize,
  xssSanitizer,
  globalRateLimiter,
} from './middleware/security.js';

// Error Handler
import { errorHandler, AppError } from './middleware/error.js';

// Routes
import authRoutes from './routes/auth.js';
import userRoutes from './routes/user.js';
import postRoutes from './routes/post.js';
import categoryRoutes from './routes/category.js';
import commentRoutes from './routes/comment.js';
import aiRoutes from './routes/ai.js';
import analyticsRoutes from './routes/analytics.js';
import adminRoutes from './routes/admin.js';

// Load Env variables
dotenv.config();

// Connect to Database
connectDB();

const app = express();

// Set up security headers
app.use(setupHelmet());

// Set up CORS
app.use(setupCors());

// Body parser
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Cookie parser
app.use(cookieParser());

// Sanitize data against MongoDB Query Injection
app.use(setupMongoSanitize());

// Sanitize input against XSS attacks
app.use(xssSanitizer);

// Rate Limiter
app.use('/api/', globalRateLimiter);

// Serve uploads folder statically for local storage fallback
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

// Mount API Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/comments', commentRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/admin', adminRoutes);

// Fallback Route for non-existent endpoints
app.all('*', (req, res, next) => {
  next(new AppError(`Can't find ${req.originalUrl} on this server!`, 404));
});

// Global Error Handler
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

// Start Server
app.listen(PORT, () => {
  console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
  
  // Start the background article schedule publisher
  startScheduler();
});
