// Runs only in the isolated, signed, temporary --textures copy.
window.offscreenFrames=true;
(async()=>{
 const $=id=>document.getElementById(id);
 const click=id=>{const b=$(id);if(!b||b.disabled)throw Error('Missing '+id);b.click()};
 const tap=q=>document.querySelector(q).click();
 const send=(code,pressed)=>dispatchEvent(new KeyboardEvent(pressed?'keydown':'keyup',{code,cancelable:true,bubbles:true}));
 const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
 const assert=(ok,n)=>{if(!ok)throw Error(n)};
 const stage=name=>window.nativeStage=name;
 async function wait(f,ms=11300){
   const end=performance.now()+ms;
   while(!f()){
     if(performance.now()>end)throw Error('Timeout '+f+' hidden='+document.hidden);
     await sleep(19);
   }
 }
 stage('campus');await wait(()=>window.qa&&!$('boot'),65000);
 const {renderer:r,scene,actor,state,fishing,kitchen}=qa;
 const report={size:[innerWidth,innerHeight,devicePixelRatio],quality:state.quality,limit:state.frameLimit,drawn:0,checks:[],hidden:document.hidden};
 const prev=r.render;let frames=0,depth=0;
 r.render=function(s,...rest){
   depth++;let out;
   try{out=prev.call(this,s,...rest)}finally{depth--}
   if(!depth){
     frames++;report.drawn=Math.max(this.info.render.triangles,report.drawn);
   }
   return out;
 };
 async function sample(name,live,ms=1100){
   stage(name);await sleep(220);
   const before=performance.now(),count=frames;await sleep(ms);
   const fps=+((frames-count)*1e3/(performance.now()-before)).toFixed(2),memory={...r.info.memory};
   report.checks.push({name,fps,memory,resolution:[r.domElement.width,r.domElement.height]});
   assert(live?fps>2:frames===count,name+' fps '+fps);
 }
 stage('fish-setup');click('pause');click('fishMenu');await wait(()=>$('fishClub').open);
 click('afAssist');tap('[data-fish-mode="2"]');tap('[data-fish="crucian"]');click('afTrack');
 await sample('still-journal',false,640);
 click('afLaunch');await wait(()=>fishing.active);
 const g=fishing.game;
 if(document.hidden){
   // macOS suspends rAF in an occluded WebView. Drive the same controller
   // manually in the disposable probe and never report this as native FPS.
   const stepTo=ok=>{
     for(let i=0;i<280&&!ok();i++)fishing.frame(.0667,false);
     assert(ok(),'no transition from '+g.phase);
   };
   stage('offscreen-fishing');
   send('Space',true);stepTo(()=>g.distance>11.3);send('Space',false);
   stepTo(()=>g.phase==='bite');send('Space',true);
   stepTo(()=>g.phase==='catch');send('Space',false);
   report.checks.push({name:'fish-steps',frames,manual:true});
 }else{
   await sample('lake',true,1570);
   stage('fish-cast');send('Space',true);await wait(()=>g.distance>11.3);send('Space',false);
   await wait(()=>g.phase==='bite');send('Space',true);
   await wait(()=>g.phase==='catch');send('Space',false);
 }
 assert(g.lastCatch?.id==='crucian'&&JSON.parse(campusSave()).angling.total===1,'fish record');
 report.catch=JSON.parse(campusSave()).angling.catches.crucian;
 if(!document.hidden)await sample('fish-catch',true,1070);
 click('afPause');await sample('still-pause',false,620);
 click('afQuit');await wait(()=>!fishing.active);
 assert(actor.root.visible&&!scene.children.some(c=>c.name.startsWith('湖畔垂钓')),'fish resources');
 await sleep(310);if(!document.hidden)await sample('after-lake',true,840);
 stage('kitchen');click('pause');click('kitchenMenu');await wait(()=>$('kitchenDoor').open);
 tap('[data-shift="book"]');assert(!$('ktDishes').querySelector('[data-sea=true]'),'fish menu');
 tap('[data-shift="study"]');click('ktStart');await wait(()=>kitchen.active);
 const wok=()=>kitchen.game.pans[0];
 const stepUntil=async f=>{
   if(!document.hidden){await wait(f);return}
   for(let j=0;j<140&&!f();j++)kitchen.frame(.06666,false);
   assert(f(),'cooking stalled');
 };
 stage('cook');
 tap('[data-food="1"]');tap('[data-food="0"]');
 await stepUntil(()=>wok().heat>.36);
 tap('.kt-pot[data-pan="0"]');assert(kitchen.game.flip===1,'no toss');
 if(!document.hidden)await sample('cook',true,920);
 await stepUntil(()=>wok().heat>.77);
 tap('[data-gauge="0"]');assert(kitchen.game.served===1,'no plate');
 report.shift={points:kitchen.game.score,perfect:kitchen.game.perfect,orders:kitchen.game.served};
 click('ktPause');await sample('still-kitchen',false,530);
 click('ktReturn');await wait(()=>!$('kitchenDoor').open);
 click('ktPause');click('ktQuit');assert(!kitchen.active&&$('kitchenHud').hidden,'leave');
 assert(JSON.parse(campusSave()).kitchen.shifts===0,'no writes from practice');
 if(!document.hidden)await sample('after-kitchen',true,740);
 stage('return');
 const gl=r.getContext().getError();assert(!gl,'GL error '+gl);
 report.memory={...r.info.memory};window.nativeResult=report;
})().catch(e=>window.nativeResult={error:String(e),stage:window.nativeStage,stack:e.stack,hidden:document.hidden});
void 0;
