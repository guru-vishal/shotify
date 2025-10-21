// Local Storage service for guest users
class GuestStorageService {
  constructor() {
    this.GUEST_HISTORY_KEY = 'shotify_guest_history';
    this.GUEST_STATS_KEY = 'shotify_guest_stats';
  }

  // Get guest history from localStorage
  getHistory() {
    try {
      const history = localStorage.getItem(this.GUEST_HISTORY_KEY);
      return history ? JSON.parse(history) : [];
    } catch (error) {
      console.error('Error reading guest history:', error);
      return [];
    }
  }

  // Save analysis result for guest
  saveAnalysis(result) {
    try {
      const history = this.getHistory();
      const newEntry = {
        id: Date.now(),
        ...result,
        uploadedAt: new Date().toISOString(),
        isGuest: true
      };
      
      history.unshift(newEntry); // Add to beginning
      
      // Keep only last 10 results for guests
      const limitedHistory = history.slice(0, 10);
      
      localStorage.setItem(this.GUEST_HISTORY_KEY, JSON.stringify(limitedHistory));
      this.updateStats(limitedHistory);
      
      return newEntry;
    } catch (error) {
      console.error('Error saving guest analysis:', error);
      return null;
    }
  }

  // Update guest statistics
  updateStats(history = null) {
    try {
      const analysisHistory = history || this.getHistory();
      
      const stats = {
        totalShots: analysisHistory.length,
        avgConfidence: analysisHistory.length > 0 
          ? analysisHistory.reduce((sum, item) => sum + (item.confidence || 0), 0) / analysisHistory.length
          : 0,
        bestConfidence: analysisHistory.length > 0
          ? Math.max(...analysisHistory.map(item => item.confidence || 0))
          : 0,
        totalSessions: analysisHistory.length,
        lastUpdated: new Date().toISOString()
      };
      
      localStorage.setItem(this.GUEST_STATS_KEY, JSON.stringify(stats));
      return stats;
    } catch (error) {
      console.error('Error updating guest stats:', error);
      return {
        totalShots: 0,
        avgConfidence: 0,
        bestConfidence: 0,
        totalSessions: 0
      };
    }
  }

  // Get guest statistics
  getStats() {
    try {
      const stats = localStorage.getItem(this.GUEST_STATS_KEY);
      if (stats) {
        return JSON.parse(stats);
      }
      return this.updateStats(); // Calculate if not exists
    } catch (error) {
      console.error('Error reading guest stats:', error);
      return {
        totalShots: 0,
        avgConfidence: 0,
        bestConfidence: 0,
        totalSessions: 0
      };
    }
  }

  // Clear guest data (useful for cleanup)
  clearGuestData() {
    try {
      localStorage.removeItem(this.GUEST_HISTORY_KEY);
      localStorage.removeItem(this.GUEST_STATS_KEY);
    } catch (error) {
      console.error('Error clearing guest data:', error);
    }
  }

  // Transfer guest data to authenticated user (for future use)
  getGuestDataForTransfer() {
    return {
      history: this.getHistory(),
      stats: this.getStats()
    };
  }
}

export const guestStorage = new GuestStorageService();