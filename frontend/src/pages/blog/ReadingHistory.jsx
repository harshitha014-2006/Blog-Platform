import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import Sidebar from '../../components/common/Sidebar';
import { Clock, Eye, BookOpen } from 'lucide-react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';

const ReadingHistory = () => {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const res = await api.get('/users/reading-history');
      setHistory(res.data.data.history);
    } catch (err) {
      console.error('Failed to fetch reading history');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto py-8 px-4 md:px-8">
      <div className="flex flex-col md:flex-row gap-8">
        
        {/* Workspace Sidebar */}
        <Sidebar />

        {/* READING HISTORY LIST */}
        <div className="flex-1 space-y-6">
          <div className="border-b border-slate-200 dark:border-zinc-800 pb-4">
            <h1 className="text-2xl font-bold text-slate-800 dark:text-zinc-100 flex items-center space-x-2">
              <Clock className="w-6 h-6 text-primary-500" />
              <span>Reading History</span>
            </h1>
            <p className="text-xs text-slate-500 dark:text-zinc-400">
              Articles you have recently opened or read.
            </p>
          </div>

          {loading ? (
            <div className="space-y-4 animate-pulse">
              {[1, 2].map(n => (
                <div key={n} className="h-28 bg-slate-200 dark:bg-zinc-800 rounded-2xl"></div>
              ))}
            </div>
          ) : history.length === 0 ? (
            <div className="p-12 text-center text-slate-400 glass-card">
              <BookOpen className="w-10 h-10 mx-auto mb-2 opacity-50" />
              <span>Your reading history is currently empty.</span>
            </div>
          ) : (
            <div className="space-y-4">
              {history.map((item) => (
                <motion.div
                  key={item._id}
                  layout
                  className="glass-card p-6 flex justify-between items-center gap-4 hover:shadow-lg transition-all"
                >
                  <div className="space-y-2">
                    <div className="text-[10px] font-bold text-slate-400">
                      Opened: {new Date(item.lastRead).toLocaleString()}
                    </div>
                    <Link to={`/blog/${item.post?.slug}`} className="block">
                      <h4 className="font-bold text-slate-800 dark:text-zinc-200 hover:text-primary-600 transition-colors">
                        {item.post?.title}
                      </h4>
                    </Link>
                    <div className="flex items-center space-x-4 text-[10px] text-slate-400">
                      <span>By @{item.post?.author?.username}</span>
                      <span className="flex items-center space-x-1">
                        <Clock className="w-3 h-3" />
                        <span>{item.post?.estimatedReadingTime} min read</span>
                      </span>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ReadingHistory;
