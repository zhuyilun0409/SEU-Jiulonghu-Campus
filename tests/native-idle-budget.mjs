// Compare the same scene with the saver active, while steering, and
// during timed matches. Runs only in a separately signed diagnostic clone.
(async()=>{
  const wait=t=>new Promise(r=>setTimeout(r,t)),events=[];
  const key=(code,down)=>dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true,cancelable:true}));
  const click=id=>document.getElementById(id).click();
  window.nativeStage='boot';
  while(!window.qa||document.getElementById('boot'))await wait(75);
  const {state,scene,renderer:r}=qa;
  const draw=r.render;
  let depth=0,stamps=[];
  r.render=function(...args){
    if(!depth&&args[0]===scene)stamps.push(performance.now());
    depth++;
    try{return draw.apply(this,args)}finally{depth--}
  };
  Object.assign(state,{cycle:false,hour:15.6,idleSaver:true,frameLimit:30});
  async function sample(stage,target,warm=4600,ms=1730,act){
    window.nativeStage=stage;
    await wait(warm);
    stamps=[];
    const t=performance.now();act?.();await wait(ms);
    const fps=Math.round((stamps.length-1)*1e5/(stamps.at(-1)-stamps[0]))/100;
    const row={stage,fps,n:stamps.length,wake:Math.round(stamps[0]-t)};
    events.push(row);
    if(!(Math.abs(fps-target)<1.8)||r.getContext().isContextLost()||r.getContext().getError()||act&&row.wake>95){
      throw Error(JSON.stringify(events));
    }
  }
  function disc(kind){
    click('pause');click('lawnMenu');
    document.querySelector('[data-relay="'+kind+'"]').click();click('lfStart');
  }
  disc('practice');
  await sample('hold',15);
  await sample('steer',30,2,940,()=>key('KeyD',true));key('KeyD',false);
  await sample('aim',15);
  await sample('charge',30,5,1300,()=>key('Space',true));key('Space',false);
  if(qa.lawn.game.phase==='ready')throw Error('throw failed');
  click('lfPause');click('lfHome');await wait(350);
  disc('challenge');await sample('team-clock',30);
  click('lfPause');click('lfHome');await wait(350);
  click('pause');click('kiteMenu');click('kiteFree');
  await sample('free',15);
  await sample('line',30,5,4850,()=>key('Space',true));key('Space',false);
  state.idleSaver=false;await sample('full',30);
  state.idleSaver=true;click('kite3dExit');await wait(380);
  click('pause');click('kiteMenu');click('kiteLaunch3D');
  await sample('rings',30);
  click('kite3dExit');click('save');await wait(175);
  window.nativeResult={events,drawn:events.reduce((s,e)=>s+e.n,0)};
})().catch(e=>{window.nativeResult={stage:window.nativeStage,error:e.message,stack:e.stack||'',hidden:document.hidden}});
void 0;
