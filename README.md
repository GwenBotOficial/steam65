# Tech Studio

Portal estático de jogos 2D (HTML, CSS e JavaScript puros), pronto para o GitHub Pages.
Jogos: Dino Run, Jogo da Velha (IA Minimax), Jogo da Memória, Jogo da Forca e Pac-Man.

## Como rodar

- **GitHub Pages:** envie a pasta para um repositório e ative o Pages. O arquivo `.nojekyll` já está incluído.
- **Local:** o catálogo usa `fetch`, então abra por um servidor: `python -m http.server` e acesse `http://localhost:8000`.

## Endereços configuráveis

Tudo fica no topo de `app.js`, no objeto `CONFIG`:

- `repo`: endereço do repositório (ex.: `https://github.com/usuario/Tech-Studio`). Enquanto estiver vazio, o botão **Relatar problema** mostra um aviso em vez de abrir um link. Depois de preencher, ele abre `repo/issues/new`.
- `github`: perfil ou repositório do ícone no rodapé.
- `support`: link do botão **Suporte**.

## Como adicionar um jogo

1. Crie a pasta `games/meujogo/` com `index.html`, `style.css` e `game.js` (use um jogo existente como modelo).
2. Adicione a imagem do card em `images/`.
3. Registre o jogo em `games/games.json`:

```json
{
  "id": "meujogo",
  "name": "Meu Jogo",
  "description": "Descrição curta.",
  "image": "images/meujogo.png",
  "path": "games/meujogo/index.html",
  "category": "Ação",
  "recordLabel": "pts"
}
```

Os campos `id`, `name`, `description`, `image` e `path` são obrigatórios. `category` e `recordLabel` são opcionais.
A home cria o card sozinha, sem mexer em `index.html`.

## Módulo compartilhado: `games/core.js`

Todos os jogos carregam `games/core.js`, que oferece:

- `TS.getStats(id)` devolve `{ best, plays }`.
- `TS.finishMatch(id, pontuação, { lowerIsBetter })` soma uma partida e atualiza o recorde.
- `TS.play('som')` toca um efeito (Web Audio API, sem arquivos). Os nomes estão no objeto `SOUNDS`.
- `TS.mountSoundControls(elemento)` cria o botão de som e o volume.

## Dados salvos (localStorage)

- `techstudio:settings` guarda `{ soundEnabled, volume }`.
- `techstudio:stats:<idDoJogo>` guarda `{ best, plays }`.

Valores ausentes ou inválidos voltam ao padrão automaticamente.

## Banco de palavras da Forca

Edite `games/forca/palavras.js`: letras maiúsculas, sem acentos e sem espaços.
