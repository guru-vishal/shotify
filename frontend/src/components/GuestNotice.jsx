import { useState } from 'react';
import { AlertTriangle, Info, X } from 'lucide-react';

const GuestNotice = ({ type = 'info', onDismiss = null, autoHide = true }) => {
  const [isVisible, setIsVisible] = useState(true);

  const notices = {
    upload: {
      icon: AlertTriangle,
      title: 'Guest Mode',
      message: 'Your analysis results will be saved locally on your device. Data will be lost if browser data is cleared.',
      className: 'bg-yellow-50 border-yellow-200 text-yellow-800 dark:bg-yellow-900/20 dark:border-yellow-800 dark:text-yellow-200'
    },
    results: {
      icon: Info,
      title: 'Local Storage',
      message: 'This data is stored locally on your device. Sign up to save results permanently.',
      className: 'bg-blue-50 border-blue-200 text-blue-800 dark:bg-blue-900/20 dark:border-blue-800 dark:text-blue-200'
    },
    info: {
      icon: Info,
      title: 'Guest User',
      message: 'You\'re using Shotify as a guest. Sign up to access advanced features and permanent data storage.',
      className: 'bg-blue-50 border-blue-200 text-blue-800 dark:bg-blue-900/20 dark:border-blue-800 dark:text-blue-200'
    }
  };

  const notice = notices[type] || notices.info;
  const IconComponent = notice.icon;

  const handleDismiss = () => {
    setIsVisible(false);
    if (onDismiss) onDismiss();
  };

  if (!isVisible) return null;

  return (
    <div className={`rounded-lg border p-4 ${notice.className}`}>
      <div className="flex items-start">
        <div className="flex-shrink-0">
          <IconComponent className="h-5 w-5" />
        </div>
        <div className="ml-3 flex-1">
          <h3 className="text-sm font-medium">
            {notice.title}
          </h3>
          <p className="mt-1 text-sm opacity-90">
            {notice.message}
          </p>
        </div>
        {(onDismiss || autoHide) && (
          <div className="ml-auto pl-3">
            <div className="-mx-1.5 -my-1.5">
              <button
                type="button"
                onClick={handleDismiss}
                className="inline-flex rounded-md p-1.5 hover:bg-black/10 dark:hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-current"
              >
                <span className="sr-only">Dismiss</span>
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default GuestNotice;