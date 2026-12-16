const $=s=>document.querySelector(s),c=$('canvas').getContext('2d'),W='TECLADO,MONITOR,FOGUETE,PLANETA,JANELA,CAVALO,ESCOLA,FLORESTA,ABACAXI,GIRASSOL,BICICLETA,MONTANHA'.split(',');
let word,used,errors;
const line=(a,b,x,y)=>{c.beginPath();c.moveTo(a,b);c.lineTo(x,y);c.stroke()};
function reset(){word=W[Math.random()*W.length|0];used=new Set;errors=0;render()}
function render(){c.clearRect(0,0,240,200);c.lineWidth=4;c.strokeStyle='#19b8ff';
 line(20,190,120,190);line(50,190,50,15);line(50,15,150,15);line(150,15,150,40);c.strokeStyle='#ff8a4c';
 const parts=[()=>{c.beginPath();c.arc(150,58,18,0,7);c.stroke()},()=>line(150,76,150,128),()=>line(150,88,125,108),()=>line(150,88,175,108),()=>line(150,128,130,165),()=>line(150,128,170,165)];
 parts.slice(0,errors).forEach(f=>f());
 const won=[...word].every(l=>used.has(l)),lost=errors>=6;
 $('#word').textContent=[...word].map(l=>used.has(l)||lost?l:'_').join(' ');
 $('#hud').textContent=won?'Você venceu!':lost?'Você perdeu!':`Erros: ${errors} de 6`;
 $('#abc').replaceChildren(...[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map(l=>{const b=document.createElement('button');b.textContent=l;b.disabled=used.has(l)||won||lost;if(used.has(l))b.style.background=word.includes(l)?'#167a48':'#7a1f30';b.onclick=()=>guess(l);return b}))}
function guess(l){if(used.has(l)||errors>=6||[...word].every(x=>used.has(x)))return;used.add(l);if(!word.includes(l))errors++;render()}
addEventListener('keydown',e=>{const l=e.key.toUpperCase();if(/^[A-Z]$/.test(l)&&!e.ctrlKey&&!e.metaKey)guess(l)});
$('#reset').onclick=reset;reset();
