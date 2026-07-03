import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { motion } from 'framer-motion';
import { Mail, Lock, AlertCircle, ArrowRight, Chrome } from 'lucide-react';

const Login = () => {
  const { login, googleLogin } = useAuth();
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    defaultValues: {
      email: '',
      password: '',
      rememberMe: false,
    },
  });

  // Determine redirection target (fallback is user dashboard)
  const from = location.state?.from?.pathname || '/';

  const onSubmit = async (data) => {
    setIsLoading(true);
    setError('');
    try {
      if (data.rememberMe) {
        localStorage.setItem('remembered_email', data.email);
      } else {
        localStorage.removeItem('remembered_email');
      }
      
      const loggedUser = await login(data.email, data.password);
      
      // Navigate to correct dashboard based on role or original URL
      if (loggedUser.role === 'Admin') navigate('/admin');
      else if (['Editor', 'Author'].includes(loggedUser.role)) navigate('/dashboard');
      else navigate(from, { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please check your credentials.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSimulatedGoogleLogin = async () => {
    setIsLoading(true);
    setError('');
    try {
      // Simulate Google identity token ID string
      const mockToken = 'dummy_google_token_id.' + btoa(JSON.stringify({
        email: 'googletester@gmail.com',
        name: 'Google Blogger Tester',
        picture: 'https://cdn-icons-png.flaticon.com/512/3135/3135715.png'
      })) + '.signature';

      await googleLogin(mockToken);
      navigate('/');
    } catch (err) {
      setError('Google Sign-In simulation failed.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-md glass-card p-8 space-y-6"
      >
        <div className="text-center space-y-2">
          <h2 className="text-3xl font-extrabold text-slate-800 dark:text-zinc-100">Welcome Back</h2>
          <p className="text-sm text-slate-500 dark:text-zinc-400">
            Sign in to write, comment, and explore AI recommendations.
          </p>
        </div>

        {error && (
          <div className="flex items-center space-x-2 bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 p-3 rounded-lg text-sm border border-red-100 dark:border-red-900/30">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {/* Email Input */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-600 dark:text-zinc-400">Email Address</label>
            <div className="relative flex items-center">
              <input
                type="email"
                placeholder="you@example.com"
                {...register('email', {
                  required: 'Email is required',
                  pattern: { value: /^\S+@\S+$/, message: 'Invalid email address' },
                })}
                className="w-full pl-10 pr-4 py-2 border rounded-xl bg-slate-100/40 dark:bg-zinc-800/30 border-slate-200 dark:border-zinc-800 text-sm focus:outline-none focus:ring-1 focus:ring-primary-500"
              />
              <Mail className="absolute left-3 w-4 h-4 text-slate-400" />
            </div>
            {errors.email && <p className="text-xs text-red-500">{errors.email.message}</p>}
          </div>

          {/* Password Input */}
          <div className="space-y-1">
            <div className="flex justify-between items-center">
              <label className="text-xs font-semibold text-slate-600 dark:text-zinc-400">Password</label>
              <Link to="/forgot-password" className="text-xs text-primary-600 hover:underline">
                Forgot password?
              </Link>
            </div>
            <div className="relative flex items-center">
              <input
                type="password"
                placeholder="••••••••"
                {...register('password', { required: 'Password is required' })}
                className="w-full pl-10 pr-4 py-2 border rounded-xl bg-slate-100/40 dark:bg-zinc-800/30 border-slate-200 dark:border-zinc-800 text-sm focus:outline-none focus:ring-1 focus:ring-primary-500"
              />
              <Lock className="absolute left-3 w-4 h-4 text-slate-400" />
            </div>
            {errors.password && <p className="text-xs text-red-500">{errors.password.message}</p>}
          </div>

          {/* Remember Me */}
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="rememberMe"
                {...register('rememberMe')}
                className="rounded border-slate-300 dark:border-zinc-800 text-primary-600 focus:ring-primary-500 w-4 h-4"
              />
              <label htmlFor="rememberMe" className="text-xs text-slate-500 dark:text-zinc-400 select-none">
                Remember Me
              </label>
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full flex items-center justify-center space-x-2 py-2 rounded-xl text-white bg-primary-600 hover:bg-primary-700 transition-all font-medium text-sm shadow-lg shadow-primary-500/10 active:scale-98 disabled:opacity-50"
          >
            <span>{isLoading ? 'Verifying session...' : 'Log In'}</span>
            {!isLoading && <ArrowRight className="w-4 h-4" />}
          </button>
        </form>

        <div className="relative my-4">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t border-slate-200 dark:border-zinc-800"></span>
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-transparent px-2 text-slate-400 dark:text-zinc-500">Or continue with</span>
          </div>
        </div>

        {/* Google SSO Button */}
        <button
          onClick={handleSimulatedGoogleLogin}
          disabled={isLoading}
          className="w-full flex items-center justify-center space-x-2 py-2 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white/40 dark:bg-zinc-950/20 text-slate-600 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-900/40 transition-all text-sm font-medium"
        >
          <Chrome className="w-4 h-4 text-red-500 animate-spin-slow" />
          <span>Sign In with Google</span>
        </button>

        <p className="text-center text-xs text-slate-500 dark:text-zinc-400">
          Don't have an account?{' '}
          <Link to="/register" className="text-primary-600 hover:underline font-semibold">
            Create an Account
          </Link>
        </p>
      </motion.div>
    </div>
  );
};

export default Login;
