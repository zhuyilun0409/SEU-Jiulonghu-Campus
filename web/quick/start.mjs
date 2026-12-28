import {campusPoint,signV,inlay} from '../../src/library-plan.js';
import {engine} from './render.mjs';
import {buildMap} from './mesh.mjs';
const {cacheName,resources,shadow}=__QUICK__;
const $=id=>document.getElementById(id),q=s=>document.querySelector(s);
const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
const state={};
const points=[
 ['李文正图书馆',[83,49,177],[-7,14,16]],
 ['九曲桥',[-137,56,-68],[-209,.3,-12]],
 ['南大门',[47.5,6,755],[41,3.4,732]],
 ['图书馆正门',[4.5,9,87],[3.4,11,49]],
 ['桃园宿舍',[571,76,-334],[644,9,-439]],
 ['九龙湖体育馆',[575,64,212],[706,12,85]],
 ['人文社科楼',[-130,101,-172],[-251,34,-290]],
 ['校区全景',[138,294,432],[-64,1,-18]],
 ['南广场喷泉',campusPoint(-4.7,3.9,inlay.v+18.5),campusPoint(.3,1.9,inlay.v)],
 ['中央大草坪',campusPoint(1.5,2.4,signV+12.83),campusPoint(0,1.54,signV)],
 ['至善亭',campusPoint(-2.3,4.2,-277),campusPoint(-.57,5,-308.65)],
 ['图书馆东 · 临水廊',campusPoint(159,12.8,82.71),campusPoint(194.8,1.96,64)]
];
let selected=0,active=false,loaded=false;
const keys=new Set();
const stick=$('stick'),nub=stick.firstElementChild;
let drive=null,lens=null,lift=null,axisX=0,axisY=0;
function release(){
 drive=lens=lift=null;axisX=axisY=0;keys.clear();nub.style.transform='';
}
function list(open){
 $('list').hidden=!open;$('place').setAttribute('aria-expanded',String(open));
}
function go(n){
 release();list(false);
 selected=(n+points.length)%points.length;
 const [name,[x,y,z],[a,b,c]]=points[selected];
 Object.assign(state,{x,y,z,yaw:Math.atan2(x-a,z-c),pitch:Math.atan2(b-y,Math.hypot(x-a,z-c))});
 $('place').lastElementChild.textContent=name;
 Array.from($('list').children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===selected)));
}
points.forEach(([name],i)=>{
 const button=document.createElement('button');button.textContent=name;button.onclick=()=>go(i);$('list').appendChild(button);
});
$('prev').onclick=()=>go(selected-1);
$('next').onclick=()=>go(selected+1);
$('place').onclick=()=>list($('list').hidden);
function track(el,begin,move,end){
 el.onpointerdown=e=>{
   el.setPointerCapture(e.pointerId);begin(e);
   $('hint').style.opacity='0';list(false);
 };
 el.onpointermove=move;
 el.onpointerup=el.onpointercancel=el.onlostpointercapture=end;
}
function push(e){
 if(drive!==e.pointerId)return;
 const r=stick.getBoundingClientRect(),x=e.clientX-r.left-r.width*.5,y=e.clientY-r.top-r.height*.5;
 const m=Math.max(31,Math.hypot(x,y));
 axisX=x/m;axisY=y/m;nub.style.transform='translate('+axisX*32+'px,'+axisY*32+'px)';
}
track(stick,e=>{drive=e.pointerId;push(e)},push,e=>{
 if(drive===e.pointerId){drive=null;axisX=axisY=0;nub.style.transform=''}
});
track($('flight'),e=>{lens=e},e=>{
 if(lens?.pointerId!==e.pointerId)return;
 state.yaw-=(e.clientX-lens.clientX)*.0053;
 state.pitch=clamp(state.pitch-(e.clientY-lens.clientY)*.0046,-1.52,.73);
 lens=e;
},e=>{if(lens?.pointerId===e.pointerId)lens=null});
for(const [id,dir] of [['up',1],['down',-1]]){
 track($(id),e=>{lift={id:e.pointerId,dir}},()=>{},e=>{if(lift?.id===e.pointerId)lift=null});
}
addEventListener('blur',release);
addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey)return;
 if(e.code==='Escape')list(false);
 if(e.code==='BracketLeft')go(selected-1);
 if(e.code==='BracketRight')go(selected+1);
 keys.add(e.code);
});
addEventListener('keyup',e=>keys.delete(e.code));
document.addEventListener('visibilitychange',release);
if(!navigator.maxTouchPoints)$('hint').textContent='WASD 飞行　·　拖动环顾　·　Q / E 升降';
const held=code=>Number(keys.has(code));
function move(dt){
 const lateral=axisX+held('KeyD')-held('KeyA'),forward=-axisY+held('KeyW')-held('KeyS');
 const height=(lift?.dir||0)+held('KeyE')-held('KeyQ');
 const distance=dt*clamp(9+state.y*.53,10,86);
 const s=Math.sin(state.yaw),c=Math.cos(state.yaw);
 state.x=clamp(state.x+distance*(lateral*c-forward*s),-745,1025);
 state.z=clamp(state.z-distance*(lateral*s+forward*c),-681,813);
 state.y=clamp(state.y+height*dt*Math.min(11+state.y*.45,61),2.4,366);
 $('height').textContent=Math.round(state.y)+' m';
}
function error(reason){
 active=false;release();q('main').hidden=true;$('load').hidden=false;
 q('h1').textContent='暂时无法飞览';$('again').hidden=false;q('progress').hidden=true;
 q('.glider').hidden=true;
 $('note').textContent=reason;
}
$('retry').onclick=()=>location.reload();
$('copy').onclick=async()=>{
 const url=new URL('./',location.href).href;
 try{await navigator.clipboard.writeText(url);$('copy').textContent='已复制'}
 catch{const i=$('url');i.hidden=false;i.value=url;i.focus();i.select()}
};
$('flight').addEventListener('webglcontextlost',e=>{
 e.preventDefault();error('图形资源被浏览器回收了，请关闭其他页面后重试。');
});
function timeout(task,ms){
 let id;
 return Promise.race([task,new Promise((_,reject)=>{id=setTimeout(()=>reject(Error('timeout')),ms)})]).finally(()=>clearTimeout(id));
}
async function bytes(file){
 const url=new URL('../'+file.path,location.href).href;
 async function read(response){
   if(!response.ok)throw Error('HTTP '+response.status);
   const buffer=await response.arrayBuffer();
   if(buffer.byteLength!==file.bytes)throw Error('length');
   if(self.crypto?.subtle){
     const h=new Uint8Array(await crypto.subtle.digest('SHA-256',buffer));
     const sum=Array.from(h,n=>n.toString(16).padStart(2,'0')).join('');
     if(sum!==file.hash)throw Error('checksum');
   }
   return new Uint8Array(buffer);
 }
 try{
   const hit=await timeout((async()=>read(await (await caches.open(cacheName)).match(url)))(),750);
   if(hit)return hit;
 }catch{}
 for(let i=0;i<2;i++){
   const control=new AbortController();
   try{
     const out=await timeout(fetch(url,{cache:i?'reload':'default',signal:control.signal}).then(read),25000);
     try{
       caches.open(cacheName).then(cache=>cache.put(url,new Response(out))).catch(()=>{});
     }catch{}
     return out;
   }catch(e){control.abort();if(i)throw e}
 }
}
async function main(){
 go(0);
 let renderer;
 try{renderer=engine($('flight'),shadow)}
 catch(e){console.warn(e.message);error('当前浏览器无法开启三维图形。请复制链接，在 Safari 或 Chrome 中打开。');return}
 const progress=async value=>{
   q('progress').value=value*100;
   await new Promise(done=>setTimeout(done,0));
 };
 try{
   const [terrain,light]=await Promise.all(resources.map(async f=>{
    const buf=await bytes(f);await progress(.24);return buf;
   }));
   await progress(.52);
   $('note').textContent='正在展开九龙湖校区…';
   await buildMap(renderer,terrain,light,progress);
   if(renderer.gl.isContextLost())throw Error('WebGL');
   loaded=true;active=true;
   let last=0,first=true,triangles=0;
   function draw(now){
     if(!active)return;
     if(!document.hidden&&now-last>=(drive!=null||lens||lift||keys.size?32:65)){
       move(Math.min(.075,(now-last)*.001));last=now;
       triangles=renderer.render(state,now);
       if(first&&triangles>0){
         first=false;
         if(renderer.gl.getError()!==0){error('图形资源不足，请关闭其他页面重试。');return}
         $('flight').style.visibility='visible';
         q('main').hidden=false;$('load').hidden=true;
         setTimeout(()=>{$('hint').style.opacity='0'},6100);
       }
     }
     requestAnimationFrame(draw);
   }
   if(location.hash==='#qa')window.flightQA={state,gl:renderer.gl,go,get triangles(){return triangles}};
   draw(performance.now());
 }catch(e){
   console.warn(e.message);
   error('未能展开校园，请检查网络后重试。也可以复制链接，用手机浏览器打开。');
 }
}
setTimeout(()=>{if(!loaded&&$('again').hidden)error('连接较慢。请稍候或重新加载，已下载的资源可以继续使用。')},20000);
main();
