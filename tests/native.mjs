// Run only for --textures or --bench. User saves are isolated by the native wrapper.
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
 const set=(k,n)=>{
   const sel=document.getElementById(k);sel.value=String(n);sel.dispatchEvent(new Event('change'));
 };
 const wait=async()=>{
   await raf();await raf();
   while(!hd.ready)await raf();
 };
 const standard=!!window.standardBench,balanced=!!window.balancedBench;
 const [width,height]=balanced?[1440,900]:[1920,1080];
 if(!hd||(!standard&&!window.materialPack))throw Error('Desktop texture pack unavailable');
 const original={scene:qa.scene,world:qa.world,actor:qa.actor};
 const savedQuality=state.quality,previous=+hd.enabled;
 set('textures',0);await wait();
 const startMB=hd.stats().mb;
 if(startMB)throw Error('Standard used external textures');
 if(!standard)set('textures',1);
 if(window.fullBench){
  // Benchmark only. Neither the menu default nor any existing save is changed.
  state.frameLimit=balanced?30:0;state.idleSaver=false;
  const sel=document.getElementById('quality');sel.value=balanced?'1':'2';sel.dispatchEvent(new Event('change'));
  // A test window can land on a screen with a different backing scale.
  // Set a reproducible drawing buffer, then check it throughout every pass.
  const exact=()=>{
    renderer.setPixelRatio(width/innerWidth);
    renderer.setSize(innerWidth,innerWidth*height/width,false);
    qa.camera.aspect=width/height;qa.camera.updateProjectionMatrix();
  };
  window.addEventListener('resize',exact);exact();await raf();await raf();
 }
 const ctx=renderer.getContext();
 if(hd.enabled===standard)throw Error('Quality selection failed');
 const ext=ctx.getExtension('WEBGL_debug_renderer_info');
 const report={textures:hd.enabled,restored:!!window.testRestore,gpu:ext&&ctx.getParameter(ext.UNMASKED_RENDERER_WEBGL),browser:navigator.userAgent,
  viewport:[innerWidth,innerHeight],pixels:[ctx.drawingBufferWidth,ctx.drawingBufferHeight],quality:state.quality,frameLimit:state.frameLimit,samples:[]};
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
  const duration=window.fullBench?(balanced?6500:10000):850;
  while(stamp-begin<duration){
   const t0=(stamp-begin)/duration;
   const range=({'桃园宿舍':.97,'桃园北食堂':.93,'李文正图书馆':.69,'九龙湖':.95,'南广场喷泉':.58,'九曲桥':.653,'至善亭':.613,'湖畔石坪':.748})[title];
   state.yaw=yaw+range*Math.sin(2*Math.PI*t0)*(.69+.31*Math.cos(4*Math.PI*t0));
   state.pitch=pitch+.075*(1-Math.cos(4*Math.PI*t0));
   const t=await raf();if(document.hidden)hidden++;intervals.push(t-stamp);stamp=t;
   if(window.fullBench&&(ctx.drawingBufferWidth!==width||ctx.drawingBufferHeight!==height))throw Error('Actual pixels '+ctx.drawingBufferWidth+'x'+ctx.drawingBufferHeight);
  }
  const times=intervals.slice();intervals.sort((a,b)=>a-b);
  report.samples.push({title,ms:Math.round(settled),mode:load.mode,io:load.io,mb:load.mb,resident:load.state,gl:ctx.getError(),fps:Math.round(intervals.length*1e5/(stamp-begin))/100,
   times,hidden,changes:visibility.length-head,pixels:[ctx.drawingBufferWidth,ctx.drawingBufferHeight],elapsed:stamp-begin,frames:intervals.length,p99:intervals[Math.floor(.99*intervals.length)],p95:intervals[Math.floor(.95*intervals.length)],worst:intervals.at(-1),over50:intervals.filter(v=>v>50).length});
 };
 const sites=[['桃园宿舍',765.5,-113,.063,.194,15.26],['桃园北食堂',...qa.places.find(p=>p[0]==='桃园北食堂').slice(1),.117,15.33],['李文正图书馆',6,113,.059,.168,15.15],['九龙湖',-193,-55,2.46,.03,16.85],
    ['南广场喷泉',16.3354,147.7647,.28,-.046,19.08],['九曲桥',-182.3051,-62.8485,3.1911,-.116,14.53],
    ['至善亭',-17.9907,-280.4237,.063,.096,18.99],['湖畔石坪',-317.632898,-84.456385,2.247796,-.133,16.38]];
 for(const site of window.fullBench?sites:sites.slice(2,3))await run(site);
 report.levels=[];
 if(standard){
   if(hd.stats().mb||hd.stats().busy||hd.active||report.samples.some(x=>x.mb))throw Error('Standard used external textures');
   report.gl=ctx.getError();report.drawn=renderer.info.render.triangles;report.released=0;
   window.nativeResult=report;return;
 }
 for(const quality of [0,1,2]){
   set('quality',quality);await wait();
   const {state,mb,errors,mode,io,active}=hd.stats();
   const peak=Math.max(...Object.values(state));
   if(!active||errors.length||io!=='native'||peak!==(hd.astc?quality+1:1))throw Error('Invalid texture level '+JSON.stringify(hd.stats()));
   report.levels.push({quality,peak,mb,mode});
 }
 const id=state.profile.id,p=foot.clone();
 for(let i=0;i<4;i++){set('textures',0);set('textures',1);await raf()}
 set('textures',0);await wait();
 if(hd.stats().mb||hd.stats().busy||hd.active||!Object.keys(original).every(k=>qa[k]===original[k])||
   state.profile.id!==id||foot.distanceTo(p)>.02)throw Error('Hot switch changed the scene or leaked pages');
 report.released=hd.stats().mb;
 set('quality',savedQuality);set('textures',previous);await wait();
 report.gl=ctx.getError();
 report.drawn=renderer.info.render.triangles;
 document.getElementById('shoot').click();document.getElementById('save').click();
 report.pos=foot.toArray();window.nativeResult=report;
})().catch(e=>{window.nativeResult={error:e.message,stack:e.stack||''}});
void 0;
