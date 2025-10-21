/* eslint-disable no-unused-vars */
import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle, XCircle, AlertCircle, Info, X } from 'lucide-react';
import { useToast } from '../context/ToastContext';

function ToastContainer() {
  const { toasts, removeToast } = useToast();

  const getToastIcon = (type) => {
    switch (type) {
      case 'success':
        return CheckCircle;
      case 'error':
        return XCircle;
      case 'warning':
        return AlertCircle;
      case 'info':
      default:
        return Info;
    }
  };

  const getToastStyles = (type) => {
    switch (type) {
      case 'success':
        return 'border-green-200 dark:border-green-700 text-green-800 dark:text-green-200';
      case 'error':
        return 'border-red-200 dark:border-red-700 text-red-800 dark:text-red-200';
      case 'warning':
        return 'border-yellow-200 dark:border-yellow-700 text-yellow-800 dark:text-yellow-200';
      case 'info':
      default:
        return 'border-blue-200 dark:border-blue-700 text-blue-800 dark:text-blue-200';
    }
  };

  const getIconStyles = (type) => {
    switch (type) {
      case 'success':
        return 'text-green-600 dark:text-green-400';
      case 'error':
        return 'text-red-600 dark:text-red-400';
      case 'warning':
        return 'text-yellow-600 dark:text-yellow-400';
      case 'info':
      default:
        return 'text-blue-600 dark:text-blue-400';
    }
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 space-y-2">
      <AnimatePresence>
        {toasts.map((toast) => {
          const Icon = getToastIcon(toast.type);
          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, x: 300, y: 50, scale: 0.8 }}
              animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
              exit={{ opacity: 0, x: 300, y: 50, scale: 0.8 }}
              transition={{ duration: 0.3, ease: "easeOut" }}
              className={`
                w-80 sm:w-96 shadow-lg rounded-lg border p-3 backdrop-blur-sm
                bg-white/60 dark:bg-gray-900/60
                ${getToastStyles(toast.type)}
              `}
            >
              <div className="flex items-start space-x-3">
                <div className="flex-shrink-0 pt-0.5">
                  <Icon className={`h-5 w-5 ${getIconStyles(toast.type)}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium leading-5 break-words">
                    {toast.message}
                  </p>
                </div>
                <div className="flex-shrink-0">
                  <button
                    className="inline-flex rounded-md p-1 hover:bg-black/5 dark:hover:bg-white/5 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 transition-colors duration-200"
                    onClick={() => removeToast(toast.id)}
                  >
                    <span className="sr-only">Close</span>
                    <X className={`h-4 w-4 ${getIconStyles(toast.type)} hover:opacity-75`} />
                  </button>
                </div>
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}

export default ToastContainer;