import mongoose from 'mongoose';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import Category from '../models/Category.js';
import Post from '../models/Post.js';
import Comment from '../models/Comment.js';

dotenv.config();

const categoriesData = [
  { name: 'Technology', description: 'Web development, hardware, security, and AI integrations.' },
  { name: 'Lifestyle', description: 'Travel, design, productivity, and work-life balance.' },
  { name: 'Health', description: 'Mental health, exercises, nutrition, and wellness.' },
];

const seedDB = async () => {
  try {
    // Connect to database
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/blogger_db');
    console.log('Database connected for seeding...');

    // Clear existing collections
    await User.deleteMany();
    await Category.deleteMany();
    await Post.deleteMany();
    await Comment.deleteMany();
    console.log('Collections cleared.');

    // 1. Create Categories
    const categories = [];
    for (const catData of categoriesData) {
      const cat = await Category.create(catData);
      categories.push(cat);
    }
    console.log('Categories seeded.');

    // 2. Create Users
    const hashedPassword = await bcrypt.hash('password123', 12);

    const admin = await User.create({
      name: 'System Admin',
      username: 'admin',
      email: 'admin@blogger.com',
      password: 'password123', // hooks hash it on save, wait we already hash in model, so raw string 'password123' is correct!
      role: 'Admin',
      isVerified: true,
      profile: {
        avatar: 'https://cdn-icons-png.flaticon.com/512/2206/2206368.png',
        bio: 'Core administrator of the Blogger platform.',
      },
    });

    const editor = await User.create({
      name: 'Content Editor',
      username: 'editor',
      email: 'editor@blogger.com',
      password: 'password123',
      role: 'Editor',
      isVerified: true,
      profile: {
        avatar: 'https://cdn-icons-png.flaticon.com/512/3135/3135823.png',
        bio: 'Responsible for categorizations and moderation queue.',
      },
    });

    const author = await User.create({
      name: 'Blog Author',
      username: 'author',
      email: 'author@blogger.com',
      password: 'password123',
      role: 'Author',
      isVerified: true,
      profile: {
        avatar: 'https://cdn-icons-png.flaticon.com/512/3135/3135715.png',
        bio: 'Passionate developer and full-time technical writer.',
      },
    });

    const reader = await User.create({
      name: 'Jane Reader',
      username: 'reader',
      email: 'reader@blogger.com',
      password: 'password123',
      role: 'Reader',
      isVerified: true,
      profile: {
        avatar: 'https://cdn-icons-png.flaticon.com/512/3135/3135789.png',
        bio: 'Tech enthusiast and avid reader.',
      },
    });

    console.log('Users seeded.');

    // 3. Create Posts
    const post1 = await Post.create({
      title: 'Getting Started with Gemini AI APIs in Node.js',
      content: `# Getting Started\n\nIntegrating LLMs into Express.js endpoints is straightforward. Using the Google Generative AI SDK, developers can fetch flash completions, summarize articles, and moderate user generated comments on the fly.\n\n## Example Code\n\n\`\`\`javascript\nconst genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);\n\`\`\n\nOptimizing latency involves using flash models like gemini-1.5-flash for real time user features.`,
      summary: 'Learn how to integrate the Gemini AI SDK to generate drafts, improve grammar, and moderate content inside Express.js backend endpoints.',
      author: author._id,
      category: categories[0]._id, // Technology
      tags: ['ai', 'nodejs', 'javascript'],
      featuredImage: 'https://images.unsplash.com/photo-1677442136019-21780efad99a?auto=format&fit=crop&q=80&w=800',
      status: 'Published',
      views: 124,
      likes: [reader._id],
    });

    const post2 = await Post.create({
      title: 'Advanced JWT Token Rotation for Secure Sessions',
      content: `# Token Security\n\nJWT access tokens should expire quickly (e.g. 15 minutes). Persisting user login states securely involves storing an HttpOnly, secure, SameSite refresh token in the browser cookies, which is rotated upon every access token request.\n\n## Benefits\n- Brute force protection\n- Token revocation capability\n- Mitigation of XSS leakages`,
      summary: 'Explore advanced cryptographic practices for session management, refresh token rotation, and cookie security in modern Node.js SaaS products.',
      author: author._id,
      category: categories[0]._id, // Technology
      tags: ['security', 'mongodb', 'saas'],
      featuredImage: 'https://images.unsplash.com/photo-1563986768609-322da13575f3?auto=format&fit=crop&q=80&w=800',
      status: 'Published',
      views: 89,
    });

    const post3 = await Post.create({
      title: '10 Productivity Tips for Remote Engineers',
      content: `# Productivity Tips\n\nWorking remotely requires structured schedules, ergonomic workspaces, and healthy boundaries between work and life.\n\n1. Establish regular work hours\n2. Configure keyboard shortcuts\n3. Take breaks and exercise`,
      summary: 'Simple, actionable productivity practices to avoid burnout and optimize your development workspace when working from home.',
      author: author._id,
      category: categories[1]._id, // Lifestyle
      tags: ['saas', 'productivity'],
      featuredImage: 'https://images.unsplash.com/photo-1501504905252-473c47e087f8?auto=format&fit=crop&q=80&w=800',
      status: 'Published',
      views: 45,
    });

    console.log('Posts seeded.');

    // 4. Create Comments
    const comment1 = await Comment.create({
      post: post1._id,
      author: reader._id,
      content: 'This is an incredibly helpful article! The simulated fallback approach you outlined is perfect for testing without incurring Gemini API cost.',
      aiToxicityStatus: 'Safe',
    });

    await Comment.create({
      post: post1._id,
      author: author._id,
      content: 'Thanks Jane! Glad it helped. Let me know if you run into any issues setting up the .env key.',
      parentComment: comment1._id,
      aiToxicityStatus: 'Safe',
    });

    console.log('Comments seeded.');
    console.log('Database successfully seeded!');
    process.exit(0);
  } catch (error) {
    console.error('Seeding Error:', error);
    process.exit(1);
  }
};

seedDB();
