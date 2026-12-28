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
const centers=[
 [[643,198],[291,425],[974,531],[643,443]],
 [[297,415],[439,372],[838,376],[1081,438]],
 [[147,406],[448,714],[808,415],[1118,179]],
 [[379,197],[785,403],[362,347],[688,260]],
 [[586,320],[588,687],[912,585],[138,302]],
 [[126,381],[497,314],[706,353],[1051,281]],
 [[689,602],[502,281],[258,330],[1034,271]],
 [[664,237],[273,458],[638,444],[1071,499]]
];
 const f=qa.watch,res={hidden:document.hidden};
 const gl=qa.renderer.getContext();
 window.nativeStage='opening';
 f.open();check($('watchDoor').open,'no dialog');
 document.querySelector('#nwModes button[data-mode="2"]').click();
 click('nwStart');check(f.active,'start');
 dispatchEvent(new KeyboardEvent('keydown',{bubbles:true,cancelable:true,code:'Space'}));
 check(!$('nwThen').hidden,'press to compare');
 dispatchEvent(new KeyboardEvent('keyup',{bubbles:true,cancelable:true,code:'Space'}));
 check($('nwThen').hidden,'release');
 click('nwZoom');click('nwZoom');click('nwPause');click('nwResume');
 const g=f.game,frame=$('nwFrame');
 for(let turn=0;turn<11;turn++){
   const site=g.route[g.stage],left=g.masks[g.stage]&~g.found;
   window.nativeStage='view '+site;
   if(left){
     const [x,y]=centers[site][Math.log2(left&-left)];
     const box=frame.getBoundingClientRect();
     const evt={pointerId:7,clientX:box.left+box.width*x/1280,clientY:box.top+box.height*y/800,bubbles:true,button:0};
     // Programmatic input cannot establish a browser pointer capture.
     frame.setPointerCapture=()=>{};
     for(const t of ['pointerdown','pointerup'])frame.dispatchEvent(new PointerEvent(t,evt));
   }else click('nwClean');
   check(g.reports.length===turn+1,'missed '+site+' '+turn);
   check(gl.getError()===0,'GL '+site);
   res['calls'+site]=qa.renderer.info.render.calls;
   res.drawn=qa.renderer.info.render.triangles;
   check(res.drawn>130000&&res['calls'+site]<45,'no interior '+site+' '+JSON.stringify(res));
   if(g.wait)for(let i=0;i<14&&!g.over;i++)f.frame(.1,false);
 }
 check(g.won&&g.pass===8,'not complete');
 res.points=g.points;res.pass=g.pass;res.draws=f.draws;res.files=JSON.parse(campusSave()).nightwatch.seen.length;
 check(res.draws===16&&res.files===9,'archive');
 click('nwResume');check(f.game.stage===0,'again');
 click('nwPause');click('nwQuit');res.home=!f.active;
 check(res.home,'return');window.nativeResult=res;
})().catch(e=>window.nativeResult={stage:window.nativeStage,error:String(e),stack:e.stack});
void 0;
