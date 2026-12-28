// The local app can run offscreen with the display link suspended.
// Drive the same navigation, keyboard, export and scoring paths as a player.
window.offscreenFrames=true;
(async()=>{
 const wait=n=>new Promise(r=>setTimeout(r,n)),check=(ok,n)=>{if(!ok)throw Error(n)};
 const $=id=>document.getElementById(id),click=id=>$(id).click();
 const key=code=>rqLens.dispatchEvent(new KeyboardEvent('keydown',{code,bubbles:true,cancelable:true}));
 window.nativeStage='boot';
 for(let i=0;(!window.qa||$('boot'))&&i<1400;i++)await wait(55);
 const c=qa.compassGame,r=qa.renderer,gl=r.getContext(),stats={hidden:document.hidden,centres:[],drawn:0};
 const original=qa.state.pos.slice(),actors=[qa.actor.root,qa.peer.root],before=actors.map(o=>o.visible);
 click('pause');click('photoQuest');click('photoOrient');rqNum.value='102776';click('rqJoin');
 for(let i=0;i<5;i++){
   window.nativeStage='station '+(i+1);
   check(c.active&&c.game.turns.length===i,'arrival');
   const {start,goal}=c.station;
   c.frame();check(!gl.getError()&&r.info.render.triangles>1000,'draw');
   stats.drawn+=r.info.render.triangles;stats.centres.push(start.name);
   const move=(n,a,b)=>{for(let j=0;j<Math.abs(n);j++)key(n<0?a:b)};
   // From the printed sheet's centre in 36 m keyboard steps.
   const x=Math.round((start.x-140)/36),z=Math.round((start.z-90)/36);
   move(x,'KeyJ','KeyL');move(z,'KeyI','KeyK');
   const actual=Math.atan2(goal.x-start.x,start.z-goal.z)*180/Math.PI;
   move(Math.round((((actual-c.bearing+540)%360)-180)/5),'ArrowLeft','ArrowRight');
   c.frame();click('rqLock');c.frame();
   check(c.game.turns[i]?.total>=995,'station '+i+' '+JSON.stringify(c.game.turns[i]));
   click('rqHint');c.frame();
   check(Math.abs(((c.bearing-actual+540)%360)-180)<.01,'direction');
   click('rqLock');
 }
 check(!c.active&&$('rqPrint')&&qa.state.orient.last.picks.length===5,'results');
 stats.score=c.game.total;
 click('rqPrint');await wait(100);
 document.querySelector('[data-check="1"]').click();c.frame();
 check(c.active&&c.station.start.name==='北门','review');
 click('rqLock');click('rqClose');click('photoClose');
 await wait(110);
 check(!routeQuest.open&&!qa.photo.active,'return');
 check(actors.every((o,i)=>o.visible===before[i]),'visibility');
 check(Math.hypot(...qa.state.pos.map((x,i)=>x-original[i]))<.03,'position');
 window.nativeResult=stats;
})().catch(e=>window.nativeResult={error:String(e),stage:window.nativeStage,stack:e.stack});
void 0;
