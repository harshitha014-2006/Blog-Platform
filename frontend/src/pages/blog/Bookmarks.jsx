import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import Sidebar from '../../components/common/Sidebar';
import { Bookmark, Clock, Eye, Trash } from 'lucide-react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';

const Bookmarks = () => {
  const [bookmarks, setBookmarks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchBookmarks();
  }, []);

  const fetchBookmarks = async () => {
    setLoading(true);
    try {
      const res = await api.get('/users/bookmarks');
      setBookmarks(res.data.data.bookmarks);
    } catch (err) {
      console.error('Failed to fetch bookmarks');
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveBookmark = async (id, e) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      await api.post(`/users/bookmark/${id}`);
      setBookmarks(prev => prev.filter(b => b._id !== id));
    } catch (err) {
      console.error('Failed to remove bookmark');
    }
  };

  return (
    <div className="max-w-7xl mx-auto py-8 px-4 md:px-8">
      <div className="flex flex-col md:flex-row gap-8">
        
        {/* Workspace Sidebar */}
        <Sidebar />

        {/* BOOKMARKS LIST */}
        <div className="flex-1 space-y-6">
          <div className="border-b border-slate-200 dark:border-zinc-800 pb-4">
            <h1 className="text-2xl font-bold text-slate-800 dark:text-zinc-100 flex items-center space-x-2">
              <Bookmark className="w-6 h-6 text-primary-500" />
              <span>My Bookmarked Articles</span>
            </h1>
            <p className="text-xs text-slate-500 dark:text-zinc-400">
              Articles you have saved to read later.
            </p>
          </div>

          {loading ? (
            <div className="space-y-4 animate-pulse">
              {[1, 2].map(n => (
                <div key={n} className="h-28 bg-slate-200 dark:bg-zinc-800 rounded-2xl"></div>
              ))}
            </div>
          ) : bookmarks.length === 0 ? (
            <div className="p-12 text-center text-slate-400 glass-card">
              <Bookmark className="w-10 h-10 mx-auto mb-2 opacity-50" />
              <span>You haven't bookmarked any articles yet.</span>
            </div>
          ) : (
            <div className="space-y-4">
              {bookmarks.map((post) => (
                <motion.div
                  key={post._id}
                  layout
                  className="glass-card p-6 flex justify-between items-center gap-4 hover:shadow-lg transition-all"
                >
                  <div className="space-y-2">
                    <div className="text-[10px] font-bold text-primary-600 uppercase">
                      {post.category?.name || 'Blog'}
                    </div>
                    <Link to={`/blog/${post.slug}`} className="block">
                      <h4 className="font-bold text-slate-800 dark:text-zinc-200 hover:text-primary-600 transition-colors">
                        {post.title}
                      </h4>
                    </Link>
                    <div className="flex items-center space-x-4 text-[10px] text-slate-400">
                      <span>By @{post.author.username}</span>
                      <span className="flex items-center space-x-1">
                        <Clock className="w-3 h-3" />
                        <span>{post.estimatedReadingTime} min read</span>
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={(e) => handleRemoveBookmark(post._id, e)}
                    className="p-2 text-slate-400 hover:text-red-500 rounded-lg border border-transparent hover:border-slate-200 hover:bg-slate-50 dark:hover:bg-red-950/20"
                    title="Remove Bookmark"
                  >
                    <Trash className="w-4 h-4" />
                  </button>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Bookmarks;
