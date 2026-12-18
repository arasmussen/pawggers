const Rewards = require('./rewardIds');

const IDS = {
  gameBreak: Rewards.GameBreak,
  playForPawggers: Rewards.PlayForPawggers,
  cultureBreak: Rewards.CultureBreak,
  musicBreak: Rewards.MusicBreak,
  watchBreak: Rewards.WatchBreak,
};

/**
 * Overlay NEXT BREAK line (caller escapes for HTML).
 * @param {object} entry redeemQueue item
 * @returns {string}
 */
function getBreakDisplayLine(entry) {
  if (!entry) return '';

  if (entry.isManual === true || String(entry.id) === 'manual_nextbreak') {
    return String(entry.userInput || '').trim();
  }

  const rid = String(entry.reward?.id || '');
  const userInput = String(entry.userInput || '').trim();
  const redeemer = String(entry.user?.name || 'someone').trim();

  if (rid === IDS.gameBreak) {
    return userInput ? `game: ${userInput}` : '';
  }
  // play for pawggers works like a game break, with its own label
  if (rid === IDS.playForPawggers) {
    return userInput ? `PvP game: ${userInput}` : '';
  }
  if (rid === IDS.cultureBreak) {
    return 'memes';
  }
  if (rid === IDS.musicBreak) {
    return 'sarah playing music';
  }
  if (rid === IDS.watchBreak) {
    return `${redeemer}'s watch break`;
  }

  return userInput || String(entry.reward?.title || '').trim();
}

/**
 * Short label for !redeems chat only: game break, memes, music break, watch break.
 */
function getRedeemChatShortLabel(entry) {
  if (!entry) return '';

  if (entry.isManual === true || String(entry.id) === 'manual_nextbreak') {
    const t = String(entry.userInput || '').trim();
    return t || 'manual';
  }

  const rid = String(entry.reward?.id || '');
  if (rid === IDS.gameBreak || rid === IDS.playForPawggers) return 'game break';
  if (rid === IDS.cultureBreak) return 'memes';
  if (rid === IDS.musicBreak) return 'music break';
  if (rid === IDS.watchBreak) return 'watch break';

  return String(entry.reward?.title || 'redeem').trim();
}

module.exports = {
  BREAK_REWARD_IDS: IDS,
  getBreakDisplayLine,
  getRedeemChatShortLabel,
};
