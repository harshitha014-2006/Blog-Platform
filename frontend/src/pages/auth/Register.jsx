import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { motion } from 'framer-motion';
import { User as UserIcon, Mail, Lock, AlertCircle, ArrowRight, CheckCircle, ShieldCheck } from 'lucide-react';
import api from '../../services/api';

const Register = () => {
  const { register: registerAuth, verifyOTP } = useAuth();
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showOTPVerify, setShowOTPVerify] = useState(false);
  const [registeredEmail, setRegisteredEmail] = useState('');
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    defaultValues: {
      name: '',
      username: '',
      email: '',
      password: '',
    },
  });

  const {
    register: registerOTP,
    handleSubmit: handleSubmitOTP,
    formState: { errors: errorsOTP },
  } = useForm({
    defaultValues: {
      otp: '',
    },
  });

  const onSubmitRegister = async (data) => {
    setIsLoading(true);
    setError('');
    try {
      await registerAuth(data.name, data.username, data.email, data.password);
      setRegisteredEmail(data.email);
      setSuccess('Account created! A verification code has been dispatched to your inbox.');
      setShowOTPVerify(true);
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed. Username/Email may already be taken.');
    } finally {
      setIsLoading(false);
    }
  };

  const onSubmitOTP = async (data) => {
    setIsLoading(true);
    setError('');
    try {
      await verifyOTP(registeredEmail, data.otp);
      setSuccess('Verification successful! Logging in...');
      setTimeout(() => navigate('/'), 1500);
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid or expired OTP. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendOTP = async () => {
    setError('');
    setSuccess('');
    try {
      await api.post('/auth/resend-otp', { email: registeredEmail });
      setSuccess('A fresh verification code has been sent to your email.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to resend code.');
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
        {!showOTPVerify ? (
          <>
            <div className="text-center space-y-2">
              <h2 className="text-3xl font-extrabold text-slate-800 dark:text-zinc-100">Create Account</h2>
              <p className="text-sm text-slate-500 dark:text-zinc-400">
                Join our community to write articles and explore topics.
              </p>
            </div>

            {error && (
              <div className="flex items-center space-x-2 bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 p-3 rounded-lg text-sm border border-red-100 dark:border-red-900/30">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmitRegister)} className="space-y-4">
              {/* Full Name */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600 dark:text-zinc-400">Full Name</label>
                <div className="relative flex items-center">
                  <input
                    type="text"
                    placeholder="John Doe"
                    {...register('name', { required: 'Name is required' })}
                    className="w-full pl-10 pr-4 py-2 border rounded-xl bg-slate-100/40 dark:bg-zinc-800/30 border-slate-200 dark:border-zinc-800 text-sm focus:outline-none focus:ring-1 focus:ring-primary-500"
                  />
                  <UserIcon className="absolute left-3 w-4 h-4 text-slate-400" />
                </div>
                {errors.name && <p className="text-xs text-red-500">{errors.name.message}</p>}
              </div>

              {/* Username */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600 dark:text-zinc-400">Username</label>
                <div className="relative flex items-center">
                  <input
                    type="text"
                    placeholder="johndoe"
                    {...register('username', {
                      required: 'Username is required',
                      minLength: { value: 3, message: 'Username must be at least 3 characters' },
                    })}
                    className="w-full pl-10 pr-4 py-2 border rounded-xl bg-slate-100/40 dark:bg-zinc-800/30 border-slate-200 dark:border-zinc-800 text-sm focus:outline-none focus:ring-1 focus:ring-primary-500"
                  />
                  <UserIcon className="absolute left-3 w-4 h-4 text-slate-400" />
                </div>
                {errors.username && <p className="text-xs text-red-500">{errors.username.message}</p>}
              </div>

              {/* Email Address */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600 dark:text-zinc-400">Email Address</label>
                <div className="relative flex items-center">
                  <input
                    type="email"
                    placeholder="john@example.com"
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

              {/* Password */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600 dark:text-zinc-400">Password</label>
                <div className="relative flex items-center">
                  <input
                    type="password"
                    placeholder="••••••••"
                    {...register('password', {
                      required: 'Password is required',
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
                <span>{isLoading ? 'Creating account...' : 'Create Account'}</span>
                {!isLoading && <ArrowRight className="w-4 h-4" />}
              </button>
            </form>

            <p className="text-center text-xs text-slate-500 dark:text-zinc-400">
              Already have an account?{' '}
              <Link to="/login" className="text-primary-600 hover:underline font-semibold">
                Log In
              </Link>
            </p>
          </>
        ) : (
          /* OTP VERIFICATION VIEW */
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="space-y-6"
          >
            <div className="text-center space-y-2">
              <div className="flex justify-center">
                <ShieldCheck className="w-16 h-16 text-primary-600 dark:text-primary-400 animate-bounce" />
              </div>
              <h2 className="text-3xl font-extrabold text-slate-800 dark:text-zinc-100">Verify Email</h2>
              <p className="text-sm text-slate-500 dark:text-zinc-400">
                We've sent a 6-digit verification code to <span className="font-semibold text-slate-700 dark:text-zinc-300">{registeredEmail}</span>.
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

            <form onSubmit={handleSubmitOTP(onSubmitOTP)} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600 dark:text-zinc-400 flex justify-center">Enter 6-Digit OTP</label>
                <input
                  type="text"
                  maxLength={6}
                  placeholder="123456"
                  {...registerOTP('otp', {
                    required: 'Verification code is required',
                    pattern: { value: /^[0-9]{6}$/, message: 'OTP must be exactly 6 digits' },
                  })}
                  className="w-full text-center tracking-[15px] font-mono text-2xl py-3 border rounded-xl bg-slate-100/40 dark:bg-zinc-800/30 border-slate-200 dark:border-zinc-800 focus:outline-none focus:ring-1 focus:ring-primary-500"
                />
                {errorsOTP.otp && <p className="text-xs text-red-500 text-center">{errorsOTP.otp.message}</p>}
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full flex items-center justify-center space-x-2 py-2 rounded-xl text-white bg-primary-600 hover:bg-primary-700 transition-all font-medium text-sm shadow-lg shadow-primary-500/10 active:scale-98 disabled:opacity-50"
              >
                <span>{isLoading ? 'Verifying...' : 'Verify & Log In'}</span>
                {!isLoading && <ArrowRight className="w-4 h-4" />}
              </button>
            </form>

            <div className="text-center text-xs text-slate-500 dark:text-zinc-400">
              Didn't receive the email?{' '}
              <button
                onClick={handleResendOTP}
                className="text-primary-600 hover:underline font-semibold cursor-pointer"
              >
                Resend Code
              </button>
            </div>
          </motion.div>
        )}
      </motion.div>
    </div>
  );
};

export default Register;
