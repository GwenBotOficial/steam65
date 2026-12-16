const LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
const msg = document.querySelector('#msg');
const cells = Array.from({ length: 9 }, (_, i) => {
  const b = document.createElement('button');
  b.onclick = () => play(i);
  document.querySelector('#board').append(b);
  return b;
});
let board, locked, timer;

const winner = b => {
  const line = LINES.find(([x, y, z]) => b[x] && b[x] === b[y] && b[x] === b[z]);
  return line ? b[line[0]] : b.every(Boolean) ? 'draw' : null;
};

// Minimax: O (IA) maximiza, X (jogador) minimiza
function minimax(b, turn, depth) {
  const w = winner(b);
  if (w) return w === 'O' ? 10 - depth : w === 'X' ? depth - 10 : 0;
  const scores = [];
  for (let i = 0; i < 9; i++) {
    if (b[i]) continue;
    b[i] = turn;
    scores.push(minimax(b, turn === 'O' ? 'X' : 'O', depth + 1));
    b[i] = '';
  }
  return turn === 'O' ? Math.max(...scores) : Math.min(...scores);
}

function render() {
  cells.forEach((c, i) => {
    c.textContent = board[i];
    c.setAttribute('aria-label', `Casa ${i + 1}: ${board[i] || 'vazia'}`);
  });
}

function checkEnd() {
  render();
  const w = winner(board);
  if (!w) { TS.progress('jogodavelha', board); return false; }
  locked = true;
  msg.textContent = { X: 'Você venceu!', O: 'A IA venceu.', draw: 'Empate.' }[w];
  TS.finish('jogodavelha', w === 'X' ? 1 : 0, { X: 'win', O: 'loss', draw: 'draw' }[w]);
  return true;
}

function aiMove() {
  let best = -Infinity, move;
  for (let i = 0; i < 9; i++) {
    if (board[i]) continue;
    board[i] = 'O';
    const s = minimax(board, 'X', 1);
    board[i] = '';
    if (s > best) { best = s; move = i; }
  }
  board[move] = 'O';
  if (!checkEnd()) { locked = false; msg.textContent = 'Sua vez (X)'; }
}

function wait() { locked = true; msg.textContent = 'IA pensando…'; timer = setTimeout(aiMove, 300); }

function play(i) {
  if (locked || board[i]) return;
  board[i] = 'X';
  if (!checkEnd()) wait();
}

function start(saved) {
  clearTimeout(timer);
  const valid = Array.isArray(saved) && saved.length === 9 && saved.every(v => ['', 'X', 'O'].includes(v)) && !winner(saved);
  board = valid ? saved : Array(9).fill('');
  locked = false;
  msg.textContent = 'Sua vez (X)';
  render();
  const count = v => board.filter(c => c === v).length;
  if (count('X') > count('O')) wait();
}

document.querySelector('#new').onclick = () => { TS.progress('jogodavelha', null); start(); };
start(TS.load('jogodavelha').save);
TS.show('jogodavelha');
