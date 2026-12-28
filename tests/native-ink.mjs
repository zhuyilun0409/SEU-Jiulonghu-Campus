// Isolated WebKit app. No user profile and no external pages.
window.offscreenFrames=true;
(async()=>{
 const $=id=>document.getElementById(id),click=id=>$(id).click();
 const wait=ms=>new Promise(r=>setTimeout(r,ms)),check=(ok,k)=>{if(!ok)throw Error(k)};
 const act=id=>document.querySelector('[data-ink="'+id+'"]').click();
 window.nativeStage='ink boot';
 for(let i=0;(!window.qa||$('boot'))&&i<1300;i++)await wait(55);
 const {sketch:f,renderer:r}=qa;
 const stats={hidden:document.hidden,loaded:!!window.testRestore};
 r.info.reset();r.setRenderTarget(null);r.render(qa.scene,qa.camera);
 stats.drawn=r.info.render.triangles;
 f.open();check(f.phase==='menu','menu');
 const get=()=>JSON.parse(campusSave()).sketch;
 if(stats.loaded){
   check(get().lines.length===2&&get().correct===6,'saved paper');
   act('studio');check(f.paper.lines.length===2,'reopened');
   act('home');
 }
 window.nativeStage='solo';
 act('day');
 for(let i=0;i<6;i++){
   const {answer,choices}=f.game;
   act('guess'+choices.indexOf(answer));
   check(f.phase==='show','reveal');act('next');
 }
 check(f.phase==='result'&&get().correct===6&&get().learned.length===6,'result');
 stats.best=get().best;act('home');act('album');check(!ikPaper.hidden,'album');
 window.nativeStage='studio';
 act('home');act('studio');
 if(!stats.loaded){
   // Synthetic events do not own a browser pointer, only skip the capture.
   ikPaper.setPointerCapture=()=>{};
   const b=ikPaper.getBoundingClientRect();
   const evt=(type,x,y)=>ikPaper.dispatchEvent(new PointerEvent('pointer'+type,{pointerId:7,button:0,bubbles:true,clientX:b.x+x*b.width,clientY:b.y+y*b.height}));
   for(let i=0;i<2;i++){
     act('color'+(i+1));
     evt('down',.1,.4);
     for(let j=1;j<=60;j++)evt('move',.1+j/75,.5+.19*Math.sin(j*.18+i*2));
     evt('up',.9,.4);
   }
   act('undo');check(get().lines.length===1,'undo');act('redo');
 }
 stats.points=f.paper.points;
 check(stats.points>100&&get().lines.length===2,'strokes');
 const frame=r.info.render.frame;
 await wait(470);stats.extra=r.info.render.frame-frame;
 act('print');click('inkClose');await wait(300);
 check(!inkDesk.open&&!qa.keys.size,'exit');
 window.nativeResult=stats;
})().catch(e=>window.nativeResult={error:String(e),stage:window.nativeStage,stack:e.stack});
void 0;
