import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import CommentSection from '../../components/blog/CommentSection';
import {
  Clock, Eye, Heart, BookOpen, Share2, Bookmark, Copy, Twitter,
  Linkedin, Languages, ArrowLeft, Lock, ArrowRight, ShieldCheck
} from 'lucide-react';
import { motion } from 'framer-motion';

const BlogDetail = () => {
  const { slug } = useParams();
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  // Blog content states
  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Password protected states
  const [passwordRequired, setPasswordRequired] = useState(false);
  const [postPassword, setPostPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');

  // Interaction states
  const [liked, setLiked] = useState(false);
  const [likesCount, setLikesCount] = useState(0);
  const [bookmarked, setBookmarked] = useState(false);
  const [isFollowing, setIsFollowing] = useState(false);
  
  // UI Scroll progress
  const [scrollProgress, setScrollProgress] = useState(0);

  // AI Translation states
  const [targetLang, setTargetLang] = useState('Spanish');
  const [translateLoading, setTranslateLoading] = useState(false);
  const [translatedText, setTranslatedText] = useState('');

  useEffect(() => {
    fetchPostData();
  }, [slug]);

  // Track page scroll progress for the progress bar
  useEffect(() => {
    const handleScroll = () => {
      const totalScroll = document.documentElement.scrollHeight - window.innerHeight;
      const progress = totalScroll > 0 ? (window.scrollY / totalScroll) * 100 : 0;
      setScrollProgress(progress);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const fetchPostData = async (passwordInput = '') => {
    setLoading(true);
    setError('');
    setPasswordError('');
    try {
      const params = {};
      if (passwordInput) params.password = passwordInput;

      const res = await api.get(`/posts/slug/${slug}`, { params });
      
      if (res.data.passwordRequired) {
        setPasswordRequired(true);
        setPost(res.data);
      } else {
        setPasswordRequired(false);
        const data = res.data.data.post;
        setPost(data);
        setLikesCount(data.likes.length);
        
        // Setup initial interaction states if logged in
        if (user) {
          setLiked(data.likes.includes(user._id));
          setIsFollowing(data.author.followers.includes(user._id));
          
          // Fetch bookmarks list to check if bookmarked
          const bookRes = await api.get('/users/bookmarks');
          const isBook = bookRes.data.data.bookmarks.some(b => b._id === data._id);
          setBookmarked(isBook);

          // Update reading history log
          api.post('/users/reading-history', { postId: data._id, progress: 0 });
        }
      }
    } catch (err) {
      if (err.response?.status === 403) {
        setPasswordError('Incorrect password entered.');
      } else {
        setError('Article not found.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordSubmit = (e) => {
    e.preventDefault();
    if (postPassword) {
      fetchPostData(postPassword);
    }
  };

  const handleToggleLike = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    try {
      const res = await api.post(`/posts/${post._id}/like`);
      setLiked(res.data.liked);
      setLikesCount(res.data.likesCount);
    } catch (err) {
      console.error('Failed to toggle like');
    }
  };

  const handleToggleBookmark = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    try {
      const res = await api.post(`/users/bookmark/${post._id}`);
      setBookmarked(res.data.bookmarked);
    } catch (err) {
      console.error('Failed to toggle bookmark');
    }
  };

  const handleToggleFollow = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    try {
      const res = await api.post(`/users/follow/${post.author._id}`);
      setIsFollowing(res.data.following);
    } catch (err) {
      console.error('Failed to follow author');
    }
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    alert('Link copied to clipboard.');
  };

  const handleAITranslate = async () => {
    setTranslateLoading(true);
    try {
      const res = await api.post('/ai/translate', {
        text: post.content,
        targetLanguage: targetLang
      });
      setTranslatedText(res.data.data.translatedText);
    } catch (err) {
      alert('AI Translation failed.');
    } finally {
      setTranslateLoading(false);
    }
  };

  // Convert markdown into simple HTML list
  const renderMarkdown = (text) => {
    if (!text) return '';
    let html = text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

    // Headings
    html = html.replace(/^### (.*$)/gim, '<h3 class="text-lg font-bold mt-4 mb-2 text-slate-800 dark:text-zinc-200">$1</h3>');
    html = html.replace(/^## (.*$)/gim, '<h2 class="text-xl font-bold mt-6 mb-3 text-slate-800 dark:text-zinc-200">$1</h2>');
    html = html.replace(/^# (.*$)/gim, '<h1 class="text-2xl font-bold mt-8 mb-4 text-slate-800 dark:text-zinc-200">$1</h1>');

    // Bold & Italic
    html = html.replace(/\*\*(.*)\*\*/gim, '<strong>$1</strong>');
    html = html.replace(/\*(.*)\*/gim, '<em>$1</em>');

    // Code Blocks
    html = html.replace(/```([\s\S]*?)```/gm, '<pre class="bg-slate-100 dark:bg-zinc-800/40 p-4 rounded-lg my-4 overflow-x-auto text-xs font-mono border border-slate-200 dark:border-zinc-850">$1</pre>');
    html = html.replace(/`([^`]+)`/g, '<code class="bg-slate-100 dark:bg-zinc-800/40 px-1.5 py-0.5 rounded text-xs font-mono">$1</code>');

    // Lists
    html = html.replace(/^\s*-\s+(.*)/gim, '<li class="ml-6 list-disc text-sm">$1</li>');

    // Paragraphs & Line Breaks
    html = html.replace(/\n$/gim, '<br />');
    html = html.split('\n\n').map(p => p.trim().startsWith('<h') || p.trim().startsWith('<li') || p.trim().startsWith('<pre') ? p : `<p class="mb-4 text-sm leading-relaxed">${p}</p>`).join('');

    return html;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin"></div>
      </div>
    );
  }

  if (error || !post) {
    return (
      <div className="text-center py-20">
        <p className="text-red-500 font-bold text-xl">{error || 'Article not found.'}</p>
        <Link to="/" className="text-primary-600 hover:underline flex items-center justify-center mt-4">
          <ArrowLeft className="w-4 h-4 mr-2" />
          <span>Back to Home</span>
        </Link>
      </div>
    );
  }

  /* Password Verification Screen */
  if (passwordRequired) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center px-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-md glass-card p-8 space-y-6"
        >
          <div className="text-center space-y-2">
            <div className="flex justify-center">
              <Lock className="w-12 h-12 text-red-500 animate-bounce" />
            </div>
            <h2 className="text-2xl font-bold text-slate-800 dark:text-zinc-100">Password Protected</h2>
            <p className="text-sm text-slate-500">
              The author has restricted access to this article. Please provide the access password to read.
            </p>
          </div>

          {passwordError && (
            <div className="flex items-center space-x-2 bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 p-3 rounded-lg text-xs border border-red-100 dark:border-red-900/30">
              <span>{passwordError}</span>
            </div>
          )}

          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            <input
              type="password"
              placeholder="Enter password"
              value={postPassword}
              onChange={(e) => setPostPassword(e.target.value)}
              className="w-full text-center px-4 py-2 border rounded-xl bg-slate-100/40 dark:bg-zinc-800/30 border-slate-200 dark:border-zinc-800 text-sm focus:outline-none focus:ring-1 focus:ring-primary-500"
              required
            />
            <button
              type="submit"
              className="w-full flex items-center justify-center space-x-2 py-2 rounded-xl text-white bg-primary-600 hover:bg-primary-700 transition-all font-medium text-sm"
            >
              <span>Verify Password</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </motion.div>
      </div>
    );
  }

  return (
    <>
      {/* Floating Progress Bar */}
      <div
        className="fixed top-0 left-0 h-1 bg-primary-600 dark:bg-primary-500 z-50 transition-all duration-75"
        style={{ width: `${scrollProgress}%` }}
      ></div>

      <div className="max-w-7xl mx-auto py-8 px-4 md:px-8 space-y-8">
        
        {/* Cover Photo */}
        {post.featuredImage && (
          <div className="w-full h-80 md:h-[400px] rounded-2xl overflow-hidden border border-slate-200 dark:border-zinc-850 shadow-lg">
            <img src={post.featuredImage} alt={post.title} className="w-full h-full object-cover" />
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* ARTICLE CONTENT */}
          <div className="lg:col-span-2 space-y-8">
            <div className="space-y-4">
              <span className="px-3 py-1 bg-primary-50 dark:bg-primary-950/20 text-primary-600 dark:text-primary-400 rounded-full text-xs font-semibold">
                {post.category?.name}
              </span>
              <h1 className="text-3xl md:text-4xl font-extrabold text-slate-800 dark:text-zinc-100 tracking-tight leading-tight">
                {post.title}
              </h1>
              
              <div className="flex items-center space-x-4 text-xs text-slate-400">
                <span className="flex items-center space-x-1">
                  <Clock className="w-4 h-4" />
                  <span>{post.estimatedReadingTime} min read</span>
                </span>
                <span className="flex items-center space-x-1">
                  <Eye className="w-4 h-4" />
                  <span>{post.views} views</span>
                </span>
              </div>
            </div>

            {/* AI TRANSLATE CONTROLS */}
            <div className="flex items-center space-x-2 bg-slate-100/50 dark:bg-zinc-900/40 p-3 rounded-xl border border-slate-200/40 dark:border-zinc-800/40 w-fit">
              <Languages className="w-4 h-4 text-primary-600 dark:text-primary-400" />
              <span className="text-xs font-semibold text-slate-600 dark:text-zinc-300">AI Auto-Translate:</span>
              <select
                value={targetLang}
                onChange={(e) => setTargetLang(e.target.value)}
                className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-850 px-2 py-0.5 rounded text-xs focus:outline-none dark:text-zinc-200"
              >
                <option value="Spanish">Spanish</option>
                <option value="French">French</option>
                <option value="Hindi">Hindi</option>
                <option value="German">German</option>
                <option value="Chinese">Chinese</option>
              </select>
              <button
                onClick={handleAITranslate}
                disabled={translateLoading}
                className="px-2.5 py-0.5 bg-primary-600 hover:bg-primary-700 text-white rounded text-xs font-semibold"
              >
                {translateLoading ? 'Translating...' : 'Go'}
              </button>
              {translatedText && (
                <button
                  onClick={() => setTranslatedText('')}
                  className="text-xs text-red-500 hover:underline pl-2 font-semibold"
                >
                  Reset
                </button>
              )}
            </div>

            {/* MAIN ARTICLE BODY */}
            <motion.div
              layout
              className="prose dark:prose-invert max-w-none prose-slate"
              dangerouslySetInnerHTML={{ __html: renderMarkdown(translatedText || post.content) }}
            />

            {/* TAGS */}
            {post.tags && post.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-4 border-t border-slate-100 dark:border-zinc-800/40">
                {post.tags.map(tag => (
                  <span key={tag} className="px-2.5 py-1 bg-slate-100 dark:bg-zinc-900 text-xs text-slate-500 dark:text-zinc-400 rounded-lg">
                    #{tag}
                  </span>
                ))}
              </div>
            )}

            {/* NESTED COMMENTS SECTION */}
            <div className="border-t border-slate-200 dark:border-zinc-800/60 pt-8">
              <CommentSection postId={post._id} postAuthorId={post.author._id} />
            </div>
          </div>

          {/* SIDEBAR METRICS / AUTHOR INFO */}
          <div className="space-y-6">
            
            {/* AUTHOR PROFILE CARD */}
            <div className="glass-card p-6 space-y-4">
              <div className="flex items-center space-x-3">
                <img
                  src={post.author.profile.avatar || 'https://cdn-icons-png.flaticon.com/512/3135/3135715.png'}
                  alt={post.author.name}
                  className="w-12 h-12 rounded-full object-cover border border-slate-200 dark:border-zinc-800"
                />
                <div>
                  <h4 className="font-bold text-slate-800 dark:text-zinc-200">{post.author.name}</h4>
                  <p className="text-xs text-slate-400">@{post.author.username}</p>
                </div>
              </div>

              {post.author.profile.bio && (
                <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
                  {post.author.profile.bio}
                </p>
              )}

              <div className="flex justify-between items-center text-xs text-slate-500">
                <span>{post.author.followers.length} Followers</span>
                {user && user._id !== post.author._id && (
                  <button
                    onClick={handleToggleFollow}
                    className={`px-3 py-1 rounded-full text-xs font-semibold transition-all ${
                      isFollowing
                        ? 'border border-slate-200 dark:border-zinc-800 text-slate-600 hover:bg-slate-50'
                        : 'bg-primary-600 text-white hover:bg-primary-700'
                    }`}
                  >
                    {isFollowing ? 'Unfollow' : 'Follow'}
                  </button>
                )}
              </div>
            </div>

            {/* ACTIONS CARD */}
            <div className="glass-card p-6 space-y-4">
              <h3 className="font-bold text-slate-800 dark:text-zinc-200">Article Engagement</h3>
              
              <div className="flex items-center justify-between">
                {/* Likes engagement */}
                <button
                  onClick={handleToggleLike}
                  className={`flex items-center space-x-1.5 px-4 py-2 border rounded-xl text-xs font-medium transition-all ${
                    liked
                      ? 'bg-red-50 dark:bg-red-950/20 text-red-500 border-red-200 dark:border-red-900/30 font-bold'
                      : 'bg-white dark:bg-zinc-900 border-slate-200 dark:border-zinc-850 hover:bg-slate-50 text-slate-500'
                  }`}
                >
                  <Heart className="w-4 h-4" />
                  <span>{likesCount} Likes</span>
                </button>

                {/* Bookmark Toggle */}
                <button
                  onClick={handleToggleBookmark}
                  className={`p-2 border rounded-xl transition-all ${
                    bookmarked
                      ? 'bg-primary-50 dark:bg-primary-950/20 text-primary-600 border-primary-200 font-bold'
                      : 'bg-white dark:bg-zinc-900 border-slate-200 dark:border-zinc-850 hover:bg-slate-50 text-slate-500'
                  }`}
                  title="Bookmark Article"
                >
                  <Bookmark className="w-4 h-4" />
                </button>
              </div>

              {/* Share links */}
              <div className="border-t border-slate-100 dark:border-zinc-800/40 pt-3 space-y-2">
                <p className="text-xs font-semibold text-slate-500">Share Article</p>
                <div className="flex space-x-2">
                  <button
                    onClick={handleCopyLink}
                    className="p-2 border rounded-lg bg-slate-50 hover:bg-slate-100 dark:bg-zinc-900 dark:border-zinc-800 text-slate-500 dark:text-zinc-400"
                    title="Copy Link"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                  <a
                    href={`https://twitter.com/intent/tweet?url=${encodeURIComponent(window.location.href)}&text=${encodeURIComponent(post.title)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 border rounded-lg bg-slate-50 hover:bg-slate-100 dark:bg-zinc-900 dark:border-zinc-800 text-slate-500 dark:text-zinc-400"
                    title="Share on Twitter"
                  >
                    <Twitter className="w-4 h-4" />
                  </a>
                  <a
                    href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(window.location.href)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 border rounded-lg bg-slate-50 hover:bg-slate-100 dark:bg-zinc-900 dark:border-zinc-800 text-slate-500 dark:text-zinc-400"
                    title="Share on LinkedIn"
                  >
                    <Linkedin className="w-4 h-4" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default BlogDetail;
