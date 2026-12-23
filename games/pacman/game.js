/* Pac-Man - labirinto em canvas, fantasmas com IA simples e pílulas de poder. */
(() => {
  'use strict';

  const GAME_ID = 'pacman';

  // # parede · . ponto · o pílula de poder · espaço vazio
  const MAZE = [
    '###################',
    '#........#........#',
    '#.##.###.#.###.##.#',
    '#o##.###.#.###.##o#',
    '#.................#',
    '#.##.#.#####.#.##.#',
    '#....#...#...#....#',
    '####.###.#.###.####',
    '####.#.......#.####',
    '......#.###.#......', // linha do túnel: as pontas se conectam
    '####.#.......#.####',
    '####.###.#.###.####',
    '#....#...#...#....#',
    '#.##.#.#####.#.##.#',
    '#.................#',
    '#o##.###.#.###.##o#',
    '#.##.###.#.###.##.#',
    '#........#........#',
    '###################',
  ];
  const ROWS = MAZE.length;
  const COLS = MAZE[0].length;
  const TILE = 24;

  const PAC_START = { x: 9, y: 14 };
  const GHOST_HOME = { x: 9, y: 8 };
  const GHOST_SETUP = [
    { color: '#ff4d5e', x: 7, y: 8, release: 1.0, style: 'chase' },
    { color: '#ff8ad8', x: 9, y: 8, release: 3.5, style: 'ambush' },
    { color: '#4de1ff', x: 11, y: 8, release: 6.0, style: 'wander' },
    { color: '#ffb347', x: 9, y: 10, release: 8.5, style: 'shy' },
  ];

  const PAC_SPEED = 5.4; // casas por segundo
  const GHOST_SPEED = 4.6;
  const FRIGHTENED_SPEED = 3.0;
  const FRIGHT_TIME = 7;
  const READY_TIME = 1.6;
  const DEATH_TIME = 1.3;
  const POINTS = { dot: 10, pellet: 50, ghost: 200 };
  const START_LIVES = 3;
  const MAX_FRAME_TIME = 0.05;

  const DIRECTIONS = {
    up: { dx: 0, dy: -1 },
    down: { dx: 0, dy: 1 },
    left: { dx: -1, dy: 0 },
    right: { dx: 1, dy: 0 },
  };
  const DIRECTION_LIST = Object.values(DIRECTIONS);
  const KEY_DIRECTIONS = {
    ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  };

  const canvas = document.querySelector('#game');
  const ctx = canvas.getContext('2d');
  canvas.width = COLS * TILE;
  canvas.height = ROWS * TILE;
  const overlay = document.querySelector('#overlay');
  const overlayTitle = document.querySelector('#overlay-title');
  const overlayText = document.querySelector('#overlay-text');
  const overlayButton = document.querySelector('#overlay-button');
  const scoreEl = document.querySelector('#score');
  const bestEl = document.querySelector('#best');
  const livesEl = document.querySelector('#lives');
  const playsEl = document.querySelector('#plays');

  let phase = 'idle'; // idle | ready | running | dying | paused | over
  let resumePhase = 'running';
  let phaseTimer = 0;
  let items = []; // items[y][x]: '.', 'o' ou ''
  let dotsLeft = 0;
  let score = 0;
  let lives = START_LIVES;
  let pac;
  let ghosts = [];
  let wanted = null; // próxima direção pedida pelo jogador
  let frightTimer = 0;
  let ghostCombo = 0;
  let clock = 0;
  let lastTime = 0;
  let frameId = 0;
  let wallLayer;

  /* ---------- Labirinto ---------- */

  const isWall = (x, y) => MAZE[y][x] === '#';

  // Casa vizinha na direção (dx, dy). O eixo X "dá a volta" no túnel.
  function canEnter(x, y, dx, dy) {
    const nextY = y + dy;
    if (nextY < 0 || nextY >= ROWS) return false;
    const nextX = (x + dx + COLS) % COLS;
    return !isWall(nextX, nextY);
  }

  function buildItems() {
    dotsLeft = 0;
    items = MAZE.map((row, y) => [...row].map((char, x) => {
      const isStart = x === PAC_START.x && y === PAC_START.y;
      if (isStart || (char !== '.' && char !== 'o')) return '';
      dotsLeft++;
      return char;
    }));
  }

  // Desenha as paredes uma vez só, em um canvas separado (melhor desempenho no Android).
  function buildWallLayer() {
    wallLayer = document.createElement('canvas');
    wallLayer.width = canvas.width;
    wallLayer.height = canvas.height;
    const layer = wallLayer.getContext('2d');
    layer.fillStyle = '#0a2255';
    layer.strokeStyle = '#1fb6ff';
    layer.lineWidth = 2;
    layer.shadowColor = '#1fb6ff';
    layer.shadowBlur = 8;
    layer.lineCap = 'round';
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        if (!isWall(x, y)) continue;
        const px = x * TILE;
        const py = y * TILE;
        layer.shadowBlur = 0;
        layer.fillRect(px, py, TILE, TILE);
        layer.shadowBlur = 8;
        // Contorno neon somente nos lados que encostam em área livre.
        layer.beginPath();
        if (y > 0 && !isWall(x, y - 1)) { layer.moveTo(px + 1, py + 1); layer.lineTo(px + TILE - 1, py + 1); }
        if (y < ROWS - 1 && !isWall(x, y + 1)) { layer.moveTo(px + 1, py + TILE - 1); layer.lineTo(px + TILE - 1, py + TILE - 1); }
        if (x > 0 && !isWall(x - 1, y)) { layer.moveTo(px + 1, py + 1); layer.lineTo(px + 1, py + TILE - 1); }
        if (x < COLS - 1 && !isWall(x + 1, y)) { layer.moveTo(px + TILE - 1, py + 1); layer.lineTo(px + TILE - 1, py + TILE - 1); }
        layer.stroke();
      }
    }
  }

  /* ---------- Movimento ---------- */

  const EPSILON = 1e-4;
  const atCenter = (actor) =>
    Math.abs(actor.x - Math.round(actor.x)) < EPSILON && Math.abs(actor.y - Math.round(actor.y)) < EPSILON;

  // Coordenada do próximo centro de casa na direção atual do ator.
  function nextCenter(actor) {
    if (actor.dx > 0) return Math.floor(actor.x + EPSILON) + 1;
    if (actor.dx < 0) return Math.ceil(actor.x - EPSILON) - 1;
    if (actor.dy > 0) return Math.floor(actor.y + EPSILON) + 1;
    return Math.ceil(actor.y - EPSILON) - 1;
  }

  /*
   * Move o ator "distance" casas. Em cada centro de casa chama decide(actor),
   * que escolhe a direção. Assim o movimento é suave e sempre respeita as paredes.
   */
  function moveActor(actor, distance, decide) {
    for (let guard = 0; distance > 1e-6 && guard < 8; guard++) {
      if (atCenter(actor)) {
        actor.x = Math.round(actor.x);
        actor.y = Math.round(actor.y);
        decide(actor);
        if (!actor.dx && !actor.dy) return;
        if (!canEnter(actor.x, actor.y, actor.dx, actor.dy)) {
          actor.dx = 0;
          actor.dy = 0;
          return;
        }
      }
      const target = nextCenter(actor);
      const position = actor.dx ? actor.x : actor.y;
      const gap = Math.abs(target - position);
      const step = Math.min(distance, gap);
      if (actor.dx) actor.x = step >= gap ? target : actor.x + actor.dx * step;
      else actor.y = step >= gap ? target : actor.y + actor.dy * step;
      distance -= step;

      if (actor.x < -0.5) actor.x += COLS;
      else if (actor.x > COLS - 0.5) actor.x -= COLS;
    }
  }

  function decidePac(actor) {
    if (wanted && canEnter(actor.x, actor.y, wanted.dx, wanted.dy)) {
      actor.dx = wanted.dx;
      actor.dy = wanted.dy;
    } else if (!canEnter(actor.x, actor.y, actor.dx, actor.dy)) {
      actor.dx = 0;
      actor.dy = 0;
    }
    if (actor.dx || actor.dy) { actor.faceX = actor.dx; actor.faceY = actor.dy; }
  }

  /* ---------- Fantasmas ---------- */

  function ghostTarget(ghost) {
    const ahead = { x: pac.x + pac.faceX * 4, y: pac.y + pac.faceY * 4 };
    const distance = Math.hypot(ghost.x - pac.x, ghost.y - pac.y);
    switch (ghost.style) {
      case 'ambush': return ahead; // mira à frente do Pac-Man
      case 'wander': return Math.random() < 0.5 ? pac : { x: Math.random() * COLS, y: Math.random() * ROWS };
      case 'shy': return distance > 6 ? pac : { x: 1, y: ROWS - 2 }; // foge para o canto quando está perto
      default: return pac; // persegue
    }
  }

  function decideGhost(ghost) {
    let options = DIRECTION_LIST.filter((d) => canEnter(ghost.x, ghost.y, d.dx, d.dy) && !(d.dx === -ghost.dx && d.dy === -ghost.dy));
    if (!options.length) options = DIRECTION_LIST.filter((d) => canEnter(ghost.x, ghost.y, d.dx, d.dy));
    if (!options.length) return;

    let choice;
    if (frightTimer > 0) {
      choice = options[Math.floor(Math.random() * options.length)]; // assustado: anda sem rumo
    } else {
      const target = ghostTarget(ghost);
      const distanceFrom = (d) => (ghost.x + d.dx - target.x) ** 2 + (ghost.y + d.dy - target.y) ** 2;
      choice = options.reduce((best, d) => (distanceFrom(d) < distanceFrom(best) ? d : best));
    }
    ghost.dx = choice.dx;
    ghost.dy = choice.dy;
    ghost.faceX = choice.dx;
    ghost.faceY = choice.dy;
  }

  /* ---------- Estado da partida ---------- */

  function resetPositions() {
    pac = { x: PAC_START.x, y: PAC_START.y, dx: 0, dy: 0, faceX: -1, faceY: 0 };
    ghosts = GHOST_SETUP.map((setup) => ({ ...setup, dx: 0, dy: 0, faceX: 0, faceY: -1, wait: setup.release, frightened: false }));
    wanted = null;
    frightTimer = 0;
    ghostCombo = 0;
  }

  function newGame() {
    cancelAnimationFrame(frameId);
    buildItems();
    score = 0;
    lives = START_LIVES;
    resetPositions();
    renderStats();
  }

  function renderStats() {
    const stats = TS.getStats(GAME_ID);
    scoreEl.textContent = score;
    livesEl.textContent = lives;
    bestEl.textContent = stats.best === null ? '-' : stats.best;
    playsEl.textContent = stats.plays;
  }

  function showOverlay(title, text, buttonLabel) {
    overlayTitle.textContent = title;
    overlayText.textContent = text;
    overlayText.className = '';
    overlayButton.textContent = buttonLabel;
    overlay.hidden = false;
    overlayButton.focus({ preventScroll: true });
  }

  function startLoop() {
    overlay.hidden = true;
    lastTime = performance.now();
    cancelAnimationFrame(frameId);
    frameId = requestAnimationFrame(loop);
  }

  function startGame() {
    if (phase === 'paused') {
      phase = resumePhase;
      startLoop();
      return;
    }
    if (phase === 'ready' || phase === 'running' || phase === 'dying') return;
    newGame();
    phase = 'ready';
    phaseTimer = READY_TIME;
    TS.play('start');
    startLoop();
  }

  function pauseGame() {
    if (phase !== 'running' && phase !== 'ready') return;
    resumePhase = phase;
    phase = 'paused';
    cancelAnimationFrame(frameId);
    showOverlay('Pausado', 'O jogo foi pausado.', 'Continuar');
  }

  function endGame(won) {
    phase = 'over';
    cancelAnimationFrame(frameId);
    const result = TS.finishMatch(GAME_ID, score);
    renderStats();
    draw();
    TS.play(won ? 'win' : 'lose');
    showOverlay(
      won ? 'Você venceu!' : 'Game Over',
      `${won ? 'Labirinto limpo!' : 'Os fantasmas pegaram você.'} Pontos: ${score}.` + (result.isRecord ? ' Novo recorde!' : ''),
      'Jogar de novo'
    );
    if (result.isRecord) overlayText.className = 'record-note';
  }

  /* ---------- Atualização ---------- */

  function eatItem() {
    const tx = ((Math.round(pac.x) % COLS) + COLS) % COLS;
    const ty = Math.round(pac.y);
    const item = items[ty][tx];
    if (!item || Math.hypot(pac.x - Math.round(pac.x), pac.y - ty) > 0.45) return;

    items[ty][tx] = '';
    dotsLeft--;
    if (item === 'o') {
      score += POINTS.pellet;
      frightTimer = FRIGHT_TIME;
      ghostCombo = 0;
      ghosts.forEach((ghost) => {
        ghost.frightened = true;
        if (ghost.wait <= 0) { ghost.dx = -ghost.dx; ghost.dy = -ghost.dy; } // vira ao ser assustado
      });
      TS.play('pellet');
    } else {
      score += POINTS.dot;
      TS.play('chomp');
    }
    scoreEl.textContent = score;
    if (dotsLeft === 0) endGame(true);
  }

  function checkCollisions() {
    for (const ghost of ghosts) {
      if (ghost.wait > 0 || Math.hypot(ghost.x - pac.x, ghost.y - pac.y) > 0.6) continue;
      if (ghost.frightened) {
        ghostCombo++;
        score += POINTS.ghost * 2 ** (ghostCombo - 1);
        scoreEl.textContent = score;
        Object.assign(ghost, { x: GHOST_HOME.x, y: GHOST_HOME.y, dx: 0, dy: 0, wait: 2, frightened: false });
        TS.play('eatGhost');
      } else {
        phase = 'dying';
        phaseTimer = DEATH_TIME;
        TS.play('death');
        return;
      }
    }
  }

  function updateRunning(dt) {
    // Inverter a direção no meio do caminho é permitido.
    if (wanted && (pac.dx || pac.dy) && wanted.dx === -pac.dx && wanted.dy === -pac.dy) {
      pac.dx = wanted.dx;
      pac.dy = wanted.dy;
      pac.faceX = pac.dx;
      pac.faceY = pac.dy;
    }
    moveActor(pac, PAC_SPEED * dt, decidePac);
    eatItem();
    if (phase !== 'running') return;

    if (frightTimer > 0) {
      frightTimer -= dt;
      if (frightTimer <= 0) ghosts.forEach((ghost) => { ghost.frightened = false; });
    }

    for (const ghost of ghosts) {
      if (ghost.wait > 0) { ghost.wait -= dt; continue; }
      moveActor(ghost, (ghost.frightened ? FRIGHTENED_SPEED : GHOST_SPEED) * dt, decideGhost);
    }
    checkCollisions();
  }

  function loop(now) {
    const dt = Math.min(MAX_FRAME_TIME, (now - lastTime) / 1000);
    lastTime = now;
    clock += dt;

    if (phase === 'ready') {
      phaseTimer -= dt;
      if (phaseTimer <= 0) phase = 'running';
    } else if (phase === 'running') {
      updateRunning(dt);
    } else if (phase === 'dying') {
      phaseTimer -= dt;
      if (phaseTimer <= 0) {
        lives--;
        livesEl.textContent = lives;
        if (lives <= 0) { endGame(false); return; }
        resetPositions();
        phase = 'ready';
        phaseTimer = READY_TIME;
      }
    }

    if (phase === 'over') return; // endGame já desenhou o quadro final
    draw();
    frameId = requestAnimationFrame(loop);
  }

  /* ---------- Desenho ---------- */

  const toPixel = (tile) => (tile + 0.5) * TILE;

  function drawItems() {
    ctx.fillStyle = '#e6f4ff';
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const item = items[y][x];
        if (!item) continue;
        ctx.beginPath();
        if (item === 'o') {
          const pulse = 5 + Math.sin(clock * 8) * 1.5;
          ctx.arc(toPixel(x), toPixel(y), pulse, 0, Math.PI * 2);
        } else {
          ctx.arc(toPixel(x), toPixel(y), 2.2, 0, Math.PI * 2);
        }
        ctx.fill();
      }
    }
  }

  function drawPac() {
    const angle = Math.atan2(pac.faceY, pac.faceX);
    const moving = pac.dx || pac.dy;
    let mouth = moving || phase === 'ready' ? 0.08 + Math.abs(Math.sin(clock * 14)) * 0.3 : 0.25;
    if (phase === 'dying') mouth = Math.min(1, 1 - phaseTimer / DEATH_TIME) * Math.PI;
    if (phase === 'ready') mouth = 0.25;
    if (mouth >= Math.PI - 0.01) return;

    ctx.fillStyle = '#ffd84d';
    ctx.shadowColor = '#ffd84d';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(toPixel(pac.x), toPixel(pac.y));
    ctx.arc(toPixel(pac.x), toPixel(pac.y), TILE * 0.42, angle + mouth, angle - mouth + Math.PI * 2);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  function drawGhost(ghost) {
    const cx = toPixel(ghost.x);
    const cy = toPixel(ghost.y);
    const r = TILE * 0.42;
    const ending = frightTimer < 2 && Math.floor(clock * 6) % 2 === 0;
    const scared = ghost.frightened;
    ctx.fillStyle = scared ? (ending ? '#ffffff' : '#2a4bff') : ghost.color;
    ctx.shadowColor = ctx.fillStyle;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(cx, cy - 1, r, Math.PI, 0);
    ctx.lineTo(cx + r, cy + r);
    const feet = 3;
    for (let i = 0; i < feet; i++) {
      const w = (r * 2) / feet;
      ctx.lineTo(cx + r - w * (i + 0.5), cy + r - 4 + (Math.floor(clock * 8) % 2 ? 0 : 2));
      ctx.lineTo(cx + r - w * (i + 1), cy + r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx - 4, cy - 3, 3, 0, Math.PI * 2);
    ctx.arc(cx + 4, cy - 3, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = scared ? '#ff4d5e' : '#0a2255';
    const lookX = scared ? 0 : ghost.faceX * 1.5;
    const lookY = scared ? 0 : ghost.faceY * 1.5;
    ctx.beginPath();
    ctx.arc(cx - 4 + lookX, cy - 3 + lookY, 1.5, 0, Math.PI * 2);
    ctx.arc(cx + 4 + lookX, cy - 3 + lookY, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(wallLayer, 0, 0);
    drawItems();
    if (phase !== 'dying') ghosts.forEach(drawGhost);
    drawPac();

    if (phase === 'ready') {
      ctx.fillStyle = '#ffd84d';
      ctx.font = `700 ${TILE * 0.8}px 'Chakra Petch', sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('PRONTO!', canvas.width / 2, toPixel(11) + 8);
    }
  }

  /* ---------- Controles ---------- */

  function setDirection(name) {
    wanted = DIRECTIONS[name] || wanted;
    if (phase === 'idle' || phase === 'over') startGame();
  }

  window.addEventListener('keydown', (event) => {
    const name = KEY_DIRECTIONS[event.code];
    if (name) {
      event.preventDefault();
      setDirection(name);
    } else if (event.code === 'KeyP' || event.code === 'Escape') {
      phase === 'paused' ? startGame() : pauseGame();
    }
  });

  document.querySelectorAll('.dpad [data-dir]').forEach((button) => {
    button.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      setDirection(button.dataset.dir);
    });
  });

  // Deslizar o dedo sobre o labirinto também muda a direção.
  let swipeStart = null;
  canvas.addEventListener('pointerdown', (event) => { swipeStart = { x: event.clientX, y: event.clientY }; });
  canvas.addEventListener('pointermove', (event) => {
    if (!swipeStart) return;
    const dx = event.clientX - swipeStart.x;
    const dy = event.clientY - swipeStart.y;
    if (Math.hypot(dx, dy) < 22) return;
    setDirection(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
    swipeStart = { x: event.clientX, y: event.clientY };
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach((type) => canvas.addEventListener(type, () => { swipeStart = null; }));

  overlayButton.addEventListener('click', startGame);
  document.querySelector('#restart').addEventListener('click', () => {
    cancelAnimationFrame(frameId);
    phase = 'idle';
    newGame();
    startGame();
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pauseGame(); });
  window.addEventListener('pagehide', () => cancelAnimationFrame(frameId));

  TS.mountSoundControls(document.querySelector('#sound-controls'));
  buildWallLayer();
  newGame();
  draw();
  overlayButton.focus({ preventScroll: true });
})();
