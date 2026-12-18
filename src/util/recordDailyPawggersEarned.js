const database = require('../database');
const getDay = require('./getDay');
const refreshLiveStreamStats = require('./refreshLiveStreamStats');

/**
 * Tracks pawggers earned per-day (separate from the monthly total in userSpendTable).
 * This is used for "daily top" overlays.
 *
 * Call this every time the monthly total changes. Pass a negative amount when
 * pawggers are taken away (!take, refunded redeems); a user's daily total
 * never goes below zero.
 *
 * Schema:
 * dailyPawggersEarnedTable = {
 *   [MM/DD/YYYY]: {
 *     [userId]: { name: string, earned: number }
 *   }
 * }
 */
module.exports = function recordDailyPawggersEarned(userId, userName, amount) {
  const change = Number(amount) || 0;
  if (!userId || change === 0) return;

  const day = getDay();
  let table = database.get('dailyPawggersEarnedTable') || {};
  table[day] = table[day] || {};

  const entry = table[day][userId];
  if (!entry && (change < 0 || !userName)) return;

  table[day][userId] = entry || { name: userName, earned: 0 };
  table[day][userId].name = userName || table[day][userId].name;
  table[day][userId].earned = Math.max((Number(table[day][userId].earned) || 0) + change, 0);
  database.set('dailyPawggersEarnedTable', table);

  // keep the daily leaderboard on the overlay current
  refreshLiveStreamStats();
};
