/* Dino Run - corrida infinita em canvas. */
(() => {
  'use strict';

  const GAME_ID = 'dino';
  const WIDTH = 800;
  const HEIGHT = 300;
  const GROUND_Y = 250;
  const GRAVITY = 2600; // px/s²
  const JUMP_SPEED = 860; // px/s
  const FAST_FALL = 1800; // aceleração extra ao segurar "para baixo"
  const START_SPEED = 330;
  const MAX_SPEED = 900;
  const ACCELERATION = 9; // px/s a cada segundo
  const SCORE_PER_PIXEL = 1 / 18;
  const MAX_FRAME_TIME = 0.05; // evita saltos grandes após lag ou troca de aba
  const RESTART_LOCK_MS = 400;

  const canvas = document.querySelector('#game');
  const ctx = canvas.getContext('2d');
  const overlay = document.querySelector('#overlay');
  const overlayTitle = document.querySelector('#overlay-title');
  const overlayText = document.querySelector('#overlay-text');
  const overlayButton = document.querySelector('#overlay-button');
  const scoreEl = document.querySelector('#score');
  const bestEl = document.querySelector('#best');
  const playsEl = document.querySelector('#plays');

  const dino = { x: 70, w: 44, h: 48, y: 0, vy: 0 }; // y = altura acima do chão
  let state = 'idle'; // idle | running | paused | over
  let obstacles = [];
  let clouds = [];
  let score = 0;
  let speed = START_SPEED;
  let spawnTimer = 0;
  let groundOffset = 0;
  let runClock = 0;
  let flash = 0;
  let fastFall = false;
  let lastTime = 0;
  let frameId = 0;
  let overAt = 0;

  /* ---------- Placar ---------- */

  function renderStats() {
    const stats = TS.getStats(GAME_ID);
    bestEl.textContent = stats.best === null ? '-' : stats.best;
    playsEl.textContent = stats.plays;
  }

  function showOverlay(title, text, buttonLabel) {
    overlayTitle.textContent = title;
    overlayText.textContent = text;
    overlayButton.textContent = buttonLabel;
    overlay.hidden = false;
    overlayButton.focus({ preventScroll: true });
  }

  /* ---------- Controle da partida ---------- */

  function resetRound() {
    dino.y = 0;
    dino.vy = 0;
    obstacles = [];
    score = 0;
    speed = START_SPEED;
    spawnTimer = 1.1;
    runClock = 0;
    flash = 0;
    fastFall = false;
    dino.h = 48;
    clouds = Array.from({ length: 4 }, (_, i) => ({ x: i * 220 + Math.random() * 120, y: 30 + Math.random() * 90, w: 50 + Math.random() * 40 }));
    scoreEl.textContent = '0';
  }

  function startGame() {
    if (state === 'running') return;
    if (state === 'over' && performance.now() - overAt < RESTART_LOCK_MS) return;
    if (state !== 'paused') resetRound();
    state = 'running';
    overlay.hidden = true;
    lastTime = performance.now();
    cancelAnimationFrame(frameId);
    frameId = requestAnimationFrame(loop);
    TS.play('start');
  }

  function pauseGame() {
    if (state !== 'running') return;
    state = 'paused';
    cancelAnimationFrame(frameId);
    showOverlay('Pausado', 'O jogo foi pausado.', 'Continuar');
  }

  function endGame() {
    state = 'over';
    overAt = performance.now();
    cancelAnimationFrame(frameId);
    const finalScore = Math.floor(score);
    const result = TS.finishMatch(GAME_ID, finalScore);
    renderStats();
    draw();
    TS.play('hit');
    setTimeout(() => TS.play(result.isRecord ? 'win' : 'lose'), 350);
    showOverlay(
      'Game Over',
      result.isRecord ? `Novo recorde: ${finalScore} pontos!` : `Você fez ${finalScore} pontos.`,
      'Jogar de novo'
    );
  }

  function jump() {
    if (state !== 'running') {
      startGame();
      return;
    }
    if (dino.y === 0) {
      dino.vy = JUMP_SPEED;
      TS.play('jump');
    }
  }

  /* ---------- Atualização ---------- */

  function spawnObstacle() {
    const count = 1 + Math.floor(Math.random() * (speed > 520 ? 3 : 2)); // 1 a 3 cactos juntos
    const cactusWidth = 20;
    obstacles.push({
      x: WIDTH + 20,
      w: count * cactusWidth + (count - 1) * 4,
      h: 36 + Math.floor(Math.random() * 28),
      count,
      fly: speed > 400 && Math.random() < 0.3,
    });
    // Intervalo em segundos: encurta com a velocidade, mas sempre deixa espaço para pular.
    spawnTimer = 0.85 + Math.random() * 0.9 - Math.min(0.2, (speed - START_SPEED) / 3000);
  }

  function update(dt) {
    speed = Math.min(MAX_SPEED, speed + ACCELERATION * dt);
    runClock += dt;
    groundOffset = (groundOffset + speed * dt) % 40;

    const previousHundred = Math.floor(score / 100);
    score += speed * dt * SCORE_PER_PIXEL;
    if (Math.floor(score / 100) > previousHundred) {
      TS.play('point');
      flash = 0.5;
    }
    flash = Math.max(0, flash - dt);

    // Física do pulo
    if (dino.y > 0 || dino.vy > 0) {
      dino.vy -= (GRAVITY + (fastFall ? FAST_FALL : 0)) * dt;
      dino.y += dino.vy * dt;
      if (dino.y <= 0) {
        dino.y = 0;
        dino.vy = 0;
      }
    }

    dino.h = fastFall && dino.y === 0 ? 28 : 48;
    spawnTimer -= dt;
    if (spawnTimer <= 0) spawnObstacle();
    obstacles.forEach((obstacle) => { obstacle.x -= speed * dt; });
    obstacles = obstacles.filter((obstacle) => obstacle.x + obstacle.w > -10);

    clouds.forEach((cloud) => {
      cloud.x -= speed * 0.15 * dt;
      if (cloud.x + cloud.w < 0) {
        cloud.x = WIDTH + Math.random() * 100;
        cloud.y = 30 + Math.random() * 90;
      }
    });

    if (hitsObstacle()) endGame();
  }

  function hitsObstacle() {
    // Caixa do dino um pouco menor que o desenho, para colisões mais justas.
    const box = { x: dino.x + 8, y: GROUND_Y - dino.y - dino.h + 4, w: dino.w - 16, h: dino.h - 8 };
    return obstacles.some((obstacle) => {
      if (obstacle.fly) return box.x < obstacle.x + 40 && box.x + box.w > obstacle.x && box.y < GROUND_Y - 32 && box.y + box.h > GROUND_Y - 60;
      const top = GROUND_Y - obstacle.h;
      return box.x < obstacle.x + obstacle.w - 3 &&
        box.x + box.w > obstacle.x + 3 &&
        box.y < GROUND_Y &&
        box.y + box.h > top + 3;
    });
  }

  function loop(now) {
    const dt = Math.min(MAX_FRAME_TIME, (now - lastTime) / 1000);
    lastTime = now;
    update(dt);
    if (state === 'running') {
      draw();
      scoreEl.textContent = Math.floor(score);
      frameId = requestAnimationFrame(loop);
    }
  }

  /* ---------- Desenho ---------- */

  function drawDino() {
    const u = 4; // unidade do "pixel" do dino
    const left = dino.x;
    const top = GROUND_Y - dino.y - 48;
    ctx.save();
    ctx.translate(0, GROUND_Y - dino.y);
    ctx.scale(1, dino.h / 48);
    ctx.translate(0, dino.y - GROUND_Y);
    const rect = (x, y, w, h) => ctx.fillRect(left + x * u, top + y * u, w * u, h * u);

    ctx.fillStyle = '#1fb6ff';
    ctx.shadowColor = '#1fb6ff';
    ctx.shadowBlur = 10;
    rect(5, 0, 6, 4); // cabeça
    rect(3, 4, 6, 5); // corpo
    rect(2, 6, 2, 3);
    rect(0, 5, 3, 2); // cauda
    rect(1, 7, 2, 1);
    rect(8, 6, 2, 1); // braço
    const step = dino.y > 0 ? 0 : Math.floor(runClock * 10) % 2; // alterna as pernas ao correr
    rect(3, 9, 2, step ? 3 : 2);
    rect(6, 9, 2, step ? 2 : 3);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#030712';
    rect(8, 1, 1, 1); // olho
    ctx.restore();
  }

  function drawObstacle(obstacle) {
    ctx.fillStyle = '#ff4d8d';
    ctx.shadowColor = '#ff4d8d';
    ctx.shadowBlur = 8;
    if (obstacle.fly) {
      ctx.font = '32px sans-serif';
      ctx.fillText('🕷️', obstacle.x, GROUND_Y - 34);
      ctx.shadowBlur = 0;
      return;
    }
    const baseY = GROUND_Y - obstacle.h;
    for (let i = 0; i < obstacle.count; i++) {
      const x = obstacle.x + i * 24;
      ctx.fillRect(x + 6, baseY, 8, obstacle.h); // tronco
      ctx.fillRect(x, baseY + obstacle.h * 0.35, 6, 8); // braço esquerdo
      ctx.fillRect(x, baseY + obstacle.h * 0.35 - 10, 4, 12);
      ctx.fillRect(x + 14, baseY + obstacle.h * 0.5, 6, 8); // braço direito
      ctx.fillRect(x + 16, baseY + obstacle.h * 0.5 - 10, 4, 12);
    }
    ctx.shadowBlur = 0;
  }

  function draw() {
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    if (flash > 0) {
      ctx.fillStyle = `rgba(31, 182, 255, ${flash * 0.18})`;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
    }

    ctx.fillStyle = 'rgba(143, 169, 201, 0.18)';
    clouds.forEach((cloud) => {
      ctx.fillRect(cloud.x, cloud.y, cloud.w, 10);
      ctx.fillRect(cloud.x + 10, cloud.y - 8, cloud.w - 24, 10);
    });

    ctx.fillStyle = '#1fb6ff';
    ctx.fillRect(0, GROUND_Y, WIDTH, 2);
    ctx.fillStyle = 'rgba(31, 182, 255, 0.35)';
    for (let x = -groundOffset; x < WIDTH; x += 40) ctx.fillRect(x, GROUND_Y + 10, 14, 2);

    obstacles.forEach(drawObstacle);
    drawDino();
  }

  /* ---------- Eventos ---------- */

  const JUMP_KEYS = new Set(['Space', 'ArrowUp', 'KeyW']);

  window.addEventListener('keydown', (event) => {
    if (JUMP_KEYS.has(event.code)) {
      event.preventDefault();
      if (!event.repeat) jump();
    } else if (event.code === 'ArrowDown' || event.code === 'KeyS') {
      event.preventDefault();
      fastFall = true;
    }
  });
  window.addEventListener('keyup', (event) => {
    if (event.code === 'ArrowDown' || event.code === 'KeyS') fastFall = false;
  });

  canvas.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    jump();
  });
  overlayButton.addEventListener('click', startGame);
  document.querySelector('#jump').addEventListener('pointerdown', jump);
  const duck = document.querySelector('#duck');
  duck.addEventListener('pointerdown', () => { fastFall = true; });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach((t) => duck.addEventListener(t, () => { fastFall = false; }));

  // Pausa quando a aba fica oculta e limpa a animação ao sair da página.
  document.addEventListener('visibilitychange', () => { if (document.hidden) pauseGame(); });
  window.addEventListener('pagehide', () => cancelAnimationFrame(frameId));

  TS.mountSoundControls(document.querySelector('#sound-controls'));
  renderStats();
  resetRound();
  draw();
  overlayButton.focus({ preventScroll: true });
})();
