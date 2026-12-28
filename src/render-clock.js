// Deadlines advance on the display clock, not from the end of a slow draw.
// Simulation keeps its own fixed 60 Hz accumulator in play.js.
export function renderClock(state,dialogs,canvas,active,draw,party,roaming){
  const chat=document.getElementById('mentorChat'),episode=document.getElementById('episode');
  const meeting=document.getElementById('classSession'),room=document.getElementById('roomChat');
  const range=document.getElementById('rangeSession'),duel=document.getElementById('duelSession'),kite=document.getElementById('kiteSession');
  const airKite=document.getElementById('kite3dHud'),lantern=document.getElementById('lanternHud');
  const shuttle=document.getElementById('birdHud'),football=document.getElementById('fcHud');
  let pending=null,deadline=0,previousRate=-1,last=0,activity=0;
  let yaw,pitch,zoom;
  // WKWebView can be entirely occluded during the standalone pixel test.
  // Only the isolated test app has a driver for offscreen image comparisons.
  const hidden=()=>document.hidden&&!(window.smokeTest&&window.offscreenFrames);
  const schedule=()=>{
    if(pending===null&&!hidden())pending=requestAnimationFrame(frame);
  };
  function redraw(){
    deadline=0;
    schedule();
  }
  function reset(){
    last=0;activity=0;previousRate=-1;
    redraw();
  }
  function frame(now){
    pending=null;
    if(hidden())return;
    const paused=dialogs.some(d=>d.open);
    const portrait=meeting?.open||chat.open||(episode.open&&episode.dataset.office==='true');
    if(!activity||yaw!==state.yaw||pitch!==state.pitch||zoom!==state.zoom||active())activity=now;
    yaw=state.yaw;pitch=state.pitch;zoom=state.zoom;
    const idle=state.idleSaver&&!paused&&(party?.waiting||now-activity>=4000);
    const conserve=state.walkSaver&&state.frameLimit!==30&&roaming?.();
    const rate=meeting?.open||duel?.open&&duel.dataset.view==='setup'?24:idle?15:conserve?30:state.frameLimit;
    if(previousRate!==rate||now<last)deadline=0;
    previousRate=rate;
    if(deadline&&now+.75<deadline){schedule();return}
    const interval=rate?1000/rate:0;
    deadline=interval?(deadline&&now-deadline<interval?deadline:now)+interval:0;
    const step=last?Math.min(.1,Math.max(0,(now-last)/1000)):0;
    const fresh=!last;
    last=now;
    draw(now,step,idle,fresh,paused,conserve);
    // The composed canvas remains visible. Static dialogs need no polling.
    if(airKite?.dataset.still==='true')return;
    if(party?.still||lantern?.dataset.still==='true'||shuttle?.dataset.still==='true'||football?.dataset.still==='true'){
      // Replay can resume in the same dialog view, without a DOM change.
      last=deadline=0;previousRate=-1;return;
    }
    if(!paused||portrait||room?.open||range?.open&&range.dataset.view==='play'||kite?.open&&kite.dataset.view==='flying'||
        duel?.open&&(['setup','play'].includes(duel.dataset.view)||duel.dataset.view==='film'&&duel.dataset.moving==='true'))schedule();
  }
  const observer=new MutationObserver(reset);
  for(const d of dialogs)observer.observe(d,{attributes:true,attributeFilter:['open','data-office','data-view','data-angle','data-moving']});
  // The party controller is created later. Observe its transitions separately:
  // an open party dialog may contain a live game. Reset time on resume so a
  // paused shot, jump or race does not inherit the time spent reading rules.
  if(party)observer.observe(party.dialog,{attributes:true,attributeFilter:['open','data-view']});
  document.addEventListener('visibilitychange',()=>{
    if(hidden()){
      if(pending!==null)cancelAnimationFrame(pending);
      pending=null;
    }else reset();
  });
  addEventListener('pageshow',reset);
  addEventListener('resize',redraw);
  canvas.addEventListener('webglcontextrestored',reset);
  for(const event of ['pointerdown','keydown','wheel'])addEventListener(event,()=>{activity=0},{passive:true});
  return {start:()=>frame(performance.now()),redraw};
}
