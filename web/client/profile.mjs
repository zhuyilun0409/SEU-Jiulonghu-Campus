import {meshOrder} from './mesh-order.mjs';
import {BufferAttribute} from 'three';
import css from './play.css';

export const compact=true;
const $=id=>document.getElementById(id);
const frame=()=>new Promise(done=>requestAnimationFrame(done));
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(x,hi));
const api=globalThis.__lettersPage;
let resolution=1,began=0,n=0,pending=0;
const touches=new Map();

export const phone={
 async terrain(bytes,groups){
   const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
   const delta=new Uint8Array(await new Response(stream).arrayBuffer());
   return meshOrder(delta,groups,true).buffer;
 },
 async stage(name,fraction){
   api.progress(name,fraction);await frame();await frame();
 },
 optimize(scene){
   // Outdoor normal vectors are read-only. Store normalized signed bytes
   // in the GPU attribute. Positions, object transforms and collision stay intact.
   const packed=new WeakMap();
   scene.traverse(o=>{
     if(o.isSkinnedMesh||!o.geometry)return;
     const g=o.geometry,a=g.attributes.normal;
     if(!a||a.isInterleavedBufferAttribute||a.itemSize!==3||!(a.array instanceof Float32Array)||a.count<128)return;
     if(a.usage!==35044||g.morphAttributes.normal?.length)return;
     let attr=packed.get(a);
     if(!attr){
       const data=new Int8Array(a.array.length);
       for(let i=0;i<data.length;i++)data[i]=Math.round(clamp(a.array[i],-1,1)*127);
       attr=new BufferAttribute(data,3,true);packed.set(a,attr);
     }
     g.setAttribute('normal',attr);
   });
 },
 ratio(level){
   const cap=[530000,820000,1260000][level];
   return Math.min(devicePixelRatio,[1.35,1.65,2][level],Math.sqrt(cap/Math.max(1,innerWidth*innerHeight)))*resolution;
 },
 monitor(now,skip,state,resize){
   if(skip||document.hidden||now<began||now-began>4100){began=now;n=0;return}
   if(!began){began=now;return}
   n++;
   if(now-began<2300)return;
   const fps=n*1000/(now-began);
   n=0;began=now;
   const previous=resolution;
   if(fps<23){resolution=Math.max(.68,resolution-.16);pending=0}
   else if(fps>29&&resolution<1){
     if(++pending>=5){resolution=Math.min(1,resolution+.16);pending=0}
   }else pending=0;
   if(previous!==resolution)resize();
 },
 vehicle(state){
   const b=$('jump');
   $('controls').classList.toggle('braking',state.bike);
   const label=state.bike?'刹车':$('controls').classList.contains('flying')?'上升':'跳跃';
   b.setAttribute('aria-label',label);
   b.title=state.bike?'按住刹车':label;
 },
 async connect({canvas,state,save,resize,clockwork,paused,resetInput,setDrag}){
   const style=document.createElement('style');style.textContent=css;document.head.append(style);
   // A second pointer on the camera surface controls zoom. The stick and
   // action buttons keep their own captures, also during pinch gestures.
   const distance=()=>{
     const [a,b]=touches.values();
     return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
   };
   canvas.onpointerdown=e=>{
     if(touches.size>=2||paused())return;
     touches.set(e.pointerId,e);canvas.setPointerCapture(e.pointerId);setDrag(e);
   };
   canvas.onpointermove=e=>{
     const old=touches.get(e.pointerId);
     if(!old||paused())return;
     if(touches.size===2){
       const gap=distance();
       touches.set(e.pointerId,e);
       if(gap>15)state.zoom=clamp(state.zoom*gap/Math.max(15,distance()),2.3,10);
     }else{
       state.yaw-=(e.clientX-old.clientX)*.005;
       state.pitch=clamp(state.pitch-(e.clientY-old.clientY)*.004,-1.02,.69);
       touches.set(e.pointerId,e);
     }
     setDrag(e);
   };
   canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
     if(touches.delete(e.pointerId))setDrag(touches.values().next().value||null);
   };
   phone.release=()=>{touches.clear()};
   const guard=()=>{
     resetInput();clockwork.redraw();
   };
   addEventListener('blur',guard);
   addEventListener('orientationchange',guard);
   window.visualViewport?.addEventListener('resize',()=>{resize();clockwork.redraw()});
   canvas.addEventListener('webglcontextlost',e=>{
     e.preventDefault();resetInput();save();api.graphicsLost();
   });
   canvas.addEventListener('webglcontextrestored',()=>api.graphicsBack());
   $('jump').insertAdjacentHTML('beforeend','<span>刹</span>');
   $('legal').insertAdjacentHTML('beforebegin','<button class="action" id="phoneTips">操作说明</button><button class="action" id="returnHome">保存并返回封面</button>');
   $('phoneTips').onclick=()=>api.help();
   $('returnHome').onclick=()=>{
     save(true);
     try{if(localStorage.getItem('jiulonghu-letters-v1')===window.campusSave()){location.reload();return}}catch{}
     $('panel').close();
   };
   $('quality').options[0].text='轻量 · 推荐';
   await phone.stage('走进九龙湖',.985);
 },
 ready(){requestAnimationFrame(()=>requestAnimationFrame(()=>api.ready()))},
 fail(e){api.fail(e)}
};
