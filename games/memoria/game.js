const $=s=>document.querySelector(s);
let open,found,tries,time,timer,lock;
const hud=()=>$('#hud').textContent=(found===8?'Você venceu! ':'')+`Tentativas: ${tries} | Tempo: ${time}s`;
function reset(){clearInterval(timer);timer=null;open=[];found=tries=time=0;lock=null;clearTimeout(lock);
 const d=[...'🚀🤖👾💎⚡🔮🛰🎧'];const deck=[...d,...d];
 for(let i=15;i;i--){const j=Math.random()*(i+1)|0;[deck[i],deck[j]]=[deck[j],deck[i]]}
 $('#board').replaceChildren(...deck.map(s=>{const b=document.createElement('button');b.className='card';b.ariaLabel='Carta';b.dataset.s=s;b.onclick=()=>flip(b);return b}));hud()}
function flip(b){if(open.length===2||b.classList.contains('up'))return;
 timer??=setInterval(()=>{time++;hud()},1000);b.classList.add('up');b.textContent=b.dataset.s;open.push(b);if(open.length<2)return;
 tries++;const [x,y]=open;
 if(x.dataset.s===y.dataset.s){open=[];if(++found===8)clearInterval(timer)}
 else lock=setTimeout(()=>{for(const e of open){e.classList.remove('up');e.textContent=''}open=[]},800);
 hud()}
$('#reset').onclick=()=>{clearTimeout(lock);reset()};reset();
