// Local preview for the recital overlay. Does not connect to Twitch.
//
//   node scripts/preview-recital.js
//   open http://localhost:3939/
//
// The page shows the overlay on a fake stream and has buttons that run the
// real chat commands, with the bot's replies printed underneath.

const http = require('http');
const { URL } = require('url');

const recitalCommands = require('../src/commands/recital');
const recitalLineupPage = require('../src/pages/recital');
const recitalImage = require('../src/util/serveImage')('emmy-recital-web.png');
const recitalView = require('../src/endpoints/live-recital-view');
const socket = require('../src/managers/socket');
require('../src/managers/recital-manager');

const Port = 3939;
const ModID = '679555136';

const Commands = {
  '!performer': recitalCommands.performer,
  '!currentact': recitalCommands.performer,
  '!lineup': recitalCommands.lineup,
  '!upnext': recitalCommands.upnext,
  '!nextact': recitalCommands.nextact,
  '!prevact': recitalCommands.prevact,
  '!setact': recitalCommands.setact,
  '!clearact': recitalCommands.clearact,
  '!resetrecital': recitalCommands.resetrecital,
};

const PreviewPage = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Recital preview</title>
<style>
  body { margin: 0; font-family: sans-serif; background: #222; color: #eee; }
  #stage { position: relative; width: 100vw; height: 100vh;
    background: linear-gradient(135deg, #5b3a52, #2e4a5e 60%, #37553f); overflow: hidden; }
  #stage iframe { position: absolute; top: 0; left: 0; width: 1920px; height: 1080px; border: 0;
    transform-origin: top left; }
  #controls { position: fixed; top: 12px; right: 12px; width: 300px; padding: 12px;
    background: rgba(0, 0, 0, 0.8); border-radius: 8px; font-size: 13px; }
  #controls button { margin: 0 4px 6px 0; padding: 5px 9px; cursor: pointer; }
  #controls form { display: flex; gap: 4px; margin-bottom: 8px; }
  #controls input { flex: 1; min-width: 0; padding: 5px; }
  #log { max-height: 180px; overflow-y: auto; white-space: pre-wrap; opacity: 0.85; }
</style></head><body>
<div id="stage"><iframe src="/api/live-recital-view"></iframe></div>
<div id="controls">
  <div>
    <button data-cmd="!nextact">!nextact</button><button data-cmd="!prevact">!prevact</button><button data-cmd="!clearact">!clearact</button><button data-cmd="!performer">!performer</button><button data-cmd="!lineup">!lineup</button>
  </div>
  <form id="chat"><input id="text" placeholder="!setact 2"><button>send</button></form>
  <div id="log"></div>
</div>
<script>
  // The overlay is designed for a 1920px-wide browser source. Scale it so it always spans the
  // full width of the window, and make it exactly as tall as the window, so the bottom of the
  // overlay is always the bottom of the window (even when developer tools make it short).
  function fit() {
    const scale = window.innerWidth / 1920;
    const frame = document.querySelector('iframe');
    frame.style.height = window.innerHeight / scale + 'px';
    frame.style.transform = 'scale(' + scale + ')';
  }
  window.addEventListener('resize', fit);
  fit();

  async function run(text) {
    const response = await fetch('/cmd?text=' + encodeURIComponent(text));
    const replies = await response.json();
    const log = document.getElementById('log');
    log.textContent = '> ' + text + '\\n' + replies.map((r) => 'bot: ' + r).join('\\n') + '\\n\\n' + log.textContent;
  }
  document.querySelectorAll('button[data-cmd]').forEach((button) => {
    button.addEventListener('click', () => run(button.dataset.cmd));
  });
  document.getElementById('chat').addEventListener('submit', (event) => {
    event.preventDefault();
    const input = document.getElementById('text');
    if (input.value.trim()) run(input.value.trim());
    input.value = '';
  });
</script></body></html>`;

function runCommand(text) {
  const parts = text.trim().split(' ');
  const handler = Commands[parts[0].toLowerCase()];
  if (!handler) {
    return [`(not a recital command: ${parts[0]})`];
  }

  const replies = [];
  handler({
    'display-name': 'preview',
    'user-id': ModID,
    client: { say: (target, message) => replies.push(message) },
    target: '#preview',
    variables: parts.slice(1),
  });
  return replies;
}

const server = http.createServer((request, response) => {
  const url = new URL(request.url, `http://localhost:${Port}/`);

  if (url.pathname === '/') {
    response.writeHead(200, { 'Content-Type': 'text/html' });
    response.end(PreviewPage);
    return;
  }
  if (url.pathname === '/api/live-recital-view') {
    recitalView(request, response, server);
    return;
  }
  if (url.pathname === '/images/emmy-recital.png') {
    recitalImage(request, response);
    return;
  }
  if (url.pathname === '/recital') {
    recitalLineupPage(request, response, server);
    return;
  }
  if (url.pathname === '/cmd') {
    const replies = runCommand(url.searchParams.get('text') || '');
    response.writeHead(200, { 'Content-Type': 'application/json' });
    response.end(JSON.stringify(replies));
    return;
  }

  response.writeHead(404);
  response.end();
});

server.listen(Port, () => {
  socket.start(server);
  console.log(`recital preview: http://localhost:${Port}/`);
});
