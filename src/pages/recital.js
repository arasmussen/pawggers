const escapeHTML = require('../util/escapeHTML');
const recital = require('../recital/recital');
const renderHTML = require('../util/renderHTML');
const socketServer = require('../managers/socket');
const { URL } = require('url');

// Colours come from the holiday recital banner art.
const PageCSS = `
  html {
    min-height: 100%;
    background: #9cd7dd;
    background: linear-gradient(160deg, #89ced4, #b9e7eb) fixed;
  }
  body {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 56px 20px 200px 20px;
    font-family: 'Rubik', sans-serif;
    color: #2c6a72;
    text-transform: lowercase;
  }

  /* a second, out-of-focus snow hill sloping down from the left, behind the program */
  #mound {
    position: fixed;
    left: -30px;
    bottom: -30px;
    width: clamp(640px, 88vw, 1700px);
    aspect-ratio: 7 / 2;
    overflow: visible;
    filter: blur(10px);
    opacity: 0.5;
    pointer-events: none;
  }

  /* emmy sledding down the hill, pinned to the bottom right corner in front of the program */
  #art {
    position: fixed;
    right: 0;
    bottom: 0;
    width: clamp(520px, 62vw, 1150px);
    /* pushed down so the empty snow under the sled runs off the bottom of the screen */
    transform: translateY(30%);
    max-width: none;
    z-index: 2; /* the program scrolls underneath it */
    /* soft shadow that follows the shape of the hill and emmy, cast onto what is behind */
    filter: drop-shadow(0 -4px 28px rgba(44, 106, 114, 0.14));
    pointer-events: none;
  }

  #snow {
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
  }
  header, #program, .empty {
    position: relative; /* keeps the page content above the snow */
  }

  header {
    width: 100%;
    max-width: 560px;
    margin: 0 0 34px 0;
    color: #fff;
    text-shadow: 0 2px 10px rgba(60, 140, 150, 0.47);
  }
  .brand {
    font-size: 20px;
    font-weight: 500;
  }
  /* emmyHQ and PT keep their capitals, as on the banner */
  .brand, .keepCase {
    text-transform: none;
  }
  h1 {
    margin: 2px 0 14px 0;
    font-family: 'Salsa', 'Rubik', sans-serif;
    font-size: 58px;
    font-weight: 400;
    line-height: 1.15;
  }
  .when {
    font-size: 18px;
    font-weight: 500;
    line-height: 1.5;
  }
  .when a {
    color: inherit;
    text-decoration: none;
  }
  .when a:hover {
    text-decoration: underline;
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
    background: rgba(238, 252, 253, 0.78);
    box-shadow: 0 2px 10px rgba(60, 140, 150, 0.14);
    border: 2px solid transparent;
    border-radius: 14px;
    transition: background 0.3s ease, border-color 0.3s ease;
  }
  .number {
    flex-shrink: 0;
    width: 26px;
    font-size: 19px;
    font-weight: 600;
    text-align: right;
    color: #fd854e;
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
    color: #4d8b93;
    overflow-wrap: anywhere;
  }

  .onNow {
    display: none;
    flex-shrink: 0;
    align-self: center;
    padding: 3px 10px;
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 0.04em;
    white-space: nowrap;
    color: #fff;
    background: #fd854e;
    border-radius: 999px;
  }
  .act.current {
    background: #fff;
    border-color: #fd854e;
  }
  .act.current .onNow {
    display: block;
  }

  .intermission {
    display: flex;
    align-items: center;
    gap: 14px;
    margin: 22px 0;
    font-size: 15px;
    font-weight: 600;
    letter-spacing: 0.08em;
    color: #fff;
    text-shadow: 0 1px 6px rgba(60, 140, 150, 0.47);
  }
  .intermission::before,
  .intermission::after {
    content: '';
    flex: 1;
    height: 2px;
    background: rgba(255, 255, 255, 0.7);
    border-radius: 2px;
  }

  .empty {
    font-size: 16px;
    color: #fff;
  }

  /* narrow screens: keep the art small so it covers less of the program */
  @media (max-width: 900px) {
    #art {
      width: 480px;
    }
  }
  @media (max-width: 480px) {
    h1 {
      font-size: 40px;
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
    // a design preview (?current=) stays as rendered instead of following the real stage
    if (typeof io === 'undefined' || document.querySelector('#program[data-preview]')) {
      return;
    }
    const socket = io();
    socket.on('update-recital-view', markCurrent);
    socket.on('connect', () => {
      socket.emit('request-recital-view');
    });
  }

  // Soft snow drifting down behind the program.
  function initSnow() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const canvas = document.getElementById('snow');
    const context = canvas.getContext('2d');
    let width = 0;
    let height = 0;

    function resize() {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    }
    window.addEventListener('resize', resize);
    resize();

    // one soft-edged dot, drawn once and reused for every flake
    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = 64;
    const spriteContext = sprite.getContext('2d');
    const gradient = spriteContext.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
    gradient.addColorStop(0.55, 'rgba(255, 255, 255, 0.85)');
    gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
    spriteContext.fillStyle = gradient;
    spriteContext.fillRect(0, 0, 64, 64);

    function createFlake(startAnywhere) {
      const size = 3 + Math.random() * 7; // radius in px, soft edge included
      return {
        x: Math.random() * width,
        y: startAnywhere ? Math.random() * height : -size,
        size,
        speed: 12 + size * 3 + Math.random() * 10, // px per second
        opacity: 0.6 + Math.random() * 0.35,
        swayAmount: 8 + Math.random() * 20,
        swaySpeed: 0.3 + Math.random() * 0.5,
        swayOffset: Math.random() * Math.PI * 2,
      };
    }

    // fewer flakes on small screens
    const count = Math.max(20, Math.min(60, Math.round(window.innerWidth / 22)));
    const flakes = [];
    for (let i = 0; i < count; i++) {
      flakes.push(createFlake(true));
    }

    let lastTime = null;
    function draw(time) {
      const elapsed = lastTime === null ? 0 : Math.min((time - lastTime) / 1000, 0.1);
      lastTime = time;

      context.clearRect(0, 0, width, height);
      flakes.forEach((flake, i) => {
        flake.y += flake.speed * elapsed;
        if (flake.y > height + flake.size) {
          flakes[i] = flake = createFlake(false);
        }
        const x = flake.x + Math.sin(time / 1000 * flake.swaySpeed + flake.swayOffset) * flake.swayAmount;
        context.globalAlpha = flake.opacity;
        context.drawImage(sprite, x - flake.size, flake.y - flake.size, flake.size * 2, flake.size * 2);
      });
      context.globalAlpha = 1;

      requestAnimationFrame(draw);
    }
    requestAnimationFrame(draw);
  }

  function main() {
    initSnow();
    initSocket();
  }

  if (document.readyState === 'complete' || document.readyState === 'interactive') {
    setTimeout(main, 0);
  } else {
    document.addEventListener('DOMContentLoaded', main);
  }
`;
const PageLink = '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Salsa&family=Rubik:wght@400;500;600;700&display=swap" rel="stylesheet">';

// The page lowercases all its text; "emmyHQ" keeps its capitals wherever it appears.
function keepBrandCase(html) {
  return html.replace(/emmyHQ/g, '<span class="keepCase">emmyHQ</span>');
}

// previewIndex: act to show as on now, for checking the design (see ?current= below)
function renderProgram(previewIndex) {
  const program = recital.getProgram();
  if (!program.some((entry) => !entry.intermission)) {
    return '<p class="empty">the program is coming soon.</p>';
  }

  const currentIndex = previewIndex === null ? recital.getIndex() : previewIndex;
  const rows = program.map((entry) => {
    if (entry.intermission) {
      return '<li class="intermission">intermission</li>';
    }

    const description = entry.act ? `<div class="description">${keepBrandCase(escapeHTML(entry.act))}</div>` : '';
    const current = entry.index === currentIndex ? ' current' : '';
    return `<li class="act${current}" data-index="${entry.index}">
      <div class="number">${entry.index + 1}</div>
      <div class="details"><div class="performer">${escapeHTML(entry.name)}</div>${description}</div>
      <div class="onNow">on now</div>
    </li>`;
  });
  const preview = previewIndex === null ? '' : ' data-preview="true"';
  return `<ol id="program"${preview}>${rows.join('')}</ol>`;
}

module.exports = function(request, response, server) {
  console.log(`[${new Date().toISOString()}] /recital`);

  // start socket server
  socketServer.start(server);

  // /recital?current=3 shows act 3 highlighted without touching the real stage
  const url = new URL(request.url, 'https://emmy.dog/');
  const currentParam = Number(url.searchParams.get('current'));
  const previewIndex = Number.isInteger(currentParam) && currentParam >= 1 ? currentParam - 1 : null;

  // respond
  response.writeHead(200, { 'Content-Type': 'text/html' });
  response.end(renderHTML({
    body: `<svg id="mound" viewBox="0 0 1000 400" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M0 40 C 200 45 380 150 560 262 C 700 348 850 388 1000 394 L 1000 400 L 0 400 Z" fill="#EEFCFD"/></svg><img id="art" src="/images/emmy-recital.png" alt=""><canvas id="snow"></canvas><header><div class="brand">emmyHQ</div><h1>holiday recital</h1><div class="when">wed dec 23, 3:30pm <span class="keepCase">PT</span><br><a href="https://twitch.tv/xhumming" target="_blank" rel="noopener">twitch.tv/xhumming</a></div></header>${renderProgram(previewIndex)}`,
    css: PageCSS,
    includeSocketIO: true,
    js: PageJS,
    link: PageLink,
    title: 'emmyHQ holiday recital',
  }));
}
