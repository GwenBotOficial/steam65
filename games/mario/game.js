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

const ground=[[0,500],[580,420],[1080,520],[1690,710]].map(([x,w])=>[x,230,w,40]);
const solid=[...ground,[220,165,90,14],[650,160,100,14],[1180,170,80,14],[1330,120,100,14],[1800,165,120,14]];
const spikes=[370,850,1500,1980];
let p,foes,chips,score,lives,state;
const over=(a,x,y,w,h)=>a.x<x+w&&a.x+20>x&&a.y<y+h&&a.y+28>y;
function spawn(){p={x:30,y:200,vx:0,vy:0,on:false}}
function level(){foes=[[280,200,480],[700,600,960],[1250,1100,1460],[1850,1720,1940]].map(([x,a,b])=>({x,a,b,v:1.2}));chips=[[260,140],[540,150],[700,135],[900,200],[1040,150],[1375,95],[1650,150],[1860,140],[2120,200]]}
function reset(){score=0;lives=3;state='play';level();spawn()}
function hurt(){if(--lives)spawn();else state='Fim de jogo'}
function press(k){if((k===' '||k==='ArrowUp')&&p.on&&state==='play'){p.vy=-11;p.on=false}}
function step(){if(state!=='play')return;
 p.vx=keys.ArrowLeft?-3.5:keys.ArrowRight?3.5:0;p.x=Math.max(0,p.x+p.vx);
 for(const s of solid)if(over(p,...s))p.x=p.vx>0?s[0]-20:s[0]+s[2];
 p.vy=Math.min(p.vy+.5,11);p.y+=p.vy;p.on=false;
 for(const s of solid)if(over(p,...s)){if(p.vy>0){p.y=s[1]-28;p.on=true}else p.y=s[1]+s[3];p.vy=0}
 for(const f of [...foes]){f.x+=f.v;if(f.x<f.a||f.x>f.b)f.v*=-1;
  if(over(p,f.x,210,24,20)){if(p.vy>0){foes.splice(foes.indexOf(f),1);p.vy=-7;score+=200}else return hurt()}}
 chips=chips.filter(([x,y])=>{if(!over(p,x-7,y-7,14,14))return true;score+=100;return false});
 if(p.y>270||spikes.some(x=>over(p,x+4,216,22,14)))return hurt();
 if(p.x>2300){state='Fase concluída!';score+=1000}}
function draw(){const cam=Math.max(0,Math.min(p.x-180,1920));box(0,0,480,270,'#070d24');
 for(let i=0;i<20;i++)box(i*90-cam*.3,120+(i*37)%70,50,140,'#0f1c45');
 c.save();c.translate(-cam,0);
 for(const s of solid){box(...s,'#173a73');box(s[0],s[1],s[2],3,'#19b8ff')}
 for(const x of spikes){c.fillStyle='#ff8a4c';c.beginPath();c.moveTo(x,230);c.lineTo(x+15,210);c.lineTo(x+30,230);c.fill()}
 for(const [x,y] of chips)box(x-7,y-7,14,14,'#ffe54a');
 for(const f of foes){dot(f.x+12,220,11,'#b57bff');box(f.x+6,214,12,4,'#fff')}
 box(p.x,p.y+8,20,20,'#ff4d7a');box(p.x+2,p.y,16,10,'#e8f4ff');box(p.x+5,p.y+3,11,3,'#19b8ff');
 box(2320,150,30,80,'#35e08a66');c.restore();
 hud(`Pontos: ${score} | Vidas: ${lives}`);if(state!=='play')msg(state)}
reset();run();
