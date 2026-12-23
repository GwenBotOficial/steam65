/* Jogo da Memória - encontre os 8 pares com o menor número de movimentos. */
(() => {
  'use strict';

  const GAME_ID = 'memoria';
  const SYMBOLS = ['🚀', '🎮', '👾', '🤖', '💎', '⚡', '🛸', '🔮'];
  const MISMATCH_DELAY_MS = 800;

  const boardEl = document.querySelector('#board');
  const movesEl = document.querySelector('#moves');
  const timeEl = document.querySelector('#time');
  const pairsEl = document.querySelector('#pairs');
  const bestEl = document.querySelector('#best');
  const statusEl = document.querySelector('#status');
  const overlay = document.querySelector('#overlay');
  const overlayText = document.querySelector('#overlay-text');

  let tiles = [];
  let openTiles = []; // cartas viradas aguardando comparação
  let locked = false; // bloqueia cliques durante a comparação
  let moves = 0;
  let pairs = 0;
  let startedAt = 0;
  let clockId = 0;
  let mismatchTimer = 0;

  const shuffle = (list) => {
    const copy = [...list];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  const formatTime = (seconds) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  const elapsedSeconds = () => (startedAt ? Math.floor((Date.now() - startedAt) / 1000) : 0);

  function renderStats() {
    movesEl.textContent = moves;
    pairsEl.textContent = `${pairs}/${SYMBOLS.length}`;
    timeEl.textContent = formatTime(elapsedSeconds());
    const stats = TS.getStats(GAME_ID);
    bestEl.textContent = stats.best === null ? '-' : stats.best;
  }

  function stopClock() {
    clearInterval(clockId);
    clockId = 0;
  }

  function startClock() {
    startedAt = Date.now();
    clockId = setInterval(() => { timeEl.textContent = formatTime(elapsedSeconds()); }, 250);
  }

  /* ---------- Montagem do tabuleiro ---------- */

  function createTile(symbol, index) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'tile';
    button.dataset.symbol = symbol;
    button.setAttribute('aria-label', `Carta ${index + 1}: oculta`);
    button.innerHTML =
      '<span class="tile-inner"><span class="face face-back" aria-hidden="true">?</span>' +
      `<span class="face face-front" aria-hidden="true">${symbol}</span></span>`;
    button.addEventListener('click', () => flip(button, index));
    return button;
  }

  function newGame() {
    stopClock();
    clearTimeout(mismatchTimer);
    startedAt = 0;
    openTiles = [];
    locked = false;
    moves = 0;
    pairs = 0;
    overlay.hidden = true;
    statusEl.textContent = 'Vire duas cartas para formar um par.';

    // A cada partida as cartas são embaralhadas novamente.
    tiles = shuffle([...SYMBOLS, ...SYMBOLS]).map(createTile);
    boardEl.replaceChildren(...tiles);
    renderStats();
  }

  /* ---------- Jogada ---------- */

  function flip(tile, index) {
    if (locked || tile.classList.contains('open') || tile.classList.contains('matched')) return;
    if (!startedAt) startClock();

    tile.classList.add('open');
    tile.setAttribute('aria-label', `Carta ${index + 1}: ${tile.dataset.symbol}`);
    TS.play('flip');
    openTiles.push(tile);
    if (openTiles.length < 2) return;

    moves++;
    movesEl.textContent = moves;
    locked = true;
    const [first, second] = openTiles;

    if (first.dataset.symbol === second.dataset.symbol) {
      setTimeout(() => markMatched(first, second), 250);
    } else {
      statusEl.textContent = 'Não é um par. Tente de novo.';
      mismatchTimer = setTimeout(() => hideTiles(first, second), MISMATCH_DELAY_MS);
    }
  }

  function markMatched(first, second) {
    [first, second].forEach((tile) => {
      tile.classList.remove('open');
      tile.classList.add('matched');
      tile.disabled = true;
    });
    pairs++;
    pairsEl.textContent = `${pairs}/${SYMBOLS.length}`;
    openTiles = [];
    locked = false;

    if (pairs === SYMBOLS.length) {
      finishGame();
    } else {
      statusEl.textContent = 'Par encontrado!';
      TS.play('match');
    }
  }

  function hideTiles(first, second) {
    [first, second].forEach((tile) => {
      tile.classList.remove('open');
      tile.setAttribute('aria-label', `Carta ${tiles.indexOf(tile) + 1}: oculta`);
    });
    TS.play('mismatch');
    openTiles = [];
    locked = false;
  }

  function finishGame() {
    stopClock();
    const seconds = elapsedSeconds();
    const result = TS.finishMatch(GAME_ID, moves, { lowerIsBetter: true });
    renderStats();
    TS.play('win');
    statusEl.textContent = 'Todos os pares foram encontrados!';
    overlayText.textContent =
      `Você terminou em ${moves} movimentos e ${formatTime(seconds)}.` + (result.isRecord ? ' Novo recorde!' : '');
    overlayText.className = result.isRecord ? 'record-note' : '';
    overlay.hidden = false;
    document.querySelector('#overlay-button').focus({ preventScroll: true });
  }

  document.querySelector('#restart').addEventListener('click', () => { TS.play('click'); newGame(); });
  document.querySelector('#overlay-button').addEventListener('click', () => { TS.play('click'); newGame(); });
  window.addEventListener('pagehide', () => { stopClock(); clearTimeout(mismatchTimer); });

  TS.mountSoundControls(document.querySelector('#sound-controls'));
  newGame();
})();
