// Long windows after shader/asset warmup, on a disposable native QA clone.
(async()=>{
  let events=window.nativeEvents=[];
  for(const e of ['blur','focus','error','visibilitychange','webglcontextlost','webglcontextrestored']){
    addEventListener(e,x=>{
      if(x.target===window||x.target===document||e.startsWith('webgl'))events.push([e,window.nativeStage,document.hidden,x.message||'']);
    },true);
  }
  const pause=ms=>new Promise(done=>setTimeout(done,ms));
  const button=id=>document.getElementById(id).click();
  const key=(code,down)=>dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,cancelable:true}));
  window.nativeStage='boot';
  while(!window.qa||document.getElementById('boot'))await pause(120);
  const {renderer:r,scene,state}=qa,gl=r.getContext();
  // Use the same settings and material streaming path as the visible menus.
  // FRAME_PROFILE=2-hd-60 DIAGNOSTIC=tests/native-frame-budget.mjs zsh tests/native-activities.zsh
  if(window.frameBudgetProfile){
    const [level,kind,fps]=frameBudgetProfile.split('-');
    if(kind==='hd'&&(!qa.hd||!window.materialPack))throw Error('HD pack missing');
    for(const [name,v] of [['quality',level],['frameLimit',fps],['textures',+(kind==='hd')]]){
      const el=document.getElementById(name);el.value=String(v);el.dispatchEvent(new Event('change'));
    }
    if(state.quality!==+level||state.frameLimit!==+fps||!!qa.hd?.enabled!==(kind==='hd'))
      throw Error('Frame profile did not apply');
  }
  const report={window:[innerWidth,innerHeight,devicePixelRatio],quality:state.quality,limit:state.frameLimit,
    cameraAA:gl.getContextAttributes().antialias,texture:qa.hd?.enabled,tests:[],drawn:0};
  const old=r.render;
  let collect=null,depth=0;
  const stalls=report.stalls=[],clock=performance.now.bind(performance);
  let animation=clock(),tick=animation,paint=animation,returned=animation;
  function lag(type,from,to){
    if(to-from>100&&stalls.length<50)stalls.push({type,at:Math.round(from),ms:Math.round(to-from),
      stage:window.nativeStage,hidden:document.hidden,active:document.hasFocus()});
  }
  function pulse(){
    const t=clock();lag('rAF',animation,t);animation=t;
    requestAnimationFrame(pulse);
  }
  requestAnimationFrame(pulse);
  setInterval(()=>{const t=clock();lag('timer',tick,t);tick=t},24);
  report.events=events;
  r.render=function(...args){
    const t=performance.now();
    depth++;
    let v;
    try{v=old.apply(r,args)}finally{depth--}
    // A mirror uses the same scene with a second camera before returning
    // to the main render. It consumes time, but isn't a displayed frame.
    if(args[0]===scene&&depth){if(collect)collect.reflections++}
    if(args[0]===scene&&!depth){
      lag('frame',paint,t);lag('render',t,clock());lag('between',returned,t);
      paint=t;returned=clock();
      const {triangles,calls}=r.info.render;
      if(collect){
        collect.stamp.push(t);collect.cpu.push(performance.now()-t);
        collect.calls.push(calls);collect.geometry.push(triangles);
      }
      report.drawn=Math.max(report.drawn,triangles);
    }
    return v;
  };
  const memory=()=>[r.info.memory.geometries,r.info.memory.textures,r.info.programs.length];
  const mid=a=>a.sort((x,y)=>x-y)[Math.floor(a.length*.5)]||0;
  const n=x=>Math.round(100*x)*.01;
  const quant=(a,v)=>n(a[Math.min(Math.floor(a.length*v),a.length-1)]||0);
  const measure=async(name,warm=1850,duration=4650)=>{
    window.nativeStage=name;await pause(warm);
    const data=collect={stamp:[],cpu:[],calls:[],geometry:[],reflections:0};
    await pause(duration);
    collect=null;
    const {stamp,cpu}=data;
    if(window.bootError)throw Error(window.bootError);
    if(stamp.length<5)throw Error(name+' too few frames: '+stamp.length);
    const times=stamp.slice(1).map((t,i)=>t-stamp[i]).sort((a,b)=>a-b);
    cpu.sort((a,b)=>a-b);
    let stream;
    if(report.texture){
      const {active,io,mode,mb,read,errors,uploads,swaps}=qa.hd.stats();
      if(!active||io!=='native'||errors.length)throw Error('Streaming error at '+name+': '+errors.join(','));
      stream={io,mode,mb,read,uploads,swaps};
    }
    report.tests.push({name,stream,fps:n(times.length*1000/(stamp.at(-1)-stamp[0])),calls:mid(data.calls),tri:mid(data.geometry),
      p50:quant(times,.5),p95:quant(times,.95),p99:quant(times,.99),long:times.filter(t=>t>67).length,
      cpu:quant(cpu,.50),cpu95:quant(cpu,.95),res:[gl.drawingBufferWidth,gl.drawingBufferHeight],memory:memory(),gl:gl.getError(),
      reflections:data.reflections,frames:stamp.length,meanTriangles:Math.round(data.geometry.reduce((a,b)=>a+b,0)/stamp.length),
      meanCalls:Math.round(data.calls.reduce((a,b)=>a+b,0)/stamp.length),worst:quant(times,1)});
  };
  state.idleSaver=false;state.hour=15.5;state.cycle=false;
  await measure('gate');
  button('pause');button('lawnMenu');
  document.querySelector('[data-relay="practice"]').click();button('lfStart');
  await measure('disc-ready');
  key('Space',true);await pause(570);key('Space',false);
  await measure('disc-pass',0,4460);
  button('lfPause');button('lfHome');await pause(240);
  button('pause');button('kiteMenu');button('kiteFree');
  await measure('kite-follow');
  button('kite3dView');await measure('kite-wide');
  button('kite3dExit');await pause(300);
  state.hour=19.8;button('pause');button('kiteMenu');button('kiteLaunch3D');
  await measure('kite-night');
  button('kite3dExit');await pause(330);
  state.hour=15.6;
  if(!qa.teleport(['桃园篮球场',907.51,-143.30,.019]))throw Error('court landing');
  await measure('courts');
  qa.teleport(['李文正图书馆',6,119,.059]);
  await measure('library');
  qa.teleport(['湖面',-189,139,.125]);state.pitch=-.365;qa.flight.toggle();qa.flight.hover();qa.foot.y=48;
  key('KeyW',true);key('ShiftLeft',true);
  await measure('fly',1350,8650);key('ShiftLeft',false);key('KeyW',false);
  report.flyTo=qa.foot.toArray();
  if(report.texture&&!report.tests.some(t=>t.stream.mb>0))throw Error('No HD materials were sampled');
  button('save');await pause(200);
  window.nativeResult=report;
})().catch(e=>window.nativeResult={error:e.message,stage:window.nativeStage,stack:e.stack||'',trace:window.nativeEvents,
  hidden:document.hidden,lose:window.qa?.renderer?.getContext()?.isContextLost(),
  open:[...document.querySelectorAll('dialog[open]')].map(d=>d.id),phase:window.qa?.lawn?.game?.phase});
void 0;
