// A signed WebKit diagnostic. Check native API availability separately, then
// advance standard reports with a test clock while this window is occluded.
window.offscreenFrames=true;
(async()=>{
 const $=id=>document.getElementById(id);
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 const check=(ok,k)=>{if(!ok)throw Error(k)};
 window.nativeStage='pads-boot';
 for(let i=0;(!window.qa||$('boot'))&&i<1300;i++)await wait(55);
 const result={hidden:document.hidden,secure:isSecureContext,standardAPI:typeof navigator.getGamepads==='function'};
 if(result.standardAPI){
   try{navigator.getGamepads();result.callable=true}catch{result.callable=false}
 }
 const clock=requestAnimationFrame,frames=new Map();let id=91000;
 const devices=[];
 const put=(i,buttons=[])=>{
   devices[i]=buttons===null?null:{
     connected:true,index:i,id:'Test '+i,axes:[0,0,0,0],mapping:'standard',
     buttons:Array.from({length:17},(_,q)=>({value:buttons.includes(q)?1:0,pressed:buttons.includes(q)}))
   };
 };
 const art=qa.shuttle;
 let now=performance.now()+2000;
 const report=(i,b)=>{
   put(i,b);now+=25;
   const copy=Array.from(frames.values());frames.clear();
   for(const callback of copy)callback(now);
 };
 try{
   window.nativeStage='pads';
   Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>devices});
   Object.defineProperty(document,'hidden',{configurable:true,get:()=>false});
   window.requestAnimationFrame=fn=>{frames.set(++id,fn);return id};
   dispatchEvent(new Event('focus'));
   put(0);put(1);dispatchEvent(new Event('gamepadconnected'));
   report(0);report(0,[15]);
   check(padDesk.open&&padSeats.textContent.includes('2P'),'settings');
   report(1,[7]);check(padSeen.textContent.includes('→'),'button');
   padClose.click();report(0);report(1);
   art.open(true);report(0);
   check(birdDesk.open,'entry '+[...document.querySelectorAll('dialog[open]')].map(d=>d.id));
   const size=[bfGo.getClientRects().length,bfGo.offsetWidth,bfGo.disabled,frames.size];
   report(1,[9]);
   report(1);check(art.game?.localPair,'launch '+JSON.stringify([art.phase,art.game?.localPair,size,frames.size,padDesk.open]));
   art.frame(1.36,false);report(0,[0]);art.frame(.28,false);
   check(art.game.receiver===1,'serve');
   report(0);report(1,[1,4]);art.frame(.02,false);
   check(art.game.seats[1].plan?.kind===2&&art.game.seats[1].cross,'second seat');
   result.drawn=qa.renderer.info.render.triangles;
   report(1,null);check(art.phase==='pause','unplug');
   check(!qa.renderer.getContext().getError(),'gl');
   result.disconnected=true;art.finish();
 }finally{
   window.requestAnimationFrame=clock;
   delete navigator.getGamepads;delete document.hidden;
 }
 window.nativeResult=result;
})().catch(e=>window.nativeResult={error:String(e),stage:window.nativeStage,stack:e.stack});
void 0;
