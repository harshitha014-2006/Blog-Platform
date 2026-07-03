import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import Sidebar from '../../components/common/Sidebar';
import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement,
  LineElement, Title, Tooltip, Legend, Filler
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import {
  FileText, Eye, Heart, MessageSquare, Award, ArrowUpRight,
  PlusCircle, Edit
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';

// Register ChartJS elements
ChartJS.register(
  CategoryScale, LinearScale, PointElement, LineElement,
  Title, Tooltip, Legend, Filler
);

const AuthorDashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await api.get('/analytics/dashboard');
        setStats(res.data.data);
      } catch (err) {
        console.error('Failed to fetch dashboard stats');
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  const getChartData = () => {
    if (!stats || !stats.monthlyBreakdown) return { labels: [], datasets: [] };

    // Format labels: e.g. "Jul 2026"
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const labels = stats.monthlyBreakdown.map(item => `${months[item._id.month - 1]} ${item._id.year}`);
    const dataViews = stats.monthlyBreakdown.map(item => item.views);

    return {
      labels,
      datasets: [
        {
          fill: true,
          label: 'Views over Time',
          data: dataViews,
          borderColor: '#8b5cf6',
          backgroundColor: 'rgba(139, 92, 246, 0.1)',
          tension: 0.4,
        },
      ],
    };
  };

  const chartOptions = {
    responsive: true,
    plugins: {
      legend: { display: false },
    },
    scales: {
      y: { grid: { display: false } },
      x: { grid: { display: false } },
    },
  };

  return (
    <div className="max-w-7xl mx-auto py-8 px-4 md:px-8">
      <div className="flex flex-col md:flex-row gap-8">
        
        {/* Workspace Sidebar */}
        <Sidebar />

        {/* MAIN WORKSPACE CONTENT */}
        <div className="flex-1 space-y-6">
          <div className="flex justify-between items-center flex-wrap gap-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-800 dark:text-zinc-100 flex items-center space-x-2">
                <span>Welcome back, {user?.name}</span>
                <span className="text-primary-500 animate-pulse text-sm">✨</span>
              </h1>
              <p className="text-xs text-slate-500 dark:text-zinc-400">
                Track your article analytics and writing achievements.
              </p>
            </div>
            
            <Link
              to="/write"
              className="flex items-center space-x-1.5 bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-xl text-xs font-semibold shadow-md active:scale-95 transition-all"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Create Blog</span>
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 animate-pulse">
              {[1, 2, 3, 4].map(n => (
                <div key={n} className="h-24 bg-slate-200 dark:bg-zinc-800 rounded-2xl"></div>
              ))}
            </div>
          ) : (
            stats && (
              <>
                {/* Stats Cards */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="glass-card p-4 flex items-center space-x-3">
                    <div className="p-3 bg-blue-50 dark:bg-blue-950/20 text-blue-500 rounded-xl">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-xs text-slate-400 dark:text-zinc-500 font-semibold uppercase">Articles</p>
                      <p className="text-lg font-bold text-slate-800 dark:text-zinc-200">{stats.totalPosts}</p>
                    </div>
                  </div>

                  <div className="glass-card p-4 flex items-center space-x-3">
                    <div className="p-3 bg-violet-50 dark:bg-violet-950/20 text-violet-500 rounded-xl">
                      <Eye className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-xs text-slate-400 dark:text-zinc-500 font-semibold uppercase">Total Views</p>
                      <p className="text-lg font-bold text-slate-800 dark:text-zinc-200">{stats.totalViews}</p>
                    </div>
                  </div>

                  <div className="glass-card p-4 flex items-center space-x-3">
                    <div className="p-3 bg-red-50 dark:bg-red-950/20 text-red-500 rounded-xl">
                      <Heart className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-xs text-slate-400 dark:text-zinc-500 font-semibold uppercase">Likes</p>
                      <p className="text-lg font-bold text-slate-800 dark:text-zinc-200">{stats.totalLikes}</p>
                    </div>
                  </div>

                  <div className="glass-card p-4 flex items-center space-x-3">
                    <div className="p-3 bg-emerald-50 dark:bg-emerald-950/20 text-emerald-500 rounded-xl">
                      <MessageSquare className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-xs text-slate-400 dark:text-zinc-500 font-semibold uppercase">Comments</p>
                      <p className="text-lg font-bold text-slate-800 dark:text-zinc-200">{stats.totalComments}</p>
                    </div>
                  </div>
                </div>

                {/* Engagement Chart */}
                <div className="glass-card p-6">
                  <h3 className="text-sm font-bold text-slate-800 dark:text-zinc-200 mb-4">Traffic Performance</h3>
                  <div className="h-64">
                    <Line data={getChartData()} options={chartOptions} />
                  </div>
                </div>

                {/* Top Posts Table */}
                <div className="glass-card p-6">
                  <h3 className="text-sm font-bold text-slate-800 dark:text-zinc-200 mb-4">Highest Performing Articles</h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-100 dark:border-zinc-800 pb-2 text-slate-400 uppercase font-semibold">
                          <th className="py-2">Title</th>
                          <th className="py-2 text-center">Views</th>
                          <th className="py-2 text-center">Likes</th>
                          <th className="py-2 text-center">Date</th>
                          <th className="py-2 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/40 text-slate-600 dark:text-zinc-400">
                        {stats.topPosts?.map((post) => (
                          <tr key={post._id} className="hover:bg-slate-50/50 dark:hover:bg-zinc-900/10">
                            <td className="py-3 font-semibold text-slate-800 dark:text-zinc-300 max-w-xs truncate">
                              {post.title}
                            </td>
                            <td className="py-3 text-center">{post.views}</td>
                            <td className="py-3 text-center">{post.likes?.length || 0}</td>
                            <td className="py-3 text-center">
                              {new Date(post.createdAt).toLocaleDateString()}
                            </td>
                            <td className="py-3 text-right">
                              <div className="flex justify-end space-x-2">
                                <Link
                                  to={`/blog/${post.slug}`}
                                  className="p-1 hover:text-primary-600 border border-transparent hover:border-slate-200 rounded"
                                >
                                  <ArrowUpRight className="w-4.5 h-4.5" />
                                </Link>
                                <Link
                                  to={`/write/${post._id}`}
                                  className="p-1 hover:text-primary-600 border border-transparent hover:border-slate-200 rounded"
                                >
                                  <Edit className="w-4.5 h-4.5" />
                                </Link>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )
          )}
        </div>
      </div>
    </div>
  );
};

export default AuthorDashboard;
