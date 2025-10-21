import { guestStorage } from '../utils/guestStorage';
import { useToast } from '../context/ToastContext';

const GuestDataManager = () => {
  const toast = useToast();

  const handleClearData = () => {
    if (window.confirm('This will permanently delete all your locally stored analysis results. This action cannot be undone. Are you sure?')) {
      guestStorage.clearGuestData();
      toast.success('Local data cleared successfully');
      // Refresh the page to update the UI
      window.location.reload();
    }
  };

  const guestStats = guestStorage.getStats();

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4">
      <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-4">
        Local Storage Management
      </h3>
      
      <div className="space-y-3 mb-4">
        <div className="flex justify-between text-sm">
          <span className="text-gray-600 dark:text-gray-400">Stored analyses:</span>
          <span className="font-medium text-gray-900 dark:text-gray-100">{guestStats.totalShots}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-gray-600 dark:text-gray-400">Average confidence:</span>
          <span className="font-medium text-gray-900 dark:text-gray-100">
            {guestStats.avgConfidence ? `${(guestStats.avgConfidence * 100).toFixed(1)}%` : '0%'}
          </span>
        </div>
      </div>

      <button
        onClick={handleClearData}
        disabled={guestStats.totalShots === 0}
        className="w-full px-4 py-2 text-sm bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800 rounded-lg hover:bg-red-100 dark:hover:bg-red-900/30 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        Clear All Local Data
      </button>
    </div>
  );
};

export default GuestDataManager;