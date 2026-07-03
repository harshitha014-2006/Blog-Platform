import React, { createContext, useContext, useEffect, useState } from 'react';
import api, { setAccessToken } from '../services/api';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Silent refresh on mount
  useEffect(() => {
    const checkAuthStatus = async () => {
      try {
        const res = await api.post('/auth/refresh-token');
        const { accessToken, data } = res.data;
        setAccessToken(accessToken);
        setUser(data.user);
      } catch (err) {
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    checkAuthStatus();
  }, []);

  // Listen to global logout event from API interceptor
  useEffect(() => {
    const handleLogoutEvent = () => {
      setUser(null);
      setAccessToken('');
    };

    window.addEventListener('auth-logout', handleLogoutEvent);
    return () => {
      window.removeEventListener('auth-logout', handleLogoutEvent);
    };
  }, []);

  const loginUser = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    const { accessToken, data } = res.data;
    setAccessToken(accessToken);
    setUser(data.user);
    return data.user;
  };

  const registerUser = async (name, username, email, password) => {
    const res = await api.post('/auth/register', { name, username, email, password });
    return res.data;
  };

  const verifyOTP = async (email, otp) => {
    const res = await api.post('/auth/verify-otp', { email, otp });
    const { accessToken, data } = res.data;
    setAccessToken(accessToken);
    setUser(data.user);
    return data.user;
  };

  const googleLogin = async (token) => {
    const res = await api.post('/auth/google', { token });
    const { accessToken, data } = res.data;
    setAccessToken(accessToken);
    setUser(data.user);
    return data.user;
  };

  const logoutUser = async () => {
    try {
      await api.post('/auth/logout');
    } catch (err) {
      console.error('Logout error:', err);
    } finally {
      setAccessToken('');
      setUser(null);
    }
  };

  const updateUser = (updatedUserData) => {
    setUser(updatedUserData);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login: loginUser,
        register: registerUser,
        verifyOTP,
        googleLogin,
        logout: logoutUser,
        updateUser,
        isAuthenticated: !!user,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
