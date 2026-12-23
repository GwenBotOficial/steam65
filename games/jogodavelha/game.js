const main=TS.ui('Jogo da Velha');main.innerHTML='<p id="info"></p><div class="board"></div><button id="again">Reiniciar</button>';
const info=main.querySelector('#info'),LINES=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
const cells=[...Array(9)].map((_,i)=>{const b=document.createElement('button');b.setAttribute('aria-label',`Casa ${i+1}`);b.onclick=()=>human(i);main.querySelector('.board').append(b);return b});
let board,locked,timer,counted;
const winner=b=>{for(const[x,y,z]of LINES)if(b[x]&&b[x]===b[y]&&b[x]===b[z])return b[x];return b.every(Boolean)?'empate':null};
function minimax(b,p,depth){const w=winner(b);if(w)return{score:w==='O'?10-depth:w==='X'?depth-10:0};
const moves=[];b.forEach((v,i)=>{if(v)return;b[i]=p;moves.push({i,score:minimax(b,p==='O'?'X':'O',depth+1).score});b[i]=''});
return moves.sort((a,z)=>p==='O'?z.score-a.score:a.score-z.score)[0]}
function mark(i,p){board[i]=cells[i].textContent=p;TS.play('tap');const w=winner(board);if(!w)return false;locked=true;
info.textContent=w==='empate'?'Empate':w==='X'?'Você venceu!':'O sistema venceu';TS.play(w==='X'?'win':w==='O'?'lose':'bad');if(w==='X')TS.record('jogodavelha',(TS.stats('jogodavelha').best||0)+1);return true}
function human(i){if(locked||board[i])return;if(!counted){counted=true;TS.start('jogodavelha')}if(mark(i,'X'))return;locked=true;info.textContent='Sistema pensando';
timer=setTimeout(()=>{if(!mark(minimax(board,'O',0).i,'O')){locked=false;info.textContent='Sua vez (X)'}},350)}
function reset(){clearTimeout(timer);board=Array(9).fill('');locked=counted=false;cells.forEach(b=>b.textContent='');info.textContent='Sua vez (X)'}
main.querySelector('#again').onclick=reset;reset();
