const main=TS.ui('Jogo da Memória');main.innerHTML='<p id="info"></p><div class="board"></div><button id="again">Reiniciar</button>';
const info=main.querySelector('#info'),grid=main.querySelector('.board');let open,moves,pairs,secs,clock,wait;
const show=()=>info.textContent=`Movimentos: ${moves} | Tempo: ${secs}s | Pares: ${pairs}/8`;
function reset(){clearInterval(clock);clearTimeout(wait);clock=null;open=[];moves=pairs=secs=0;grid.textContent='';
const deck=['🚀','🎮','👾','🤖','💎','⚡','🛸','🔮'].flatMap(x=>[x,x]);for(let i=deck.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[deck[i],deck[j]]=[deck[j],deck[i]]}
for(const face of deck){const b=document.createElement('button');b.setAttribute('aria-label','Carta');b.onclick=()=>flip(b,face);grid.append(b)}show()}
function flip(b,face){if(open.length===2||b.textContent)return;if(!clock){TS.start('memoria');clock=setInterval(()=>{secs++;show()},1000)}
b.textContent=face;b.className='up';TS.play('tap');open.push(b);if(open.length<2)return;moves++;const[a,z]=open;
if(a.textContent===z.textContent){pairs++;open=[];TS.play('ok')}else wait=setTimeout(()=>{open.forEach(x=>{x.textContent='';x.className=''});open=[]},800);
show();if(pairs===8){clearInterval(clock);TS.record('memoria',moves,true);TS.play('win');info.textContent=`Concluído em ${moves} movimentos e ${secs}s!`}}
main.querySelector('#again').onclick=reset;reset();
