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
 const solo=()=>JSON.stringify([qa.state.shuttle.played,qa.state.shuttle.won,qa.state.shuttle.ranks,qa.state.together.shuttle.played]);
 const before=solo();
 function open(id){
   window.nativeStage=id;
   click('pause');click('openGallery');check(activityBook.open,'gallery');
   pick('#gbTabs [data-filter="同屏"]');pick('#gbList [data-game="'+id+'"]');click('gbLaunch');
 }
 function drawn(){
   const n=r.info.render.triangles;
   check(n>500&&!gl.getError(),'renderer '+n);stats.drawn+=n;
 }
 const old=qa.state.shuttle.duo;
 open('shuttle');pick('[data-bf-mode="2"]');click('bfGo');
 const f=qa.shuttle,g=f.game,frame=n=>f.frame(n/60,false);
 check(g&&g.localPair&&g.relay,'paired relay');frame(80);drawn();
 hit('KeyQ');frame(15);drawn();check(g.receiver===1,'serve');
 hit('KeyJ');hit('Enter');check(g.seats[1].cross,'cross');
 hit('KeyP');check(f.phase==='pause','pause');const t=g.t;frame(30);check(t===g.t,'clock');
 click('bfGo');window.nativeStage='relay';
 for(let k=0;k<440&&!g.over;k++){
   const i=g.receiver,near=g.stage==='play'&&g.ball.contact-g.ball.age<=15;
   if((g.stage==='serve'||near)&&!g.seats[i].plan)hit(i?'KeyU':'KeyQ');
   const n=g.stage==='play'?Math.max(1,Math.min(13,g.ball.contact-g.ball.age-(g.seats[i].plan?0:11))):12;
   frame(n);
 }
 drawn();
 stats.total=g.total;stats.combo=g.longest;
 check(g.total===18&&g.winner===2&&f.phase==='end','relay '+[g.total,g.stage,g.winner,g.lives]);
 check(qa.state.shuttle.duo===old+1,'save');
 const finalGame=JSON.stringify(g);
 click('bfView');frame(10);drawn();check(f.phase==='review','replay');click('bfPrev');
 hit('KeyV');frame(0);drawn();check(bfAngle.textContent==='战术','top down');
 click('bfNext');frame(0);drawn();hit('Escape');
 check(f.phase==='end'&&finalGame===JSON.stringify(g),'unchanged');
 click('bfGo');frame(81);drawn();check(f.game.receiver===1&&f.game.total===0,'alternate start');
 hit('KeyU');frame(16);hit('KeyA');hit('KeyE');frame(2);drawn();
 check(f.game.seats[0].plan?.kind===2,'smash');
 click('bfPause');click('bfExit');await wait(128);
 check(!f.active&&!birdDesk.open&&solo()===before,'exit and save');
 window.nativeResult=stats;
})().catch(e=>window.nativeResult={error:String(e),stage:window.nativeStage,stack:e.stack});
void 0;
