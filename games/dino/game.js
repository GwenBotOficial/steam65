const main=TS.ui('Dino Run');main.innerHTML='<p id="info">Toque ou aperte espaço para começar</p><canvas width="600" height="220"></canvas>';
const cv=main.querySelector('canvas'),c=cv.getContext('2d'),info=main.querySelector('#info');
let y=0,vy=0,obs=[],score,speed,next,last,running=false,overAt=-500;
function jump(){if(!running){if(performance.now()-overAt<500)return;y=vy=score=0;obs=[];speed=300;next=1;running=true;TS.start('dino');last=performance.now();requestAnimationFrame(loop)}else if(y===0){vy=620;TS.play('jump')}}
function loop(now){const dt=Math.max(0,Math.min((now-last)/1000,.05));last=now;
vy-=1800*dt;y=Math.max(0,y+vy*dt);if(!y)vy=0;speed+=8*dt;const before=score/100|0;score+=dt*10*speed/300;if((score/100|0)>before)TS.play('ok');
if((next-=dt)<0){obs.push({x:600,w:18+Math.random()*16,h:28+Math.random()*24});next=.9+Math.random()*.9}
obs.forEach(o=>o.x-=speed*dt);obs=obs.filter(o=>o.x>-50);draw();info.textContent=`Pontos: ${score|0}`;
if(obs.some(o=>o.x<84&&o.x+o.w>52&&y<o.h-4)){running=false;overAt=now;TS.play('lose');TS.record('dino',score|0);info.textContent=`Game Over: ${score|0} pontos. Toque para reiniciar.`;return}
requestAnimationFrame(loop)}
function draw(){c.clearRect(0,0,600,220);c.fillStyle='#1fb6ff';c.fillRect(0,190,600,2);const b=190-y;c.fillRect(50,b-38,26,28);c.fillRect(64,b-52,24,18);c.fillRect(53,b-10,7,10);c.fillRect(68,b-10,7,10);c.fillStyle='#ff4d8d';obs.forEach(o=>c.fillRect(o.x,190-o.h,o.w,o.h))}
cv.onpointerdown=jump;addEventListener('keydown',e=>{if(['Space','ArrowUp'].includes(e.code)){e.preventDefault();if(!e.repeat)jump()}});draw();
