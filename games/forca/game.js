/* Jogo da Forca - descubra a palavra antes de acabarem as 6 tentativas. */
(() => {
  'use strict';

  const GAME_ID = 'forca';
  const MAX_ERRORS = 6;
  const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

  const canvas = document.querySelector('#gallows');
  const ctx = canvas.getContext('2d');
  const wordEl = document.querySelector('#word');
  const categoryEl = document.querySelector('#category');
  const keyboardEl = document.querySelector('#keyboard');
  const scoreEl = document.querySelector('#score');
  const bestEl = document.querySelector('#best');
  const livesEl = document.querySelector('#lives');
  const playsEl = document.querySelector('#plays');
  const overlay = document.querySelector('#overlay');
  const overlayTitle = document.querySelector('#overlay-title');
  const overlayText = document.querySelector('#overlay-text');
  const overlayButton = document.querySelector('#overlay-button');

  let word = '';
  let lastWord = '';
  let guessed = new Set();
  let errors = 0;
  let over = false;
  let score = 0; // pontos acumulados nas vitórias seguidas; uma derrota zera

  const keys = [...LETTERS].map((letter) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = letter;
    button.setAttribute('aria-label', `Letra ${letter}`);
    button.addEventListener('click', () => guess(letter));
    keyboardEl.append(button);
    return button;
  });

  const pickRandom = (list) => list[Math.floor(Math.random() * list.length)];

  /* ---------- Desenho ---------- */

  // Cada item desenha uma parte do boneco; o nº de erros define quantas aparecem.
  const BODY_PARTS = [
    () => ctx.arc(170, 78, 18, 0, Math.PI * 2),
    () => line(170, 96, 170, 150),
    () => line(170, 108, 145, 134),
    () => line(170, 108, 195, 134),
    () => line(170, 150, 148, 192),
    () => line(170, 150, 192, 192),
  ];

  function line(x1, y1, x2, y2) {
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
  }

  function drawGallows() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#1fb6ff';
    ctx.shadowColor = '#1fb6ff';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    line(30, 220, 120, 220); // base
    line(60, 220, 60, 30); // poste
    line(60, 30, 170, 30); // trave
    line(170, 30, 170, 60); // corda
    ctx.stroke();

    ctx.strokeStyle = errors >= MAX_ERRORS ? '#ff4d5e' : '#e6f4ff';
    ctx.shadowColor = ctx.strokeStyle;
    ctx.beginPath();
    BODY_PARTS.slice(0, errors).forEach((draw) => draw());
    ctx.stroke();
    ctx.shadowBlur = 0;
  }

  /* ---------- Interface ---------- */

  function renderWord() {
    // Mostra as letras acertadas; ao perder, revela a palavra inteira.
    wordEl.textContent = [...word].map((letter) => (guessed.has(letter) || (over && errors >= MAX_ERRORS) ? letter : '_')).join(' ');
  }

  function renderStats() {
    const stats = TS.getStats(GAME_ID);
    scoreEl.textContent = score;
    bestEl.textContent = stats.best === null ? '-' : stats.best;
    playsEl.textContent = stats.plays;
    livesEl.textContent = MAX_ERRORS - errors;
  }

  /* ---------- Fluxo ---------- */

  function newRound() {
    const categories = Object.keys(PALAVRAS);
    const category = pickRandom(categories);
    const options = PALAVRAS[category].filter((candidate) => candidate !== lastWord);
    word = pickRandom(options.length ? options : PALAVRAS[category]);
    lastWord = word;

    guessed = new Set();
    errors = 0;
    over = false;
    overlay.hidden = true;
    categoryEl.textContent = `Categoria: ${category} (${word.length} letras)`;
    keys.forEach((button) => {
      button.disabled = false;
      button.className = '';
    });
    drawGallows();
    renderWord();
    renderStats();
  }

  function guess(letter) {
    const button = keys[LETTERS.indexOf(letter)];
    if (over || !button || button.disabled) return;

    guessed.add(letter);
    button.disabled = true;

    if (word.includes(letter)) {
      button.classList.add('hit');
      TS.play('correct');
    } else {
      button.classList.add('miss');
      errors++;
      TS.play('wrong');
    }

    const won = [...word].every((char) => guessed.has(char));
    if (won || errors >= MAX_ERRORS) {
      endRound(won);
    } else {
      drawGallows();
      renderWord();
      renderStats();
    }
  }

  function endRound(won) {
    let gain = 0;
    over = true;
    keys.forEach((button) => { button.disabled = true; });
    drawGallows();
    renderWord();

    let message;
    if (won) {
      gain = (10 + word.length + (MAX_ERRORS - errors) * 5) * 10;
      score += gain;
      message = `A palavra era ${word}.`;
      TS.play('win');
    } else {
      message = `A palavra era ${word}. Sua sequência foi zerada.`;
      TS.play('lose');
    }

    const result = TS.finishMatch(GAME_ID, score);
    if (result.isRecord) message += ' Novo recorde!';
    overlayTitle.textContent = won ? 'Você venceu!' : 'Você perdeu';
    overlayText.textContent = message;
    overlayText.className = result.isRecord ? 'record-note' : '';
    if (!won) score = 0;
    renderStats();
    overlay.hidden = false;
    overlayButton.focus({ preventScroll: true });
  }

  /* ---------- Eventos ---------- */

  window.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey || !/^[a-z]$/i.test(event.key)) return;
    guess(event.key.toUpperCase());
  });

  overlayButton.addEventListener('click', () => { TS.play('click'); newRound(); });
  document.querySelector('#restart').addEventListener('click', () => { TS.play('click'); newRound(); });

  TS.mountSoundControls(document.querySelector('#sound-controls'));
  newRound();
})();
