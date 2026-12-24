/* Jogo da Cobrinha */
(() => {
  'use strict';
  const ID = 'cobrinha', N = 20, CELL = 20;
  const $ = (s) => document.querySelector(s);
  const ctx = $('#game').getContext('2d');
  const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  const KEYS = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };
  let snake, dir, queue, food, score, state = 'idle', last = 0, frame = 0;

  function reset() {
    snake = [[8, 10], [7, 10], [6, 10]];
    dir = DIRS.right;
    queue = [];
    score = 0;
    placeFood();
  }
  function placeFood() {
    const free = [];
    for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) {
      if (!snake.some(([a, b]) => a === x && b === y)) free.push([x, y]);
    }
    food = free[Math.floor(Math.random() * free.length)] || null;
  }
  function stats() {
    const s = TS.getStats(ID);
    $('#score').textContent = score;
    $('#best').textContent = s.best === null ? '-' : s.best;
    $('#plays').textContent = s.plays;
  }
  function overlay(title, text, button) {
    $('#overlay-title').textContent = title;
    $('#overlay-text').textContent = text;
    $('#overlay-button').textContent = button;
    $('#overlay').hidden = false;
  }
  function start() {
    if (state === 'running') return;
    if (state !== 'paused') reset();
    state = 'running';
    $('#overlay').hidden = true;
    stats();
    last = performance.now();
    frame = requestAnimationFrame(loop);
    TS.play('start');
  }
  function pause() {
    if (state !== 'running') return;
    state = 'paused';
    cancelAnimationFrame(frame);
    overlay('Pausado', 'A cobrinha está esperando.', 'Continuar');
  }
  function end(won) {
    state = 'over';
    const result = TS.finishMatch(ID, score);
    stats();
    TS.play(won ? 'win' : 'lose');
    overlay(won ? 'Você venceu!' : 'Fim de jogo',
      `${result.isRecord ? 'Novo recorde! ' : ''}Pontuação final: ${score}.`, 'Jogar de novo');
  }
  function turn(name) {
    if (state !== 'running') return;
    const next = DIRS[name], prev = queue[queue.length - 1] || dir;
    // ignora meia-volta e repetição; guarda até 2 curvas
    if (queue.length < 2 && next[0] * prev[0] + next[1] * prev[1] === 0) queue.push(next);
  }
  function step() {
    dir = queue.shift() || dir;
    const head = [snake[0][0] + dir[0], snake[0][1] + dir[1]];
    const eats = food && head[0] === food[0] && head[1] === food[1];
    const body = eats ? snake : snake.slice(0, -1);
    if (head[0] < 0 || head[1] < 0 || head[0] >= N || head[1] >= N ||
        body.some(([a, b]) => a === head[0] && b === head[1])) return end(false);
    snake.unshift(head);
    if (!eats) return snake.pop();
    score += 10;
    $('#score').textContent = score;
    TS.play('point');
    placeFood();
    if (!food) end(true);
  }
  function draw() {
    ctx.clearRect(0, 0, N * CELL, N * CELL);
    snake.forEach(([x, y], i) => {
      ctx.fillStyle = i ? '#ff4fa3' : '#8ff3ff';
      ctx.fillRect(x * CELL + 1, y * CELL + 1, CELL - 2, CELL - 2);
    });
    if (food) {
      ctx.font = '16px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🍎', food[0] * CELL + CELL / 2, food[1] * CELL + CELL / 2 + 1);
    }
  }
  function loop(now) {
    if (now - last >= Math.max(70, 150 - score / 4)) {
      last = now;
      step();
      draw();
    }
    if (state === 'running') frame = requestAnimationFrame(loop);
  }

  window.addEventListener('keydown', (e) => {
    if (KEYS[e.code]) { e.preventDefault(); turn(KEYS[e.code]); }
    else if (e.code === 'Space') { e.preventDefault(); state === 'running' ? pause() : start(); }
  });
  document.querySelectorAll('[data-dir]').forEach((b) => b.addEventListener('pointerdown', () => turn(b.dataset.dir)));
  $('#overlay-button').addEventListener('click', start);
  $('#pause').addEventListener('click', pause);
  $('#restart').addEventListener('click', () => { cancelAnimationFrame(frame); state = 'idle'; start(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  window.addEventListener('pagehide', () => cancelAnimationFrame(frame));
  TS.mountSoundControls($('#sound-controls'));
  reset();
  stats();
  draw();
})();
