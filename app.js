// Preencha com 'usuario/repositorio'. Vazio = detectado pelo endereço do GitHub Pages.
const REPOSITORIO = '';

function descobrirRepo() {
  if (REPOSITORIO) return REPOSITORIO;
  if (!location.hostname.endsWith('.github.io')) return '';
  const dono = location.hostname.split('.')[0];
  const pasta = location.pathname.split('/')[1];
  return `${dono}/${pasta && !pasta.includes('.') ? pasta : location.hostname}`;
}

const repo = descobrirRepo();
const issue = document.querySelector('#issue');
if (repo) {
  issue.href = `https://github.com/${repo}/issues/new`;
  document.querySelector('#owner').href = `https://github.com/${repo.split('/')[0]}`;
} else {
  issue.onclick = (e) => { e.preventDefault(); alert('Configure REPOSITORIO no arquivo app.js para abrir Issues.'); };
}

function criarCard(jogo) {
  const card = document.createElement('article');
  const img = Object.assign(new Image(), { src: jogo.imagem, alt: '', loading: 'lazy' });
  const titulo = Object.assign(document.createElement('h3'), { textContent: jogo.nome });
  const texto = Object.assign(document.createElement('p'), { textContent: jogo.descricao });
  const link = Object.assign(document.createElement('a'), { className: 'btn', href: jogo.caminho, textContent: 'Jogar' });
  card.append(img, titulo, texto, link);
  return card;
}

// games.json é o manifesto: adicionar um item cria um novo card.
fetch('games.json')
  .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
  .then((jogos) => document.querySelector('#games').append(...jogos.map(criarCard)))
  .catch(() => { document.querySelector('#status').textContent = 'Não foi possível carregar os jogos. Abra o projeto por um servidor local.'; });
