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
function readLineupFile() {
  let entries;
  try {
    entries = JSON.parse(fs.readFileSync(LineupFile, 'utf8'));
  } catch (error) {
    console.log(`[recital] could not read lineup: ${error.message}`);
    return [];
  }
  return Array.isArray(entries) ? entries : [];
}

function normalizeAct(entry) {
  const name = String(entry.name || entry.username);
  const socials = Array.isArray(entry.socials) ? entry.socials : [];
  return {
    name,
    username: String(entry.username || ''),
    act: String(entry.act || ''),
    bio: String(entry.bio || ''),
    socials: socials.map((social) => normalizeSocial(social, name)),
  };
}

function isAct(entry) {
  return Boolean(entry && !entry.intermission && (entry.name || entry.username));
}

// The acts, in order. This is what the commands and the overlay step through;
// intermissions in the file are not acts, so they are left out.
function getLineup() {
  return readLineupFile().filter(isAct).map(normalizeAct);
}

// Everything in the file in order, intermissions included, for the program page.
// Each act carries its index into getLineup() so the page can mark who is on now.
function getProgram() {
  let actIndex = 0;
  const program = [];
  readLineupFile().forEach((entry) => {
    if (entry && entry.intermission) {
      program.push({ intermission: true });
    } else if (isAct(entry)) {
      program.push({ ...normalizeAct(entry), index: actIndex });
      actIndex += 1;
    }
  });
  return program;
}

function validIndex(index) {
  const lineup = getLineup();
  if (!Number.isInteger(index) || index < 0 || index >= lineup.length) {
    return null;
  }
  return index;
}

// index into the lineup, or null when nobody is on stage
function getIndex() {
  return validIndex(database.get(TableKey)?.index);
}

// The most recent act to take the stage, even if the stage has been cleared since.
// Lets the show pick up where it left off after an intermission.
function getLastIndex() {
  return validIndex(database.get(TableKey)?.lastIndex);
}

function setIndex(index) {
  // clearing the stage (null) keeps the last act remembered
  const lastIndex = index === null ? getLastIndex() : index;
  database.set(TableKey, { index, lastIndex });
}

// Back to the start of the show: nobody on stage and no act remembered,
// so !nextact brings on act 1.
function reset() {
  database.set(TableKey, { index: null, lastIndex: null });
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
    index: getIndex(),
    name: performer.name,
    bio: performer.bio,
    socials: performer.socials.map(({ platform, label }) => ({ platform, label })),
  };
}

module.exports = {
  generateRecitalData,
  getCurrent,
  getIndex,
  getLastIndex,
  getLineup,
  getProgram,
  reset,
  setIndex,
};
