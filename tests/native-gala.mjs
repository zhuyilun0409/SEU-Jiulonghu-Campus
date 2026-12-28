// Signed QA clone only. WebKit can occlude this window, so drive the actual
// fixed-step session from the real control bindings, without using wall Hz.
window.offscreenFrames=true;
(async()=>{
 const wait=n=>new Promise(r=>setTimeout(r,n)),check=(ok,n)=>{if(!ok)throw Error(n)};
 const $=id=>document.getElementById(id),click=id=>$(id).click(),pick=sel=>document.querySelector(sel).click();
 const key=(code,on=true)=>dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true,cancelable:true}));
 const tap=code=>{key(code);key(code,false)};
 const choice=(k,n)=>pick('[data-ga-choice="'+k+'"][data-value="'+n+'"]');
 const stage=s=>window.nativeStage=s;
 stage('boot');
 for(let i=0;(!window.qa||$('boot'))&&i<1440;i++)await wait(48);
 const f=qa.gala,r=qa.renderer,gl=r.getContext(),base=qa.foot.clone(),draw=f.frame;
 f.frame=()=>{};
 const stats={drawn:0,scenes:[],events:[],hidden:document.hidden};
 async function render(n=1,dt=.067){
   for(let i=0;i<n;i++){
     r.info.reset();draw(dt,false);const calls=r.info.render.calls,t=r.info.render.triangles;
     check(calls>0&&t>500&&!gl.getError(),'WebGL '+t);
     stats.drawn++;
     // Occluded WebKit windows can clamp even a short timer to a second.
     // The fixed-step diagnostic still renders every test frame.
     if(stats.drawn%(document.hidden?90:7)===0)await wait(15);
   }
 }
 function exit(){
   if(!f.dialog.open)click('gaPause');
   click('gaExit');check(!f.active&&!f.dialog.open,'close');
   check(qa.actor.root.parent===qa.scene&&qa.foot.distanceTo(base)<.001,'campus');
   stats.scenes.push([r.info.memory.geometries,r.info.memory.textures]);
 }
 const book=()=>JSON.parse(campusSave()).gala;
 stage('cup');
 f.open();check(f.dialog.open&&!$('gaForm').hidden,'desk');
 click('gaGuide');click('gaGo');
 choice('rounds',6);choice('count',4);click('gaGo');
 for(let i=0;i<6;i++){
   const g=f.game;
   stage('station '+g.id);
   check(g.phase==='brief'&&g.index===i,'order '+i);
   await render(24,1/6);
   check(g.phase==='run'&&f.ready,'ready '+g.id);
   key('KeyD');tap('KeyE');await render(1,1/60);tap('Space');await render(1,1/60);key('KeyD',false);
   check(g.seats[0].tool>0&&g.seats[0].cd>0,'skill '+g.id);
   stats.events.push({id:g.id,calls:r.info.render.calls,triangles:r.info.render.triangles});
   if(i===1){
     tap('KeyP');const stamp=g.t;await render();
     check(f.phase==='pause'&&g.t===stamp,'pause');
     click('gaGo');check(f.phase==='play','resume');
   }
   while(g.phase==='run')await render(1,1/4);
   check(g.phase==='round'&&g.history.length===i+1,'podium');
   await render(8,1/6);
   check($('gaHud').classList.contains('gaResults'),'ceremony');
   while(f.phase==='play'&&g.phase==='round')await render(1,1/6);
 }
 check(f.phase==='end'&&book().cups===1&&book().plays.every(n=>n===1),'cup score');
 check(document.querySelectorAll('[data-ga-log]').length===6,'results list');
 pick('[data-ga-log="1"]');click('gaGo');await render(2);
 check(f.game.index===0&&!f.game.history.length,'rematch');exit();
 stage('pair');
 f.open(true);pick('[data-ga-pick="5"]');choice('count',2);
 click('gaGo');await render(24,1/6);check(f.game.localPair,'local');
 key('KeyD');key('ArrowLeft');tap('Space');tap('KeyK');tap('KeyE');tap('KeyJ');
 await render(4);key('KeyD',false);key('ArrowLeft',false);
 check(f.game.seats.every(p=>p.tool&&p.cd&&p.score),'both controls');
 while(!f.game.over)await render(1,.25);
 check(f.phase==='end'&&book().pairs===1&&book().cups===1,'pair score');
 exit();
 stage('parts');
 f.open();choice('rounds','tricks');choice('count',4);click('gaGo');
 check(f.game.tricks,'tricks');await render(39,1/6);
 check(f.game.part&&f.game.supply.index===1,'drop');
 while(!f.game.over)await render(1,.25);
 check(f.phase==='end'&&book().cups===1&&book().pairs===1,'extra score');
 exit();f.frame=draw;
 check(new Set(stats.events.map(o=>o.id)).size===6,'six');
 window.nativeResult=stats;
})().catch(e=>window.nativeResult={error:String(e),stage:window.nativeStage,stack:e.stack});
void 0;
