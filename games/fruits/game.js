/* Fruits Crush 65: troque frutas vizinhas e junte 3 ou mais. */
(() => {
  'use strict';
  const ID = 'fruits', N = 8, LIMIT = 10;
  const FRUITS = ['🍎', '🍊', '🍋', '🍇', '🍉', '🍓'];
  const $ = (s) => document.querySelector(s);
  const board = $('#board');
  let grid, score, errors, selected = null, busy = false, playing = false, from = null;

  const random = () => FRUITS[Math.floor(Math.random() * FRUITS.length)];
  const wait = (ms) => new Promise((done) => setTimeout(done, ms));
  const neighbors = (a, b) => Math.abs((a % N) - (b % N)) + Math.abs(Math.floor(a / N) - Math.floor(b / N)) === 1;
  const swap = (a, b) => { [grid[a], grid[b]] = [grid[b], grid[a]]; };

  /* Posições que fazem parte de uma sequência de 3 ou mais. */
  function matches() {
    const found = new Set();
    for (let i = 0; i < N * N; i++) {
      for (const [step, fits] of [[1, i % N <= N - 3], [N, i < N * (N - 2)]]) {
        if (fits && grid[i] === grid[i + step] && grid[i] === grid[i + 2 * step]) {
          found.add(i).add(i + step).add(i + 2 * step);
        }
      }
    }
    return found;
  }

  function findMove() {
    for (let a = 0; a < N * N; a++) {
      for (const b of [a + 1, a + N]) {
        if (b >= N * N || !neighbors(a, b)) continue;
        swap(a, b);
        const works = matches().size > 0;
        swap(a, b);
        if (works) return [a, b];
      }
    }
    return null;
  }

  function newGrid() {
    do { grid = Array.from({ length: N * N }, random); } while (matches().size || !findMove());
  }

  function render() {
    [...board.children].forEach((cell, i) => {
      cell.textContent = grid[i];
      cell.className = i === selected ? 'selected' : '';
    });
    const stats = TS.getStats(ID);
    $('#score').textContent = score;
    $('#errors').textContent = `${errors}/${LIMIT}`;
    $('#best').textContent = Math.max(stats.best || 0, score);
  }

  /* As frutas de cima descem e novas entram no topo. */
  function collapse(gone) {
    for (let col = 0; col < N; col++) {
      const kept = [];
      for (let row = 0; row < N; row++) {
        if (!gone.has(row * N + col)) kept.push(grid[row * N + col]);
      }
      while (kept.length < N) kept.unshift(random());
      kept.forEach((fruit, row) => { grid[row * N + col] = fruit; });
    }
  }

  async function play(a, b) {
    busy = true;
    selected = null;
    swap(a, b);
    render();
    let found = matches();
    if (!found.size) {
      errors++;
      TS.play('error');
      await wait(220);
      swap(a, b);
    } else {
      for (let chain = 1; found.size; chain++) {
        score += found.size * 10 * chain;
        TS.play('match');
        found.forEach((i) => board.children[i].classList.add('gone'));
        await wait(260);
        collapse(found);
        render();
        await wait(180);
        found = matches();
      }
      if (!findMove()) newGrid();
    }
    busy = false;
    render();
    if (errors >= LIMIT) finish();
  }

  function overlay(title, text, button) {
    $('#overlay-title').textContent = title;
    $('#overlay-text').textContent = text;
    $('#overlay-button').textContent = button;
    $('#overlay').hidden = false;
  }

  function finish() {
    playing = false;
    const result = TS.finishMatch(ID, score);
    const total = score;
    score = 0;
    render();
    TS.play('lose');
    overlay('10 erros!', `${result.isRecord ? 'Novo recorde! ' : ''}Você fez ${total} pontos. A pontuação voltou a zero.`, 'Jogar de novo');
  }

  function start() {
    if (errors >= LIMIT) { errors = 0; newGrid(); }
    playing = true;
    $('#overlay').hidden = true;
    render();
    TS.play('start');
  }

  function choose(i) {
    if (selected !== null && neighbors(selected, i)) return play(selected, i);
    selected = selected === i ? null : i;
    render();
  }

  for (let i = 0; i < N * N; i++) {
    const cell = document.createElement('button');
    cell.type = 'button';
    cell.dataset.i = i;
    board.append(cell);
  }

  // Toque em duas frutas ou deslize uma delas. Teclado: Tab e Enter.
  board.addEventListener('pointerdown', (e) => { from = { i: e.target.dataset.i, x: e.clientX, y: e.clientY }; });
  window.addEventListener('pointerup', (e) => {
    if (!from || from.i === undefined || !playing || busy) return;
    const i = Number(from.i), dx = e.clientX - from.x, dy = e.clientY - from.y;
    from = null;
    if (Math.hypot(dx, dy) < 18) return;
    const to = i + (Math.abs(dx) > Math.abs(dy) ? Math.sign(dx) : Math.sign(dy) * N);
    if (to >= 0 && to < N * N && neighbors(i, to)) { board.dataset.swiped = '1'; play(i, to); }
  });
  board.addEventListener('click', (e) => {
    const swiped = board.dataset.swiped;
    delete board.dataset.swiped;
    if (!swiped && playing && !busy && e.target.dataset.i !== undefined) choose(Number(e.target.dataset.i));
  });

  $('#overlay-button').addEventListener('click', start);
  $('#hint').addEventListener('click', () => {
    if (!playing || busy) return;
    findMove().forEach((i) => board.children[i].classList.add('hint'));
  });
  $('#pause').addEventListener('click', () => {
    if (!playing || busy) return;
    playing = false;
    overlay('Pausado', 'As frutas esperam por você.', 'Continuar');
  });

  TS.mountSoundControls($('#sound-controls'));
  // Sair no meio da partida também guarda o recorde.
  window.addEventListener('pagehide', () => {
    if (score > 0) TS.finishMatch(ID, score);
    score = 0;
    errors = 0;
  });
  window.addEventListener('pageshow', render);

  score = 0;
  errors = 0;
  newGrid();
  render();
})();
