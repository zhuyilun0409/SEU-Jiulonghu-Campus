// Isolated WKWebView release check. No timestamps or frame rates are
// inferred from the WebView while macOS suspends its display clock.
window.offscreenFrames=true;
(async()=>{
 const $=id=>document.getElementById(id);
 const wait=async (f,ms=10500)=>{
   const start=performance.now();
   while(!f()){
     if(performance.now()-start>ms)throw Error(String(f));
     await new Promise(done=>setTimeout(done,22));
   }
 };
 function key(code){
   for(const type of ['keydown','keyup'])dispatchEvent(new KeyboardEvent(type,{bubbles:true,code,cancelable:true}));
 }
 const check=(ok,title)=>{if(!ok)throw Error(title)};
 const click=id=>{const b=$(id);check(b&&!b.disabled,id+' disabled');b.click()};
 const view=()=>$('duelSession').dataset.view;
 window.nativeStage='boot';
 await wait(()=>window.qa&&!$('boot'),66000);
 const result={hidden:document.hidden};
 window.nativeStage='draft';
 click('quickDuel');await wait(()=>!$('trialMenu').disabled,19000);
 document.querySelector('[data-duel-category=campus]').click();
 click('trialMenu');
 const number=$('trNumber');number.value='000003';number.dispatchEvent(new Event('input'));click('trUse');
 check(view()==='trial'&&$('trCards').children.length===3,'draft cards');
 document.querySelector('[data-tr-card=echo]').click();click('trBegin');
 check(view()==='play'&&qa.duel.game.trial,'new leg');
 click('duelPause');check($('trPaused').textContent.includes('回声'),'pause');
 click('duelResume');
 window.nativeStage='leg';
 const g=qa.duel.game;
 // The host pauses on window changes. A pause must freeze this leg, not
 // get mistaken for the results screen while other clients are starting.
 let step=0,pausedAt=-1;
 const away=e=>{
   if(view()==='play'&&(e.target===window||document.hidden))pausedAt=g.clock;
 };
 window.addEventListener('blur',away,true);
 document.addEventListener('visibilitychange',away,true);
 result.pauses=0;
 window.dispatchEvent(new Event('blur'));
 check(view()==='pause','pause on blur');
 qa.duel.frame(.12);
 while((view()==='play'||view()==='pause')&&++step<2050){
   if(view()==='pause'){
     check(qa.duel.game===g&&g.clock===pausedAt,'unexpected pause or clock change');
     click('duelResume');check(view()==='play','resume after blur');
     pausedAt=-1;result.pauses++;
   }
   const [a,b]=g.fighters;
   if(g.stage==='live'&&!a.action&&!a.step&&!a.lock&&!a.recovery&&!g.freeze){
     if(!a.cd[1]&&!b.resist&&!b.lock)key('Digit1');
     else if(!a.cd[2])key('Digit2');
     else if(!a.cd[3])key('Digit3');
     else if(!a.cd[0]&&a.palms)key('KeyJ');
   }
   if(document.hidden){
     qa.duel.frame(.11666667);
     if(!(step%28))await new Promise(r=>setTimeout(r,2));
   }else await new Promise(r=>setTimeout(r,35));
 }
 window.removeEventListener('blur',away,true);
 document.removeEventListener('visibilitychange',away,true);
 check(result.pauses>0,'missing focus test');
 const r=JSON.parse(campusSave()).trials.pending;
 check(view()==='trial'&&r?.history.length===1,'settle '+[view(),g.stage,step,g.clock,r?.history.length]);
 check(r.history[0].won&&r.history[0].triggers,'award');
 check(qa.renderer.getContext().getError()===0,'WebGL');
 result.report=r.history[0];result.actions=step;
 window.nativeStage='review';click('trWatch');check(view()==='film','film');
 qa.duel.review.run(false);
 const track=$('dfBar');
 track.value=String(Math.round(+track.max*.67));track.dispatchEvent(new Event('input'));
 for(let i=0;i<3;i++){
   qa.duel.frame(0);check(qa.duel.game.clock===+track.value,'seek');
   check(qa.renderer.getContext().getError()===0,'review WebGL');click('dfLens');
 }
 result.review=+track.value;
 click('dfExit');check(view()==='trial','back to draft');
 check(JSON.stringify(r)===JSON.stringify(JSON.parse(campusSave()).trials.pending),'no record changes');
 click('trSetup');check(view()==='setup','return');
 click('duelStart');check(!qa.duel.game.trial&&view()==='play','classic duel');
 click('duelPause');document.querySelector('#duelPaused [data-duel-close]').click();
 await wait(()=>!qa.duel.active);
 result.drawn=qa.renderer.info.render.triangles;
 window.nativeResult=result;
})().catch(e=>window.nativeResult={stage:window.nativeStage,error:String(e),stack:e.stack});
void 0;
