import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, Lock, AlertCircle, ArrowRight, CheckCircle, ShieldAlert } from 'lucide-react';
import api from '../../services/api';

const ResetPassword = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const defaultEmail = location.state?.email || '';

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    defaultValues: {
      email: defaultEmail,
      otp: '',
      password: '',
    },
  });

  const onSubmit = async (data) => {
    setIsLoading(true);
    setError('');
    setSuccess('');
    try {
      await api.post('/auth/reset-password', {
        email: data.email,
        otp: data.otp,
        password: data.password,
      });
      setSuccess('Password updated successfully! Redirecting to login...');
      setTimeout(() => {
        navigate('/login');
      }, 2000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to reset password. Verify the code and try again.');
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
          <h2 className="text-3xl font-extrabold text-slate-800 dark:text-zinc-100">Set New Password</h2>
          <p className="text-sm text-slate-500 dark:text-zinc-400">
            Enter the 6-digit recovery code sent to your email and define your new password.
          </p>
        </div>

        {error && (
          <div className="flex items-center space-x-2 bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 p-3 rounded-lg text-sm border border-red-100 dark:border-red-900/30">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="flex items-center space-x-2 bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400 p-3 rounded-lg text-sm border border-emerald-100 dark:border-emerald-900/30">
            <CheckCircle className="w-4 h-4 flex-shrink-0" />
            <span>{success}</span>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {/* Email Address */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-600 dark:text-zinc-400">Email Address</label>
            <div className="relative flex items-center">
              <input
                type="email"
                placeholder="you@example.com"
                readOnly={!!defaultEmail}
                {...register('email', {
                  required: 'Email is required',
                  pattern: { value: /^\S+@\S+$/, message: 'Invalid email address' },
                })}
                className={`w-full pl-10 pr-4 py-2 border rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-primary-500 ${
                  defaultEmail
                    ? 'bg-slate-100 dark:bg-zinc-800/60 cursor-not-allowed border-slate-200 dark:border-zinc-800 text-slate-500 dark:text-zinc-400'
                    : 'bg-slate-100/40 dark:bg-zinc-800/30 border-slate-200 dark:border-zinc-800 text-slate-800 dark:text-zinc-200'
                }`}
              />
              <Mail className="absolute left-3 w-4 h-4 text-slate-400" />
            </div>
            {errors.email && <p className="text-xs text-red-500">{errors.email.message}</p>}
          </div>

          {/* Verification Code */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-600 dark:text-zinc-400">6-Digit Code</label>
            <div className="relative flex items-center">
              <input
                type="text"
                maxLength={6}
                placeholder="123456"
                {...register('otp', {
                  required: 'Reset code is required',
                  pattern: { value: /^[0-9]{6}$/, message: 'Must be exactly 6 digits' },
                })}
                className="w-full pl-10 pr-4 py-2 border rounded-xl bg-slate-100/40 dark:bg-zinc-800/30 border-slate-200 dark:border-zinc-800 text-sm focus:outline-none focus:ring-1 focus:ring-primary-500 font-mono tracking-widest"
              />
              <ShieldAlert className="absolute left-3 w-4 h-4 text-slate-400" />
            </div>
            {errors.otp && <p className="text-xs text-red-500">{errors.otp.message}</p>}
          </div>

          {/* New Password */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-600 dark:text-zinc-400">New Password</label>
            <div className="relative flex items-center">
              <input
                type="password"
                placeholder="••••••••"
                {...register('password', {
                  required: 'New password is required',
                  minLength: { value: 6, message: 'Password must be at least 6 characters' },
                })}
                className="w-full pl-10 pr-4 py-2 border rounded-xl bg-slate-100/40 dark:bg-zinc-800/30 border-slate-200 dark:border-zinc-800 text-sm focus:outline-none focus:ring-1 focus:ring-primary-500"
              />
              <Lock className="absolute left-3 w-4 h-4 text-slate-400" />
            </div>
            {errors.password && <p className="text-xs text-red-500">{errors.password.message}</p>}
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full flex items-center justify-center space-x-2 py-2 rounded-xl text-white bg-primary-600 hover:bg-primary-700 transition-all font-medium text-sm shadow-lg shadow-primary-500/10 active:scale-98 disabled:opacity-50"
          >
            <span>{isLoading ? 'Resetting password...' : 'Update Password'}</span>
            {!isLoading && <ArrowRight className="w-4 h-4" />}
          </button>
        </form>
        <p className="text-center text-xs text-slate-500 dark:text-zinc-400">
          Remembered your password?{' '}
          <Link to="/login" className="text-primary-600 hover:underline font-semibold">
            Log In
          </Link>
        </p>
      </motion.div>
    </div>
  );
};

export default ResetPassword;
