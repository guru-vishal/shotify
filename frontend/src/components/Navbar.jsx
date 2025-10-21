import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
// eslint-disable-next-line no-unused-vars
import { motion } from 'framer-motion';
import { Home, Upload, BarChart3, LogOut, Target, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import ThemeToggle from './ThemeToggle';
import ConfirmModal from './ConfirmModal';

function Navbar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { logout, user, isAuthenticated } = useAuth();
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleLogoutClick = () => {
    setShowLogoutConfirm(true);
  };

  const navItems = [
    { to: '/dashboard', icon: Home, label: 'Dashboard' },
    { to: '/upload', icon: Upload, label: 'Upload' },
    { to: '/results', icon: BarChart3, label: 'Results' },
  ];

  return (
    <motion.nav
      initial={{ y: -100, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      className="bg-white dark:bg-gray-800 shadow-lg border-b border-primary-200 dark:border-gray-700 transition-colors duration-300"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center h-16">
          {/* Logo and Navigation - Left side */}
          <div className="flex items-center space-x-8">
            <Link to="/dashboard" className="block flex-shrink-0">
              <motion.div
                whileHover={{ scale: 1.05 }}
                className="flex items-center space-x-2 cursor-pointer"
              >
                <div className="w-8 h-8 flex items-center justify-center">
                  <svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
                    {/* Cricket bat blade */}
                    <path d="M14 4L18 4C19.1 4 20 4.9 20 6L20 24C20 25.1 19.1 26 18 26L14 26C12.9 26 12 25.1 12 24L12 6C12 4.9 12.9 4 14 4Z" fill="#059669" className="dark:fill-green-400"/>
                    
                    {/* Cricket bat handle */}
                    <rect x="15" y="2" width="2" height="6" rx="1" fill="#059669" className="dark:fill-green-400"/>
                    
                    {/* Bat grip texture lines */}
                    <line x1="15.5" y1="3" x2="15.5" y2="7" stroke="#047857" strokeWidth="0.3" className="dark:stroke-green-500"/>
                    <line x1="16.5" y1="3" x2="16.5" y2="7" stroke="#047857" strokeWidth="0.3" className="dark:stroke-green-500"/>
                    
                    {/* Sweet spot marking on bat */}
                    <ellipse cx="16" cy="18" rx="1.5" ry="3" stroke="#047857" strokeWidth="0.5" fill="none" className="dark:stroke-green-500"/>
                  </svg>
                </div>
                <span className="text-2xl font-bold text-green-700 dark:text-green-400">Shotify</span>
              </motion.div>
            </Link>

            {/* Navigation Links - Next to Logo */}
            <div className="hidden md:flex items-center space-x-12">
            {navItems.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={`relative group ${item.to === '/dashboard' ? 'ml-10' : ''}`}
              >
                <motion.div
                  whileHover={{ y: -2 }}
                  className={`flex items-center space-x-2 px-3 py-2 rounded-lg transition-all duration-200 ${
                    location.pathname === item.to
                      ? 'text-primary-600 bg-primary-50 dark:text-primary-400 dark:bg-primary-900/30'
                      : 'text-gray-600 hover:text-primary-600 hover:bg-gray-50 dark:text-gray-300 dark:hover:text-primary-400 dark:hover:bg-gray-700'
                  }`}
                >
                  <item.icon className="h-5 w-5" />
                  <span className="font-medium">{item.label}</span>
                </motion.div>
                {location.pathname === item.to && (
                  <motion.div
                    layoutId="activeTab"
                    className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary-600"
                  />
                )}
              </Link>
            ))}
          </div>
          </div>

          {/* User Menu - Right side */}
          <div className="flex items-center space-x-4 ml-auto">
            <ThemeToggle />
            {isAuthenticated ? (
              <div className="flex items-center space-x-2">
                {/* Profile Section */}
                <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                  <Link
                    to="/profile"
                    className="flex items-center space-x-2 px-2 py-1 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors duration-200"
                  >
                    <div className="w-8 h-8 bg-primary-100 dark:bg-primary-900/50 rounded-full flex items-center justify-center">
                      <User className="h-5 w-5 text-primary-600 dark:text-primary-400" />
                    </div>
                    <div className="text-sm hidden sm:block">
                      <div className="font-medium text-gray-900 dark:text-gray-100">{user?.name}</div>
                      <div className="text-gray-500 dark:text-gray-400 text-xs">{user?.email}</div>
                    </div>
                  </Link>
                </motion.div>
                {/* Logout Button */}
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={handleLogoutClick}
                  className="flex items-center space-x-2 px-3 py-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 dark:text-gray-300 dark:hover:text-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors duration-200"
                >
                  <LogOut className="h-4 w-4" />
                  <span className="hidden sm:inline text-sm">Logout</span>
                </motion.button>
              </div>
            ) : (
              <div className="flex items-center space-x-3">
                <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                  <Link
                    to="/login?mode=login"
                    className="flex items-center space-x-2 px-3 py-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 dark:text-gray-300 dark:hover:text-gray-100 dark:hover:bg-gray-700 rounded-lg font-medium transition-colors duration-200"
                  >
                    <User className="h-4 w-4" />
                    <span className="text-sm">Login</span>
                  </Link>
                </motion.div>
                <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                  <Link
                    to="/login?mode=signup"
                    className="flex items-center space-x-2 px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-medium transition-colors duration-200"
                  >
                    <span className="text-sm">Sign Up</span>
                  </Link>
                </motion.div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Navigation */}
      <div className="md:hidden border-t border-primary-200 dark:border-gray-700 bg-white dark:bg-gray-800">
        <div className="px-2 pt-2 pb-3 space-y-1">
          {navItems.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={`flex items-center space-x-3 px-3 py-2 rounded-lg transition-all duration-200 ${
                location.pathname === item.to
                  ? 'text-primary-600 bg-primary-50 dark:text-primary-400 dark:bg-primary-900/30'
                  : 'text-gray-600 hover:text-primary-600 hover:bg-gray-50 dark:text-gray-300 dark:hover:text-primary-400 dark:hover:bg-gray-700'
              }`}
            >
              <item.icon className="h-5 w-5" />
              <span className="font-medium">{item.label}</span>
            </Link>
          ))}
        </div>
      </div>

      {/* Logout Confirmation Modal */}
      <ConfirmModal
        isOpen={showLogoutConfirm}
        onClose={() => setShowLogoutConfirm(false)}
        onConfirm={handleLogout}
        title="Confirm Logout"
        message={`Are you sure you want to logout, ${user?.name || 'User'}? You'll need to sign in again to access your dashboard.`}
        confirmText="Yes, Logout"
        cancelText="Cancel"
        type="danger"
      />
    </motion.nav>
  );
}

export default Navbar;