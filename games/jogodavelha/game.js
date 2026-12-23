/* Jogo da Velha - você (X) contra o sistema (O), que usa o algoritmo Minimax. */
(() => {
  'use strict';

  const GAME_ID = 'jogodavelha';
  const HUMAN = 'X';
  const BOT = 'O';
  const WIN_LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
  const POINTS = { win: 3, draw: 1 };
  const BOT_DELAY_MS = 450;
  // Chance de o sistema jogar de forma aleatória (erro) em cada nível.
  const MISTAKE_CHANCE = { easy: 0.45, normal: 0.15, unbeatable: 0 };

  const boardEl = document.querySelector('#board');
  const statusEl = document.querySelector('#status');
  const scoreEl = document.querySelector('#score');
  const bestEl = document.querySelector('#best');
  const playsEl = document.querySelector('#plays');
  const difficultyEl = document.querySelector('#difficulty');
  const restartButton = document.querySelector('#restart');

  let board = [];
  let locked = false; // true durante a jogada do sistema ou depois do fim da rodada
  let score = 0;
  let botTimer = 0;

  const cells = Array.from({ length: 9 }, (_, index) => {
    const cell = document.createElement('button');
    cell.type = 'button';
    cell.className = 'cell';
    cell.addEventListener('click', () => humanMove(index));
    boardEl.append(cell);
    return cell;
  });

  /* ---------- Regras ---------- */

  function findWinner(state) {
    for (const [a, b, c] of WIN_LINES) {
      if (state[a] && state[a] === state[b] && state[a] === state[c]) return { mark: state[a], line: [a, b, c] };
    }
    return null;
  }

  const emptyIndexes = (state) => state.flatMap((mark, index) => (mark ? [] : [index]));

  /* ---------- Inteligência artificial ---------- */

  // Minimax: devolve a nota do tabuleiro para o sistema (vitória rápida vale mais).
  function minimax(state, turn, depth) {
    const winner = findWinner(state);
    if (winner) return winner.mark === BOT ? 10 - depth : depth - 10;
    const free = emptyIndexes(state);
    if (!free.length) return 0;

    let best = turn === BOT ? -Infinity : Infinity;
    for (const index of free) {
      state[index] = turn;
      const value = minimax(state, turn === BOT ? HUMAN : BOT, depth + 1);
      state[index] = '';
      best = turn === BOT ? Math.max(best, value) : Math.min(best, value);
    }
    return best;
  }

  function chooseBotMove() {
    const free = emptyIndexes(board);
    const mistakeChance = MISTAKE_CHANCE[difficultyEl.value] ?? MISTAKE_CHANCE.normal;
    if (Math.random() < mistakeChance) return free[Math.floor(Math.random() * free.length)];

    let bestMove = free[0];
    let bestValue = -Infinity;
    for (const index of free) {
      board[index] = BOT;
      const value = minimax(board, HUMAN, 1);
      board[index] = '';
      if (value > bestValue) {
        bestValue = value;
        bestMove = index;
      }
    }
    return bestMove;
  }

  /* ---------- Fluxo da partida ---------- */

  function renderStats() {
    const stats = TS.getStats(GAME_ID);
    scoreEl.textContent = score;
    bestEl.textContent = stats.best === null ? '-' : stats.best;
    playsEl.textContent = stats.plays;
  }

  function placeMark(index, mark) {
    board[index] = mark;
    const cell = cells[index];
    cell.textContent = mark;
    cell.dataset.mark = mark;
    cell.disabled = true;
    cell.classList.add('new');
    cell.setAttribute('aria-label', `Casa ${index + 1}: ${mark}`);
    TS.play(mark === HUMAN ? 'place' : 'reply');
  }

  function humanMove(index) {
    if (locked || board[index]) {
      TS.play('error');
      return;
    }
    placeMark(index, HUMAN);
    if (checkEnd()) return;

    locked = true;
    statusEl.textContent = 'O sistema está pensando...';
    botTimer = setTimeout(() => {
      placeMark(chooseBotMove(), BOT);
      if (checkEnd()) return;
      locked = false;
      statusEl.textContent = 'Sua vez. Você joga com X.';
    }, BOT_DELAY_MS);
  }

  // Verifica vitória ou empate. Retorna true se a rodada terminou.
  function checkEnd() {
    const winner = findWinner(board);
    const draw = !winner && emptyIndexes(board).length === 0;
    if (!winner && !draw) return false;

    locked = true;
    let message;
    if (winner) {
      winner.line.forEach((index) => cells[index].classList.add('win'));
      if (winner.mark === HUMAN) {
        score += POINTS.win;
        message = `Você venceu! +${POINTS.win} pontos.`;
        TS.play('win');
      } else {
        message = 'O sistema venceu. Sua sequência foi zerada.';
        TS.play('lose');
      }
    } else {
      score += POINTS.draw;
      message = `Empate. +${POINTS.draw} ponto.`;
      TS.play('draw');
    }

    const result = TS.finishMatch(GAME_ID, score);
    if (result.isRecord) message += ' Novo recorde!';
    if (winner && winner.mark === BOT) score = 0;
    statusEl.textContent = message;
    renderStats();
    scoreEl.textContent = score;
    return true;
  }

  function newRound(withSound = true) {
    clearTimeout(botTimer);
    board = Array(9).fill('');
    locked = false;
    cells.forEach((cell, index) => {
      cell.textContent = '';
      cell.disabled = false;
      cell.className = 'cell';
      cell.removeAttribute('data-mark');
      cell.setAttribute('aria-label', `Casa ${index + 1}: vazia`);
    });
    statusEl.textContent = 'Sua vez. Você joga com X.';
    if (withSound) TS.play('click');
  }

  restartButton.addEventListener('click', () => newRound());
  difficultyEl.addEventListener('change', () => newRound());
  window.addEventListener('pagehide', () => clearTimeout(botTimer));

  TS.mountSoundControls(document.querySelector('#sound-controls'));
  newRound(false);
  renderStats();
})();
