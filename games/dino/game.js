const $=s=>document.querySelector(s),cv=$('canvas'),c=cv.getContext('2d'),keys={};
let paused=false;
const hud=t=>$('#hud').textContent=t;
const box=(x,y,w,h,f)=>{c.fillStyle=f;c.fillRect(x,y,w,h)};
const dot=(x,y,r,f)=>{c.fillStyle=f;c.beginPath();c.arc(x,y,r,0,7);c.fill()};
const msg=t=>{box(0,cv.height/2-28,cv.width,56,'#000b');c.fillStyle='#fff';c.font='18px system-ui';c.textAlign='center';c.fillText(t,cv.width/2,cv.height/2+6)};
function down(k){if(k==='p'){paused=!paused;return}keys[k]=true;press(k)}
addEventListener('keydown',e=>{if(e.key===' '||e.key.startsWith('Arrow'))e.preventDefault();if(!e.repeat)down(e.key)});
addEventListener('keyup',e=>keys[e.key]=false);
addEventListener('blur',()=>{for(const k in keys)keys[k]=false});
document.querySelectorAll('[data-k]').forEach(b=>{b.onpointerdown=e=>{e.preventDefault();down(b.dataset.k)};b.onpointerup=b.onpointerleave=b.onpointercancel=()=>keys[b.dataset.k]=false});
$('#pause').onclick=()=>paused=!paused;
$('#reset').onclick=()=>{paused=false;reset()};
// um único loop com passo fixo de 60 atualizações por segundo
function run(){let last=performance.now(),acc=0;requestAnimationFrame(function frame(t){acc+=Math.min(t-last,100);last=t;for(;acc>=16.67;acc-=16.67)if(!paused)step();draw();if(paused)msg('Pausado');requestAnimationFrame(frame)})}

let y,vy,obs,score,speed,state,wait;
function reset(){y=0;vy=0;obs=[];score=0;speed=4;wait=40;state='ready'}
function press(k){if(k!==' '&&k!=='ArrowUp')return;if(state==='over')reset();state='play';if(y===0)vy=11}
cv.onpointerdown=()=>press(' ');
function step(){if(state!=='play')return;
 y=Math.max(0,y+vy);vy=y?vy-.6:0;score+=.15;speed=4+score/150;
 if(--wait<0){obs.push({x:480,h:24+Math.random()*24});wait=55+Math.random()*50}
 for(const o of obs){o.x-=speed;if(o.x<72&&o.x+16>44&&y<o.h-4)state='over'}
 obs=obs.filter(o=>o.x>-20)}
function draw(){box(0,0,480,240,'#02050e');box(0,200,480,2,'#19b8ff');
 const b=200-y;box(42,b-30,28,22,'#35e08a');box(58,b-44,22,18,'#35e08a');box(72,b-39,4,4,'#000');box(46,b-8,6,8,'#35e08a');box(62,b-8,6,8,'#35e08a');
 for(const o of obs){box(o.x,200-o.h,16,o.h,'#ff4d7a')}
 hud('Pontos: '+Math.floor(score));if(state==='ready')msg('Toque ou aperte espaço');if(state==='over')msg('Fim de jogo. Toque para reiniciar')}
reset();run();
