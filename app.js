// Persistência compartilhada entre o portal e os jogos
const TS = {
  load(id) {
    const data = { best: 0, wins: 0, losses: 0, history: [], save: null };
    try {
      const raw = JSON.parse(localStorage.getItem('techstudio_' + id));
      for (const key of ['best', 'wins', 'losses'])
        if (Number.isFinite(raw?.[key])) data[key] = raw[key];
      if (Array.isArray(raw?.history)) data.history = raw.history;
      if (raw?.save) data.save = raw.save;
    } catch { /* sem armazenamento ou dado inválido */ }
    return data;
  },
  write(id, data) {
    try { localStorage.setItem('techstudio_' + id, JSON.stringify(data)); } catch { /* indisponível */ }
  },
  progress(id, save) { this.write(id, { ...this.load(id), save }); },
  finish(id, score, result) {
    const d = this.load(id);
    d.best = Math.max(d.best, score);
    if (result === 'win') d.wins++;
    if (result === 'loss') d.losses++;
    d.history = [...d.history, { score, result, date: new Date().toISOString() }].slice(-20);
    d.save = null;
    this.write(id, d);
    this.show(id);
  },
  show(id) {
    const d = this.load(id);
    const el = document.querySelector('.stats');
    if (el) el.textContent = `Recorde: ${d.best} | Vitórias: ${d.wins} | Derrotas: ${d.losses} | Partidas: ${d.history.length}`;
  }
};

async function renderHome(grid) {
  try {
    const res = await fetch('games/games.json');
    if (!res.ok) throw new Error(res.status);
    for (const game of await res.json()) {
      const card = document.createElement('article');
      card.className = 'card';
      const img = Object.assign(document.createElement('img'), { src: game.icon, alt: '' });
      const title = Object.assign(document.createElement('h3'), { textContent: game.name });
      const text = Object.assign(document.createElement('p'), { textContent: game.description });
      const link = Object.assign(document.createElement('a'), { href: game.path, textContent: 'Jogar', className: 'btn' });
      card.append(img, title, text, link);
      grid.append(card);
    }
  } catch {
    grid.textContent = 'Não foi possível carregar os jogos. Abra o projeto por um servidor (veja o LEIAME).';
  }
}

const grid = document.querySelector('#grid');
if (grid) {
  renderHome(grid);
  // No GitHub Pages, o repositório é deduzido do próprio endereço
  const { hostname, pathname } = location;
  const repo = pathname.split('/')[1];
  if (hostname.endsWith('.github.io'))
    document.querySelector('.report').href =
      `https://github.com/${hostname.split('.')[0]}/${repo || hostname}/issues/new`;
}
