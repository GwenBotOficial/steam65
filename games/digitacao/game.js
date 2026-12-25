/* Digita 65: escreva o máximo de palavras em 60 segundos. */
(() => {
  const WORDS = 'teia portal aranha cidade bateria ritmo pincel quadrinho universo salto máscara prédio noite neon guitarra amigo coragem janela planeta música herói sombra estrela ponte telhado'.split(' ');
  const input = document.querySelector('#typed');
  const clean = (t) => t.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  let word = '', time;
  const next = () => { let w = word; while (w === word) w = WORDS[Math.floor(Math.random() * WORDS.length)]; word = w; input.value = ''; };
  const a = Arcade('digitacao', {
    reset() { time = 60; next(); },
    tick(dt) { time -= dt; if (time <= 0) { time = 0; input.blur(); a.end(); } },
    draw(c) {
      c.clearRect(0, 0, 400, 180);
      c.textAlign = 'center';
      c.fillStyle = '#f7f5fb'; c.font = 'bold 46px Lexend, sans-serif'; c.fillText(word, 200, 110);
      c.fillStyle = '#3ee6e0'; c.font = '20px Lexend, sans-serif'; c.fillText(`${Math.ceil(time)} s`, 200, 40);
    },
  });
  input.addEventListener('input', () => {
    if (a.state !== 'running' || clean(input.value) !== clean(word)) return;
    a.score += word.length * 5;
    TS.play('correct');
    next();
  });
  ['#overlay-button', '#restart'].forEach((s) => document.querySelector(s).addEventListener('click', () => input.focus()));
})();
