// Signed QA clone only. WebKit can occlude this window, so drive the actual
// fixed-step session from the real control bindings, without using wall Hz.
window.offscreenFrames=true;
(async()=>{
 const wait=n=>new Promise(r=>setTimeout(r,n)),check=(ok,n)=>{if(!ok)throw Error(n)};
 const $=id=>document.getElementById(id),click=id=>$(id).click(),pick=sel=>document.querySelector(sel).click();
 const key=(code,on=true)=>dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true,cancelable:true}));
 const tap=code=>{key(code);key(code,false)};
 const choice=(k,n)=>pick('[data-ba-choice="'+k+'"][data-value="'+n+'"]');
 const stage=s=>window.nativeStage=s;
 stage('boot');
 for(let i=0;(!window.qa||$('boot'))&&i<1440;i++)await wait(48);
 const f=qa.ascent,r=qa.renderer,gl=r.getContext(),base=qa.foot.clone(),draw=f.frame;
 f.frame=()=>{};
 const stats={drawn:0,scenes:[],hidden:document.hidden};
 async function render(n=1,dt=.067){
   for(let i=0;i<n;i++){
     draw(dt,false);const calls=r.info.render.calls,t=r.info.render.triangles;
     check(calls>0&&t>500&&!gl.getError(),'WebGL '+t);
     stats.drawn++;
     if(stats.drawn%7===0)await wait(15);
   }
 }
 function exit(){
   if(!f.dialog.open)click('baPause');
   click('baExit');check(!f.active&&!f.dialog.open,'close');
   check(qa.actor.root.parent===qa.scene&&qa.foot.distanceTo(base)<.001,'campus');
   stats.scenes.push([r.info.memory.geometries,r.info.memory.textures]);
 }
 const book=()=>JSON.parse(campusSave()).ascent;
 stage('practice');
 f.open();check(f.dialog.open&&!$('baMenu').hidden,'desk');click('baManual');click('baNext');click('baGo');
 click('baTry');await render();
 check(f.active&&f.game.practice&&f.ready,'practice');
 for(let i=0;i<7;i++){
   tap('Digit'+(i+1));check(f.game.seats[0].item===i,'gun'+i);
   tap('KeyE');await render(7);
 }
 check(f.game.seats[0].shots===7,'seven weapons');
 tap('KeyW');await render(3);tap('Space');await render();
 check(f.game.seats[0].jumps===2,'double jump');
 tap('KeyQ');await render(4);tap('KeyQ');await render();
 check(f.game.fx.some(e=>e.type==='pop'),'remote');
 exit();check(!book().arena.played,'practice recorded');
 stage('two players');
 f.open(true);choice('mode',0);choice('lives',3);choice('rule',2);choice('stage',0);
 click('baGo');await render(32);
 check(f.ready&&f.game.localPair,'pair');
 key('KeyE');key('KeyJ');await render(2);key('KeyE',false);key('KeyJ',false);
 check(f.game.seats.every(p=>p.shots===1),'both shot');
 key('ArrowRight');await render(3);tap('KeyP');const t=f.game.t;
 check(f.phase==='pause'&&f.game.seats.every(p=>!p.go),'pause');
 key('ArrowRight',false);await render();check(t===f.game.t,'frozen');click('baGo');await render();
 key('ArrowRight');
 for(let j=0;j<188&&f.phase!=='end';j++)await render(1,.117);
 key('ArrowRight',false);
 check(f.phase==='end'&&f.game.winner===0&&book().arena.local===1,'settlement');
 check(!$('baWatch').hidden,'replay button');
 click('baWatch');await render(15);check(f.phase==='review','review');
 click('baReturn');click('baGo');check(f.game.t===0&&f.game.seats.every(p=>p.lives===3),'again');
 await render(2);exit();
 for(let i=0;i<6;i++){
   stage('lesson '+i);
   f.open(false);click('baCourse');pick('[data-ba-lesson="'+i+'"]');click('baGo');
   // Hold fire into the start. A dash delays the ruler and can let a
   // first-tick opponent cancel the shot before the test sees a projectile.
   await render(10,.18);key('KeyE');await render(1,.151);
   check(f.ready&&f.game.lesson===i&&f.game.t===0,'challenge '+i);
   await render(5,.068);key('KeyE',false);
   check(f.game.seats[0].shots>0,'opening shot '+i);
   check(f.world.models.length===(f.game.mode?4:2),'actors '+i);
   tap('KeyF');await render(13,.103);
   exit();
 }
 stage('classic');f.open();click('baClassic');click('sbGo');await render(5,.31);
 check(!f.game.brawl&&f.ready,'climb');
 tap('Space');await render(3);check(f.game.seats[0].on<0,'jump');
 f.finish();f.frame=draw;
 check(book().arena.local===1&&!book().played&&!book().arena.played,'records');
 check(qa.actor.root.parent===qa.scene&&qa.foot.distanceTo(base)<.001,'final campus');
 window.nativeResult=stats;
})().catch(e=>window.nativeResult={error:String(e),stage:window.nativeStage,stack:e.stack});
void 0;
