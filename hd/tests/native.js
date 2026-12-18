// Run only for --smoke or --bench. User saves are isolated by the native wrapper.
(async()=>{
 window.nativeStage='boot';
 const raf=()=>new Promise(resolve=>{
  const before=renderer.info.render.frame;
  requestAnimationFrame(function check(t){
    if(renderer.info.render.frame!==before)resolve(t);else requestAnimationFrame(check);
  });
 });
 const pause=ms=>new Promise(f=>setTimeout(f,ms));
 while(!window.qa){
  if(document.querySelector('#boot')?.textContent.includes('加载失败'))throw Error(document.querySelector('#boot').textContent);
  await pause(350);
 }
 window.nativeStage='engine';
 const {hd,renderer,state,foot}=qa;
 if(window.fullBench){
  const sel=document.getElementById('quality');sel.value='2';sel.dispatchEvent(new Event('change'));
  // A test window can land on a screen with a different backing scale.
  // Set a 16:9 drawing buffer, then check it throughout every pass.
  const exact=()=>{
    renderer.setPixelRatio(1920/innerWidth);
    renderer.setSize(innerWidth,innerWidth*9/16,false);
    qa.camera.aspect=16/9;qa.camera.updateProjectionMatrix();
  };
  window.addEventListener('resize',exact);exact();await raf();await raf();
 }
 const ctx=renderer.getContext();
 if(!hd)throw Error('Wrong edition');
 const ext=ctx.getExtension('WEBGL_debug_renderer_info');
 const report={restored:!!window.offlineSave,gpu:ext&&ctx.getParameter(ext.UNMASKED_RENDERER_WEBGL),browser:navigator.userAgent,
  viewport:[innerWidth,innerHeight],pixels:[ctx.drawingBufferWidth,ctx.drawingBufferHeight],quality:state.quality,samples:[]};
 const visibility=[];
 document.addEventListener('visibilitychange',()=>visibility.push([document.visibilityState,performance.now()]));
 report.visibility=visibility;
 const run=async([title,x,z,yaw,pitch,hour])=>{
  if(!qa.teleport([title,x,z,yaw]))throw Error('Unreachable '+title);
  Object.assign(state,{weather:0,cycle:false,pitch,hour,zoom:5.44});
  window.nativeStage=title;
  const start=performance.now();
  await raf();await raf();
  while(!hd.ready||performance.now()-start<1100)await raf();
  const settled=performance.now()-start,load=hd.stats();
  if(load.errors.length)throw Error(load.errors.join(','));
  window.nativeStage='timing '+title;
  const warmup=performance.now();
  if(window.fullBench)while(performance.now()-warmup<2300){
   state.yaw=yaw+.411*Math.sin((performance.now()-warmup)*.005);
   await raf();
  }
  let stamp=await raf(),begin=stamp,intervals=[],hidden=0,head=visibility.length;
  const duration=window.fullBench?10000:850;
  while(stamp-begin<duration){
   const t0=(stamp-begin)/duration;
   const range=({'桃园宿舍':.97,'桃园北食堂':.93,'李文正图书馆':.69,'九龙湖':.95})[title];
   state.yaw=yaw+range*Math.sin(2*Math.PI*t0)*(.69+.31*Math.cos(4*Math.PI*t0));
   state.pitch=pitch+.075*(1-Math.cos(4*Math.PI*t0));
   const t=await raf();if(document.hidden)hidden++;intervals.push(t-stamp);stamp=t;
   if(window.fullBench&&(ctx.drawingBufferWidth!==1920||ctx.drawingBufferHeight!==1080))throw Error('Actual pixels '+ctx.drawingBufferWidth+'x'+ctx.drawingBufferHeight);
  }
  const times=intervals.slice();intervals.sort((a,b)=>a-b);
  report.samples.push({title,ms:Math.round(settled),mode:load.mode,io:load.io,mb:load.mb,resident:load.state,gl:ctx.getError(),fps:Math.round(intervals.length*1e5/(stamp-begin))/100,
   times,hidden,changes:visibility.length-head,pixels:[ctx.drawingBufferWidth,ctx.drawingBufferHeight],elapsed:stamp-begin,frames:intervals.length,p99:intervals[Math.floor(.99*intervals.length)],p95:intervals[Math.floor(.95*intervals.length)],worst:intervals.at(-1),over50:intervals.filter(v=>v>50).length});
 };
 const sites=[['桃园宿舍',765.5,-113,.063,.194,15.26],['桃园北食堂',...qa.places.find(p=>p[0]==='桃园北食堂').slice(1),.117,15.33],['李文正图书馆',6,113,.059,.168,15.15],['九龙湖',-193,-55,2.46,.03,16.85]];
 for(const site of window.fullBench?sites:sites.slice(2,3))await run(site);
 report.drawn=renderer.info.render.triangles;
 document.getElementById('shoot').click();document.getElementById('save').click();
 report.pos=foot.toArray();window.nativeResult=report;
})().catch(e=>{window.nativeResult={error:e.message,stack:e.stack||''}});
void 0;
