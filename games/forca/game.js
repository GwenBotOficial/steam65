const main=TS.ui('Jogo da Forca');main.innerHTML='<p id="info"></p><canvas width="220" height="220"></canvas><p id="word"></p><div id="keys"></div><button id="again">Nova rodada</button>';
const $=s=>main.querySelector(s),c=$('canvas').getContext('2d');let word,hits,errors,over,counted,category;
const keys=[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map(l=>{const b=document.createElement('button');b.textContent=l;b.onclick=()=>guess(l);$('#keys').append(b);return b});
const line=(a,b,x,y)=>{c.moveTo(a,b);c.lineTo(x,y)};
const parts=[()=>{c.moveTo(165,70);c.arc(145,70,20,0,7)},()=>line(145,90,145,145),()=>line(145,105,120,130),()=>line(145,105,170,130),()=>line(145,145,125,185),()=>line(145,145,165,185)];
function render(won){c.clearRect(0,0,220,220);c.strokeStyle='#1fb6ff';c.lineWidth=4;c.beginPath();line(20,210,100,210);line(50,210,50,20);line(50,20,145,20);line(145,20,145,50);parts.slice(0,errors).forEach(p=>p());c.stroke();
$('#word').textContent=[...word].map(x=>hits.has(x)||over?x:'_').join('');$('#info').textContent=over?(won?'Você venceu!':'Você perdeu'):`${category} | Tentativas: ${6-errors}`}
function guess(l){const b=keys[l.charCodeAt()-65];if(over||b.disabled)return;b.disabled=true;if(!counted){counted=true;TS.start('forca')}
if(word.includes(l)){hits.add(l);TS.play('ok')}else{errors++;TS.play('bad')}
const won=[...word].every(x=>hits.has(x));over=won||errors===6;
if(over){TS.play(won?'win':'lose');if(won)TS.record('forca',(TS.stats('forca').best||0)+1)}render(won)}
function reset(){const names=Object.keys(PALAVRAS);category=names[Math.random()*names.length|0];const list=PALAVRAS[category];word=list[Math.random()*list.length|0];hits=new Set();errors=0;over=counted=false;keys.forEach(b=>b.disabled=false);render()}
$('#again').onclick=reset;addEventListener('keydown',e=>{if(!e.ctrlKey&&!e.metaKey&&/^[a-z]$/i.test(e.key))guess(e.key.toUpperCase())});reset();
