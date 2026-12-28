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
 window.nativeStage='boot';
 await wait(()=>window.qa&&!$('boot'),66000);
 const f=qa.putting,res={hidden:document.hidden};
 window.nativeStage='putter';
 f.open();
 check($('puttDoor').open,'putt setup');
 document.querySelector('[data-pg-type="2"]').click();
 document.querySelector('[data-pg-course="4"]').click();
 click('pgEnter');check(f.active,'active');key('KeyA');key('KeyD');key('KeyV');key('KeyV');key('Space');
 check(f.game.seats[0].shots===1,'unhandled swing');
 click('pgPause');check($('puttDoor').open,'pause');click('pgContinue');
 if(document.hidden){
   for(let i=0;i<65&&!f.game.over;i++)f.frame(.1,false);
   check(f.game.over,'unsettled '+JSON.stringify([f.game.age,f.game.seats[0].phase,f.aim]));
 }else await wait(()=>f.game.over,16000);
 check(f.game.seats[0].result.made,'cup');
 res.ace=JSON.parse(campusSave()).putting.aces;
 check(res.ace===1&&$('puttDoor').open,'did not record');
 click('pgOther');
 for(const n of [5,6,7,8,9,10,11,12]){
   window.nativeStage='hole '+n;
   document.querySelector('[data-pg-type="2"]').click();
   document.querySelector('[data-pg-course="'+n+'"]').click();
   click('pgEnter');f.frame(.033,false);
   check(qa.renderer.getContext().getError()===0,'GL');
   res['calls'+n]=qa.renderer.info.render.calls;
   res.drawn=qa.renderer.info.render.triangles;
   check(res.drawn>20000&&res['calls'+n]<30,'draw '+n);
   click('pgPause');click('pgHome');f.open();
 }
 click('pgClose');
 res.home=!f.active;
 window.nativeResult=res;
})().catch(e=>window.nativeResult={stage:window.nativeStage,error:String(e),stack:e.stack});
void 0;
