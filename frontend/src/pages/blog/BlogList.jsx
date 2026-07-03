import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../../services/api';
import { Search, Calendar, Clock, Heart, Eye, ArrowLeft, ArrowRight, Tag, BookOpen } from 'lucide-react';
import { motion } from 'framer-motion';

const BlogList = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [posts, setPosts] = useState([]);
  const [trending, setTrending] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);

  const queryPage = parseInt(searchParams.get('page'), 10) || 1;
  const querySearch = searchParams.get('search') || '';
  const queryCategory = searchParams.get('category') || '';
  const queryTag = searchParams.get('tag') || '';

  useEffect(() => {
    const fetchMetadata = async () => {
      try {
        const [catRes, trendRes] = await Promise.all([
          api.get('/categories'),
          api.get('/posts/trending'),
        ]);
        setCategories(catRes.data.data.categories);
        setTrending(trendRes.data.data.posts);
      } catch (err) {
        console.error('Failed to load metadata');
      }
    };
    fetchMetadata();
  }, []);

  useEffect(() => {
    const fetchPosts = async () => {
      setLoading(true);
      try {
        const params = {
          page: queryPage,
          limit: 6,
        };
        if (querySearch) params.search = querySearch;
        if (queryCategory) params.category = queryCategory;
        if (queryTag) params.tag = queryTag;

        const res = await api.get('/posts', { params });
        setPosts(res.data.data.posts);
        setTotal(res.data.total);
        setPages(res.data.pages);
      } catch (err) {
        console.error('Failed to fetch posts');
      } finally {
        setLoading(false);
      }
    };
    fetchPosts();
  }, [queryPage, querySearch, queryCategory, queryTag]);

  const handleCategorySelect = (slug) => {
    setSearchParams(prev => {
      if (slug) {
        prev.set('category', slug);
        prev.delete('tag');
      } else {
        prev.delete('category');
      }
      prev.set('page', 1);
      return prev;
    });
  };

  const handleTagSelect = (tag) => {
    setSearchParams(prev => {
      prev.set('tag', tag);
      prev.delete('category');
      prev.set('page', 1);
      return prev;
    });
  };

  const handlePageChange = (newPage) => {
    setSearchParams(prev => {
      prev.set('page', newPage);
      return prev;
    });
  };

  return (
    <div className="max-w-7xl mx-auto py-8 px-4 md:px-8 space-y-8">
      
      {/* Category Navigation Scroll */}
      <div className="flex items-center space-x-2 overflow-x-auto pb-3 scrollbar-hide border-b border-slate-200 dark:border-zinc-800">
        <button
          onClick={() => handleCategorySelect('')}
          className={`px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
            !queryCategory
              ? 'bg-primary-600 text-white shadow-md'
              : 'bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-850 hover:bg-slate-50'
          }`}
        >
          All Topics
        </button>
        {categories.map((cat) => (
          <button
            key={cat._id}
            onClick={() => handleCategorySelect(cat.slug)}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
              queryCategory === cat.slug
                ? 'bg-primary-600 text-white shadow-md'
                : 'bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-850 hover:bg-slate-50'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* LEFT & CENTER: BLOG CARDS */}
        <div className="lg:col-span-2 space-y-6">
          {loading ? (
            /* Skeletons */
            <div className="space-y-6">
              {[1, 2, 3].map((s) => (
                <div key={s} className="glass-card p-6 flex flex-col md:flex-row gap-6 animate-pulse">
                  <div className="w-full md:w-48 h-32 bg-slate-200 dark:bg-zinc-800 rounded-xl"></div>
                  <div className="flex-1 space-y-4 py-1">
                    <div className="h-4 bg-slate-200 dark:bg-zinc-800 rounded w-3/4"></div>
                    <div className="space-y-2">
                      <div className="h-3 bg-slate-200 dark:bg-zinc-800 rounded"></div>
                      <div className="h-3 bg-slate-200 dark:bg-zinc-800 rounded w-5/6"></div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : posts.length === 0 ? (
            <div className="text-center py-20 glass-card">
              <BookOpen className="w-12 h-12 text-slate-400 mx-auto mb-3" />
              <p className="text-lg font-bold text-slate-600 dark:text-zinc-400">No articles found.</p>
              <p className="text-sm text-slate-400">Try broadening your search keywords or topic filter.</p>
            </div>
          ) : (
            posts.map((post) => (
              <motion.article
                key={post._id}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass-card p-6 flex flex-col md:flex-row gap-6 hover:shadow-xl hover:shadow-slate-100/60 dark:hover:shadow-black/10 transition-all duration-300 group"
              >
                {post.featuredImage && (
                  <Link to={`/blog/${post.slug}`} className="w-full md:w-56 h-36 rounded-xl overflow-hidden flex-shrink-0 border border-slate-100 dark:border-zinc-850">
                    <img
                      src={post.featuredImage}
                      alt={post.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-all duration-500"
                    />
                  </Link>
                )}
                
                <div className="flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center space-x-2 text-[10px] font-bold text-primary-600 uppercase tracking-widest">
                      <span>{post.category?.name || 'Article'}</span>
                    </div>

                    <Link to={`/blog/${post.slug}`}>
                      <h2 className="text-xl font-bold text-slate-800 dark:text-zinc-200 group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors">
                        {post.title}
                      </h2>
                    </Link>

                    <p className="text-sm text-slate-500 dark:text-zinc-400 line-clamp-2">
                      {post.summary || post.content.slice(0, 150) + '...'}
                    </p>
                  </div>

                  {/* Card bottom: Author and statistics */}
                  <div className="flex items-center justify-between border-t border-slate-100 dark:border-zinc-800/40 pt-4 text-xs text-slate-400 flex-wrap gap-2">
                    <div className="flex items-center space-x-2">
                      <img
                        src={post.author.profile.avatar || 'https://cdn-icons-png.flaticon.com/512/3135/3135715.png'}
                        alt={post.author.name}
                        className="w-6 h-6 rounded-full object-cover"
                      />
                      <span className="font-semibold text-slate-600 dark:text-zinc-300">
                        {post.author.name}
                      </span>
                    </div>

                    <div className="flex items-center space-x-3">
                      <span className="flex items-center space-x-1">
                        <Clock className="w-3.5 h-3.5" />
                        <span>{post.estimatedReadingTime} min</span>
                      </span>
                      <span className="flex items-center space-x-1">
                        <Eye className="w-3.5 h-3.5" />
                        <span>{post.views}</span>
                      </span>
                      <span className="flex items-center space-x-1">
                        <Heart className="w-3.5 h-3.5 text-red-500" />
                        <span>{post.likes.length}</span>
                      </span>
                    </div>
                  </div>
                </div>
              </motion.article>
            ))
          )}

          {/* PAGINATION */}
          {pages > 1 && (
            <div className="flex justify-center items-center space-x-4 pt-6">
              <button
                onClick={() => handlePageChange(queryPage - 1)}
                disabled={queryPage === 1}
                className="p-2 border rounded-full bg-white dark:bg-zinc-900 border-slate-200 dark:border-zinc-850 hover:bg-slate-50 disabled:opacity-40"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <span className="text-xs font-semibold text-slate-500">
                Page {queryPage} of {pages}
              </span>
              <button
                onClick={() => handlePageChange(queryPage + 1)}
                disabled={queryPage === pages}
                className="p-2 border rounded-full bg-white dark:bg-zinc-900 border-slate-200 dark:border-zinc-850 hover:bg-slate-50 disabled:opacity-40"
              >
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: SIDEBAR METRICS */}
        <div className="space-y-6">
          
          {/* SEARCH SIDEBAR */}
          <div className="glass-card p-6 space-y-4">
            <h3 className="font-bold text-slate-800 dark:text-zinc-200 flex items-center space-x-2">
              <Search className="w-4 h-4 text-primary-500" />
              <span>Explore Content</span>
            </h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.target);
                setSearchParams(prev => {
                  prev.set('search', fd.get('q'));
                  prev.set('page', 1);
                  return prev;
                });
              }}
              className="relative flex items-center"
            >
              <input
                type="text"
                name="q"
                defaultValue={querySearch}
                placeholder="Search articles..."
                className="w-full pl-9 pr-3 py-1.5 border rounded-lg bg-slate-50/50 dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 text-xs focus:outline-none"
              />
              <Search className="absolute left-3 w-4 h-4 text-slate-400" />
            </form>
          </div>

          {/* TRENDING SIDEBAR */}
          <div className="glass-card p-6 space-y-4">
            <h3 className="font-bold text-slate-800 dark:text-zinc-200 flex items-center space-x-2">
              <BookOpen className="w-4 h-4 text-amber-500 animate-pulse" />
              <span>Trending Reads</span>
            </h3>
            <div className="space-y-3">
              {trending.map((trend, i) => (
                <div key={trend._id} className="flex space-x-3 items-start group">
                  <span className="text-xl font-bold text-slate-300 dark:text-zinc-700 w-6 text-center">
                    {i + 1}
                  </span>
                  <div className="space-y-1">
                    <Link to={`/blog/${trend.slug}`} className="text-xs font-semibold text-slate-700 dark:text-zinc-300 hover:text-primary-600 transition-colors line-clamp-2">
                      {trend.title}
                    </Link>
                    <p className="text-[10px] text-slate-400">
                      @{trend.authorDetails.username} &bull; {trend.estimatedReadingTime} min
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* POPULAR TAGS */}
          <div className="glass-card p-6 space-y-4">
            <h3 className="font-bold text-slate-800 dark:text-zinc-200 flex items-center space-x-2">
              <Tag className="w-4 h-4 text-indigo-500" />
              <span>Popular Tags</span>
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {['react', 'ai', 'nodejs', 'mongodb', 'security', 'saas', 'css', 'javascript'].map((tag) => (
                <button
                  key={tag}
                  onClick={() => handleTagSelect(tag)}
                  className={`px-2.5 py-1 rounded-lg text-xs transition-all ${
                    queryTag === tag
                      ? 'bg-primary-50 dark:bg-primary-950/20 text-primary-600 border border-primary-200'
                      : 'bg-slate-100/40 dark:bg-zinc-900 border border-transparent hover:border-slate-200'
                  }`}
                >
                  #{tag}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BlogList;
