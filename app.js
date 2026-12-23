const CONFIG = {
repo: 'https://github.com/GwenBotOficia/tech-studio',
github: 'https://github.com/GwenBotOficial'
}

var report = document.querySelector('#report')

if(CONFIG.repo) report.href = CONFIG.repo + '/issues/new'
else report.onclick = () => alert('Repositório ainda não configurado.')
document.querySelector('#github').href = CONFIG.github

var el = (tag, props) => Object.assign(document.createElement(tag), props)

(async()=>{
var box = document.querySelector('#catalog');try{
var res = await fetch('games/games.json');if(!res.ok)throw Error(res.status);
for (var g of await res.json()) {
var s = TS.stats(g.id), card = el('article', {className: 'card'})
card.append(el('img', {src:g.image,alt: ''}),el('h2', {textContent:g.name}), el('p', {textContent:g.description}), el('p', {textContent: `Partidas: ${s.plays} | Recorde: ${s.best??'nenhum'}`}), el('a', {className: 'btn', href:g.path, textContent: 'Jogar'}))
box.append(card)}
} catch {
box.textContent = 'Não foi possível carregar os jogos. Abra por um servidor web (GitHub Pages ou python -m http.server).'}
})()

addEventListener('pageshow', e => {
if(e.persisted) location.reload()
})
