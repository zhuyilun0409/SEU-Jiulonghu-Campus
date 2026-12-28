// Runs only in an isolated WKWebView diagnostic clone.
// Count main-loop callbacks, including the ones that never submit a WebGL frame.
(async()=>{
  const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms)),rows=[];
  const until=async read=>{
    for(let i=0;i<200;i++){if(read())return;await wait(40)}
    throw Error('timeout '+window.nativeStage);
  };
  await until(()=>window.qa&&!document.getElementById('boot'));
  const {party:p,renderer:r,state}=qa;
  const get=s=>document.querySelector(s);
  const click=s=>get(s).click();
  state.frameLimit=30;state.idleSaver=true;
  let frames=[],draws=0;
  const advance=p.frame,submit=r.render;
  p.frame=function(t,dt){frames.push([performance.now(),dt]);return advance.apply(this,arguments)};
  r.render=function(){draws++;return submit.apply(this,arguments)};
  const sample=async(stage)=>{
    window.nativeStage=stage;
    await wait(290);frames=[];draws=0;
    const left=p.game?.left;
    await wait(1160);
    if(left!==p.game?.left)throw Error('countdown leak');
    rows.push({stage,callbacks:frames.length,draws});
  };
  const start=async selector=>{
    frames=[];draws=0;
    const t=performance.now();click(selector);await until(()=>draws>0);
    rows.push({stage:'resume',first:Math.round(frames[0][0]-t),step:Math.round(frames[0][1]*1000)});
    await until(()=>p.game.phase==='live'&&p.game.elapsed>.25);
  };
  click('#pause');click('#partyMenu');click('#cupSetup [data-mode=basket]');
  click('[data-basket-type=three]');
  await sample('select');
  await start('#cupGo');
  for(let i=0;i<3;i++){
    click('#cupPause');
    await sample('pause'+i);
    const g=p.game,time=g.left;
    await start('#cupGo');await until(()=>g.left<time-.12);
    if(p.game!==g)throw Error('wrong round');
  }
  p.game.left=.01;
  await until(()=>p.game.phase==='end');
  await sample('summary');
  await start('#cupGo');click('#cupPause');click('#cupBack');
  frames=[];draws=0;await until(()=>!p.active&&draws>0);
  window.nativeResult={rows,remaining:rows.reduce((a,b)=>a+(b.callbacks||0),0),drawn:draws};
})().catch(e=>{window.nativeResult={stage:window.nativeStage,error:e.message,stack:e.stack||''}});
void 0;
