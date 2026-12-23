const isMod = require('../util/isMod');
const recital = require('../recital/recital');
const SocketServer = require('../managers/socket');

const MaxMessageLength = 480; // twitch caps chat messages at 500

function truncate(message) {
  if (message.length <= MaxMessageLength) {
    return message;
  }
  return message.slice(0, MaxMessageLength - 1) + '…';
}

function describe(performer) {
  const parts = [performer.name];
  if (performer.act) {
    parts.push(performer.act);
  }
  const links = performer.socials.map((social) => social.url).filter(Boolean);
  if (links.length) {
    parts.push(links.join(' '));
  }
  return parts.join(' | ');
}

function updateOverlay() {
  SocketServer.emit('update-recital-view', recital.generateRecitalData());
}

function goTo(context, index) {
  const { client, target } = context;
  recital.setIndex(index);
  updateOverlay();

  const performer = recital.getCurrent();
  if (!performer) {
    client.say(target, `the stage is clear`);
    return;
  }
  client.say(target, truncate(`now performing: ${describe(performer)}`));
}

// wraps a handler so only mods can run it
function modsOnly(handler) {
  return function(context) {
    const { client, target } = context;
    if (!client || !target) return;

    if (!context?.['user-id'] || !isMod(context['user-id'])) {
      client.say(target, `mods only`);
      return;
    }
    handler(context);
  };
}

function performer(context) {
  const { client, target } = context;
  if (!client || !target) return;

  const current = recital.getCurrent();
  if (!current) {
    client.say(target, `nobody is on stage right now`);
    return;
  }
  client.say(target, truncate(`now performing: ${describe(current)}`));
}

function lineup(context) {
  const { client, target } = context;
  if (!client || !target) return;

  const performers = recital.getLineup();
  if (!performers.length) {
    client.say(target, `the lineup is empty`);
    return;
  }
  const currentIndex = recital.getIndex();
  const names = performers.map((entry, i) => {
    const marker = i === currentIndex ? ' (on now)' : '';
    return `${i + 1}. ${entry.name}${marker}`;
  });
  client.say(target, truncate(`recital lineup: ${names.join(' ')}`));
}

function upnext(context) {
  const { client, target } = context;
  if (!client || !target) return;

  const performers = recital.getLineup();
  if (!performers.length) {
    client.say(target, `the lineup is empty`);
    return;
  }

  // same rule as !nextact: after a cleared stage, count from the last act that performed
  const onStageIndex = recital.getIndex();
  const currentIndex = onStageIndex ?? recital.getLastIndex();
  const nextIndex = currentIndex === null ? 0 : currentIndex + 1;

  if (nextIndex >= performers.length) {
    client.say(target, onStageIndex === null
      ? `there are no more acts`
      : `${performers[onStageIndex].name} is the last act!`);
    return;
  }

  const next = performers[nextIndex];
  client.say(target, truncate(`up next: ${next.act ? `${next.name} | ${next.act}` : next.name}`));
}

const nextact = modsOnly((context) => {
  const { client, target } = context;
  const performers = recital.getLineup();
  // if the stage was cleared (intermission), carry on from the last act that performed
  const currentIndex = recital.getIndex() ?? recital.getLastIndex();
  const nextIndex = currentIndex === null ? 0 : currentIndex + 1;

  if (nextIndex >= performers.length) {
    recital.setIndex(null);
    updateOverlay();
    client.say(target, performers.length ? `that was the last act!` : `the lineup is empty`);
    return;
  }
  goTo(context, nextIndex);
});

const prevact = modsOnly((context) => {
  const { client, target } = context;
  const currentIndex = recital.getIndex();
  if (currentIndex === null) {
    // stage is clear: bring back whoever was on last
    const lastIndex = recital.getLastIndex();
    if (lastIndex === null) {
      client.say(target, `there's no act before this one`);
      return;
    }
    goTo(context, lastIndex);
    return;
  }
  if (currentIndex === 0) {
    client.say(target, `there's no act before this one`);
    return;
  }
  goTo(context, currentIndex - 1);
});

const setact = modsOnly((context) => {
  const { client, target } = context;
  const input = context.variables.join(' ').trim().replace(/^@/, '').toLowerCase();
  if (!input) {
    client.say(target, `usage: !setact [number or name]`);
    return;
  }

  const performers = recital.getLineup();
  let index = performers.findIndex((entry) => (
    entry.name.toLowerCase() === input || entry.username.toLowerCase() === input
  ));
  if (index < 0 && /^\d+$/.test(input)) {
    index = Number(input) - 1;
  }
  if (index < 0 || index >= performers.length) {
    client.say(target, `couldn't find "${input}" in the lineup`);
    return;
  }
  goTo(context, index);
});

const clearact = modsOnly((context) => {
  goTo(context, null);
});

// before the show (or after a rehearsal): clear the stage and start over from act 1
const resetrecital = modsOnly((context) => {
  const { client, target } = context;
  recital.reset();
  updateOverlay();
  client.say(target, `the recital is reset, !nextact starts with act 1`);
});

module.exports = {
  clearact,
  lineup,
  nextact,
  performer,
  prevact,
  resetrecital,
  setact,
  upnext,
};
