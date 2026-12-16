const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
let state = 'ready', y, vy, rocks, speed, score, gap, last, endedAt = 0;

function reset() { y = 0; vy = 0; rocks = []; speed = 300; score = 0; gap = 200; }

function jump() {
  if (state !== 'playing') {
    if (performance.now() - endedAt < 500) return;
    reset(); state = 'playing'; last = performance.now();
    requestAnimationFrame(loop);
  }
  if (y === 0) vy = 620;
}

function update(dt) {
  score += dt * 10;
  speed = Math.min(700, 300 + score * 1.5);
  vy -= 1800 * dt;
  y = Math.max(0, y + vy * dt);
  if (y === 0) vy = 0;
  gap -= speed * dt;
  if (gap <= 0) {
    rocks.push({ x: 600, w: 16 + Math.random() * 20, h: 28 + Math.random() * 25 });
    gap = speed * (0.9 + Math.random() * 0.8);
  }
  rocks.forEach(r => r.x -= speed * dt);
  rocks = rocks.filter(r => r.x + r.w > 0);
  if (rocks.some(r => r.x < 76 && r.x + r.w > 46 && y < r.h - 4)) {
    state = 'over'; endedAt = performance.now();
    TS.finish('dino', Math.floor(score), 'loss');
  }
}

function draw() {
  ctx.clearRect(0, 0, 600, 200);
  ctx.fillStyle = '#29b6ff';
  ctx.fillRect(0, 170, 600, 2);
  ctx.beginPath(); ctx.ellipse(58, 150 - y, 14, 20, 0, 0, 7); ctx.fill();   // corpo
  ctx.fillRect(58, 125 - y, 24, 12);                                          // visor
  ctx.beginPath(); ctx.moveTo(48, 155 - y); ctx.lineTo(28, 140 - y); ctx.lineTo(48, 143 - y); ctx.fill(); // cauda
  ctx.fillStyle = '#b98cff';
  rocks.forEach(r => {
    ctx.beginPath(); ctx.moveTo(r.x, 170); ctx.lineTo(r.x + r.w / 2, 170 - r.h); ctx.lineTo(r.x + r.w, 170); ctx.fill();
  });
  ctx.fillStyle = '#e6f4ff';
  ctx.font = '18px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(Math.floor(score), 590, 24);
  ctx.textAlign = 'center';
  if (state !== 'playing') ctx.fillText(state === 'ready' ? 'Toque para começar' : 'Fim de jogo. Toque para repetir', 300, 70);
}

function loop(now) {
  const dt = Math.max(0, Math.min((now - last) / 1000, 0.05));
  last = now;
  update(dt);
  draw();
  if (state === 'playing') requestAnimationFrame(loop);
}

canvas.addEventListener('pointerdown', jump);
addEventListener('keydown', e => {
  if (e.code === 'Space' || e.code === 'ArrowUp') { e.preventDefault(); if (!e.repeat) jump(); }
});
reset(); draw(); TS.show('dino');
