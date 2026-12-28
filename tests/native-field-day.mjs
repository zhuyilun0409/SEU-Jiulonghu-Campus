// Drive all four games through their real settlement paths. Match clocks
// run ahead when the app is hidden. No direct calls to the award function.
window.offscreenFrames=true;
(async()=>{
 const wait=n=>new Promise(r=>setTimeout(r,n)),check=(ok,n)=>{if(!ok)throw Error(n)};
 const $=id=>document.getElementById(id),click=id=>$(id).click(),pick=sel=>document.querySelector(sel).click();
 const hit=code=>{for(const k of ['keydown','keyup'])dispatchEvent(new KeyboardEvent(k,{code,bubbles:true,cancelable:true}))};
 async function until(ok,limit=16000){
   const start=performance.now();
   while(!ok()){check(performance.now()-start<limit,'timeout '+String(ok));await wait(45)}
 }
 const stage=s=>window.nativeStage=s;
 stage('boot');await until(()=>window.qa&&!$('boot'),67000);
 const stats={hidden:document.hidden,drawn:0},r=qa.renderer,gl=r.getContext();
 const paint=()=>{const n=r.info.render.triangles;check(n>500&&!gl.getError(),'draw '+n);stats.drawn+=n};
 const shot=async n=>{if(window.captureField)await window.captureField(n)};
 const d=$('dayMeet'),b=qa.state.fieldDay,menu=async()=>{
   await until(()=>d.open&&qa.meet.armed===-1);
   check(d.scrollWidth<=d.clientWidth+1,'horizontal clipping');
   check($('dmTitle').getBoundingClientRect().bottom<document.querySelector('.dmSeats').getBoundingClientRect().top,'overlap');
 };
 const solo=()=>JSON.stringify([qa.state.duel,qa.state.partyRecords,qa.state.football,qa.state.shuttle,qa.state.lastDuel]),before=solo();
 function gallery(){
   click('pause');click('openGallery');check(activityBook.open,'gallery');click('gbMeet');
 }
 function launch(i){
   click('dayAdvance');
   check(!d.open&&qa.meet.armed===i,'start '+i+' '+$('dmNote')?.textContent);
 }
 if(!window.resumeField){
   stage('draw');gallery();await menu();
   click('dmMix');check(d.querySelector('[data-event]'),'shuffle');
   click('dmClose');click('gbMeet');
   click('dmoutdoor');
   for(let i=0;i<2;i++){
     const e=$('dmPlayer'+i);e.value=['小宁','阿南'][i];e.dispatchEvent(new Event('input',{bubbles:true}));
   }
   await shot('draw');launch(0);
   const f=qa.football;
   f.frame(2,false);paint();click('fcPause');check($('fcChange').hidden,'locked menu');click('fcExit');await menu();
   check(!b.card.scores.length,'exit');click('dmClear');click('dayAdvance');check(!!b.card,'retain');
   stage('football');launch(0);
   const g=f.game;
   f.frame(2,false);paint();
   check(g.localPair&&!g.team,'football');
   g.extra=true;g.live=g.limit+45*60-1;f.frame(.1,false);
   check(g.over&&g.winner===-1&&$('fcGo').textContent==='查看总分','football draw');
   click('fcGo');await menu();check(b.card.scores.length===1,'leg 1');
   await shot('one');click('dmClose');
   check($('gbNextMeet').textContent.includes('1/4'),'resume label');click('gbClose');
   if($('panel').open)$('panel').close();
   check(JSON.parse(window.campusSave()).fieldDay.card.scores.length===1,'saved');
   if(window.stopField){window.nativeResult={...stats,split:true};return}
 }
 gallery();await menu();
 check(b.card?.players[0]==='小宁'&&b.card.scores.length===1&&b.card.venue==='outdoor','restore');
 const f=qa.shuttle;
 function bird(){
   launch(1);f.frame(90/60,false);paint();
   const g=f.game;check(g.localPair&&!g.relay&&g.target===5,'bird');
   for(let i=0;i<70&&!g.over;i++){
     if(g.stage==='serve')hit(g.serve?'KeyU':'KeyQ');
     f.frame(55/60,false);
   }
   check(g.over&&$('bfGo').textContent==='查看总分','shuttle score '+g.score);
   return g.winner;
 }
 stage('bird');const win=bird();
 const saved=JSON.stringify(b.card);
 click('bfView');f.frame(.1,false);paint();check(f.phase==='review','replay');
 click('bfCloseTape');check(f.phase==='end'&&saved===JSON.stringify(b.card),'replay score');
 click('bfGo');await menu();check(b.card.scores.length===2,'leg 2');await shot('two');
 stage('court');launch(2);
 const court=qa.party,tick=t=>court.frame(performance.now(),t),g=court.game;
 check(g.localPair&&g.court==='outdoor','court');g.left=.005;tick(.04);tick(.04);paint();g.left=.005;tick(.04);
 check(g.phase==='end'&&$('cupGo').textContent==='查看总分','basketball draw');
 click('cupGo');await menu();check(b.card.scores.length===3,'leg 3');await shot('three');
 stage('duel');launch(3);
 await until(()=>!$('sdStart').disabled,25000);click('sdStart');
 const duel=qa.duel,u=duel.game;
 check(u?.localPair,'duel');
 // Only the trailing team presses attack. Normal cooldowns and costs apply.
 for(let i=0;i<480&&u.stage!=='done';i++){
   if(u.stage==='live')hit((win?['KeyQ','KeyW','KeyE','KeyS']:['KeyU','KeyI','KeyO','KeyK'])[i%4]);
   duel.frame(.25);
 }
 paint();
 check(u.winner===1-win&&u.stage==='done'&&$('duelReplay').textContent==='查看总分','duel '+[u.winner,win,u.stage,u.wins]);
 click('duelReplay');await menu();
 check(b.card?.scores.length===4&&d.querySelectorAll('.dmTile').length===5,'tied at 4');await shot('extra');
 stage('tiebreak');bird();click('bfGo');await menu();
 check(!b.card&&b.history[0]?.scores.length===5&&d.dataset.view==='archive','tiebreak');
 stats.card=b.history[0];await shot('champions');
 check(before===solo(),'single player changes');
 if(!window.captureField)click('dmPrint');
 click('dayAdvance');await menu();check(d.dataset.view==='draw','rematch');
 pick('[data-event="2"]');launch(2);click('cupPause');click('cupBack');await menu();
 check(b.card.order[0]===2&&!b.card.scores.length,'redraw');
 click('dmClear');click('dmDiscard');await menu();check(!b.card&&b.history.length===1,'discard');
 pick('[data-recall="0"]');await menu();check(d.dataset.view==='archive','open history');await wait(150);
 window.nativeResult=stats;
})().catch(e=>window.nativeResult={error:String(e),stage:window.nativeStage,stack:e.stack});
void 0;
