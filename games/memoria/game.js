const ICONS = ['🚀','🛸','🤖','💾','🎧','🔋','💡','🛰️'];
const board = document.querySelector('#board');
const msg = document.querySelector('#msg');
let game, open, locked, timer;

function shuffle(list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

function render() {
  [...board.children].forEach((card, i) => {
    const up = open.includes(i) || game.found.includes(i);
    card.textContent = up ? game.cards[i] : '?';
    card.setAttribute('aria-label', up ? game.cards[i] : `Carta ${i + 1} virada`);
  });
  msg.textContent = game.found.length === 16 ? `Você venceu em ${game.tries} tentativas!` : `Tentativas: ${game.tries}`;
}

function pick(i) {
  if (locked || open.includes(i) || game.found.includes(i)) return;
  open.push(i);
  if (open.length === 2) {
    game.tries++;
    const [a, b] = open;
    if (game.cards[a] === game.cards[b]) {
      game.found.push(a, b);
      open = [];
      if (game.found.length === 16) TS.finish('memoria', Math.max(10, 200 - game.tries * 5), 'win');
      else TS.progress('memoria', game);
    } else {
      locked = true;
      TS.progress('memoria', game);
      timer = setTimeout(() => { open = []; locked = false; render(); }, 800);
    }
  }
  render();
}

function start(saved) {
  clearTimeout(timer);
  const valid = saved && Array.isArray(saved.cards) && saved.cards.length === 16 && Array.isArray(saved.found) && Number.isInteger(saved.tries);
  game = valid ? saved : { cards: shuffle([...ICONS, ...ICONS]), found: [], tries: 0 };
  open = [];
  locked = false;
  board.replaceChildren(...game.cards.map((_, i) => {
    const b = document.createElement('button');
    b.onclick = () => pick(i);
    return b;
  }));
  render();
}

document.querySelector('#new').onclick = () => { TS.progress('memoria', null); start(); };
start(TS.load('memoria').save);
TS.show('memoria');
