const TS=(()=>{const KEY='techstudio:v1';let data={sound:true,vol:.5,games:{}},audio;
try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&typeof s.games==='object'&&s.games)data={...data,...s}}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(data))}catch{}};
const stats=id=>data.games[id]??={plays:0,best:null};
const sounds={tap:[440],jump:[330,660],ok:[660,880],bad:[180,120],win:[523,659,784,1047],lose:[330,247,165]};
function play(name){if(!data.sound||!data.vol)return;try{audio??=new AudioContext();audio.resume();
sounds[name].forEach((f,i)=>{const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+i*.09;o.type='square';o.frequency.value=f;g.gain.setValueAtTime(data.vol*.15,t);g.gain.exponentialRampToValueAtTime(.001,t+.1);o.connect(g).connect(audio.destination);o.start(t);o.stop(t+.1)})}catch{}}
return{stats,play,
start(id){stats(id).plays++;save()},
record(id,v,low){const s=stats(id);if(s.best===null||(low?v<s.best:v>s.best)){s.best=v;save()}},
ui(title){document.body.innerHTML=`<header><a class="btn" href="../../index.html">Voltar</a><strong class="brand">${title}</strong><nav><button id="snd"></button><input id="vol" type="range" min="0" max="1" step=".1" aria-label="Volume"></nav></header><main class="game"></main>`;
const b=document.querySelector('#snd'),v=document.querySelector('#vol'),label=()=>b.textContent=data.sound?'Som ligado':'Som desligado';label();v.value=data.vol;
b.onclick=()=>{data.sound=!data.sound;save();label();b.blur()};v.oninput=()=>{data.vol=+v.value;save()};return document.querySelector('main')}}})();
