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

const M=['###############','#.............#','#.##.##.##.##.#','#.............#','#.##.#.#.#.##.#','#....#...#....#','#.##.#.#.#.##.#','#.............#','#.##.##.##.##.#','#.............#','###############'];
const D={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
const free=(x,y)=>M[y][x]!=='#',same=(a,b)=>a.x===b.x&&a.y===b.y;
let me,foes,dots,score,lives,tick,state;
function spawn(){me={x:7,y:9,d:[0,0],want:[0,0]};foes=[[1,1,'#ff4d7a'],[13,1,'#b57bff'],[7,3,'#35e08a']].map(([x,y,f])=>({x,y,f,d:[0,0]}))}
function reset(){dots=new Set;M.forEach((r,y)=>[...r].forEach((v,x)=>v==='.'&&dots.add(x+','+y)));score=tick=0;lives=3;state='play';spawn();dots.delete('7,9')}
function press(k){if(D[k])me.want=D[k]}
function hit(){if(--lives)spawn();else state='Fim de jogo'}
function move(a){a.x+=a.d[0];a.y+=a.d[1]}
function step(){if(state!=='play')return;tick++;const old={x:me.x,y:me.y};
 if(tick%10===0){if(free(me.x+me.want[0],me.y+me.want[1]))me.d=me.want;if(free(me.x+me.d[0],me.y+me.d[1]))move(me);
  if(dots.delete(me.x+','+me.y))score+=10;if(!dots.size){state='Você venceu!';return}}
 if(foes.some(f=>same(f,me)))return hit();
 if(tick%13===0)for(const [i,f] of foes.entries()){const before={x:f.x,y:f.y};
  let o=Object.values(D).filter(([a,b])=>free(f.x+a,f.y+b));
  const fwd=o.filter(([a,b])=>a!==-f.d[0]||b!==-f.d[1]);if(fwd.length)o=fwd;
  // cada vigia persegue um ponto diferente, com um pouco de acaso
  const tx=me.x+me.d[0]*i*2,ty=me.y+me.d[1]*i*2,dist=([a,b])=>Math.abs(f.x+a-tx)+Math.abs(f.y+b-ty);
  o.sort((a,b)=>dist(a)-dist(b));f.d=Math.random()<.25?o[Math.random()*o.length|0]:o[0];move(f);
  if(same(f,me)||(same(f,old)&&same(before,me)))return hit()}}
function draw(){box(0,0,480,352,'#02050e');
 M.forEach((r,y)=>[...r].forEach((v,x)=>{if(v==='#')box(x*32+2,y*32+2,28,28,'#123a80');else if(dots.has(x+','+y))dot(x*32+16,y*32+16,3,'#8fe0ff')}));
 const px=me.x*32+16,py=me.y*32+16;box(px-10,py-10,20,20,'#ffe54a');box(px-6,py-4,12,5,'#02050e');
 for(const f of foes){const x=f.x*32+16,y=f.y*32+16;c.fillStyle=f.f;c.beginPath();c.moveTo(x,y-13);c.lineTo(x+13,y+11);c.lineTo(x-13,y+11);c.fill();dot(x,y+3,4,'#fff')}
 hud(`Pontos: ${score} | Vidas: ${lives}`);if(state!=='play')msg(state)}
reset();run();
