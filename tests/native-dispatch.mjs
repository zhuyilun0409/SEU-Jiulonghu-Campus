// The desk is an SVG activity. Render the campus once and then verify that
// planning doesn't re-render it while the player inspects the trip.
window.offscreenFrames=true;
(async()=>{
 const $=id=>document.getElementById(id),click=id=>$(id).click();
 const wait=ms=>new Promise(r=>setTimeout(r,ms)),check=(ok,k)=>{if(!ok)throw Error(k)};
 const tap=code=>{for(const t of ['keydown','keyup'])dispatchEvent(new KeyboardEvent(t,{code,cancelable:true,bubbles:true}))};
 window.nativeStage='depot-boot';
 for(let i=0;(!window.qa||$('boot'))&&i<1300;i++)await wait(55);
 const {depot:f,renderer:r}=qa;
 const stats={hidden:document.hidden};
 r.info.reset();r.setRenderTarget(null);r.render(qa.scene,qa.camera);
 stats.drawn=r.info.render.triangles;
 const frame=r.info.render.frame;
 window.nativeStage='first board';
 tap('KeyM');click('transit');click('dbFromMap');
 check(f.active&&dbDesk.open&&!atlas.open,'desk');
 click('dbGo');tap('Digit1');tap('Digit2');tap('Digit3');
 const g=f.game,trip=g.buses[0].trip;
 stats.groups=trip.tasks.length/2;
 check(trip.peak===6&&trip.people===9,'route');
 tap('Space');check(f.game.stage==='ride','depart');
 stats.load=document.querySelector('#dbCards .dbLine span').textContent;
 check(stats.load.includes('5/6'),'initial van load '+stats.load);
 tap('Space');check(g.turn===1&&g.people===9,'arrival');
 tap('Digit2');tap('KeyP');click('dbExit');
 const save=JSON.parse(campusSave()).dispatch.saved[0];
 check(save.log.length===1&&save.picks[0][0]===1,'save');
 f.open();click('dbGo');
 check(f.game.people===9&&f.game.buses[0].picks[0]===1,'resume');
 tap('Backspace');
 for(let j=1;j<5;j++){tap('Digit1');tap('Space');tap('Space')}
 check(f.phase==='end'&&f.game.over,'solved');
 stats.completed=qa.state.dispatch.completed;
 check(stats.completed===1&&qa.state.dispatch.saved[0]===null,'receipt');
 click('dbExit');f.open(true);click('dbGo');tap('Digit1');tap('KeyT');
 check(f.game.buses[1].picks.includes(4),'second player');
 stats.stations=document.querySelectorAll('#dbBoard .dbPlace').length;
 check(stats.stations===10&&dbDesk.scrollWidth<=dbDesk.clientWidth+2,'chart');
 stats.extra=r.info.render.frame-frame;
 check(!r.getContext().getError()&&!stats.extra,'draws '+stats.extra);
 tap('KeyP');click('dbExit');
 window.nativeResult=stats;
})().catch(e=>window.nativeResult={error:String(e),stage:window.nativeStage,stack:e.stack});
void 0;
