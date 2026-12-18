const abbreviateNumber = require ('../util/abbreviateNumber');
const database = require('../database');
const getDay = require('../util/getDay');
const getPeriod = require('../util/getPeriod');
const recordDailyPawggersEarned = require('../util/recordDailyPawggersEarned');
const twitch = require('../managers/twitch');

const Places = [
  { place: 'FIRST', pawggers: 2000 },
  { place: 'SECOND', pawggers: 1000 },
  { place: 'THIRD', pawggers: 500 },
];

// Twitch doesn't deliver redeems in the order they happened when they're
// close together, so we hold them briefly and sort by redeemed_at.
const SettleDelayMs = 3000;

// Gap between chat announcements so they can't show up out of order.
const AnnounceGapMs = 750;

// Birds left over from an earlier stream (fewer than 3 redeemed) are dropped.
const StaleMs = 6 * 60 * 60 * 1000;

let pendingBirds = [];
let settleTimer = null;
let arrivalCounter = 0;
let nextAnnounceAt = 0;

function getEarlyBirdTable() {
  const earlyBirdTable = database.get('earlyBirdTable') || {};
  let earlyBirds = Array.isArray(earlyBirdTable.earlyBirds) ? earlyBirdTable.earlyBirds : [];

  const lastBird = earlyBirds[earlyBirds.length - 1];
  const lastTime = lastBird ? Date.parse(lastBird.redeemedAt) : NaN;
  if (lastBird && !(Date.now() - lastTime < StaleMs)) {
    earlyBirds = [];
  }

  return { ...earlyBirdTable, earlyBirds };
}

function compareBirds(a, b) {
  if (a.time !== b.time) {
    return a.time - b.time;
  }
  // same millisecond: Twitch timestamps have more precision than Date does
  if (a.redeemedAt !== b.redeemedAt) {
    return a.redeemedAt < b.redeemedAt ? -1 : 1;
  }
  return a.arrival - b.arrival;
}

function settle() {
  clearTimeout(settleTimer);
  settleTimer = null;

  const birds = pendingBirds.sort(compareBirds);
  pendingBirds = [];
  if (birds.length === 0) {
    return;
  }

  const period = getPeriod();
  const today = getDay();
  const earlyBirdTable = getEarlyBirdTable();

  let userSpendTable = database.get('userSpendTable');
  userSpendTable = userSpendTable || {};
  userSpendTable[period] = userSpendTable[period] || {};

  const messages = [];
  birds.forEach((bird) => {
    const { place, pawggers } = Places[earlyBirdTable.earlyBirds.length] || Places[Places.length - 1];

    // add user to list
    earlyBirdTable.earlyBirds.push({
      date: today,
      username: bird.user.name,
      redeemedAt: bird.redeemedAt,
    });

    // reset after third
    if (earlyBirdTable.earlyBirds.length >= Places.length) {
      earlyBirdTable.earlyBirds = [];
    }

    // update database
    userSpendTable[period][bird.user.id] = userSpendTable[period][bird.user.id] || {};
    userSpendTable[period][bird.user.id].spend = userSpendTable[period][bird.user.id].spend || 0;
    userSpendTable[period][bird.user.id].spend += pawggers;

    // get total pawggers
    const spend = abbreviateNumber(Number(userSpendTable[period][bird.user.id].spend));

    // print out numbers
    const prettyPawggers = pawggers >= 1000 ? pawggers.toLocaleString() : pawggers.toString();

    messages.push({
      user: bird.user,
      pawggers,
      text: `${bird.user.name} comes in ${place} to claim a worm for ${prettyPawggers} pawggers! They now have ${spend} pawggers.`,
    });
  });

  database.set('earlyBirdTable', earlyBirdTable);
  database.set('userSpendTable', userSpendTable);

  messages.forEach((message) => {
    recordDailyPawggersEarned(message.user.id, message.user.name, message.pawggers);

    // print result, spaced out so chat always shows them first, second, third
    const sendAt = Math.max(Date.now(), nextAnnounceAt);
    nextAnnounceAt = sendAt + AnnounceGapMs;
    setTimeout(() => {
      twitch.client.say('#xhumming', message.text);
    }, sendAt - Date.now());
  });
}

module.exports = function(data) {
  // data validation
  if (!data?.event?.user_id ||
      !data?.event?.user_name) {
    return;
  }

  // get user
  const user = {
    id: data.event.user_id,
    name: data.event.user_name,
  };

  // upsert user
  let userTable = database.get('userTable');
  userTable = userTable || {};
  userTable[user.id] = user;
  database.set('userTable', userTable);

  // hold the bird until we know the real order
  const parsedTime = Date.parse(data.event.redeemed_at);
  const hasTime = !Number.isNaN(parsedTime);
  pendingBirds.push({
    user,
    redeemedAt: hasTime ? data.event.redeemed_at : new Date().toISOString(),
    time: hasTime ? parsedTime : Date.now(),
    arrival: arrivalCounter++,
  });

  // all three are in, no need to wait any longer
  const numBirds = getEarlyBirdTable().earlyBirds.length + pendingBirds.length;
  if (numBirds >= Places.length) {
    settle();
    return;
  }

  clearTimeout(settleTimer);
  settleTimer = setTimeout(settle, SettleDelayMs);
}
