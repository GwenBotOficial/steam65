/*
 * Steam 65 - página inicial.
 * Lê games/games.json e cria um card para cada jogo registrado.
 */

// ===== EDITE OS ENDEREÇOS AQUI (único lugar) =====
const CONFIG = {
  support: 'https://wa.me/5511968053559',
  github: 'https://github.com/GwenBotOficial', // perfil ou repositório mostrado no rodapé
  repo: 'https://github.com/GwenBotOficial/tech-studio', // repositório oficial, ex.: 'https://github.com/usuario/Tech-Studio' (sem barra no final)
};
// =================================================

const MANIFEST_URL = 'games/games.json';
const REQUIRED_FIELDS = ['id', 'name', 'desc', 'path'];

const catalog = document.querySelector('#catalog');

function createElement(tag, props = {}, children = []) {
  const element = Object.assign(document.createElement(tag), props);
  element.append(...children);
  return element;
}

function showToast(message) {
  const toast = createElement('div', { className: 'toast', role: 'status', textContent: message });
  document.body.append(toast);
  setTimeout(() => toast.remove(), 3500);
}

function setupExternalLinks() {
  document.querySelector('#support-btn').href = CONFIG.support;
  document.querySelector('#github-link').href = CONFIG.github;

  const report = document.querySelector('#report-btn');
  if (CONFIG.repo) {
    report.href = `${CONFIG.repo}/issues/new`;
  } else {
    // Enquanto o repositório não estiver definido, avisa em vez de abrir um link inventado.
    report.removeAttribute('target');
    report.addEventListener('click', (event) => {
      event.preventDefault();
      showToast('Repositório ainda não configurado. Defina CONFIG.repo no app.js.');
    });
  }
}

function formatStats(game) {
  const stats = TS.getStats(game.id);
  const label = game.recordLabel ? ` ${game.recordLabel}` : '';
  return {
    plays: String(stats.plays),
    best: stats.best === null ? '-' : `${stats.best}${label}`,
  };
}

function createCard(game) {
  const stats = formatStats(game);
  const playsValue = createElement('strong', { textContent: stats.plays });
  const bestValue = createElement('strong', { textContent: stats.best });
  const card = createElement('article', { className: 'card' }, [
    createElement('a', { className: 'card-media', href: game.path, tabIndex: -1, 'aria-hidden': 'true' }, [
      game.emoji || '🎮',
    ]),
    createElement('div', { className: 'card-body' }, [
      game.category ? createElement('span', { className: 'card-category', textContent: game.category }) : '',
      createElement('h3', { textContent: game.name }),
      createElement('p', { className: 'card-desc', textContent: game.desc }),
      createElement('div', { className: 'card-stats' }, [
        createElement('span', {}, ['Recorde: ', bestValue]),
        createElement('span', {}, ['Partidas: ', playsValue]),
      ]),
      createElement('a', { className: 'btn btn-primary', href: game.path, textContent: 'Jogar' }),
    ]),
  ]);
  card.dataset.gameId = game.id;
  card._values = { playsValue, bestValue, game };
  return card;
}

// Atualiza recordes ao voltar de um jogo (inclusive quando o navegador restaura a página do cache).
function refreshStats() {
  catalog.querySelectorAll('.card').forEach((card) => {
    const { playsValue, bestValue, game } = card._values;
    const stats = formatStats(game);
    playsValue.textContent = stats.plays;
    bestValue.textContent = stats.best;
  });
}

async function loadCatalog() {
  try {
    const response = await fetch(MANIFEST_URL, { cache: 'no-cache' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const list = await response.json();
    if (!Array.isArray(list)) throw new Error('games.json deve conter uma lista');

    const games = list.filter((game) => {
      const valid = game && REQUIRED_FIELDS.every((field) => typeof game[field] === 'string' && game[field]);
      if (!valid) console.warn('Jogo ignorado em games.json (campos obrigatórios: ' + REQUIRED_FIELDS.join(', ') + '):', game);
      return valid;
    });
    if (!games.length) throw new Error('nenhum jogo válido');

    catalog.replaceChildren(...games.map(createCard));
  } catch (error) {
    console.error('Falha ao carregar o catálogo:', error);
    catalog.replaceChildren(
      createElement('p', {
        className: 'notice',
        textContent: 'Não foi possível carregar os jogos. Se abriu o arquivo direto do computador, use um servidor local (python -m http.server) ou o GitHub Pages.',
      })
    );
  }
}

setupExternalLinks();
TS.mountSoundControls(document.querySelector('#sound-controls'));
loadCatalog();
window.addEventListener('pageshow', (event) => { if (event.persisted) refreshStats(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshStats(); });

// Carrossel: botões e setas do teclado (no celular, basta deslizar).
const slide = (dir) => catalog.scrollBy({ left: dir * 236, behavior: 'smooth' });
document.querySelectorAll('[data-slide]').forEach((b) => b.addEventListener('click', () => slide(Number(b.dataset.slide))));
catalog.addEventListener('keydown', (e) => {
  const dir = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
  if (dir) { e.preventDefault(); slide(dir); }
});

// Arrastar com o mouse (no toque, o navegador já faz isso).
let startX = null, startLeft = 0, dragged = false;
catalog.addEventListener('pointerdown', (e) => {
  dragged = false;
  if (e.pointerType === 'mouse' && e.button === 0) { startX = e.clientX; startLeft = catalog.scrollLeft; }
});
window.addEventListener('pointermove', (e) => {
  if (startX === null) return;
  if (Math.abs(e.clientX - startX) > 6) { dragged = true; catalog.classList.add('dragging'); }
  if (dragged) catalog.scrollLeft = startLeft - (e.clientX - startX);
});
window.addEventListener('pointerup', () => { startX = null; catalog.classList.remove('dragging'); });
catalog.addEventListener('dragstart', (e) => e.preventDefault());
catalog.addEventListener('click', (e) => { if (dragged) e.preventDefault(); }, true);
