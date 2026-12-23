import {meshOrder} from './mesh-order.mjs';
import {BufferAttribute,DataTexture,Frustum,Matrix4,Scene} from 'three';
import css from './play.css';

export const compact=true;
const $=id=>document.getElementById(id);
// Some embedded WebViews suspend rAF while the canvas is still covered.
// Yield to input, painting and GC without waiting indefinitely for a frame.
const frame=()=>new Promise(done=>{
  let id,limit;
  const complete=()=>{cancelAnimationFrame(id);clearTimeout(limit);done()};
  limit=setTimeout(complete,65);id=requestAnimationFrame(complete);
});
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(x,hi));
const api=globalThis.__lettersPage;
export const lightMode=!!api.light;
let resolution=1,began=0,n=0,pending=0;
const touches=new Map();

// Keep ground, steps and walkable roofs. High thin, near-vertical facade
// ornament is visual only here. Rapier receives a compact indexed buffer.
function collision(p,index,ids,styles,category,surface){
 const compact=new Uint32Array(ids.length);
 const used=new Uint32Array(index.length);
 let n=0,k=0;
 for(let i=0;i<index.length;i+=3){
   const a=index[i],b=index[i+1],c=index[i+2];
   if(styles[ids[a]].skip)continue;
   const y=p[3*a+1],v=p[3*b+1],w=p[3*c+1];
   if(Math.max(y,v,w)<-.3)continue;
   if(category>=3&&Math.min(y,v,w)>3.5){
     const u=p[b*3]-p[a*3],z=p[b*3+2]-p[a*3+2];
     const s=p[c*3]-p[a*3],t=p[c*3+2]-p[a*3+2];
     if(Math.abs(u*t-z*s)<.65&&Math.max(y,v,w)-Math.min(y,v,w)<3.5)continue;
   }
   for(let j=i;j<i+3;j++){
     const id=index[j];
     if(!compact[id])compact[id]=++k;
     used[n++]=compact[id]-1;
   }
 }
 if(!n)return;
 const positions=new Float32Array(k*3),floor=surface?new Uint8Array(k):null;
 for(let i=0;i<compact.length;i++)if(compact[i]){
   if(floor)floor[compact[i]-1]=surface[i];
   const d=(compact[i]-1)*3;
   positions[d]=p[i*3];positions[d+1]=p[i*3+1];positions[d+2]=p[i*3+2];
 }
 return {positions,indices:used.subarray(0,n),floor};
}
// Some WebViews leave image decoding promises unsettled under memory
// pressure. Losing one material should not cost the whole campus.
function limit(task,ms,reason){
 let id;
 const stop=new Promise((_,reject)=>{id=setTimeout(()=>reject(Object.assign(Error(reason),{reason})),ms)});
 return Promise.race([task,stop]).finally(()=>clearTimeout(id));
}
// Compile only what the first camera can see. Calling compile(scene) with
// the entire map also compiles hidden rooms and distant materials.
let firstFrame;
async function prepareView(renderer,scene,camera){
 scene.updateMatrixWorld();camera.updateMatrixWorld();
 const frustum=new Frustum().setFromProjectionMatrix(new Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
 const materials=new Set(),items=[];
 scene.traverseVisible(o=>{
   if(!o.material||!o.geometry||!camera.layers.test(o.layers)||materials.has(o.material))return;
   if(o.frustumCulled&&!frustum.intersectsObject(o))return;
   materials.add(o.material);items.push(o);
 });
 // No re-parenting. The actual scene supplies the lighting and fog.
 const jobs=[];
 for(let i=0;i<items.length;i+=12){
   const part=new Scene();part.children=items.slice(i,i+12);
   const job=renderer.compileAsync(part,camera,scene);
   jobs.push(job.catch(()=>null));
   await phone.stage('准备第一帧画面',.972+.02*(i+part.children.length)/items.length);
 }
 // A cold shader compile can exceed 12 s. Let the cover offer its 18 s
 // slow-load prompt (wait or retry) before treating the GPU as unresponsive.
 await limit(Promise.all(jobs),30000,'等待显卡响应超时，请关闭其他页面再试，或先体验极速飞览。');
}
export const phone={
 settings:api.settings,collision,limit,
 async texture(loader,url,color=[173,172,159]){
   try{return await limit(loader.loadAsync(url),6500,'贴图解码超时')}
   catch{
     const t=new DataTexture(new Uint8Array([...color,255]),1,1);
     t.needsUpdate=true;return t;
   }
 },
 firstView(renderer){
   let prepared=false;
   return (scene,camera)=>{
     if(prepared)return renderer.render(scene,camera);
     if(firstFrame)return;
     firstFrame=(async()=>{
       await prepareView(renderer,scene,camera);
       renderer.render(scene,camera);
       if(renderer.getContext().isContextLost())throw Error('WebGL context lost');
       prepared=true;
     })();
   };
 },
 async terrain(bytes,groups){
   const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
   const delta=new Uint8Array(await new Response(stream).arrayBuffer());
   return meshOrder(delta,groups,true).buffer;
 },
 async stage(name,fraction){
   api.progress(name,fraction);
   await frame();await new Promise(done=>setTimeout(done,0));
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
   const cap=(lightMode?[374000,580000,810000]:[530000,820000,1260000])[level];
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
 async connect({canvas,state,save,resize,clockwork,paused,resetInput,setDrag,look}){
   const style=document.createElement('style');style.textContent=css;document.head.append(style);
   // A second pointer on the camera surface controls zoom. The stick and
   // action buttons keep their own captures, also during pinch gestures.
   const distance=()=>{
     const [a,b]=touches.values();
     return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
   };
   canvas.onpointerdown=e=>{
     if(touches.size>=2||paused()||e.pointerType==='mouse'&&e.button===2)return;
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
       look(e.clientX-old.clientX,e.clientY-old.clientY);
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
   $('quality').options[0].text=lightMode?'省内存 · 推荐':'轻量 · 推荐';
   await phone.stage('走进九龙湖',lightMode?.972:.985);
 },
 async ready(){
   try{
     // In a covered WebView the clock deliberately waits for visibility.
     if(lightMode&&!firstFrame&&document.hidden)await new Promise(resolve=>{
       const check=()=>{if(!document.hidden){document.removeEventListener('visibilitychange',check);resolve()}};
       document.addEventListener('visibilitychange',check);
     });
     await frame();await firstFrame;await frame();api.ready();
   }catch(e){api.fail(e)}
 },
 fail(e){api.fail(e)}
};
