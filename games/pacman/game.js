const MAP = [
  '###################',
  '#o.......#.......o#',
  '#.##.###.#.###.##.#',
  '#.................#',
  '#.##.#.#####.#.##.#',
  '#....#...#...#....#',
  '####.###.#.###.####',
  '#........ ........#',
  '#.##.###.#.###.##.#',
  '#o.#..... .....#.o#',
  '##.#.#.#####.#.#.##',
  '#....#...#...#....#',
  '###################'
];
const S = 20, STEP = 160;
const DIRS = [[1,0],[-1,0],[0,1],[0,-1]];
const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
const msg = document.querySelector('#msg');
let grid, pac, ghosts, score, lives, power, tick, state, raf, last, acc;

const open = (x, y) => grid[y]?.[x] !== undefined && grid[y][x] !== '#';
const actor = (x, y, extra) => ({ x, y, px: x, py: y, d: [0, 0], ...extra });

function positions() {
  pac = actor(9, 9, { next: [0, 0] });
  ghosts = ['#ff5d6c', '#b98cff', '#ff8a3d'].map((color, i) => actor(8 + i, 7, { color, id: i, wait: i * 15, scared: false }));
  power = 0;
}

function reset() {
  cancelAnimationFrame(raf);
  grid = MAP.map(row => [...row]);
  score = 0; lives = 3; tick = 0; state = 'ready';
  positions(); hud(); draw(1);
}

function hud(text) { msg.textContent = text || `Pontos: ${score} | Vidas: ${lives}`; }

function turn(d) {
  if (state === 'over') return;
  pac.next = d;
  if (state === 'ready') {
    state = 'playing'; acc = 0; last = performance.now();
    raf = requestAnimationFrame(loop);
  }
}

function move(a, d) {
  a.d = d;
  if (open(a.x + d[0], a.y + d[1])) { a.x += d[0]; a.y += d[1]; }
}

function moveGhost(g) {
  if (g.wait > 0) { g.wait--; return; }
  if (g.scared && tick % 2) return;
  let options = DIRS.filter(([x, y]) => open(g.x + x, g.y + y));
  const forward = options.filter(([x, y]) => x !== -g.d[0] || y !== -g.d[1]);
  if (forward.length) options = forward;
  // 0 persegue, 1 embosca à frente, 2 vagueia
  const ahead = g.id === 1 ? 4 : 0;
  const tx = pac.x + pac.d[0] * ahead, ty = pac.y + pac.d[1] * ahead;
  const dist = ([x, y]) => Math.abs(g.x + x - tx) + Math.abs(g.y + y - ty);
  if (g.scared || g.id === 2 || Math.random() < 0.2) options.sort(() => Math.random() - 0.5);
  else options.sort((a, b) => dist(a) - dist(b));
  move(g, options[0]);
}

function collide() {
  for (const g of ghosts) {
    const same = g.x === pac.x && g.y === pac.y;
    const crossed = g.x === pac.px && g.y === pac.py && g.px === pac.x && g.py === pac.y;
    if (!same && !crossed) continue;
    if (g.scared) {
      score += 200;
      Object.assign(g, actor(9, 7, { scared: false, wait: 20 }));
    } else {
      if (--lives === 0) return end(false);
      positions(); state = 'ready';
      return;
    }
  }
}

function end(won) {
  state = 'over';
  TS.finish('pacman', score, won ? 'win' : 'loss');
}

function step() {
  tick++;
  for (const a of [pac, ...ghosts]) { a.px = a.x; a.py = a.y; }
  const [nx, ny] = pac.next;
  move(pac, open(pac.x + nx, pac.y + ny) ? pac.next : pac.d);
  const item = grid[pac.y][pac.x];
  if (item === '.') score += 10;
  if (item === 'o') { score += 50; power = 40; ghosts.forEach(g => g.scared = true); }
  grid[pac.y][pac.x] = ' ';
  if (power && --power === 0) ghosts.forEach(g => g.scared = false);
  collide();
  if (state !== 'playing') return;
  ghosts.forEach(moveGhost);
  collide();
  if (state === 'playing' && !grid.some(r => r.includes('.') || r.includes('o'))) end(true);
}

function shape(x, y, r, color, sides, spin = 0) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const angle = spin + i * Math.PI * 2 / sides;
    const radius = sides > 8 && i % 2 ? r / 2 : r;   // pontas do vírus
    ctx.lineTo(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
  }
  ctx.fill();
}

function draw(t) {
  ctx.clearRect(0, 0, 380, 260);
  grid.forEach((row, y) => row.forEach((c, x) => {
    if (c === '#') { ctx.strokeStyle = '#1d6fb8'; ctx.strokeRect(x * S + 3, y * S + 3, S - 6, S - 6); }
    if (c === '.') shape(x * S + 10, y * S + 10, 3, '#7dffc3', 4);
    if (c === 'o') shape(x * S + 10, y * S + 10, 8, '#1fc86b', 6);
  }));
  const at = a => [(a.px + (a.x - a.px) * t) * S + 10, (a.py + (a.y - a.py) * t) * S + 10];
  const [px, py] = at(pac);
  shape(px, py, 11, '#e6f4ff', 4, Math.PI / 4);                      // robô
  shape(px + pac.d[0] * 3, py + pac.d[1] * 3, 4, '#29b6ff', 8);      // visor
  ghosts.forEach(g => shape(...at(g), 10, g.scared ? '#29b6ff' : g.color, 14, tick / 3));
}

function loop(now) {
  acc += Math.max(0, Math.min(now - last, 100));
  last = now;
  if (acc >= STEP) { acc -= STEP; step(); if (state !== 'ready') hud(); }
  draw(state === 'playing' ? Math.min(acc / STEP, 1) : 1);
  if (state === 'playing') raf = requestAnimationFrame(loop);
  else if (state === 'ready') hud(`Vidas: ${lives}. Escolha uma direção para continuar`);
  else hud(`${lives ? 'Você venceu' : 'Fim de jogo'}! Pontos: ${score}`);
}

const KEYS = { ArrowRight: 0, d: 0, ArrowLeft: 1, a: 1, ArrowDown: 2, s: 2, ArrowUp: 3, w: 3 };
addEventListener('keydown', e => {
  if (e.key in KEYS) { e.preventDefault(); turn(DIRS[KEYS[e.key]]); }
});
document.querySelectorAll('#pad button').forEach(b => b.onclick = () => turn(b.dataset.d.split(',').map(Number)));
let touch;
canvas.addEventListener('pointerdown', e => touch = [e.clientX, e.clientY]);
canvas.addEventListener('pointerup', e => {
  if (!touch) return;
  const dx = e.clientX - touch[0], dy = e.clientY - touch[1];
  if (Math.max(Math.abs(dx), Math.abs(dy)) > 20)
    turn(Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)]);
});
document.querySelector('#new').onclick = reset;
reset(); TS.show('pacman');
