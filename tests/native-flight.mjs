// Real app WebKit, isolated save. WKWebView may be occluded, so verify
// movement, texture lifetime and continuity without inferring display FPS.
window.offscreenFrames=true;
(async()=>{
 const sleep=ms=>new Promise(r=>setTimeout(r,ms));
 let step=null;
 async function until(test,stage,limit=35000){
   window.nativeStage=stage;
   const t=performance.now();
   while(!test()){
     if(performance.now()-t>limit)throw Error('timeout '+stage);
     if(step){for(let i=0;i<5&&!test();i++)step();await sleep(1)}
     else await sleep(40);
   }
 }
 await until(()=>window.qa&&!document.getElementById('boot'),'boot',79000);
 const {state,scene,renderer:r,foot,hd}=qa;
 const key=(code,down=true)=>dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true,cancelable:true}));
 Object.assign(state,{cycle:false,hour:15.5,weather:0,season:1,quality:1,frameLimit:60,walkSaver:true});
 const data={hidden:document.hidden,drawn:0,frames:0,prepared:[],entered:[]};
 const models=scene.getObjectByName('桃园北食堂 · 赤陶廊架').children.filter(m=>/ · (clay|slab)$/.test(m.name));
 const surfaces=models.flatMap(o=>[o.material.map,o.material.normalMap]);
 const seen=new Set();
 const init=r.initTexture,render=r.render;
 r.initTexture=function(t){
    if(surfaces.includes(t))data.prepared.push([data.frames,surfaces.indexOf(t),Math.round(foot.x)]);
    return init.call(this,t);
 };
 r.render=function(root,camera,...args){
   if(root===scene&&camera===qa.camera){
     data.frames++;
     for(const mesh of models)if(mesh.visible&&!seen.has(mesh)){
       seen.add(mesh);
       const ok=[mesh.material.map,mesh.material.normalMap].every(t=>r.properties.has(t));
       data.entered.push([data.frames,mesh.material.name,Math.round(foot.x),ok]);
     }
   }
   const out=render.call(this,root,camera,...args);
   data.drawn=Math.max(data.drawn,r.info.render.triangles);return out;
 };
 window.nativeResultDraft=data;
 // A fully occluded WKWebView has no display ticks. Only the disposable
 // test clone drives its existing frame callbacks at a fixed simulation dt.
 if(document.hidden&&window.smokeTest){
   window.offscreenFrames=false;
   document.dispatchEvent(new Event('visibilitychange'));
   const frames=new Map();
   let id=0,clock=performance.now();
   window.requestAnimationFrame=fn=>{frames.set(++id,fn);return id};
   window.cancelAnimationFrame=id=>frames.delete(id);
   step=()=>{
      const q=Array.from(frames.values());frames.clear();clock+=1000/30;
      for(const fn of q)fn(clock);
   };
   window.offscreenFrames=true;
   document.dispatchEvent(new Event('visibilitychange'));
   step();
 }
 key('KeyW');await until(()=>foot.x>=381,'north gate');
 key('KeyW',false);document.getElementById('flight').click();
 key('Space');key('KeyW');key('ShiftLeft');
 await until(()=>foot.y>58,'ascend');key('Space',false);
 await until(()=>foot.x>528,'canteen');key('ShiftLeft',false);key('KeyW',false);
 data.end=[foot.x,foot.y,foot.z];data.hd=hd.stats().enabled;
 if(new Set(data.prepared.map(v=>v[0])).size!==4||new Set(data.prepared.map(v=>v[1])).size!==4||
    data.entered.length!==2||data.entered.some(v=>!v[3])||r.getContext().getError())throw Error('facade');
 window.nativeResult=data;
})().catch(e=>window.nativeResult={...window.nativeResultDraft,error:String(e),stage:window.nativeStage,foot:window.qa?.foot?.toArray()});
void 0;
