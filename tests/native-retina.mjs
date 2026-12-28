// Injected into a disposable WKWebView via native-activities.zsh.
// The offscreen window uses 1x. Override its view DPR to exercise the
// Retina quality budget without changing any macOS display settings.
(async()=>{
  const sleep=ms=>new Promise(r=>setTimeout(r,ms));
  const $=id=>document.getElementById(id);
  while(!window.qa||$('boot'))await sleep(100);
  const {state,renderer:r,scene}=qa,gl=r.getContext();
  const report=window.retinaReport={tests:[],drawn:0,limit:60,quality:2,native:devicePixelRatio,sizes:[]};
  report.events=[];
  for(const name of ['error','unhandledrejection','visibilitychange','blur','focus','webglcontextlost','webglcontextrestored']){
    addEventListener(name,e=>{
      if(report.events.length<16)report.events.push([window.nativeStage,name,document.hidden,String(e.message||e.reason||e.statusMessage||'').slice(0,160)]);
    },true);
  }
  const then=performance.now(),ready=()=>Math.round(performance.now()-then);
  const change=(name,n)=>{$(name).value=String(n);$(name).dispatchEvent(new Event('change'))};
  const resize=r.setDrawingBufferSize;
  r.setDrawingBufferSize=function(w,h,z){
    report.sizes.push([window.nativeStage,ready(),Math.round(w*z),Math.round(h*z)]);
    return resize.call(r,w,h,z);
  };
  let during=null,depth=0;
  const old=r.render;
  r.render=function(...args){
    if(!depth&&args[0]===scene&&during){during.push(performance.now());report.drawn++}
    depth++;try{return old.apply(r,args)}finally{depth--}
  };
  if(devicePixelRatio!==2)Object.defineProperty(window,'devicePixelRatio',{value:2,configurable:true});
  const start=k=>{
    state.adaptiveScale=k;
    dispatchEvent(new Event('resize'));
  };
  function press(code){
    for(const type of ['keydown','keyup'])dispatchEvent(new KeyboardEvent(type,{code,cancelable:true}));
  }
  async function measure(name,enable,warm=7000,duration=4050){
    window.nativeStage=name;start(enable);
    await sleep(warm);
    const stamp=during=[];
    await sleep(duration);during=null;
    const n=stamp.length-1;
    if(n<8){
      const hd=qa.hd?.stats();
      report.failure={frames:n+1,hide:document.hidden,active:document.hasFocus(),open:[...document.querySelectorAll('dialog[open]')].map(e=>e.id),
        gl:gl.getError(),lost:gl.isContextLost(),paused:state.paused,geometry:r.info.memory.geometries,textures:r.info.memory.textures,
        stream:hd?.mb,errors:hd?.errors,shown:$('fps').textContent,x:qa.foot.toArray(),runtime:ready(),bootError:String(window.bootError)};
      throw Error(name+' missing frames');
    }
    const times=stamp.slice(1).map((t,i)=>t-stamp[i]).sort((a,b)=>a-b);
    const row={name,fps:n*1000/(stamp[n]-stamp[0]),p95:times[Math.floor(n*.95)],worst:times.at(-1),long:times.filter(t=>t>67).length,
      res:[gl.drawingBufferWidth,gl.drawingBufferHeight],scale:r.getPixelRatio(),meter:$('fps').textContent,host:$('fps').parentElement.id};
    if(gl.isContextLost()||gl.getError())throw Error(name+' WebGL error');
    if(!$('fps').getClientRects().length||!/\d+ FPS/.test(row.meter))throw Error(name+' missing meter '+row.meter);
    if(!enable&&row.res[0]!==Math.floor(innerWidth*Math.min(2,Math.sqrt(4050000/(innerWidth*innerHeight)))))throw Error(name+' resolution not restored');
    const count=report.sizes.length;
    for(let i=0;i<10;i++)dispatchEvent(new Event('resize'));
    if(report.sizes.length!==count)throw Error(name+' extra allocation');
    report.tests.push(row);
  }
  window.nativeStage='boot';
  state.idleSaver=false;state.cycle=false;state.hour=15.5;
  change('frameLimit',60);change('quality',2);
  if(window.frameBudgetProfile){
    const hd=window.frameBudgetProfile==='2-hd-60';
    change('textures',+hd);
    if(!!qa.hd?.enabled!==hd)throw Error('Material profile unavailable');
    report.texture=hd;
  }
  if($('fps').hidden)press('F3');
  await measure('gate-full',false,1250);await measure('gate-auto',true);
  qa.teleport(['李文正图书馆',6,119,.059]);
  await measure('library-full',false,1750);await measure('library-auto',true);
  window.nativeStage='campus-photo';
  const full=report.tests.find(row=>row.name==='library-full').scale;
  const prior=r.getPixelRatio();
  $('shoot').click();
  if(r.getPixelRatio()!==full)throw Error('reduced photo');
  await sleep(340);
  if(r.getPixelRatio()!==prior)throw Error('photo did not restore rendering budget');
  qa.teleport(['湖面',-189,139,.125]);state.pitch=-.365;qa.flight.toggle();qa.flight.hover();qa.foot.y=48;
  await measure('hover-full',false,1450);await measure('hover-auto',true);
  qa.flight.stop();qa.teleport(['草坪',18,298,.063]);await sleep(400);
  $('pause').click();$('lawnMenu').click();document.querySelector('[data-relay="practice"]').click();$('lfStart').click();
  await measure('disc-full',false,1350);await measure('disc-auto',true);
  if($('fps').parentNode!==$('discHud'))throw Error('missing HUD');
  press('F3');
  if(!$('fps').hidden)throw Error('F3 during disc · '+[...document.querySelectorAll('dialog[open]')].map(d=>d.id));
  $('lfPause').click();$('lfHome').click();
  $('save').click();await sleep(240);
  if(report.texture){
    const {io,mode,mb,read,errors,uploads}=qa.hd.stats();
    if(!read||io!==(window.smokeTest?'native':'script')||errors.length)throw Error('HD material test failed');
    report.stream={io,mode,mb,read,uploads};
  }
  window.nativeResult=report;
})().catch(error=>window.nativeResult={...window.retinaReport,error:error.message,stage:window.nativeStage,stack:error.stack});
void 0;
