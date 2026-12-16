const $=s=>document.querySelector(s),W='código tela rede jogo pixel teclado servidor dados nuvem função variável sistema robô planeta energia janela projeto memória botão luz'.split(' ');
let word,next,ok,err,chars,time,timer;
const rnd=()=>W[Math.random()*W.length|0];
function show(){$('#word').textContent=word;$('#next').textContent='Próxima: '+next;$('#hud').textContent=`Tempo: ${time}s | Acertos: ${ok} | Erros: ${err}`}
function reset(){clearInterval(timer);timer=null;ok=err=chars=0;time=60;word=rnd();next=rnd();$('#in').disabled=false;$('#in').value='';show()}
function check(){const v=$('#in').value.trim().toLowerCase();if(!v)return;
 if(v===word){ok++;chars+=word.length+1}else err++;word=next;next=rnd();$('#in').value='';show()}
function end(){clearInterval(timer);$('#in').disabled=true;const a=ok+err?Math.round(ok/(ok+err)*100):0;
 $('#word').textContent=`${Math.round(chars/5)} PPM, ${a}% de precisão`;$('#next').textContent='Rodada encerrada.'}
$('#in').oninput=e=>{timer??=setInterval(()=>{time--;show();if(!time)end()},1000);if(e.target.value.endsWith(' '))check()};
$('#in').onkeydown=e=>{if(e.key==='Enter')check()};
$('#reset').onclick=()=>{reset();$('#in').focus()};reset();
