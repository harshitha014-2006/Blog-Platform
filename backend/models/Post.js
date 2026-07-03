import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const postSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Blog title is required'],
    trim: true,
    maxlength: [200, 'Title cannot exceed 200 characters'],
  },
  slug: {
    type: String,
    unique: true,
    lowercase: true,
  },
  content: {
    type: String,
    required: [true, 'Blog content is required'],
  },
  summary: {
    type: String,
    trim: true,
  },
  author: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  category: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category',
    required: true,
  },
  subCategory: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category',
    default: null,
  },
  tags: [{
    type: String,
    trim: true,
  }],
  featuredImage: {
    type: String,
    default: '',
  },
  estimatedReadingTime: {
    type: Number,
    default: 0,
  },
  status: {
    type: String,
    enum: ['Draft', 'Scheduled', 'Published', 'Archived'],
    default: 'Draft',
  },
  scheduledAt: {
    type: Date,
  },
  isPrivate: {
    type: Boolean,
    default: false,
  },
  password: {
    type: String,
    select: false,
  },
  isPinned: {
    type: Boolean,
    default: false,
  },
  isSoftDeleted: {
    type: Boolean,
    default: false,
    index: true,
  },
  views: {
    type: Number,
    default: 0,
  },
  likes: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  }],
  dislikes: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  }],
  sharesCount: {
    type: Number,
    default: 0,
  },
  versionHistory: [{
    version: { type: Number, required: true },
    title: { type: String, required: true },
    content: { type: String, required: true },
    summary: { type: String },
    updatedAt: { type: Date, default: Date.now },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  }],
  aiAnalysis: {
    contentScore: { type: Number, default: 0 },
    readabilityScore: { type: Number, default: 0 },
    toxicityScore: { type: Number, default: 0 },
    grammarSuggestions: [{ type: String }],
    seoSuggestions: [{ type: String }],
    internalLinks: [{ type: String }],
    keywords: [{ type: String }],
  },
}, {
  timestamps: true,
});

// Compound Indexes for fast searches and analytics query resolution
postSchema.index({ status: 1, isSoftDeleted: 1, createdAt: -1 });
postSchema.index({ title: 'text', content: 'text', tags: 'text' });

postSchema.pre('save', async function (next) {
  // Generate slug
  if (this.isModified('title')) {
    this.slug = this.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)+/g, '');
    
    // Add random suffix to ensure slug uniqueness
    const slugExists = await mongoose.models.Post.findOne({ slug: this.slug });
    if (slugExists && slugExists._id.toString() !== this._id.toString()) {
      this.slug = `${this.slug}-${Math.floor(1000 + Math.random() * 9000)}`;
    }
  }

  // Calculate estimated reading time (~200 words per minute)
  if (this.isModified('content')) {
    const wordsCount = this.content.trim().split(/\s+/).length;
    this.estimatedReadingTime = Math.ceil(wordsCount / 200);
  }

  // Hash blog access password if provided
  if (this.isModified('password') && this.password) {
    this.password = await bcrypt.hash(this.password, 12);
  }

  next();
});

postSchema.methods.comparePassword = async function (candidatePassword, postPassword) {
  return await bcrypt.compare(candidatePassword, postPassword);
};

const Post = mongoose.model('Post', postSchema);
export default Post;
