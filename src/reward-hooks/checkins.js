const abbreviateNumber = require ('../util/abbreviateNumber');
const { ClientRequest } = require('http');
const database = require('../database');
const twitch = require('../managers/twitch');

const CHECK_IN_TIERS = [
  { max: 1, default: 'woo first timer!! we hope to see you here more often!' },
  { max: 10, default: 'you\'re back!! btw !checkinsound = custom sound that plays when you check in' },
  { max: 100, default: 'you\'re becoming a regular around here! emmmyCozy' },
  { max: 200, default: 'triple digits!! clingy emmmyGiggle' },
  { max: 300, default: 'familiar face alert! love having you around emmmyCozyLove' },
  { max: 400, default: 'you\'re basically stream royalty at this point!' },
  { max: 500, default: 'we don\'t say this lightly: you\'re part of the furniture (the cozy kind).' },
  { max: 600, default: 'hall of fame behavior emmmyCozyLove' },
  { max: 700, default: 'still showing up like it\'s treat o\'clock' },
  { max: 800, default: 'that is insaaaane, thanks for being here emmmyCozyLove' },
  { max: 900, default: 'one more century till the big 1k! emmmyCheer' },
  { max: 1000, default: 'hall of fame check-in legend. thank you for being here so much emmmyCozyLove' },
];

const CHECK_IN_FALLBACK = 'absolute check-in goat. we see you every time and we\'re so grateful.';

function getCheckInAddon(userName, count) {
  const prefix = `${userName} has checked in ${count} ${count === 1 ? 'time' : 'times'}!!`;
  const tier = CHECK_IN_TIERS.find((t) => count <= t.max);
  const addon = tier ? tier.default : CHECK_IN_FALLBACK;
  return `${prefix} ${addon}`;
}

function isCheckInMilestone(count) {
  return count === 1 || (count >= 100 && count % 100 === 0);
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

  // checkins database
  let checkInUsersTable = database.get('checkInUsersTable');

  checkInUsersTable = checkInUsersTable || {};

  // see if user has checked in before
  var checkInUser = checkInUsersTable[user.id];

  // if they have checked in before
  if (checkInUser) {
    checkInUser.checkInCount += 1;
  } else {
    // if they have't checked in before, create new user with 1 checkin
    checkInUser = {
      checkInCount: 1,
    };
    checkInUsersTable[user.id] = checkInUser;
  }
  database.set('checkInUsersTable', checkInUsersTable);

  const greetingList = ['hii', 'good to see you', 'heyo', 'welcome back', 'hey', 'hihi', 'hello', 'hellooo', 'eyo'];
  const count = checkInUser.checkInCount;
  const addon = getCheckInAddon(user.name, count);
  const message = isCheckInMilestone(count)
    ? addon
    : `${greetingList[Math.floor(Math.random() * greetingList.length)]}! ${addon}`;

  // confirm checkin
  twitch.client.say('#xhumming', message);
}
