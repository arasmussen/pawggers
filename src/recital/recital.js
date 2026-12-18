const fs = require('fs');
const path = require('path');

const database = require('../database');

const LineupFile = path.resolve(__dirname, 'lineup.json');
const TableKey = 'recitalTable';

// how each platform's handle turns into a link for chat
const PlatformURLs = {
  instagram: (handle) => `instagram.com/${handle}`,
  tiktok: (handle) => `tiktok.com/@${handle}`,
  twitch: (handle) => `twitch.tv/${handle}`,
  twitter: (handle) => `x.com/${handle}`,
  x: (handle) => `x.com/${handle}`,
  youtube: (handle) => `youtube.com/@${handle}`,
};

function normalizeSocial(social, performerName) {
  const platform = String(social?.platform || 'link').toLowerCase();
  const handle = String(social?.handle || '').replace(/^@/, '');
  const buildURL = PlatformURLs[platform];
  const url = social?.url || (handle && buildURL ? buildURL(handle) : '');
  return {
    platform,
    // what the overlay shows next to the icon
    label: social?.label || handle || performerName,
    // what !performer posts in chat
    url: String(url).replace(/^https?:\/\/(www\.)?/, ''),
  };
}

// Read from disk every time so the lineup can be edited mid-show without a restart.
function getLineup() {
  let entries;
  try {
    entries = JSON.parse(fs.readFileSync(LineupFile, 'utf8'));
  } catch (error) {
    console.log(`[recital] could not read lineup: ${error.message}`);
    return [];
  }
  if (!Array.isArray(entries)) {
    return [];
  }

  return entries
    .filter((entry) => entry && (entry.name || entry.username))
    .map((entry) => {
      const name = String(entry.name || entry.username);
      const socials = Array.isArray(entry.socials) ? entry.socials : [];
      return {
        name,
        username: String(entry.username || ''),
        act: String(entry.act || ''),
        bio: String(entry.bio || ''),
        // scrolls across the top of the overlay while they perform
        message: String(entry.message || '').trim(),
        socials: socials.map((social) => normalizeSocial(social, name)),
      };
    });
}

// index into the lineup, or null when nobody is on stage
function getIndex() {
  const index = database.get(TableKey)?.index;
  const lineup = getLineup();
  if (!Number.isInteger(index) || index < 0 || index >= lineup.length) {
    return null;
  }
  return index;
}

function setIndex(index) {
  database.set(TableKey, { index });
}

function getCurrent() {
  const index = getIndex();
  return index === null ? null : getLineup()[index];
}

// what the overlay receives
function generateRecitalData() {
  const performer = getCurrent();
  if (!performer) {
    return { active: false };
  }
  return {
    active: true,
    name: performer.name,
    bio: performer.bio,
    message: performer.message,
    socials: performer.socials.map(({ platform, label }) => ({ platform, label })),
  };
}

module.exports = {
  generateRecitalData,
  getCurrent,
  getIndex,
  getLineup,
  setIndex,
};
