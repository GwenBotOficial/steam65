const WORDS = [['TECLADO','Informática'],['MONITOR','Informática'],['NAVEGADOR','Informática'],['PLANETA','Espaço'],['FOGUETE','Espaço'],['COMETA','Espaço'],['ELEFANTE','Animal'],['GIRAFA','Animal'],['TARTARUGA','Animal'],['ABACAXI','Comida'],['PIPOCA','Comida'],['BICICLETA','Transporte']];
const msg = document.querySelector('#msg');
const keys = document.querySelector('#keys');
const parts = document.querySelectorAll('.part');
let game, over;

const errors = () => game.used.filter(l => !WORDS[game.word][0].includes(l)).length;

function render() {
  const [word, hint] = WORDS[game.word];
  const miss = errors();
  const won = [...word].every(l => game.used.includes(l));
  over = won || miss >= 6;
  document.querySelector('#word').textContent = [...word].map(l => over || game.used.includes(l) ? l : '_').join('');
  parts.forEach((p, i) => p.style.display = i < miss ? '' : 'none');
  [...keys.children].forEach(k => k.disabled = over || game.used.includes(k.textContent));
  msg.textContent = won ? 'Você venceu!' : over ? 'Você perdeu.' : `Dica: ${hint}. Erros: ${miss} de 6`;
  return won;
}

function guess(letter) {
  if (over || game.used.includes(letter)) return;
  game.used.push(letter);
  const won = render();
  if (over) TS.finish('forca', won ? (6 - errors()) * 10 + 10 : 0, won ? 'win' : 'loss');
  else TS.progress('forca', game);
}

function start(saved) {
  const valid = saved && WORDS[saved.word] && Array.isArray(saved.used);
  game = valid ? saved : { word: Math.floor(Math.random() * WORDS.length), used: [] };
  render();
}

for (const letter of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') {
  const b = document.createElement('button');
  b.textContent = letter;
  b.onclick = () => guess(letter);
  keys.append(b);
}
addEventListener('keydown', e => {
  const k = e.key.toUpperCase();
  if (/^[A-Z]$/.test(k) && !e.ctrlKey && !e.metaKey) guess(k);
});
document.querySelector('#new').onclick = () => { TS.progress('forca', null); start(); };
start(TS.load('forca').save);
TS.show('forca');
