/* Encaixe 65: complete linhas com peças que caem. */
(() => {
  const W = 8, H = 16, S = 30;
  const SHAPES = [['1'], ['11'], ['111'], ['10', '11'], ['11', '11'], ['111', '010'], ['010', '111', '010']];
  const COLORS = ['#f7f5fb', '#3ee6e0', '#6c8cff', '#ff3e9d', '#c45cff', '#ff8ac4', '#ffd166'];
  let grid, piece, clock, lines;
  const cells = (p) => p.m.flatMap((row, j) => row.flatMap((v, i) => (v ? [[p.x + i, p.y + j]] : [])));
  const fits = (p) => cells(p).every(([x, y]) => x >= 0 && x < W && y < H && !grid[y][x]);
  function spawn() {
    const n = Math.floor(Math.random() * SHAPES.length);
    piece = { m: SHAPES[n].map((r) => [...r].map(Number)), x: 3, y: 0, c: COLORS[n] };
    if (!fits(piece)) a.end();
  }
  function move(dx, dy, m = piece.m) {
    const next = { ...piece, x: piece.x + dx, y: piece.y + dy, m };
    if (!fits(next)) return false;
    piece = next;
    return true;
  }
  function lock() {
    cells(piece).forEach(([x, y]) => { grid[y][x] = piece.c; });
    const left = grid.filter((row) => row.some((v) => !v));
    const n = H - left.length;
    while (left.length < H) left.unshift(Array(W).fill(0));
    grid = left;
    lines += n;
    a.score += 5 + n * n * 100;
    TS.play(n ? 'match' : 'place');
    spawn();
  }
  const ACTIONS = {
    left: () => move(-1, 0),
    right: () => move(1, 0),
    turn: () => move(0, 0, piece.m[0].map((_, i) => piece.m.map((r) => r[i]).reverse())),
    down: () => move(0, 1) || lock(),
    drop: () => { while (move(0, 1)); lock(); },
  };
  const a = Arcade('encaixe', {
    reset() { grid = Array.from({ length: H }, () => Array(W).fill(0)); clock = 0; lines = 0; spawn(); },
    tick(dt) {
      clock += dt;
      if (clock >= Math.max(0.15, 0.8 - lines * 0.025)) { clock = 0; ACTIONS.down(); }
    },
    draw(c) {
      c.clearRect(0, 0, W * S, H * S);
      const block = (x, y, color) => { c.fillStyle = color; c.beginPath(); c.rect(x * S + 2, y * S + 2, S - 4, S - 4); c.fill(); };
      grid.forEach((row, y) => row.forEach((v, x) => block(x, y, v || '#1b1830')));
      cells(piece).forEach(([x, y]) => block(x, y, piece.c));
    },
  });
  const act = (k) => { if (a.state === 'running') ACTIONS[k](); };
  const KEYS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'turn', ArrowDown: 'down', Space: 'drop' };
  window.addEventListener('keydown', (e) => { if (KEYS[e.code]) { e.preventDefault(); act(KEYS[e.code]); } });
  document.querySelectorAll('[data-k]').forEach((b) => b.addEventListener('click', () => act(b.dataset.k)));
})();
