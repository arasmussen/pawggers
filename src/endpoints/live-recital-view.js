const renderHTML = require('../util/renderHTML');
const socketServer = require('../managers/socket');

const PageCSS = `
  html, body {
    height: 100%;
    margin: 0;
    overflow: hidden;
    background: transparent;
  }
  body {
    font-family: 'Rubik', sans-serif;
    color: #fff;
  }

  #snow {
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
  }

  #card {
    position: fixed;
    left: 40px;
    bottom: 40px;
    min-width: 320px;
    max-width: 420px;
    padding: 30px 28px 22px 28px;
    background: rgba(0, 0, 0, 0.5);
    border-radius: 14px;
    opacity: 0;
    transform: translateX(-40px);
    transition: opacity 0.4s ease, transform 0.4s ease;
  }
  #card.visible {
    opacity: 1;
    transform: translateX(0);
  }

  #ticker {
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 84px;
    overflow: hidden;
    /* dark behind the text, fading to nothing below it instead of ending in a hard edge */
    background: linear-gradient(
      to bottom,
      rgba(0, 0, 0, 0.45) 0%,
      rgba(0, 0, 0, 0.35) 35%,
      rgba(0, 0, 0, 0.15) 70%,
      rgba(0, 0, 0, 0) 100%
    );
    opacity: 0;
    transform: translateY(-100%);
    transition: opacity 0.4s ease, transform 0.4s ease;
  }
  #ticker.visible {
    opacity: 1;
    transform: translateY(0);
  }
  #tickerText {
    position: absolute;
    top: 0;
    left: 0;
    line-height: 56px;
    font-weight: 400;
    font-family: 'Red Hat Mono', monospace;
    font-size: 22px;
    opacity: 0.96;
    letter-spacing: 0.02em;
    white-space: nowrap;
    text-transform: lowercase;
    will-change: transform;
  }
  .tickerCopy {
    display: inline-block;
  }
  .tickerDot {
    display: inline-block;
    margin: 0 28px;
    font-weight: 700;
    opacity: 0.7;
  }

  #pile {
    position: absolute;
    top: -40px;
    left: -4px;
    overflow: visible;
    filter: drop-shadow(0 2px 2px rgba(0, 0, 0, 0.25));
  }

  #name {
    font-weight: 700;
    font-size: 44px;
    line-height: 1.15;
    letter-spacing: 0.02em;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  #bio {
    margin-top: 6px;
    font-weight: 400;
    font-size: 20px;
    line-height: 1.35;
    letter-spacing: 0.01em;
    opacity: 0.85;
    overflow-wrap: anywhere;
    /* never taller than three lines; anything longer is cut off with an ellipsis */
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 3;
    overflow: hidden;
  }
  #bio:empty {
    display: none;
  }

  #socials {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin-top: 12px;
  }
  #socials:empty {
    display: none;
  }
  .social {
    display: flex;
    align-items: center;
    gap: 10px;
    font-weight: 400;
    font-size: 22px;
    letter-spacing: 0.02em;
    opacity: 0.95;
  }
  .social svg {
    flex-shrink: 0;
    width: 22px;
    height: 22px;
    fill: currentColor;
  }
  .social span {
    overflow-wrap: anywhere;
  }
`;

// 24x24 icon paths, one per platform
const Icons = {
  instagram: 'M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5zm0 2a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3V7a3 3 0 0 0-3-3H7zm5 3a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6zm5.25-3.5a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5z',
  link: 'M10.6 13.4a1 1 0 0 1 0 1.4 1 1 0 0 1-1.4 0 5 5 0 0 1 0-7.1l3.5-3.5a5 5 0 0 1 7.1 7.1l-1.5 1.5a7 7 0 0 0-.4-2.4l.5-.5a3 3 0 0 0-4.3-4.3l-3.5 3.5a3 3 0 0 0 0 4.3zm2.8-4.2a1 1 0 0 1 1.4 0 5 5 0 0 1 0 7.1l-3.5 3.5a5 5 0 0 1-7.1-7.1l1.5-1.5a7 7 0 0 0 .4 2.4l-.5.5a3 3 0 0 0 4.3 4.3l3.5-3.5a3 3 0 0 0 0-4.3 1 1 0 0 1 0-1.4z',
  spotify: 'M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z',
  tiktok: 'M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z',
  twitch: 'M11.571 4.714h1.715v5.143H11.57zm4.715 0H18v5.143h-1.714zM6 0L1.714 4.286v15.428h5.143V24l4.286-4.286h3.428L22.286 12V0zm14.571 11.143l-3.428 3.428h-3.429l-3 3v-3H6.857V1.714h13.714z',
  x: 'M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932zM17.61 20.644h2.039L6.486 3.24H4.298z',
  youtube: 'M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z',
};
Icons.twitter = Icons.x;

const PageJS = `
  const Icons = ${JSON.stringify(Icons)};
  const SVGNamespace = 'http://www.w3.org/2000/svg';
  const TransitionMS = 400;
  const TickerSpeed = 22; // pixels per second

  let tickerAnimation = null;

  let shownKey = null;
  let swapTimeout = null;

  function createIcon(platform) {
    const svg = document.createElementNS(SVGNamespace, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    const path = document.createElementNS(SVGNamespace, 'path');
    path.setAttribute('d', Icons[platform] || Icons.link);
    svg.appendChild(path);
    return svg;
  }

  // Snow pile on top of the box: a lumpy white cap drawn to fit the box's width.
  // The lumps are seeded from the performer's name, so each performer gets their own
  // pile and it looks the same every time they come up.
  const PileOverhang = 4; // how far the pile sticks out past each side of the box
  const PileBaseline = 40; // where the top edge of the box sits inside the drawing
  const PileHeight = 60;

  function buildSnowPilePath(boxWidth, seedText) {
    let seed = 7;
    for (let i = 0; i < seedText.length; i++) {
      seed = (seed * 31 + seedText.charCodeAt(i)) % 2147483647;
    }
    function random() {
      seed = (seed * 48271) % 2147483647;
      return seed / 2147483647;
    }

    const width = boxWidth + PileOverhang * 2;
    const edgeY = PileBaseline;

    // The pile is a thin layer of snow plus a few soft mounds. One big mound sits off to
    // one side (so the pile is lopsided) and a few smaller ones are scattered along the rest.
    const mounds = [];
    const bigOnLeft = random() < 0.5;
    const bigCenter = (bigOnLeft ? 0.2 + random() * 0.15 : 0.65 + random() * 0.15) * width;
    mounds.push({ center: bigCenter, height: 17 + random() * 7, spread: 55 + random() * 30 });

    const smallCount = Math.max(2, Math.round(width / 150));
    for (let i = 0; i < smallCount; i++) {
      // keep the small mounds mostly on the other side from the big one
      const position = bigOnLeft ? 0.45 + random() * 0.5 : 0.05 + random() * 0.5;
      mounds.push({ center: position * width, height: 4 + random() * 8, spread: 22 + random() * 30 });
    }

    const baseDepth = 7;
    const waveLength = 70 + random() * 50;
    const wavePhase = random() * Math.PI * 2;
    const endRadius = 12; // how rounded the left and right ends are
    const TaperLength = 60; // how far in from each end the snow keeps thinning

    const topPoints = [];
    const bottomPoints = [];
    const middleY = edgeY + 1;
    for (let x = 0; x <= width; x += 3) {
      let depth = baseDepth;
      mounds.forEach((mound) => {
        const distance = (x - mound.center) / mound.spread;
        depth += mound.height * Math.exp(-distance * distance);
      });
      // thin the snow out gradually toward the left and right edges
      const edgeProgress = Math.min(1, Math.min(x, width - x) / TaperLength);
      const taper = edgeProgress * edgeProgress * (3 - 2 * edgeProgress);
      depth *= 0.5 + 0.5 * taper;

      let topY = Math.max(1, edgeY - depth);
      // the underside hangs slightly over the front of the box, almost flat
      let bottomY = edgeY + (6 + Math.sin(x / waveLength + wavePhase) * 1.2) * (0.5 + 0.5 * taper);

      // pinch the top and underside together into a rounded end
      const fromEnd = Math.min(x, width - x, endRadius) / endRadius;
      const rounding = Math.sqrt(1 - (1 - fromEnd) * (1 - fromEnd));
      topY = middleY - (middleY - topY) * rounding;
      bottomY = middleY + (bottomY - middleY) * rounding;

      topPoints.push(x.toFixed(1) + ' ' + topY.toFixed(1));
      bottomPoints.push(x.toFixed(1) + ' ' + bottomY.toFixed(1));
    }

    return 'M ' + topPoints.join(' L ') + ' L ' + bottomPoints.reverse().join(' L ') + ' Z';
  }

  function drawSnowPile(seedText) {
    const card = document.getElementById('card');
    const pile = document.getElementById('pile');
    const width = card.offsetWidth + PileOverhang * 2;
    pile.setAttribute('width', width);
    pile.setAttribute('height', PileHeight);
    pile.setAttribute('viewBox', '0 0 ' + width + ' ' + PileHeight);
    document.getElementById('pilePath').setAttribute('d', buildSnowPilePath(card.offsetWidth, seedText));
  }

  function fillCard(data) {
    document.getElementById('name').textContent = data.name;
    document.getElementById('bio').textContent = data.bio || '';

    const socials = document.getElementById('socials');
    socials.replaceChildren();
    (data.socials || []).forEach((social) => {
      const row = document.createElement('div');
      row.className = 'social';
      row.appendChild(createIcon(social.platform));
      const label = document.createElement('span');
      label.textContent = social.label;
      row.appendChild(label);
      socials.appendChild(row);
    });

    fitCard();
    // The fonts only download once there is text to show, which changes the text's width,
    // so measure again when they arrive.
    Promise.all([
      document.fonts.load('700 44px Rubik'),
      document.fonts.load('400 20px Rubik'),
    ]).then(fitCard, () => {});
  }

  // Sizes the parts that depend on how wide the text turned out.
  function fitCard() {
    // long names shrink to stay on one line instead of wrapping
    const name = document.getElementById('name');
    let nameSize = 44;
    name.style.fontSize = nameSize + 'px';
    while (name.scrollWidth > name.clientWidth && nameSize > 24) {
      nameSize -= 1;
      name.style.fontSize = nameSize + 'px';
    }

    // after the text is sized, so the pile matches the box's final width
    drawSnowPile(name.textContent);
  }

  // Fill the bar with copies of the message separated by a dot, then slide the
  // whole row left by exactly one copy and repeat, so the loop never has a gap.
  function startTicker(message) {
    const text = document.getElementById('tickerText');
    if (tickerAnimation) {
      tickerAnimation.cancel();
      tickerAnimation = null;
    }
    text.replaceChildren();
    if (!message) {
      return;
    }

    function addCopy() {
      const copy = document.createElement('span');
      copy.className = 'tickerCopy';
      copy.textContent = message;
      const dot = document.createElement('span');
      dot.className = 'tickerDot';
      dot.textContent = '\u00b7';
      copy.appendChild(dot);
      text.appendChild(copy);
      return copy;
    }

    const copyWidth = addCopy().getBoundingClientRect().width;
    if (!copyWidth) {
      return;
    }
    const copies = Math.ceil(window.innerWidth / copyWidth) + 1;
    for (let i = 1; i < copies; i++) {
      addCopy();
    }

    tickerAnimation = text.animate([
      { transform: 'translateX(0)' },
      { transform: 'translateX(-' + copyWidth + 'px)' },
    ], {
      duration: copyWidth / TickerSpeed * 1000,
      easing: 'linear',
      iterations: Infinity,
    });
  }

  function updateCard(data) {
    const card = document.getElementById('card');
    const ticker = document.getElementById('ticker');
    const key = data && data.active ? JSON.stringify(data) : null;
    if (key === shownKey) {
      return;
    }
    const wasShowing = shownKey !== null;
    shownKey = key;

    clearTimeout(swapTimeout);
    card.classList.remove('visible');
    ticker.classList.remove('visible');
    if (!key) {
      return;
    }

    // let the old card slide out before the new one slides in
    swapTimeout = setTimeout(() => {
      fillCard(data);
      card.classList.add('visible');
      startTicker(data.message || '');
      // The message font downloads on first use and changes the text's width, so set the
      // loop up again once it arrives (otherwise the loop would jump at the seam).
      document.fonts.load("400 22px 'Red Hat Mono'").then(() => {
        if (shownKey === key) {
          startTicker(data.message || '');
        }
      }, () => {});
      ticker.classList.toggle('visible', Boolean(data.message));
    }, wasShowing ? TransitionMS : 0);
  }

  // Snow: soft dots drifting down the whole screen, drawn on one canvas.
  const SnowEnabled = false; // falling snow is switched off for now; set to true to bring it back
  const SnowflakeCount = 28;
  const BlurredShare = 0.4;

  // one soft-edged dot, drawn once and reused for every blurred flake (cheaper than a blur filter)
  function createBlurSprite() {
    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = 64;
    const context = sprite.getContext('2d');
    const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
    gradient.addColorStop(0.35, 'rgba(255, 255, 255, 0.55)');
    gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
    context.fillStyle = gradient;
    context.fillRect(0, 0, 64, 64);
    return sprite;
  }

  function initSnow() {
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

    function createFlake(startAnywhere) {
      const size = 2.5 + Math.random() * 4.5; // radius in px
      return {
        x: Math.random() * width,
        y: startAnywhere ? Math.random() * height : -10,
        size,
        // bigger flakes read as closer, so they fall faster and look brighter
        speed: 18 + size * 6 + Math.random() * 12, // px per second
        opacity: 1,
        // some flakes are out of focus: drawn larger with a soft edge
        blurred: Math.random() < BlurredShare,
        swayAmount: 10 + Math.random() * 25,
        swaySpeed: 0.3 + Math.random() * 0.6,
        swayOffset: Math.random() * Math.PI * 2,
      };
    }

    const blurSprite = createBlurSprite();
    const flakes = [];
    for (let i = 0; i < SnowflakeCount; i++) {
      flakes.push(createFlake(true));
    }

    let lastTime = null;
    function draw(time) {
      // cap the step so the snow doesn't jump after the source was hidden
      const elapsed = lastTime === null ? 0 : Math.min((time - lastTime) / 1000, 0.1);
      lastTime = time;

      context.clearRect(0, 0, width, height);
      context.fillStyle = '#fff';
      flakes.forEach((flake, i) => {
        flake.y += flake.speed * elapsed;
        if (flake.y > height + 10) {
          flakes[i] = flake = createFlake(false);
        }
        const x = flake.x + Math.sin(time / 1000 * flake.swaySpeed + flake.swayOffset) * flake.swayAmount;
        context.globalAlpha = flake.opacity;
        if (flake.blurred) {
          const radius = flake.size * 2.6;
          context.drawImage(blurSprite, x - radius, flake.y - radius, radius * 2, radius * 2);
        } else {
          context.beginPath();
          context.arc(x, flake.y, flake.size, 0, Math.PI * 2);
          context.fill();
        }
      });
      context.globalAlpha = 1;

      requestAnimationFrame(draw);
    }
    requestAnimationFrame(draw);
  }

  function main() {
    if (SnowEnabled) {
      initSnow();
    }
    initSocket();
  }

  function initSocket() {
    const socket = io();
    socket.on('update-recital-view', updateCard);
    socket.on('connect', () => {
      socket.emit('request-recital-view');
    });
  }

  if (document.readyState === 'complete' || document.readyState === 'interactive') {
    setTimeout(main, 0);
  } else {
    document.addEventListener('DOMContentLoaded', main);
  }
`;
const PageLink = '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Red+Hat+Mono:wght@400&family=Rubik:wght@400;600;700&display=swap" rel="stylesheet">';

module.exports = function(request, response, server) {
  console.log(`[${new Date().toISOString()}] /api/live-recital-view`);

  // start socket server
  socketServer.start(server);

  // respond
  response.writeHead(200, { 'Content-Type': 'text/html' });
  response.end(renderHTML({
    body: '<canvas id="snow"></canvas><div id="ticker"><div id="tickerText"></div></div><div id="card"><svg id="pile" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="pileFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#EEFCFD"/><stop offset="0.8" stop-color="#EEFCFD"/><stop offset="0.9" stop-color="#b7c7da"/><stop offset="1" stop-color="#b7c7da"/></linearGradient></defs><path id="pilePath" fill="url(#pileFill)"/></svg><div id="name"></div><div id="bio"></div><div id="socials"></div></div>',
    css: PageCSS,
    includeSocketIO: true,
    js: PageJS,
    link: PageLink,
    title: 'Recital Live View',
  }));
}
