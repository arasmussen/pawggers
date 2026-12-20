const escapeHTML = require('../util/escapeHTML');
const recital = require('../recital/recital');
const renderHTML = require('../util/renderHTML');
const socketServer = require('../managers/socket');

const PageCSS = `
  html {
    min-height: 100%;
    background: #ffecdc;
    background: linear-gradient(340deg, #ffc3b5, #ffecdc) fixed;
  }
  body {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 50px 20px 70px 20px;
    font-family: 'Rubik', sans-serif;
    color: #333;
  }

  h1 {
    margin: 0;
    font-size: 46px;
    line-height: 1.15;
    text-align: center;
    color: #fc7354;
  }
  .subtitle {
    margin: 8px 0 36px 0;
    font-size: 14px;
    font-weight: 600;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: #d19588;
  }

  #program {
    width: 100%;
    max-width: 560px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .act {
    display: flex;
    align-items: baseline;
    gap: 14px;
    margin: 0 0 8px 0;
    padding: 14px 18px;
    background: rgba(255, 255, 255, 0.6);
    border: 2px solid transparent;
    border-radius: 14px;
    transition: background 0.3s ease, border-color 0.3s ease;
  }
  .number {
    flex-shrink: 0;
    width: 22px;
    font-size: 14px;
    font-weight: 600;
    text-align: right;
    color: #d19588;
  }
  .details {
    flex: 1;
    min-width: 0;
  }
  .performer {
    font-size: 19px;
    font-weight: 600;
    overflow-wrap: anywhere;
  }
  .description {
    margin-top: 1px;
    font-size: 15px;
    color: #666;
    overflow-wrap: anywhere;
  }

  .onNow {
    display: none;
    flex-shrink: 0;
    align-self: center;
    padding: 3px 10px;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    white-space: nowrap;
    color: #fff;
    background: #fc7354;
    border-radius: 999px;
  }
  .act.current {
    background: #fff;
    border-color: #fc7354;
  }
  .act.current .onNow {
    display: block;
  }

  .intermission {
    display: flex;
    align-items: center;
    gap: 14px;
    margin: 22px 0;
    font-size: 13px;
    font-weight: 600;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: #d19588;
  }
  .intermission::before,
  .intermission::after {
    content: '';
    flex: 1;
    height: 2px;
    background: rgba(209, 149, 136, 0.45);
    border-radius: 2px;
  }

  .empty {
    font-size: 16px;
    color: #666;
  }

  @media (max-width: 480px) {
    h1 {
      font-size: 36px;
    }
  }
`;

// Marks whichever act is on stage, live, using the same updates the overlay gets.
const PageJS = `
  function markCurrent(data) {
    const currentIndex = data && data.active ? String(data.index) : null;
    document.querySelectorAll('.act').forEach((act) => {
      act.classList.toggle('current', act.dataset.index === currentIndex);
    });
  }

  function initSocket() {
    if (typeof io === 'undefined') {
      return;
    }
    const socket = io();
    socket.on('update-recital-view', markCurrent);
    socket.on('connect', () => {
      socket.emit('request-recital-view');
    });
  }

  if (document.readyState === 'complete' || document.readyState === 'interactive') {
    setTimeout(initSocket, 0);
  } else {
    document.addEventListener('DOMContentLoaded', initSocket);
  }
`;
const PageLink = '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Rubik:wght@400;600;700&display=swap" rel="stylesheet">';

function renderProgram() {
  const program = recital.getProgram();
  if (!program.some((entry) => !entry.intermission)) {
    return '<p class="empty">The program is coming soon.</p>';
  }

  const currentIndex = recital.getIndex();
  const rows = program.map((entry) => {
    if (entry.intermission) {
      return '<li class="intermission">Intermission</li>';
    }

    const description = entry.act ? `<div class="description">${escapeHTML(entry.act)}</div>` : '';
    const current = entry.index === currentIndex ? ' current' : '';
    return `<li class="act${current}" data-index="${entry.index}">
      <div class="number">${entry.index + 1}</div>
      <div class="details"><div class="performer">${escapeHTML(entry.name)}</div>${description}</div>
      <div class="onNow">On now</div>
    </li>`;
  });
  return `<ol id="program">${rows.join('')}</ol>`;
}

module.exports = function(request, response, server) {
  console.log(`[${new Date().toISOString()}] /recital-lineup`);

  // start socket server
  socketServer.start(server);

  // respond
  response.writeHead(200, { 'Content-Type': 'text/html' });
  response.end(renderHTML({
    body: `<h1>Holiday Recital</h1><p class="subtitle">Show program</p>${renderProgram()}`,
    css: PageCSS,
    includeSocketIO: true,
    js: PageJS,
    link: PageLink,
    title: 'Holiday Recital Program',
  }));
}
