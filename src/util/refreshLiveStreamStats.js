const socket = require('../managers/socket');

let refreshTimer = null;

/**
 * Push a fresh stream stats overlay (tasks, daily leaderboard, next break).
 * Batched so a burst of pawggers changes only redraws the overlay once.
 */
module.exports = function refreshLiveStreamStats() {
  if (refreshTimer) return;

  refreshTimer = setTimeout(() => {
    refreshTimer = null;
    try {
      // required lazily: the overlay body pulls in most of the task code
      const generateLiveStreamStatsBody = require('../tasks/generateLiveStreamStatsBody');
      socket.emit('update-live-stream-stats', generateLiveStreamStatsBody());
    } catch (e) {
      console.warn('refreshLiveStreamStats failed', e?.message || e);
    }
  }, 100);
};
