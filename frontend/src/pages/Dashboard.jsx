/* eslint-disable no-unused-vars */
import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Upload, BarChart3, Target, TrendingUp, Award, Clock, Play, Calendar, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { guestStorage } from '../utils/guestStorage';
import GuestNotice from '../components/GuestNotice';

function Dashboard() {
  const { user, makeAuthenticatedRequest } = useAuth();
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState([
    {
      icon: Target,
      label: 'Total Shots',
      value: '0',
      change: '+0%',
      color: 'bg-primary-500',
    },
    {
      icon: TrendingUp,
      label: 'Accuracy Rate',
      value: '0%',
      change: '+0%',
      color: 'bg-secondary-500',
    },
    {
      icon: Award,
      label: 'Best Confidence',
      value: '0%',
      change: 'No data yet',
      color: 'bg-green-500',
    },
    {
      icon: Clock,
      label: 'Clips',
      value: '0',
      change: '+0',
      color: 'bg-blue-500',
    },
  ]);

  // Fetch user history on component mount
  useEffect(() => {
    const fetchHistory = async () => {
      try {
        // If user is authenticated, try to fetch from API
        if (user) {
          const response = await makeAuthenticatedRequest('/user/history');
          
          if (response && response.ok) {
            const data = await response.json();
            if (data.history) {
              setHistory(data.history);
              updateStats(data.history);
              setLoading(false);
              return;
            }
          }
        } else {
          // Guest user - use local storage
          const guestHistory = guestStorage.getHistory();
          
          if (guestHistory.length > 0) {
            setHistory(guestHistory);
            updateStats(guestHistory);
            setLoading(false);
            return;
          }
        }
        
        // No history available — show empty state
        setHistory([]);
        updateStats([]);
      } catch (error) {
  console.error('Failed to fetch history:', error);
  // Show empty state on error
  setHistory([]);
        updateStats([]);
      } finally {
        setLoading(false);
      }
    };

    fetchHistory();
  }, [makeAuthenticatedRequest, user]);

  // Update stats based on history data
  const updateStats = (historyData) => {
    const totalShots = historyData.length;
    const avgConfidence = historyData.length > 0 
      ? (historyData.reduce((sum, item) => sum + item.confidence, 0) / historyData.length * 100).toFixed(1)
      : 0;
    const bestConfidence = historyData.length > 0
      ? Math.max(...historyData.map(item => item.confidence * 100)).toFixed(1)
      : 0;

    setStats([
      {
        icon: Target,
        label: 'Total Shots',
        value: totalShots.toString(),
        change: `+${totalShots}`,
        color: 'bg-primary-500',
      },
      {
        icon: TrendingUp,
        label: 'Avg Confidence',
        value: `${avgConfidence}%`,
        change: historyData.length > 0 ? 'Active' : 'No data',
        color: 'bg-secondary-500',
      },
      {
        icon: Award,
        label: 'Best Confidence',
        value: `${bestConfidence}%`,
        change: historyData.length > 0 ? 'Peak performance!' : 'No data yet',
        color: 'bg-green-500',
      },
      {
        icon: Clock,
        label: 'Clips',
        value: totalShots.toString(),
        change: `+${totalShots}`,
        color: 'bg-blue-500',
      },
    ]);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-2">Dashboard</h1>
        <p className="text-gray-600 dark:text-gray-400">
          {user ? (
            <>
              {user?.name ? `Welcome back, ${user.name}!` : 'Welcome back!'}{' '}
              <span className="block mt-1">
                Shotify uses AI-powered shot recognition to identify your shot types, score confidence, and track improvements over time.
              </span>
            </>
          ) : (
            <>
              Welcome to Shotify! Upload a cricket clip and let our AI detect shot types, provide confidence scores, and surface quick tips to improve your batting.
            </>
          )}
        </p>
      </motion.div>

      {/* Guest Notice */}
      {!user && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="mb-6"
        >
          <GuestNotice type="info" />
        </motion.div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {stats.map((stat, index) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: index * 0.1 }}
            whileHover={{ scale: 1.02, y: -2 }}
            className="card p-6"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">{stat.label}</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{stat.value}</p>
                <p className="text-sm text-primary-600 dark:text-primary-400 font-medium">{stat.change}</p>
              </div>
              <div className={`${stat.color} p-3 rounded-lg`}>
                <stat.icon className="h-6 w-6 text-white" />
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Quick Actions */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.5 }}
        className="card p-6 mb-8"
      >
        <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Link to="/upload">
            <motion.div
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="flex items-center p-4 bg-primary-50 dark:bg-primary-900/20 rounded-lg border border-primary-200 dark:border-primary-800 hover:bg-primary-100 dark:hover:bg-primary-900/30 transition-colors duration-200"
            >
              <Upload className="h-8 w-8 text-primary-600 dark:text-primary-400 mr-4" />
              <div>
                <h3 className="font-semibold text-primary-900 dark:text-primary-300">Upload New Clip</h3>
                <p className="text-sm text-primary-700 dark:text-primary-400">Upload a batting clip and let Shotify's AI detect shot types and return confidence scores.</p>
              </div>
            </motion.div>
          </Link>
          
          <Link to="/results">
            <motion.div
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="flex items-center p-4 bg-secondary-50 dark:bg-secondary-900/20 rounded-lg border border-secondary-200 dark:border-secondary-800 hover:bg-secondary-100 dark:hover:bg-secondary-900/30 transition-colors duration-200"
            >
              <BarChart3 className="h-8 w-8 text-secondary-600 dark:text-secondary-400 mr-4" />
              <div>
                <h3 className="font-semibold text-secondary-900 dark:text-secondary-300">View Results</h3>
                <p className="text-sm text-secondary-700 dark:text-secondary-400">Browse recognized shots, compare confidence scores, and track progress across sessions.</p>
              </div>
            </motion.div>
          </Link>
        </div>
      </motion.div>

      {/* Recent History */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.7 }}
        className="card p-6"
      >
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">Recent Shot Analysis</h2>
          <Link
            to="/results"
            className="text-sm text-primary-600 hover:text-primary-500 dark:text-primary-400 dark:hover:text-primary-300 font-medium"
          >
            View All
          </Link>
        </div>
        
        {loading ? (
          <div className="flex justify-center items-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
            <span className="ml-2 text-gray-600 dark:text-gray-400">Loading history...</span>
          </div>
        ) : history.length === 0 ? (
          <div className="text-center py-8">
            <Target className="h-12 w-12 text-gray-400 dark:text-gray-500 mx-auto mb-4" />
            <p className="text-gray-500 dark:text-gray-400 mb-2">No shot analysis yet</p>
            <p className="text-sm text-gray-400 dark:text-gray-500 mb-4">Upload your first cricket video to get started!</p>
            <Link
              to="/upload"
              className="btn-primary inline-flex items-center"
            >
              <Upload className="h-4 w-4 mr-2" />
              Upload Video
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {history.slice(0, 5).map((item, index) => (
              <motion.div
                key={item.id || index}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.3, delay: index * 0.1 }}
                className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-800 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors duration-200"
              >
                <div className="flex items-center space-x-4">
                  <div className="flex-shrink-0">
                    <div className="w-12 h-12 bg-green-50 dark:bg-green-900/30 rounded-lg flex items-center justify-center">
                      <MapPin className="h-6 w-6 text-green-600 dark:text-green-400" />
                    </div>
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900 dark:text-gray-100">{item.predictedShot}</h3>
                    <div className="flex items-center space-x-2 text-sm text-gray-600 dark:text-gray-400">
                      <Calendar className="h-4 w-4" />
                      <span>{formatDate(item.uploadedAt)}</span>
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-lg font-bold text-primary-600 dark:text-primary-400">
                    {(item.confidence * 100).toFixed(1)}%
                  </div>
                  <div className="text-sm text-gray-500 dark:text-gray-400">Confidence</div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </motion.div>
    </div>
  );
}

export default Dashboard;