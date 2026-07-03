import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { Sun, Moon, Search, Menu, X, Feather, User as UserIcon, LayoutDashboard, LogOut, Settings, Bookmark } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const Navbar = () => {
  const { user, logout, isAuthenticated } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery('');
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const getDashboardLink = () => {
    if (!user) return '/';
    if (user.role === 'Admin') return '/admin';
    if (user.role === 'Editor') return '/editor-dashboard';
    if (user.role === 'Author') return '/dashboard';
    return '/reader-dashboard';
  };

  return (
    <nav className="sticky top-0 z-50 w-full glass shadow-sm transition-all duration-300 px-4 md:px-8 py-3">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        
        {/* LOGO */}
        <Link to="/" className="flex items-center space-x-2 text-2xl font-bold tracking-tight bg-gradient-to-r from-primary-600 to-indigo-600 dark:from-primary-400 dark:to-indigo-400 bg-clip-text text-transparent">
          <Feather className="w-6 h-6 text-primary-500 dark:text-primary-400 animate-pulse" />
          <span>Blogger</span>
        </Link>

        {/* SEARCH BAR (DESKTOP) */}
        <form onSubmit={handleSearchSubmit} className="hidden md:flex items-center relative w-80">
          <input
            type="text"
            placeholder="AI semantic search..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-1.5 rounded-full text-sm bg-slate-100/60 dark:bg-zinc-800/40 border border-slate-200 dark:border-zinc-800 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 dark:text-zinc-200 transition-all"
          />
          <Search className="absolute left-3 w-4 h-4 text-slate-400 dark:text-zinc-500" />
        </form>

        {/* CONTROLS & NAV LINKS */}
        <div className="flex items-center space-x-4">
          {/* Theme Toggle */}
          <button
            onClick={toggleTheme}
            className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-zinc-800/60 text-slate-600 dark:text-zinc-300 transition-colors"
          >
            {theme === 'dark' ? <Sun className="w-5 h-5 text-amber-400" /> : <Moon className="w-5 h-5" />}
          </button>

          {/* Navigation Links */}
          <div className="hidden md:flex items-center space-x-4">
            <Link to="/" className="text-sm font-medium text-slate-600 dark:text-zinc-300 hover:text-primary-600 dark:hover:text-primary-400 transition-colors">
              Explore
            </Link>

            {isAuthenticated ? (
              <>
                {['Admin', 'Editor', 'Author'].includes(user.role) && (
                  <Link
                    to="/write"
                    className="flex items-center space-x-1.5 bg-primary-600 hover:bg-primary-700 text-white px-4 py-1.5 rounded-full text-sm font-medium transition-all shadow-md shadow-primary-500/10 hover:shadow-primary-500/20 active:scale-95"
                  >
                    <Feather className="w-4 h-4" />
                    <span>Write</span>
                  </Link>
                )}

                {/* Profile Dropdown */}
                <div className="relative">
                  <button
                    onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                    className="flex items-center space-x-2 p-1 rounded-full hover:bg-slate-100 dark:hover:bg-zinc-800/60 transition-colors"
                  >
                    <img
                      src={user.profile.avatar || 'https://cdn-icons-png.flaticon.com/512/3135/3135715.png'}
                      alt={user.name}
                      className="w-8 h-8 rounded-full border border-slate-200 dark:border-zinc-800 object-cover"
                    />
                  </button>

                  <AnimatePresence>
                    {profileDropdownOpen && (
                      <>
                        {/* Overlay to close dropdown */}
                        <div className="fixed inset-0 z-10" onClick={() => setProfileDropdownOpen(false)}></div>
                        
                        <motion.div
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: 10 }}
                          transition={{ duration: 0.15 }}
                          className="absolute right-0 mt-2 w-56 rounded-xl shadow-xl bg-white dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800 z-20 py-2"
                        >
                          <div className="px-4 py-2 border-b border-slate-100 dark:border-zinc-800">
                            <p className="text-sm font-bold text-slate-800 dark:text-zinc-100 truncate">{user.name}</p>
                            <p className="text-xs text-slate-500 dark:text-zinc-400 truncate">@{user.username}</p>
                          </div>
                          
                          <Link
                            to={`/profile/${user.username}`}
                            onClick={() => setProfileDropdownOpen(false)}
                            className="flex items-center space-x-2 px-4 py-2 text-sm text-slate-600 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800/40"
                          >
                            <UserIcon className="w-4 h-4" />
                            <span>My Profile</span>
                          </Link>

                          <Link
                            to={getDashboardLink()}
                            onClick={() => setProfileDropdownOpen(false)}
                            className="flex items-center space-x-2 px-4 py-2 text-sm text-slate-600 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800/40"
                          >
                            <LayoutDashboard className="w-4 h-4" />
                            <span>Dashboard</span>
                          </Link>

                          <Link
                            to="/bookmarks"
                            onClick={() => setProfileDropdownOpen(false)}
                            className="flex items-center space-x-2 px-4 py-2 text-sm text-slate-600 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800/40"
                          >
                            <Bookmark className="w-4 h-4" />
                            <span>Bookmarks</span>
                          </Link>

                          <Link
                            to="/settings"
                            onClick={() => setProfileDropdownOpen(false)}
                            className="flex items-center space-x-2 px-4 py-2 text-sm text-slate-600 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800/40"
                          >
                            <Settings className="w-4 h-4" />
                            <span>Settings</span>
                          </Link>

                          <hr className="my-1 border-slate-100 dark:border-zinc-800" />
                          
                          <button
                            onClick={() => {
                              setProfileDropdownOpen(false);
                              handleLogout();
                            }}
                            className="flex items-center space-x-2 w-full text-left px-4 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/20"
                          >
                            <LogOut className="w-4 h-4" />
                            <span>Log Out</span>
                          </button>
                        </motion.div>
                      </>
                    )}
                  </AnimatePresence>
                </div>
              </>
            ) : (
              <div className="flex items-center space-x-3">
                <Link
                  to="/login"
                  className="text-sm font-medium text-slate-600 dark:text-zinc-300 hover:text-primary-600 dark:hover:text-primary-400"
                >
                  Log In
                </Link>
                <Link
                  to="/register"
                  className="bg-primary-600 hover:bg-primary-700 text-white px-4 py-1.5 rounded-full text-sm font-medium transition-all shadow-md active:scale-95"
                >
                  Sign Up
                </Link>
              </div>
            )}
          </div>

          {/* MOBILE MENU BUTTON */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 rounded-full hover:bg-slate-100 dark:hover:bg-zinc-800/60 text-slate-600 dark:text-zinc-300"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* MOBILE DRAWER */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden mt-4 pt-4 border-t border-slate-200 dark:border-zinc-800 space-y-3"
          >
            <form onSubmit={handleSearchSubmit} className="relative w-full mb-3">
              <input
                type="text"
                placeholder="AI search..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-1.5 rounded-full text-sm bg-slate-100/60 dark:bg-zinc-800/40 border border-slate-200 dark:border-zinc-800 focus:outline-none"
              />
              <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
            </form>

            <Link
              to="/"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-sm font-medium text-slate-600 dark:text-zinc-300 hover:text-primary-600"
            >
              Explore
            </Link>

            {isAuthenticated ? (
              <>
                {['Admin', 'Editor', 'Author'].includes(user.role) && (
                  <Link
                    to="/write"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block py-2 text-sm font-medium text-primary-600 dark:text-primary-400"
                  >
                    Write Blog
                  </Link>
                )}
                <Link
                  to={`/profile/${user.username}`}
                  onClick={() => setMobileMenuOpen(false)}
                  className="block py-2 text-sm font-medium text-slate-600 dark:text-zinc-300 hover:text-primary-600"
                >
                  My Profile
                </Link>
                <Link
                  to={getDashboardLink()}
                  onClick={() => setMobileMenuOpen(false)}
                  className="block py-2 text-sm font-medium text-slate-600 dark:text-zinc-300 hover:text-primary-600"
                >
                  Dashboard
                </Link>
                <Link
                  to="/bookmarks"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block py-2 text-sm font-medium text-slate-600 dark:text-zinc-300 hover:text-primary-600"
                >
                  Bookmarks
                </Link>
                <Link
                  to="/settings"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block py-2 text-sm font-medium text-slate-600 dark:text-zinc-300 hover:text-primary-600"
                >
                  Settings
                </Link>
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    handleLogout();
                  }}
                  className="block w-full text-left py-2 text-sm font-medium text-red-600 dark:text-red-400"
                >
                  Log Out
                </button>
              </>
            ) : (
              <div className="flex flex-col space-y-2 pt-2 pb-4">
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full text-center py-2 text-sm font-medium border border-slate-200 dark:border-zinc-800 rounded-full text-slate-600 dark:text-zinc-300"
                >
                  Log In
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full text-center py-2 text-sm font-medium bg-primary-600 rounded-full text-white"
                >
                  Sign Up
                </Link>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
};

export default Navbar;
