import {installFair,fairSession} from './session.js';
import {activityHit} from '../activity-audio.js';

const key='jiulonghu.fair.offline.1';
let fair;
try{fair=JSON.parse(localStorage.getItem(key))}catch{}
const state={fair};
installFair();
let context,saved=true;
const sounds={
 table(){
   if(!context||context.state!=='running')return;
   const a=activityHit('card',context.sampleRate);
   const buffer=context.createBuffer(1,a.length,context.sampleRate);buffer.copyToChannel(a,0);
   const source=context.createBufferSource();source.buffer=buffer;
   const gain=context.createGain();gain.gain.value=.16;source.connect(gain);gain.connect(context.destination);source.start();
 }
};
document.addEventListener('pointerdown',()=>{
 try{context??=new AudioContext();if(context.state!=='running')context.resume().catch(()=>{})}catch{}
},{once:true});
const game=fairSession({state,quick:true,sounds,prepare:()=>true,resetInput(){},redraw(){},notify(){},
 save(){
   try{localStorage.setItem(key,JSON.stringify(state.fair))}
   catch{if(saved){saved=false;document.getElementById('frToast').textContent='浏览器存储不可用，进度只保留到本次关闭';document.getElementById('frToast').hidden=false}}
 }});
document.addEventListener('keydown',e=>{if(game.active&&game.keydown(e))e.preventDefault()});
if(location.hash==='#qa')window.qa={fair:game};
game.open();
