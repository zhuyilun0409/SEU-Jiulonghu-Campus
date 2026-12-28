// Diagnostic clone only. Drive the same fixed simulation in larger batches
// to reach the results quickly, then resume normal display-clock playback.
(async()=>{
  const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  const until=async read=>{for(let i=0;i<270;i++){if(read())return;await wait(40)}throw Error('timeout '+window.nativeStage)};
  const click=s=>document.querySelector(s).click();
  const $=id=>document.getElementById(id);
  const report={};
  window.nativeStage='boot';
  await until(()=>window.qa&&!$('boot'));
  const {state,party,actor,renderer:r}=qa;
  state.frameLimit=30;
  let draws=0;
  const submit=r.render;
  r.render=function(){draws++;return submit.apply(this,arguments)};
  click('#pause');click('#partyMenu');click('[data-mode="rush"]');
  click('[data-course="late"]');click('#cupGo');
  window.nativeStage='run';
  const loop=party.frame;
  party.frame=()=>{};
  let ticks=0;
  for(;ticks<71&&party.game.phase!=='end';ticks++){
    if(ticks%5===2)for(const code of ['Space','Space'])for(const type of ['keydown','keyup']){
      dispatchEvent(new KeyboardEvent(type,{code,cancelable:true,bubbles:true}));
    }
    loop(performance.now(),2.5);
    if(ticks%6===1)await wait(20);
  }
  party.frame=loop;
  if(party.game.phase!=='end')throw Error('unfinished');
  const score=JSON.stringify([party.game.players[0],state.partyRecords,actor.gender]);
  report.duration=party.game.players[0].finish;
  window.nativeStage='review';
  click('#rrOpen');await until(()=>+$('rrRange').value>=221);
  const seek=el=>{el.value=833;el.dispatchEvent(new Event('input',{bubbles:true}))};
  seek($('rrRange'));await until(()=>$('rrPlay').dataset.mode==='hold');
  window.nativeStage='step';
  const timeline=$('rrRange');
  timeline.focus();
  report.steps=[];
  for(const [code,shiftKey,repeat,target] of [
    ['ArrowRight',true,false,834],['ArrowRight',true,true,835],
    ['ArrowLeft',true,false,834],['ArrowLeft',true,true,833],
    ['ArrowRight',false,false,1133],['ArrowLeft',false,false,833]
  ]){
    const before=draws,init={code,shiftKey,repeat,bubbles:true,cancelable:true};
    if(timeline.dispatchEvent(new KeyboardEvent('keydown',init)))throw Error('Unhandled '+code);
    timeline.dispatchEvent(new KeyboardEvent('keyup',{...init,repeat:false}));
    await until(()=>+timeline.value===target&&draws>before);
    if($('rrPlay').dataset.mode!=='hold')throw Error('Seek resumed a paused replay');
    report.steps.push(+timeline.value);
  }
  click('#rrView');await wait(160);click('#rrView');await wait(220);
  const previous=draws;await wait(1100);
  report.idleDraws=draws-previous;
  if(report.idleDraws)throw Error('extra draw while paused');
  report.camera=$('rrView').innerText;
  window.nativeStage='shot';
  click('#rrSnap');
  await until(()=>!$('rrPhoto').hidden&&$('rrImage').naturalWidth>300);
  report.jpeg=[$('rrImage').naturalWidth,$('rrImage').naturalHeight,$('rrImage').src.length];
  if(report.jpeg[2]<20000)throw Error('no image');
  click('#rrSave');await wait(360);click('#rrReturn');click('#rrSpeed');
  let first;
  party.frame=(now,dt)=>{if(first==null)first=dt;return loop(now,dt)};
  click('#rrPlay');await until(()=>+$('rrRange').value>890);
  report.first=first;
  click('#rrClose');await wait(125);
  if(JSON.stringify([party.game.players[0],state.partyRecords,actor.gender])!==score)throw Error('mutated scores');
  click('#rushRetry');await until(()=>party.game.phase==='ready');
  click('#cupPause');click('#cupBack');await until(()=>!party.active);
  await wait(200);
  const gl=r.getContext().getError();
  if(gl||first>.02)throw Error('bad resume');
  window.nativeResult={...report,drawn:draws,gl};
})().catch(e=>{window.nativeResult={stage:window.nativeStage,error:e.message,stack:e.stack||''}});
void 0;
