import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';

// Components
import Navbar from './components/common/Navbar';
import Footer from './components/common/Footer';
import PrivateRoute from './components/common/PrivateRoute';
import RoleRoute from './components/common/RoleRoute';

// Pages
import BlogList from './pages/blog/BlogList';
import BlogDetail from './pages/blog/BlogDetail';
import CreateBlog from './pages/blog/CreateBlog';
import EditBlog from './pages/blog/EditBlog';
import Bookmarks from './pages/blog/Bookmarks';
import ReadingHistory from './pages/blog/ReadingHistory';

import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import ForgotPassword from './pages/auth/ForgotPassword';
import ResetPassword from './pages/auth/ResetPassword';

import UserProfile from './pages/profile/UserProfile';
import Settings from './pages/profile/Settings';

import AuthorDashboard from './pages/dashboard/AuthorDashboard';
import AdminDashboard from './pages/dashboard/AdminDashboard';
import AllInOne from './pages/AllInOne';

// Static pages
import {
  About, FAQ, Contact, Roadmap, Changelog, PrivacyPolicy, Terms
} from './pages/static/StaticPages';

const NotFound = () => (
  <div className="min-h-[60vh] flex flex-col items-center justify-center space-y-4 px-4">
    <h2 className="text-4xl font-extrabold text-slate-800 dark:text-zinc-100">404</h2>
    <p className="text-sm text-slate-500">The page you are looking for does not exist.</p>
    <a href="/" className="px-4 py-2 bg-primary-600 text-white rounded-xl text-xs font-semibold">
      Go to Homepage
    </a>
  </div>
);

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <Router>
          <div className="flex flex-col min-h-screen bg-transparent text-slate-800 dark:text-zinc-100 transition-colors duration-300 relative z-0">
            {/* Animated Mesh Background */}
            <div className="mesh-bg">
              <div className="mesh-circle-1"></div>
              <div className="mesh-circle-2"></div>
            </div>
            {/* Header Navbar */}
            <Navbar />

            {/* Main Application Shell */}
            <main className="flex-grow max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6">
              <Routes>
                {/* Public Listing and Details */}
                <Route path="/" element={<AllInOne />} />
                <Route path="/blog/:slug" element={<BlogDetail />} />
                <Route path="/profile/:username" element={<UserProfile />} />

                {/* Authentication routes */}
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route path="/reset-password" element={<ResetPassword />} />

                {/* Protected General Client routes */}
                <Route
                  path="/settings"
                  element={
                    <PrivateRoute>
                      <Settings />
                    </PrivateRoute>
                  }
                />
                <Route
                  path="/bookmarks"
                  element={
                    <PrivateRoute>
                      <Bookmarks />
                    </PrivateRoute>
                  }
                />
                <Route
                  path="/reading-history"
                  element={
                    <PrivateRoute>
                      <ReadingHistory />
                    </PrivateRoute>
                  }
                />

                {/* Protected Creator/Writing routes */}
                <Route
                  path="/write"
                  element={
                    <PrivateRoute>
                      <RoleRoute allowedRoles={['Admin', 'Editor', 'Author']}>
                        <CreateBlog />
                      </RoleRoute>
                    </PrivateRoute>
                  }
                />
                <Route
                  path="/write/:id"
                  element={
                    <PrivateRoute>
                      <RoleRoute allowedRoles={['Admin', 'Editor', 'Author']}>
                        <EditBlog />
                      </RoleRoute>
                    </PrivateRoute>
                  }
                />

                {/* Dashboards */}
                <Route
                  path="/dashboard"
                  element={
                    <PrivateRoute>
                      <RoleRoute allowedRoles={['Admin', 'Editor', 'Author']}>
                        <AuthorDashboard />
                      </RoleRoute>
                    </PrivateRoute>
                  }
                />
                <Route
                  path="/admin"
                  element={
                    <PrivateRoute>
                      <RoleRoute allowedRoles={['Admin']}>
                        <AdminDashboard />
                      </RoleRoute>
                    </PrivateRoute>
                  }
                />

                {/* Static pages */}
                <Route path="/about" element={<About />} />
                <Route path="/faq" element={<FAQ />} />
                <Route path="/contact" element={<Contact />} />
                <Route path="/roadmap" element={<Roadmap />} />
                <Route path="/changelog" element={<Changelog />} />
                <Route path="/privacy" element={<PrivacyPolicy />} />
                <Route path="/terms" element={<Terms />} />

                {/* 404 Route */}
                <Route path="*" element={<NotFound />} />
              </Routes>
            </main>

            {/* Footer */}
            <Footer />
          </div>
        </Router>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
