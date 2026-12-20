// Deadlines advance on the display clock, not from the end of a slow draw.
// Simulation keeps its own fixed 60 Hz accumulator in play.js.
export function renderClock(state,dialogs,canvas,active,draw){
  const chat=document.getElementById('mentorChat'),episode=document.getElementById('episode');
  const meeting=document.getElementById('classSession'),room=document.getElementById('roomChat');
  const range=document.getElementById('rangeSession'),duel=document.getElementById('duelSession');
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
    const idle=state.idleSaver&&!paused&&now-activity>=4000;
    const rate=meeting?.open||duel?.open&&duel.dataset.view==='setup'?24:idle?15:state.frameLimit;
    if(previousRate!==rate||now<last)deadline=0;
    previousRate=rate;
    if(deadline&&now+.75<deadline){schedule();return}
    const interval=rate?1000/rate:0;
    deadline=interval?(deadline&&now-deadline<interval?deadline:now)+interval:0;
    const step=last?Math.min(.1,Math.max(0,(now-last)/1000)):0;
    const fresh=!last;
    last=now;
    draw(now,step,idle,fresh);
    // The composed canvas remains visible. Static dialogs need no polling.
    if(!paused||portrait||room?.open||range?.open&&range.dataset.view==='play'||
        duel?.open&&['setup','play'].includes(duel.dataset.view))schedule();
  }
  const observer=new MutationObserver(reset);
  for(const d of dialogs)observer.observe(d,{attributes:true,attributeFilter:['open','data-office','data-view','data-angle']});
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
