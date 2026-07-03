import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, AlertCircle, ArrowRight, CheckCircle, ArrowLeft } from 'lucide-react';
import api from '../../services/api';

const ForgotPassword = () => {
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    defaultValues: {
      email: '',
    },
  });

  const onSubmit = async (data) => {
    setIsLoading(true);
    setError('');
    setSuccess('');
    try {
      await api.post('/auth/forgot-password', { email: data.email });
      setSuccess('A recovery code has been sent to your email.');
      // After a short delay, route to reset password page and pass email state
      setTimeout(() => {
        navigate('/reset-password', { state: { email: data.email } });
      }, 1500);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to request recovery. Make sure the email exists.');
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
        <div className="space-y-2">
          <Link to="/login" className="flex items-center space-x-1 text-xs text-slate-500 hover:text-primary-600 transition-colors w-fit">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Login</span>
          </Link>
          <h2 className="text-3xl font-extrabold text-slate-800 dark:text-zinc-100">Recover Password</h2>
          <p className="text-sm text-slate-500 dark:text-zinc-400">
            Enter your email and we will send you a 6-digit verification code to reset your password.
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

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full flex items-center justify-center space-x-2 py-2 rounded-xl text-white bg-primary-600 hover:bg-primary-700 transition-all font-medium text-sm shadow-lg shadow-primary-500/10 active:scale-98 disabled:opacity-50"
          >
            <span>{isLoading ? 'Requesting code...' : 'Send Recovery Code'}</span>
            {!isLoading && <ArrowRight className="w-4 h-4" />}
          </button>
        </form>
      </motion.div>
    </div>
  );
};

export default ForgotPassword;
