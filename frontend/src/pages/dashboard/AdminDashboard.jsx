import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import Sidebar from '../../components/common/Sidebar';
import {
  Users, AlertTriangle, ShieldCheck, Database, Calendar, Eye,
  Lock, Globe, Check, Trash, ShieldAlert, Download, RefreshCw
} from 'lucide-react';
import { motion } from 'framer-motion';

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState('stats'); // 'stats', 'users', 'reports', 'backup', 'logs'
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Tab Data States
  const [stats, setStats] = useState(null);
  const [usersList, setUsersList] = useState([]);
  const [reportsList, setReportsList] = useState([]);
  const [logsList, setLogsList] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [backupInfo, setBackupInfo] = useState(null);

  useEffect(() => {
    loadTabData();
  }, [activeTab, searchTerm]);

  const loadTabData = async () => {
    setLoading(true);
    setError('');
    try {
      if (activeTab === 'stats') {
        const res = await api.get('/analytics/platform');
        setStats(res.data.data);
      } else if (activeTab === 'users') {
        const params = searchTerm ? { search: searchTerm } : {};
        const res = await api.get('/admin/users', { params });
        setUsersList(res.data.data.users);
      } else if (activeTab === 'reports') {
        const res = await api.get('/admin/reports');
        setReportsList(res.data.data.reports);
      } else if (activeTab === 'logs') {
        const res = await api.get('/admin/logs');
        setLogsList(res.data.data.logs);
      }
    } catch (err) {
      setError('Failed to fetch data for tab: ' + activeTab);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateRole = async (userId, role) => {
    try {
      await api.put('/admin/users/role', { userId, role });
      alert(`User role updated to ${role}`);
      loadTabData();
    } catch (err) {
      alert('Failed to update user role.');
    }
  };

  const handleResolveReport = async (commentId, action) => {
    try {
      await api.post('/admin/reports/resolve', { commentId, action });
      alert(`Report resolved with action: ${action}`);
      loadTabData();
    } catch (err) {
      alert('Failed to resolve report.');
    }
  };

  const handleBackup = async () => {
    setLoading(true);
    try {
      const res = await api.post('/admin/backup');
      setBackupInfo(res.data.data);
      alert(res.data.message);
    } catch (err) {
      alert('Failed to create backup.');
    } finally {
      setLoading(false);
    }
  };

  const handleRestore = async () => {
    if (!backupInfo) return;
    setLoading(true);
    try {
      const res = await api.post('/admin/restore', { filename: backupInfo.filename });
      alert(res.data.message);
    } catch (err) {
      alert('Failed to restore database.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto py-8 px-4 md:px-8">
      <div className="flex flex-col md:flex-row gap-8">
        
        {/* Workspace Sidebar */}
        <Sidebar />

        {/* MAIN PANEL CONTENT */}
        <div className="flex-1 space-y-6">
          
          {/* Header */}
          <div className="flex justify-between items-center border-b border-slate-200 dark:border-zinc-800 pb-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-800 dark:text-zinc-100 flex items-center space-x-2">
                <ShieldAlert className="w-6 h-6 text-red-500" />
                <span>Admin Site Operations</span>
              </h1>
              <p className="text-xs text-slate-500 dark:text-zinc-400">
                Manage roles, user reports, system backups, and view logs.
              </p>
            </div>
          </div>

          {/* Tab Navigation buttons */}
          <div className="flex items-center space-x-2 overflow-x-auto pb-1 flex-wrap gap-2">
            {[
              { id: 'stats', label: 'Platform Stats', icon: Users },
              { id: 'users', label: 'User Roles', icon: Users },
              { id: 'reports', label: 'Moderation', icon: AlertTriangle },
              { id: 'backup', label: 'Backups', icon: Database },
              { id: 'logs', label: 'Audit Logs', icon: ShieldCheck }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id);
                  setSearchTerm('');
                }}
                className={`flex items-center space-x-1.5 px-4 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                  activeTab === tab.id
                    ? 'bg-primary-600 text-white shadow-md'
                    : 'bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-850 text-slate-600 dark:text-zinc-400'
                }`}
              >
                <tab.icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            ))}
          </div>

          {error && (
            <div className="bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 p-3 rounded-lg text-sm">
              {error}
            </div>
          )}

          {/* TAB CONTENTS */}
          <div className="glass-card p-6 min-h-[400px]">
            {loading && (
              <div className="flex items-center justify-center py-20">
                <div className="w-10 h-10 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin"></div>
              </div>
            )}

            {!loading && (
              <>
                {/* 1. STATS TAB */}
                {activeTab === 'stats' && stats && (
                  <div className="space-y-6">
                    <h3 className="text-sm font-bold text-slate-800 dark:text-zinc-200 uppercase tracking-wider mb-2">Metrics Summary</h3>
                    
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                      <div className="bg-slate-50/50 dark:bg-zinc-900/40 p-4 rounded-xl border border-slate-100 dark:border-zinc-850">
                        <p className="text-[10px] uppercase font-bold text-slate-400">Total Users</p>
                        <p className="text-xl font-black text-slate-800 dark:text-zinc-200">{stats.totalUsers}</p>
                      </div>
                      <div className="bg-slate-50/50 dark:bg-zinc-900/40 p-4 rounded-xl border border-slate-100 dark:border-zinc-850">
                        <p className="text-[10px] uppercase font-bold text-slate-400">Published Posts</p>
                        <p className="text-xl font-black text-slate-800 dark:text-zinc-200">{stats.totalPosts}</p>
                      </div>
                      <div className="bg-slate-50/50 dark:bg-zinc-900/40 p-4 rounded-xl border border-slate-100 dark:border-zinc-850">
                        <p className="text-[10px] uppercase font-bold text-slate-400">Platform Views</p>
                        <p className="text-xl font-black text-slate-800 dark:text-zinc-200">{stats.totalViews}</p>
                      </div>
                      <div className="bg-slate-50/50 dark:bg-zinc-900/40 p-4 rounded-xl border border-slate-100 dark:border-zinc-850">
                        <p className="text-[10px] uppercase font-bold text-slate-400">Comments Posted</p>
                        <p className="text-xl font-black text-slate-800 dark:text-zinc-200">{stats.totalComments}</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
                      {/* Categories table */}
                      <div className="space-y-2">
                        <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest">Category Distribution</h4>
                        <div className="border border-slate-100 dark:border-zinc-850 rounded-xl overflow-hidden text-xs">
                          {stats.categoryBreakdown?.map((cat, i) => (
                            <div key={i} className="flex justify-between p-3 border-b border-slate-100 dark:border-zinc-800/40 last:border-0 bg-white/40 dark:bg-zinc-900/10">
                              <span className="font-semibold text-slate-700 dark:text-zinc-300">{cat.categoryName}</span>
                              <span className="font-bold text-indigo-500">{cat.postCount} posts</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* User Growth table */}
                      <div className="space-y-2">
                        <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest">Monthly Signups</h4>
                        <div className="border border-slate-100 dark:border-zinc-850 rounded-xl overflow-hidden text-xs">
                          {stats.userGrowth?.slice(0, 5).map((g, i) => (
                            <div key={i} className="flex justify-between p-3 border-b border-slate-100 dark:border-zinc-800/40 last:border-0 bg-white/40 dark:bg-zinc-900/10">
                              <span className="font-semibold text-slate-700 dark:text-zinc-300">Month {g._id.month}/{g._id.year}</span>
                              <span className="font-bold text-indigo-500">{g.count} signups</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* 2. USERS TAB */}
                {activeTab === 'users' && (
                  <div className="space-y-4">
                    <div className="flex justify-between items-center flex-wrap gap-2">
                      <h3 className="text-sm font-bold text-slate-800 dark:text-zinc-200">System Users</h3>
                      <input
                        type="text"
                        placeholder="Search users..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="px-3 py-1.5 border rounded-lg bg-slate-50 dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 text-xs focus:outline-none w-48"
                      />
                    </div>

                    <div className="overflow-x-auto text-xs">
                      <table className="w-full text-left">
                        <thead>
                          <tr className="border-b border-slate-100 dark:border-zinc-800 pb-2 text-slate-400 uppercase font-semibold">
                            <th className="py-2">User</th>
                            <th className="py-2">Email</th>
                            <th className="py-2">Role</th>
                            <th className="py-2 text-right">Change Role</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/40">
                          {usersList.map((usr) => (
                            <tr key={usr._id} className="hover:bg-slate-50/50">
                              <td className="py-2.5 font-semibold text-slate-800 dark:text-zinc-300">
                                {usr.name} (@{usr.username})
                              </td>
                              <td className="py-2.5 text-slate-500">{usr.email}</td>
                              <td className="py-2.5">
                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                  usr.role === 'Admin' ? 'bg-red-50 text-red-600' :
                                  usr.role === 'Editor' ? 'bg-purple-50 text-purple-600' :
                                  usr.role === 'Author' ? 'bg-blue-50 text-blue-600' : 'bg-slate-50 text-slate-600'
                                }`}>
                                  {usr.role}
                                </span>
                              </td>
                              <td className="py-2.5 text-right">
                                <select
                                  value={usr.role}
                                  onChange={(e) => handleUpdateRole(usr._id, e.target.value)}
                                  className="px-2 py-1 border rounded bg-white dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 focus:outline-none"
                                >
                                  <option value="Admin">Admin</option>
                                  <option value="Editor">Editor</option>
                                  <option value="Author">Author</option>
                                  <option value="Reader">Reader</option>
                                </select>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* 3. MODERATION TAB */}
                {activeTab === 'reports' && (
                  <div className="space-y-4">
                    <h3 className="text-sm font-bold text-slate-800 dark:text-zinc-200">Moderation Queue</h3>
                    
                    {reportsList.length === 0 ? (
                      <p className="text-xs text-slate-400 text-center py-10">Moderation queue is empty. Good job!</p>
                    ) : (
                      <div className="space-y-4">
                        {reportsList.map((rep) => (
                          <div key={rep._id} className="bg-slate-50/50 dark:bg-zinc-950/20 p-4 rounded-xl border border-slate-100 dark:border-zinc-850 flex justify-between items-start gap-4">
                            <div className="space-y-1.5 text-xs">
                              <p className="font-bold text-slate-700 dark:text-zinc-300">
                                Commented by: {rep.author.name} on post "{rep.post?.title}"
                              </p>
                              <p className="text-slate-600 dark:text-zinc-400 italic">"{rep.content}"</p>
                              <div className="text-[10px] text-slate-400 space-y-0.5">
                                <p className="font-semibold text-red-500">Report details:</p>
                                {rep.reports.map((r, idx) => (
                                  <p key={idx}>- Reported for: {r.reason} by @{r.reporter.username}</p>
                                ))}
                              </div>
                            </div>

                            <div className="flex space-x-2 flex-shrink-0">
                              <button
                                onClick={() => handleResolveReport(rep._id, 'dismiss')}
                                className="flex items-center space-x-1 px-3 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-600 rounded-lg text-[10px] font-semibold border border-emerald-100"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>Dismiss</span>
                              </button>
                              <button
                                onClick={() => handleResolveReport(rep._id, 'delete')}
                                className="flex items-center space-x-1 px-3 py-1 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg text-[10px] font-semibold border border-red-100"
                              >
                                <Trash className="w-3.5 h-3.5" />
                                <span>Delete</span>
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* 4. BACKUPS TAB */}
                {activeTab === 'backup' && (
                  <div className="space-y-6 text-xs max-w-md">
                    <h3 className="text-sm font-bold text-slate-800 dark:text-zinc-200">Database Administration</h3>
                    <p className="text-slate-500">
                      Regularly backing up your blog database preserves versions, comments, user logs, and settings against data failures.
                    </p>

                    <div className="space-y-4">
                      <button
                        onClick={handleBackup}
                        className="flex items-center space-x-2 px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-xl font-semibold shadow-md"
                      >
                        <Download className="w-4 h-4" />
                        <span>Trigger DB Backup</span>
                      </button>

                      {backupInfo && (
                        <div className="p-4 bg-slate-50 dark:bg-zinc-950/20 border rounded-xl space-y-2 border-slate-100 dark:border-zinc-850">
                          <p className="font-bold text-slate-700 dark:text-zinc-300 flex items-center space-x-1.5">
                            <ShieldCheck className="w-4 h-4 text-emerald-500" />
                            <span>Backup Completed</span>
                          </p>
                          <p><strong>Filename:</strong> {backupInfo.filename}</p>
                          <p><strong>Size:</strong> {backupInfo.size}</p>
                          
                          <button
                            onClick={handleRestore}
                            className="flex items-center space-x-2 px-3 py-1.5 border hover:bg-slate-100/60 dark:hover:bg-zinc-800 rounded-lg text-[10px] font-semibold mt-2"
                          >
                            <RefreshCw className="w-3.5 h-3.5 text-primary-500" />
                            <span>Restore from this backup</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* 5. AUDIT LOGS TAB */}
                {activeTab === 'logs' && (
                  <div className="space-y-4">
                    <h3 className="text-sm font-bold text-slate-800 dark:text-zinc-200">Audit Logs</h3>
                    
                    <div className="overflow-x-auto text-[10px] font-mono">
                      <table className="w-full text-left">
                        <thead>
                          <tr className="border-b border-slate-100 dark:border-zinc-800 pb-2 text-slate-400 uppercase font-semibold">
                            <th className="py-2">Time</th>
                            <th className="py-2">User</th>
                            <th className="py-2">Action</th>
                            <th className="py-2">IP Address</th>
                            <th className="py-2">Details</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/40 text-slate-500">
                          {logsList.map((log) => (
                            <tr key={log._id} className="hover:bg-slate-50/50">
                              <td className="py-2.5 whitespace-nowrap">
                                {new Date(log.timestamp).toLocaleString()}
                              </td>
                              <td className="py-2.5 whitespace-nowrap">
                                {log.user ? `${log.user.name} (@${log.user.username})` : 'System'}
                              </td>
                              <td className="py-2.5 font-bold text-slate-700 dark:text-zinc-300">
                                {log.action}
                              </td>
                              <td className="py-2.5">{log.ipAddress || 'unknown'}</td>
                              <td className="py-2.5 max-w-xs truncate" title={JSON.stringify(log.details)}>
                                {JSON.stringify(log.details)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
