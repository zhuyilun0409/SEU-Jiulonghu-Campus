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
 const solo=()=>JSON.stringify([qa.state.duel,qa.state.partyRecords,qa.state.lastDuel]);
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
 open('party:basket');
 pick('[data-basket-venue=gym]');click('cupGo');
 const court=qa.party,tick=t=>court.frame(performance.now(),t);
 const g=court.game;
 check(g?.localPair&&g.court==='gym','paired gym');
 g.left=.005;tick(.04);tick(.02);drawn();
 key('KeyD');key('ArrowLeft');tick(.051);
 check(g.inputs[0].x===1&&g.inputs[1].x===-1,'simultaneous dribble');
 key('KeyD',false);key('ArrowLeft',false);tick(.2);
 function shot(code,who){
   key(code);tick(.06);check(!cupRelease.hidden,'meter '+code);
   tick(.57);key(code,false);tick(.08);drawn();
   check(court.game.charts[who][0].grade==='green','release '+code);
 }
 g.random=()=>.05;shot('KeyE',0);
 for(let i=0;i<10&&g.ball.mode!=='held';i++)tick(.42);
 check(g.ball.owner===1,'ball exchange');tick(.4);
 hit('KeyP');check(party.dataset.view==='break','pause');
 hit('KeyP');shot('KeyK',1);
 g.left=.005;for(let i=0;i<12&&g.phase!=='end';i++)tick(.4);
 stats.points=g.players.map(p=>p.points);
 check(stats.points.every(x=>x>0)&&shotReport.querySelectorAll('canvas').length===2,'charts');
 click('cupGo');check(court.game.first===1,'rematch');click('cupPause');click('cupBack');
 await until(()=>!party.open);await wait(170);
 open('party:duel');await until(()=>!sdStart.disabled,23000);
 click('sdStart');
 const duel=qa.duel,fight=duel.game;
 check(fight.localPair,'local duel');
 for(let i=0;i<15&&fight.stage!=='live';i++)duel.frame(.31);
 hit('KeyA');hit('KeyL');duel.frame(.05);drawn();
 check(fight.fighters.every(f=>f.cd[4]>0),'two dodges');
 hit('KeyP');check(duelSession.dataset.view==='pause','pause');
 click('duelResume');duel.frame(.7);
 hit('KeyQ');hit('KeyO');duel.frame(.14);drawn();
 stats.moves=fight.fighters.map(f=>f.cd[1]+f.cd[3]);
 check(stats.moves.every(x=>x>0),'cast');
 click('duelPause');pick('#duelPaused [data-duel-close]');await wait(128);
 check(!duelSession.open&&solo()===before,'return & single player save');
 window.nativeResult=stats;
})().catch(e=>window.nativeResult={error:String(e),stage:window.nativeStage,stack:e.stack});
void 0;
