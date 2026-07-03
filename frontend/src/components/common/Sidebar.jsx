import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { LayoutDashboard, FileText, FolderPlus, AlertTriangle, Users, ShieldAlert, Settings, Bookmark, Clock } from 'lucide-react';

const Sidebar = () => {
  const { user } = useAuth();

  if (!user) return null;

  const isAdmin = user.role === 'Admin';
  const isEditor = user.role === 'Editor';
  const isAuthor = user.role === 'Author';

  return (
    <aside className="w-full md:w-64 glass-card p-6 flex flex-col space-y-2 h-fit md:sticky md:top-24">
      <div className="mb-6 px-2">
        <h3 className="text-xs font-semibold text-slate-400 dark:text-zinc-500 uppercase tracking-widest">
          {user.role} workspace
        </h3>
        <p className="text-lg font-bold text-slate-800 dark:text-zinc-200">Navigation</p>
      </div>

      <nav className="space-y-1">
        {/* Core Dashboards */}
        {isAdmin && (
          <NavLink
            to="/admin"
            end
            className={({ isActive }) =>
              `flex items-center space-x-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${
                isActive
                  ? 'bg-primary-50 dark:bg-primary-950/20 text-primary-600 dark:text-primary-400 font-bold'
                  : 'text-slate-600 dark:text-zinc-400 hover:bg-slate-100/60 dark:hover:bg-zinc-800/30'
              }`
            }
          >
            <LayoutDashboard className="w-4 h-4" />
            <span>Admin Dashboard</span>
          </NavLink>
        )}

        {(isAuthor || isEditor) && (
          <NavLink
            to="/dashboard"
            end
            className={({ isActive }) =>
              `flex items-center space-x-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${
                isActive
                  ? 'bg-primary-50 dark:bg-primary-950/20 text-primary-600 dark:text-primary-400 font-bold'
                  : 'text-slate-600 dark:text-zinc-400 hover:bg-slate-100/60 dark:hover:bg-zinc-800/30'
              }`
            }
          >
            <LayoutDashboard className="w-4 h-4" />
            <span>Author Dashboard</span>
          </NavLink>
        )}

        {/* Common Editorial Links */}
        {(isAuthor || isEditor || isAdmin) && (
          <>
            <NavLink
              to="/dashboard/posts"
              className={({ isActive }) =>
                `flex items-center space-x-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-primary-50 dark:bg-primary-950/20 text-primary-600 dark:text-primary-400 font-bold'
                    : 'text-slate-600 dark:text-zinc-400 hover:bg-slate-100/60 dark:hover:bg-zinc-800/30'
                }`
              }
            >
              <FileText className="w-4 h-4" />
              <span>Manage Posts</span>
            </NavLink>

            <NavLink
              to="/dashboard/categories"
              className={({ isActive }) =>
                `flex items-center space-x-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-primary-50 dark:bg-primary-950/20 text-primary-600 dark:text-primary-400 font-bold'
                    : 'text-slate-600 dark:text-zinc-400 hover:bg-slate-100/60 dark:hover:bg-zinc-800/30'
                }`
              }
            >
              <FolderPlus className="w-4 h-4" />
              <span>Categories</span>
            </NavLink>
          </>
        )}

        {/* Moderation Queue */}
        {(isAdmin || isEditor) && (
          <NavLink
            to="/dashboard/reports"
            className={({ isActive }) =>
              `flex items-center space-x-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${
                isActive
                  ? 'bg-primary-50 dark:bg-primary-950/20 text-primary-600 dark:text-primary-400 font-bold'
                  : 'text-slate-600 dark:text-zinc-400 hover:bg-slate-100/60 dark:hover:bg-zinc-800/30'
              }`
            }
          >
            <AlertTriangle className="w-4 h-4" />
            <span>Moderation Queue</span>
          </NavLink>
        )}

        {/* Admin Specific Links */}
        {isAdmin && (
          <>
            <NavLink
              to="/admin/users"
              className={({ isActive }) =>
                `flex items-center space-x-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-primary-50 dark:bg-primary-950/20 text-primary-600 dark:text-primary-400 font-bold'
                    : 'text-slate-600 dark:text-zinc-400 hover:bg-slate-100/60 dark:hover:bg-zinc-800/30'
                }`
              }
            >
              <Users className="w-4 h-4" />
              <span>Manage Users</span>
            </NavLink>

            <NavLink
              to="/admin/logs"
              className={({ isActive }) =>
                `flex items-center space-x-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-primary-50 dark:bg-primary-950/20 text-primary-600 dark:text-primary-400 font-bold'
                    : 'text-slate-600 dark:text-zinc-400 hover:bg-slate-100/60 dark:hover:bg-zinc-800/30'
                }`
              }
            >
              <ShieldAlert className="w-4 h-4" />
              <span>Audit System Logs</span>
            </NavLink>
          </>
        )}

        {/* Reader Workspace */}
        {user.role === 'Reader' && (
          <>
            <NavLink
              to="/bookmarks"
              className={({ isActive }) =>
                `flex items-center space-x-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-primary-50 dark:bg-primary-950/20 text-primary-600 dark:text-primary-400 font-bold'
                    : 'text-slate-600 dark:text-zinc-400 hover:bg-slate-100/60 dark:hover:bg-zinc-800/30'
                }`
              }
            >
              <Bookmark className="w-4 h-4" />
              <span>My Bookmarks</span>
            </NavLink>

            <NavLink
              to="/reading-history"
              className={({ isActive }) =>
                `flex items-center space-x-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-primary-50 dark:bg-primary-950/20 text-primary-600 dark:text-primary-400 font-bold'
                    : 'text-slate-600 dark:text-zinc-400 hover:bg-slate-100/60 dark:hover:bg-zinc-800/30'
                }`
              }
            >
            <Clock className="w-4 h-4" />
            <span>Reading History</span>
          </NavLink>
        </>
      )}

        <NavLink
          to="/settings"
          className={({ isActive }) =>
            `flex items-center space-x-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${
              isActive
                ? 'bg-primary-50 dark:bg-primary-950/20 text-primary-600 dark:text-primary-400 font-bold'
                : 'text-slate-600 dark:text-zinc-400 hover:bg-slate-100/60 dark:hover:bg-zinc-800/30'
            }`
          }
        >
          <Settings className="w-4 h-4" />
          <span>Profile Settings</span>
        </NavLink>
      </nav>
    </aside>
  );
};

export default Sidebar;
