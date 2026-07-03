import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import {
  BookOpen, Edit3, User, LogIn, LogOut, Check,
  AlertCircle, Shield, Bookmark, Clock, MessageSquare, Heart
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

// Inline Markdown rendering helper for the Read pane
const renderSimpleMarkdown = (text) => {
  if (!text) return '';
  return text
    .replace(/^# (.*$)/gim, '<h1 class="text-xl font-bold mt-4 mb-2">$1</h1>')
    .replace(/^## (.*$)/gim, '<h2 class="text-lg font-bold mt-3 mb-1.5">$1</h2>')
    .replace(/\*\*(.*)\*\*/gim, '<strong>$1</strong>')
    .replace(/\*(.*)\*/gim, '<em>$1</em>')
    .replace(/`([^`]+)`/g, '<code class="bg-slate-100 dark:bg-zinc-800 px-1 py-0.5 rounded font-mono text-xs">$1</code>')
    .split('\n\n').map(p => `<p class="mb-3 text-sm leading-relaxed">${p}</p>`).join('');
};

const AllInOne = () => {
  const { user, login, logout, refreshUser } = useAuth();
  const [activeTab, setActiveTab] = useState('read'); // 'read', 'write', 'account'
  
  // Auth Form States
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authSuccess, setAuthSuccess] = useState(false);

  // Read Feed States
  const [posts, setPosts] = useState([]);
  const [selectedPost, setSelectedPost] = useState(null);
  const [feedLoading, setFeedLoading] = useState(false);
  const [newComment, setNewComment] = useState('');
  const [comments, setComments] = useState([]);
  
  // Write Form States
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('');
  const [categories, setCategories] = useState([]);
  const [writeError, setWriteError] = useState('');
  const [writeSuccess, setWriteSuccess] = useState(false);
  const [writeLoading, setWriteLoading] = useState(false);

  // Load Feed and Categories on Mount
  useEffect(() => {
    fetchFeed();
    fetchCategories();
  }, []);

  const fetchFeed = async () => {
    setFeedLoading(true);
    try {
      const res = await api.get('/posts');
      setPosts(res.data.data.posts);
    } catch (err) {
      console.error('Failed to fetch posts');
    } finally {
      setFeedLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const res = await api.get('/categories');
      setCategories(res.data.data.categories);
      if (res.data.data.categories.length > 0) {
        setCategory(res.data.data.categories[0]._id);
      }
    } catch (err) {
      console.error('Failed to fetch categories');
    }
  };

  // Quick Login Helper
  const handleQuickLogin = async (roleEmail) => {
    setAuthError('');
    try {
      await login(roleEmail, 'password123');
      setAuthSuccess(true);
      setTimeout(() => setAuthSuccess(false), 2000);
      setActiveTab('write'); // switch to editor directly on login
    } catch (err) {
      setAuthError('Quick login failed. Make sure server is running and seeded.');
    }
  };

  // Standard Login
  const handleFormLogin = async (e) => {
    e.preventDefault();
    setAuthError('');
    try {
      await login(email, password);
      setAuthSuccess(true);
      setEmail('');
      setPassword('');
      setTimeout(() => setAuthSuccess(false), 2000);
      setActiveTab('write');
    } catch (err) {
      setAuthError(err.response?.data?.message || 'Invalid email or password.');
    }
  };

  // Fetch comments for a selected post
  const fetchComments = async (postId) => {
    try {
      const res = await api.get(`/comments/post/${postId}`);
      setComments(res.data.data.comments);
    } catch (err) {
      console.error('Failed to load comments');
    }
  };

  // Handle Post Click
  const handleSelectPost = async (post) => {
    setSelectedPost(post);
    fetchComments(post._id);
    // Log reading history if logged in
    if (user) {
      try {
        await api.get(`/posts/slug/${post.slug}`);
      } catch (err) {
        console.error(err);
      }
    }
  };

  // Submit Comment
  const handleCommentSubmit = async (e) => {
    e.preventDefault();
    if (!newComment.trim() || !selectedPost) return;
    try {
      const res = await api.post('/comments', {
        post: selectedPost._id,
        content: newComment
      });
      setComments(prev => [res.data.data.comment, ...prev]);
      setNewComment('');
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to submit comment.');
    }
  };

  // Like Post
  const handleLikePost = async (post, e) => {
    e.stopPropagation();
    if (!user) {
      alert('Please log in under the Account tab to like articles.');
      return;
    }
    try {
      await api.post(`/posts/like/${post._id}`);
      // Refresh feed
      fetchFeed();
      if (selectedPost && selectedPost._id === post._id) {
        setSelectedPost(prev => ({
          ...prev,
          likes: prev.likes.includes(user.id) 
            ? prev.likes.filter(id => id !== user.id)
            : [...prev.likes, user.id]
        }));
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Write & Publish Post
  const handlePublishPost = async (e) => {
    e.preventDefault();
    setWriteError('');
    setWriteSuccess(false);

    if (!user) {
      setWriteError('You must be logged in to write a blog post.');
      return;
    }
    if (!['Admin', 'Editor', 'Author'].includes(user.role)) {
      setWriteError('Your current role (Reader) does not have permission to write blogs. Please quick-login as an Author or Admin.');
      return;
    }
    if (!title.trim() || !content.trim()) {
      setWriteError('Title and Content are required.');
      return;
    }

    setWriteLoading(true);
    try {
      await api.post('/posts', {
        title,
        content,
        category,
        status: 'Published',
        summary: content.slice(0, 150) + '...'
      });
      setWriteSuccess(true);
      setTitle('');
      setContent('');
      fetchFeed(); // immediately reload feed
      setTimeout(() => {
        setWriteSuccess(false);
        setActiveTab('read'); // slide back to read feed to see new post!
      }, 1500);
    } catch (err) {
      setWriteError(err.response?.data?.message || 'Failed to publish post.');
    } finally {
      setWriteLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto py-6 px-4 space-y-6">
      
      {/* 🚀 SUPER CONSOLE NAVIGATION STATUS */}
      <div className="glass-card p-4 flex flex-col sm:flex-row items-center justify-between gap-4 border border-rose-100">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-rose-100 text-rose-600 rounded-xl">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-extrabold text-sm text-slate-800 dark:text-zinc-100">All-in-One Console</h2>
            <p className="text-[10px] text-slate-500">Read, Write, and Switch Roles instantly on one single page.</p>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          {user ? (
            <div className="flex items-center space-x-3 bg-slate-100/50 dark:bg-zinc-800/40 px-3 py-1.5 rounded-xl border border-slate-200/50">
              <img
                src={user.profile?.avatar || 'https://cdn-icons-png.flaticon.com/512/3135/3135715.png'}
                alt="avatar"
                className="w-6 h-6 rounded-full object-cover border border-primary-500"
              />
              <div className="text-left">
                <div className="text-xs font-bold text-slate-800 dark:text-zinc-200">@{user.username}</div>
                <div className="text-[9px] font-semibold text-rose-500 uppercase tracking-wider">{user.role}</div>
              </div>
              <button
                onClick={logout}
                className="p-1 text-slate-400 hover:text-red-500"
                title="Log Out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <span className="text-xs text-rose-500 font-semibold bg-rose-50 border border-rose-100 px-3 py-1.5 rounded-xl">
              Not Logged In (Viewing as Guest)
            </span>
          )}
        </div>
      </div>

      {/* 🎛️ TAB CONTROL SWITCHES */}
      <div className="flex bg-slate-200/50 dark:bg-zinc-900/60 p-1.5 rounded-2xl max-w-md mx-auto border border-slate-200/20">
        <button
          onClick={() => setActiveTab('read')}
          className={`flex-1 flex items-center justify-center space-x-2 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'read'
              ? 'bg-white dark:bg-zinc-800 shadow-md text-slate-800 dark:text-zinc-100'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>📖 Read Feed</span>
        </button>

        <button
          onClick={() => setActiveTab('write')}
          className={`flex-1 flex items-center justify-center space-x-2 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'write'
              ? 'bg-white dark:bg-zinc-800 shadow-md text-slate-800 dark:text-zinc-100'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Edit3 className="w-4 h-4" />
          <span>✍️ Write Blog</span>
        </button>

        <button
          onClick={() => setActiveTab('account')}
          className={`flex-1 flex items-center justify-center space-x-2 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'account'
              ? 'bg-white dark:bg-zinc-800 shadow-md text-slate-800 dark:text-zinc-100'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <User className="w-4 h-4" />
          <span>👤 Account & Auth</span>
        </button>
      </div>

      {/* 🎚️ WORKSPACE CONTENT PANELS */}
      <div className="min-h-[60vh]">
        <AnimatePresence mode="wait">
          
          {/* TAB 1: READ FEED */}
          {activeTab === 'read' && (
            <motion.div
              key="read-tab"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start"
            >
              {/* Blog listings */}
              <div className="md:col-span-1 space-y-4">
                <h3 className="font-extrabold text-sm text-slate-700 uppercase tracking-wider mb-2">Published Articles</h3>
                
                {feedLoading ? (
                  <div className="space-y-4">
                    {[1, 2].map(n => <div key={n} className="h-24 bg-slate-200 dark:bg-zinc-800 rounded-2xl animate-pulse"></div>)}
                  </div>
                ) : posts.length === 0 ? (
                  <div className="p-8 text-center text-slate-400 glass-card">No blogs found. Publish one under the write tab!</div>
                ) : (
                  <div className="space-y-3 max-h-[70vh] overflow-y-auto pr-1">
                    {posts.map(post => (
                      <div
                        key={post._id}
                        onClick={() => handleSelectPost(post)}
                        className={`glass-card p-4 text-left cursor-pointer transition-all hover:border-primary-400 ${
                          selectedPost?._id === post._id ? 'border-primary-500 bg-white/70 shadow-md' : 'border-slate-100/50'
                        }`}
                      >
                        <span className="text-[9px] font-bold text-primary-600 uppercase">{post.category?.name || 'Category'}</span>
                        <h4 className="font-bold text-xs text-slate-800 dark:text-zinc-200 mt-1 line-clamp-1">{post.title}</h4>
                        <p className="text-[10px] text-slate-500 line-clamp-2 mt-1">{post.summary || post.content}</p>
                        
                        <div className="flex justify-between items-center mt-3 pt-2 border-t border-slate-100/60 text-[9px] text-slate-400">
                          <span>By @{post.author.username}</span>
                          <button
                            onClick={(e) => handleLikePost(post, e)}
                            className="flex items-center space-x-1 hover:text-red-500 transition-colors"
                          >
                            <Heart className={`w-3.5 h-3.5 ${post.likes?.includes(user?.id) ? 'fill-red-500 text-red-500' : ''}`} />
                            <span>{post.likes?.length || 0}</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Selected Blog Details & Comments Panel */}
              <div className="md:col-span-2">
                {selectedPost ? (
                  <div className="glass-card p-6 space-y-6 text-left border border-slate-200/50 bg-white/60">
                    <div className="space-y-2 border-b border-slate-200/60 pb-4">
                      <span className="px-2.5 py-0.5 bg-rose-50 text-rose-600 border border-rose-100 rounded text-[9px] font-bold uppercase">
                        {selectedPost.category?.name || 'Technology'}
                      </span>
                      <h1 className="text-xl font-extrabold text-slate-800 dark:text-zinc-100">{selectedPost.title}</h1>
                      <div className="flex items-center space-x-2 text-[10px] text-slate-400">
                        <span>Published by @{selectedPost.author.username}</span>
                        <span>•</span>
                        <span>{selectedPost.estimatedReadingTime || 2} min read</span>
                        <span>•</span>
                        <span>{selectedPost.views} views</span>
                      </div>
                    </div>

                    {/* Blog Body content */}
                    <div 
                      className="prose dark:prose-invert max-w-none text-slate-600 dark:text-zinc-350"
                      dangerouslySetInnerHTML={{ __html: renderSimpleMarkdown(selectedPost.content) }}
                    />

                    {/* Like Trigger action */}
                    <div className="flex items-center space-x-4 border-t border-b border-slate-100 py-3">
                      <button
                        onClick={(e) => handleLikePost(selectedPost, e)}
                        className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:border-red-200 hover:bg-red-50 text-xs font-semibold text-slate-600 transition-all"
                      >
                        <Heart className={`w-4 h-4 ${selectedPost.likes?.includes(user?.id) ? 'fill-red-500 text-red-500' : ''}`} />
                        <span>{selectedPost.likes?.includes(user?.id) ? 'Liked' : 'Like'} ({selectedPost.likes?.length || 0})</span>
                      </button>
                    </div>

                    {/* Inline Comment thread */}
                    <div className="space-y-4">
                      <h4 className="font-bold text-xs text-slate-700 uppercase tracking-wider flex items-center space-x-1.5">
                        <MessageSquare className="w-4 h-4 text-primary-500" />
                        <span>Discussion Forum ({comments.length})</span>
                      </h4>

                      {/* Comment compose area */}
                      {user ? (
                        <form onSubmit={handleCommentSubmit} className="flex gap-2">
                          <input
                            type="text"
                            required
                            value={newComment}
                            onChange={(e) => setNewComment(e.target.value)}
                            placeholder="Write a public comment response..."
                            className="flex-1 px-3 py-2 border rounded-xl bg-slate-50/50 border-slate-200 text-xs focus:outline-none focus:ring-1 focus:ring-primary-500"
                          />
                          <button
                            type="submit"
                            className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-xs font-bold shadow-md shadow-primary-500/10"
                          >
                            Post
                          </button>
                        </form>
                      ) : (
                        <div className="text-[10px] text-slate-500 bg-slate-100/50 p-3 rounded-xl border">
                          Please log in under the Account tab to join the discussion.
                        </div>
                      )}

                      {/* Comments List */}
                      <div className="space-y-3 pt-2">
                        {comments.length === 0 ? (
                          <p className="text-[10px] text-slate-400">No comments yet. Start the conversation!</p>
                        ) : (
                          comments.map(c => (
                            <div key={c._id} className="p-3 bg-white/40 border border-slate-100 rounded-xl space-y-1 text-[11px]">
                              <div className="flex justify-between items-center">
                                <span className="font-bold text-slate-700">@{c.author.username}</span>
                                <span className="text-[9px] text-slate-400">{new Date(c.createdAt).toLocaleDateString()}</span>
                              </div>
                              <p className="text-slate-500 leading-relaxed">{c.content}</p>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="glass-card p-12 text-center text-slate-400 border border-slate-100">
                    <BookOpen className="w-12 h-12 mx-auto opacity-30 mb-2" />
                    <span>Select an article from the list to read it and join the discussions.</span>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* TAB 2: WRITE BLOG */}
          {activeTab === 'write' && (
            <motion.div
              key="write-tab"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="max-w-2xl mx-auto"
            >
              {!user ? (
                <div className="glass-card p-8 text-center space-y-4 border border-rose-100">
                  <AlertCircle className="w-12 h-12 text-rose-500 mx-auto" />
                  <h3 className="font-bold text-slate-800 text-sm">Authentication Required</h3>
                  <p className="text-xs text-slate-500">You must be logged in as an Author or Admin to write blogs.</p>
                  <button
                    onClick={() => setActiveTab('account')}
                    className="px-4 py-2 bg-rose-500 hover:bg-rose-600 text-white rounded-xl text-xs font-bold shadow-md"
                  >
                    Go to Account / Login Tab
                  </button>
                </div>
              ) : !['Admin', 'Editor', 'Author'].includes(user.role) ? (
                <div className="glass-card p-8 text-center space-y-4 border border-rose-100">
                  <Shield className="w-12 h-12 text-amber-500 mx-auto" />
                  <h3 className="font-bold text-slate-800 text-sm">Role Restriction</h3>
                  <p className="text-xs text-slate-500">Your current role (Reader) does not have writing permissions.</p>
                  <p className="text-[10px] text-slate-400">Please switch your login account to an **Author** or **Admin** under the Account tab.</p>
                  <button
                    onClick={() => setActiveTab('account')}
                    className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-bold"
                  >
                    Switch Roles
                  </button>
                </div>
              ) : (
                <div className="glass-card p-6 space-y-4 text-left">
                  <h3 className="font-extrabold text-sm text-slate-800">Write New Article</h3>

                  {writeError && (
                    <div className="flex items-center space-x-2 bg-red-50 text-red-600 p-3 rounded-xl text-xs border border-red-100">
                      <AlertCircle className="w-4 h-4" />
                      <span>{writeError}</span>
                    </div>
                  )}

                  {writeSuccess && (
                    <div className="flex items-center space-x-2 bg-emerald-50 text-emerald-600 p-3 rounded-xl text-xs border border-emerald-100">
                      <Check className="w-4 h-4" />
                      <span>Article successfully published! Redirecting to feed...</span>
                    </div>
                  )}

                  <form onSubmit={handlePublishPost} className="space-y-4">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-500">Article Title</label>
                      <input
                        type="text"
                        required
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="Enter title..."
                        className="w-full px-3 py-2 border rounded-xl bg-slate-50/50 border-slate-200 text-xs focus:outline-none focus:ring-1 focus:ring-primary-500"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-500">Category</label>
                      <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        className="w-full px-3 py-2 border rounded-xl bg-slate-50/50 border-slate-200 text-xs focus:outline-none focus:ring-1 focus:ring-primary-500"
                      >
                        {categories.map(cat => (
                          <option key={cat._id} value={cat._id}>{cat.name}</option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-500">Content (Markdown supported)</label>
                      <textarea
                        required
                        value={content}
                        onChange={(e) => setContent(e.target.value)}
                        placeholder="Write your article text here..."
                        className="w-full h-64 px-3 py-2 border rounded-xl bg-slate-50/50 border-slate-200 text-xs resize-none focus:outline-none focus:ring-1 focus:ring-primary-500 font-sans"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={writeLoading}
                      className="w-full py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-xs font-bold shadow-lg shadow-primary-500/10 transition-all"
                    >
                      {writeLoading ? 'Publishing...' : 'Publish Article Now'}
                    </button>
                  </form>
                </div>
              )}
            </motion.div>
          )}

          {/* TAB 3: ACCOUNT & AUTHENTICATION */}
          {activeTab === 'account' && (
            <motion.div
              key="account-tab"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto"
            >
              {/* Account Overview / Quick Switch Role */}
              <div className="glass-card p-6 space-y-6 text-left">
                <h3 className="font-extrabold text-sm text-slate-800 dark:text-zinc-200">Interactive Role Switcher</h3>
                <p className="text-[11px] text-slate-500">
                  Switch roles instantly to test permissions. In a production product, roles are assigned by the server, but we provide this developer panel for rapid workspace evaluations.
                </p>

                <div className="space-y-3">
                  {[
                    { label: 'System Admin (Full site backups & moderations)', email: 'admin@blogger.com' },
                    { label: 'Blog Author (Creates/schedules AI posts)', email: 'author@blogger.com' },
                    { label: 'Content Editor (Moderates comment queues)', email: 'editor@blogger.com' },
                    { label: 'Reader Client (Likes, saves, and comments)', email: 'reader@blogger.com' }
                  ].map((roleInfo, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleQuickLogin(roleInfo.email)}
                      className={`w-full text-left p-3.5 border rounded-xl text-xs font-medium flex justify-between items-center transition-all ${
                        user?.email === roleInfo.email
                          ? 'border-primary-500 bg-primary-50/50 font-bold text-primary-600'
                          : 'border-slate-100 hover:border-slate-200 hover:bg-slate-50 bg-white/40'
                      }`}
                    >
                      <span>{roleInfo.label}</span>
                      {user?.email === roleInfo.email && <Check className="w-4 h-4 text-primary-500" />}
                    </button>
                  ))}
                </div>
              </div>

              {/* Login Form / User Stats */}
              <div className="glass-card p-6 space-y-6 text-left">
                {user ? (
                  <div className="space-y-4">
                    <h3 className="font-extrabold text-sm text-slate-800 dark:text-zinc-200">My Profile Stats</h3>
                    <div className="p-4 bg-slate-100/40 rounded-xl space-y-3 text-xs border border-slate-200/50">
                      <div className="flex justify-between border-b pb-2">
                        <span className="text-slate-400">Full Name</span>
                        <span className="font-bold text-slate-700">{user.name}</span>
                      </div>
                      <div className="flex justify-between border-b pb-2">
                        <span className="text-slate-400">Email Address</span>
                        <span className="font-bold text-slate-700">{user.email}</span>
                      </div>
                      <div className="flex justify-between border-b pb-2">
                        <span className="text-slate-400">Current Role</span>
                        <span className="font-bold text-rose-500 uppercase tracking-wider">{user.role}</span>
                      </div>
                    </div>
                    <button
                      onClick={logout}
                      className="w-full py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold shadow-md shadow-red-500/10 transition-all"
                    >
                      Log Out Account
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleFormLogin} className="space-y-4">
                    <h3 className="font-extrabold text-sm text-slate-800 dark:text-zinc-200">Manual Login</h3>
                    
                    {authError && (
                      <div className="flex items-center space-x-2 bg-red-50 text-red-600 p-3 rounded-xl text-xs border border-red-100">
                        <AlertCircle className="w-4 h-4" />
                        <span>{authError}</span>
                      </div>
                    )}

                    {authSuccess && (
                      <div className="flex items-center space-x-2 bg-emerald-50 text-emerald-600 p-3 rounded-xl text-xs border border-emerald-100">
                        <Check className="w-4 h-4" />
                        <span>Login Successful! Redirecting...</span>
                      </div>
                    )}

                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-500">Email Address</label>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="name@example.com"
                        className="w-full px-3 py-2 border rounded-xl bg-slate-50/50 border-slate-200 text-xs focus:outline-none focus:ring-1 focus:ring-primary-500"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-500">Password</label>
                      <input
                        type="password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full px-3 py-2 border rounded-xl bg-slate-50/50 border-slate-200 text-xs focus:outline-none focus:ring-1 focus:ring-primary-500"
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-xs font-bold shadow-lg shadow-primary-500/10 transition-all"
                    >
                      Log In
                    </button>
                  </form>
                )}
              </div>
            </motion.div>
          )}

        </AnimatePresence>
      </div>

    </div>
  );
};

export default AllInOne;
