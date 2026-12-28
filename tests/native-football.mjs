// Exercise the real keyboard, UI and renderers inside the signed local build.
// Time is advanced in code because macOS can suspend hidden display links.
window.offscreenFrames=true;
(async()=>{
 const wait=n=>new Promise(r=>setTimeout(r,n)),check=(ok,n)=>{if(!ok)throw Error(n)};
 const click=id=>document.getElementById(id).click(),pick=sel=>document.querySelector(sel).click();
 const key=(code,down=true)=>dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true,cancelable:true}));
 const hit=code=>{key(code);key(code,false)};
 async function until(ok,limit=16000){
   const start=performance.now();
   while(!ok()){check(performance.now()-start<limit,'timeout '+String(ok));await wait(42)}
 }
 window.nativeStage='boot';
 await until(()=>window.qa&&!document.getElementById('boot'),67000);
 const stats={hidden:document.hidden,drawn:0},r=qa.renderer,gl=r.getContext();
 function open(id){
   window.nativeStage=id;
   click('pause');click('openGallery');check(activityBook.open,'gallery');
   pick('#gbTabs [data-filter="同屏"]');pick('#gbList [data-game="'+id+'"]');click('gbLaunch');
 }
 function drawn(){
   const n=r.info.render.triangles;
   check(n>500&&!gl.getError(),'renderer '+n);stats.drawn+=n;
 }
 const f=qa.football,frame=n=>f.frame(n/60,false);
 const actor=qa.actor.root,before=actor.parent;
 function garments(){
   const seen=[];
   actor.traverse(o=>{if(o.isMesh)seen.push([o.id,o.material.uuid,o.geometry.uuid,o.visible,o.castShadow])});
   return JSON.stringify(seen);
 }
 const old=garments(),record=qa.state.together.football.played;
 open('football');click('fcGo');const g=f.game;frame(116);drawn();
 check(g&&g.localPair&&!g.team&&f.ready,'kickoff');
 key('KeyD');key('ArrowLeft');key('Space');key('KeyI');frame(21);drawn();
 check(g.held[0]===18&&g.held[1]===17,'two controllers');
 hit('KeyP');check(f.phase==='pause','pause');const t=g.t;frame(38);check(g.t===t&&g.held.every(x=>!x),'held paused');
 click('fcGo');frame(2);hit('KeyV');frame(2);drawn();check(f.view===2,'wide');
 window.nativeStage='match';
 const prev=[new Set(),new Set()];
 for(let i=0;i<1650&&!g.over;i++){
   for(let side=0;side<2;side++){
     const p=g.line[g.control[side]],d=side?-1:1,b=g.ball,set=new Set();
     const [r,l,u,v,e,s]=side?['ArrowRight','ArrowLeft','ArrowUp','ArrowDown','KeyK','KeyI']:['KeyD','KeyA','KeyW','KeyS','KeyE','Space'];
     if(g.stage==='play'){
       if(b.owner===p.n){
         if(p.x*d<10){set.add(side?l:r);set.add(s);if(Math.abs(p.z)>2.8)set.add(p.z>0?u:v)}
         else if(p.charge<26){set.add(e);set.add(p.z>0?u:v)}
       }else{
         if(Math.abs(b.x-p.x)>.26)set.add(b.x>p.x?r:l);
         if(Math.abs(b.z-p.z)>.26)set.add(b.z>p.z?v:u);
         set.add(s);if(b.owner>=0&&!p.reach&&Math.hypot(b.x-p.x,b.z-p.z)<1.43)set.add(e);
       }
     }
     for(const x of prev[side])if(!set.has(x))key(x,false);
     for(const x of set)if(!prev[side].has(x))key(x,true);
     prev[side]=set;
   }
   frame(g.stage==='goal'?35:9);
 }
 drawn();stats.score=g.score;stats.clips=f.tape.clips.length;
 check(g.over&&f.phase==='end'&&stats.clips>0,'goals '+stats.score);
 check(qa.state.together.football.played===record+1,'score');
 const result=JSON.stringify(g);
 window.nativeStage='review';click('fcReplay');frame(15);click('fcPlay');const held=f.elapsed;
 frame(18);check(f.phase==='review'&&held===f.elapsed&&fcHud.dataset.still==='true','freeze');drawn();
 click('fcSnap');check(freezeCam.open&&fcPosition.children.length===4,'photo mode');
 pick('#fcPosition [data-opt="1"]');pick('[data-fc="crop"] [data-opt="wide"]');
 click('fcShoot');check(!fcPositive.hidden&&!fcError.innerText,'flash '+fcError.innerText);
 stats.photograph=[fcPrint.width,fcPrint.height];check(fcPrint.width>=1280&&fcPrint.width*9===fcPrint.height*16,'wide still');
 click('fcAlbum');check(fcAlbum.disabled,'album');click('fcReturn');click('fcClose');check(!freezeCam.open&&held===f.elapsed,'photo restore');
 hit('KeyV');frame(0);drawn();hit('Space');frame(21);check(f.elapsed>held,'resume');
 hit('Escape');check(f.phase==='end'&&result===JSON.stringify(g)&&!fcHud.dataset.still,'unchanged');
 click('fcGo');frame(118);drawn();check(f.game.first!==g.first,'other end starts');
 hit('KeyP');click('fcChange');pick('[data-fc-mode="2"]');click('fcGo');frame(119);drawn();
 check(f.game.localPair&&f.game.team&&f.game.control[1]===1,'team game');
 click('fcPause');click('fcExit');await wait(130);
 check(!f.active&&actor.parent===before&&garments()===old,'restore outfit');
 stats.restored=true;
 window.nativeResult=stats;
})().catch(e=>window.nativeResult={error:String(e),stage:window.nativeStage,stack:e.stack});
void 0;
