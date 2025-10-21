/* eslint-disable no-unused-vars */
import React from 'react';
import { motion } from 'framer-motion';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

function ThemeToggle() {
  const { isDarkMode, toggleTheme } = useTheme();

  return (
    <motion.button
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      onClick={toggleTheme}
      className={`
        relative flex items-center justify-center w-12 h-6 rounded-full transition-all duration-300 
        ${isDarkMode ? 'bg-primary-600' : 'bg-gray-300'}
        focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2
      `}
      aria-label={`Switch to ${isDarkMode ? 'light' : 'dark'} mode`}
    >
      <motion.div
        animate={{
          x: isDarkMode ? 24 : 0,
        }}
        transition={{
          type: 'spring',
          stiffness: 500,
          damping: 30,
        }}
        className={`
          absolute w-5 h-5 rounded-full flex items-center justify-center
          ${isDarkMode ? 'bg-gray-800' : 'bg-white'}
          shadow-lg
        `}
      >
        {isDarkMode ? (
          <Moon className="h-3 w-3 text-primary-400" />
        ) : (
          <Sun className="h-3 w-3 text-yellow-500" />
        )}
      </motion.div>
    </motion.button>
  );
}

export default ThemeToggle;