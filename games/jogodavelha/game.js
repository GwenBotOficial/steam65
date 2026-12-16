const $=s=>document.querySelector(s),L=['012','345','678','036','147','258','048','246'];
let cells,turn,over;
function reset(){cells=Array(9).fill('');turn='X';over=false;draw('Vez do X')}
function draw(t){$('#hud').textContent=t;$('#board').replaceChildren(...cells.map((v,i)=>{const b=document.createElement('button');b.textContent=v;b.ariaLabel='Casa '+(i+1)+' '+v;b.onclick=()=>play(i);return b}))}
function play(i){if(over||cells[i])return;cells[i]=turn;
 const win=L.some(l=>[...l].every(n=>cells[n]===turn));over=win||cells.every(Boolean);
 if(over)return draw(win?turn+' venceu!':'Empate!');turn=turn==='X'?'O':'X';draw('Vez do '+turn)}
$('#reset').onclick=reset;reset();
