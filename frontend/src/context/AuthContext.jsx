/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useContext, useState, useEffect } from 'react';
import { useToast } from './ToastContext';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  // API base URL - read from Vite env or fallback to localhost:5000
  const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

  // Check for existing token on mount
  useEffect(() => {
    const token = localStorage.getItem('shotify_token');
    const userData = localStorage.getItem('shotify_user');
    
    if (token && userData) {
      try {
        const parsedUser = JSON.parse(userData);
        setUser(parsedUser);
        setIsAuthenticated(true);
      } catch (error) {
        console.error('Error parsing user data:', error);
        localStorage.removeItem('shotify_token');
        localStorage.removeItem('shotify_user');
      }
    }
    setLoading(false);
  }, []);

  // Login function
  const login = async (email, password) => {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (response.ok && data.token) {
        // Store token and user data
        localStorage.setItem('shotify_token', data.token);
        localStorage.setItem('shotify_user', JSON.stringify(data.user));
        
        setUser(data.user);
        setIsAuthenticated(true);
        toast.success('Welcome back! Login successful.');
        return true;
      } else {
        console.error('Login failed:', data.message);
        toast.error(data.message || 'Login failed. Please check your credentials.');
        return false;
      }
    } catch (error) {
        console.error('Login error:', error);
        toast.error('Login failed. Please check your connection and try again.');
        return false;
    }
  };

  // Signup function
  const signup = async (name, email, password) => {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/signup`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ name, email, password }),
      });

      const data = await response.json();

      if (response.ok && data.token) {
        localStorage.setItem('shotify_token', data.token);
        localStorage.setItem('shotify_user', JSON.stringify(data.user));

        setUser(data.user);
        setIsAuthenticated(true);
        toast.success('Account created successfully! Welcome to Shotify.');
        return { success: true };
      } else {
        toast.error(data.message || 'Signup failed. Please try again.');
        return { success: false, message: data.message || 'Signup failed' };
      }
    } catch (error) {
        console.error('Signup error:', error);
        toast.error('Signup failed. Please check your connection and try again.');
        return { success: false, message: 'Signup failed due to network error' };
    }
  };

  // Logout function
  const logout = () => {
    const userName = user?.name || 'User';
    localStorage.removeItem('shotify_token');
    localStorage.removeItem('shotify_user');
    setUser(null);
    setIsAuthenticated(false);
    toast.info(`Goodbye ${userName}! You've been logged out successfully.`);
  };

  // Get auth headers for API calls
  const getAuthHeaders = () => {
    const token = localStorage.getItem('shotify_token');
    return {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    };
  };

  // Make authenticated API calls
  const makeAuthenticatedRequest = async (url, options = {}) => {
    const token = localStorage.getItem('shotify_token');
    
    const defaultHeaders = {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    };

    // If the body is FormData (file upload), don't set Content-Type; browser will set multipart boundary
    if (options && options.body && typeof FormData !== 'undefined' && options.body instanceof FormData) {
      delete defaultHeaders['Content-Type'];
    }

    const requestOptions = {
      ...options,
      headers: {
        ...defaultHeaders,
        ...options.headers,
      },
    };

    try {
      const response = await fetch(`${API_BASE_URL}${url}`, requestOptions);
      
      if (response.status === 401) {
        // Token expired or invalid
        logout();
        return null;
      }
      
      return response;
    } catch (error) {
      console.error('API request error:', error);
      throw error;
    }
  };

  // Update user profile
  const updateProfile = async (userData) => {
    try {
      const response = await makeAuthenticatedRequest('/user/profile', {
        method: 'PUT',
        body: JSON.stringify(userData),
      });

      if (response && response.ok) {
        const data = await response.json();
        if (data.success) {
          setUser(data.user);
          localStorage.setItem('shotify_user', JSON.stringify(data.user));
          return { success: true };
        }
      }
      
      return { success: false, message: 'Failed to update profile' };
    } catch (error) {
      console.error('Profile update error:', error);
      return { success: false, message: 'An error occurred while updating profile' };
    }
  };

  const value = {
    user,
    isAuthenticated,
    loading,
    login,
    signup,
    logout,
    getAuthHeaders,
    makeAuthenticatedRequest,
    updateProfile,
    API_BASE_URL,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};