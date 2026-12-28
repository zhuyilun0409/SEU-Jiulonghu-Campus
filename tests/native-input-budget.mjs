// Run through tests/native-activities.zsh and the disposable QA app only.
(async()=>{
  const sleep=ms=>new Promise(r=>setTimeout(r,ms)),time=()=>performance.now(),measured=f=>{const t=time();f();return time()-t};
  const wait=async f=>{const t=time();while(!f()){if(time()-t>18000)throw Error('Timeout at '+window.nativeStage);await sleep(20)}};
  window.nativeStage='boot';
  while(!window.qa||document.getElementById('boot'))await sleep(100);
  const {renderer,scene,state}=qa;
  const result={active:{},times:[],memory:[],states:[],drawn:0,inputs:[],version:navigator.userAgent};
  const AC=window.AudioContext;
  if(AC)window.AudioContext=class extends AC{
    constructor(...args){const t=time();super(...args);result.inputs.push(['context',time()-t])}
  };
  const $=id=>document.getElementById(id);
  const click=id=>$(id).click();
  const key=(code,down=true)=>measured(()=>dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,cancelable:true})));
  const old=renderer.render;
  let depth=0;
  renderer.render=function(...args){
    const top=args[0]===scene&&!depth;
    const t=time();depth++;
    try{return old.apply(this,args)}finally{
      depth--;
      if(top){
        result.drawn=Math.max(result.drawn,renderer.info.render.triangles);
        const g=result.active[window.nativeStage]??=[];
        g.push([t,time()-t,renderer.info.render.calls,renderer.info.render.triangles,renderer.info.programs.length,qa.lawn?.game?.phase]);
      }
    }
  };
  const stage=async (name,fn,delay)=>{
    window.nativeStage=name;
    const duration=measured(fn);
    await sleep(delay);
    result.times.push([name,duration]);
    result.states.push([name,[...document.querySelectorAll('dialog[open]')].map(b=>b.id),
      qa.lawn?.active,qa.kite3d?.active,$('kite3dHud')?.dataset.still,document.hidden,document.hasFocus(),qa.sounds.ambience?.decoded]);
    const {geometries,textures}=renderer.info.memory;
    result.memory.push([name,geometries,textures,renderer.info.programs.length]);
  };
  state.cycle=false;
  await stage('pre',()=>{},2600);
  await stage('walk',()=>key('KeyW'),1550);
  await stage('release',()=>key('KeyW',false),900);
  await stage('panel',()=>click('pause'),420);
  await stage('launcher',()=>click('lawnMenu'),130);
  const once=async n=>{
    await stage('begin'+n,()=>{document.querySelector('[data-relay=practice]').click();click('lfStart')},2100);
    await stage('aim'+n,()=>key('Space'),560);
    await stage('throw'+n,()=>key('Space',false),4310);
    await stage('stop'+n,()=>click('lfPause'),360);
    if(!n)await stage('cancelled',()=>{click('lfHome');click('pause');click('lawnMenu')},470);
    else await stage('back',()=>click('lfHome'),520);
  };
  await once(0);await once(1);
  await stage('kite',()=>{click('pause');click('kiteMenu');click('kiteFree')},2560);
  await stage('kiteEnd',()=>click('kite3dExit'),875);
  await stage('idle',()=>{},6340);
  await stage('settled',()=>{},1510);
  await stage('pause',()=>click('pause'),1000);
  await stage('settledPaused',()=>{},1260);
  await stage('resume',()=>{ $('panel').close();key('KeyW')},2120);
  key('KeyW',false);
  result.gl=renderer.getContext().getError();
  click('save');await sleep(150);
  window.nativeResult=result;
})().catch(e=>window.nativeResult={error:e.message,stage:window.nativeStage,stack:e.stack||''});
void 0;
