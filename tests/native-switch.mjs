// Smoke only a throwaway native copy. Exercise the actual input, simulation,
// pause, render scheduler and disposal hooks, including a focus interruption.
(async()=>{
  const delay=t=>new Promise(done=>setTimeout(done,t));
  const press=(key,down)=>dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code:key,bubbles:true,cancelable:true}));
  const click=id=>{
    const node=document.getElementById(id);
    if(!node||node.disabled)throw Error('No button '+id);
    node.click();
  };
  const events=window.testEvents=[],mem=[],gaps=[],cold=[];
  let pulses=0,round=0;
  window.nativeStage='boot';
  const wait=async (fn,ms=3700)=>{
    const start=performance.now();
    while(!fn()){
      if(window.bootError)throw Error(window.bootError);
      if(performance.now()-start>ms)throw Error('Timeout '+String(fn));
      await delay(17);
    }
  };
  for(const e of ['blur','focus','error','visibilitychange','webglcontextlost','webglcontextrestored'])
    addEventListener(e,x=>{if(x.target===document||x.target===window||e.startsWith('webgl'))events.push([e,round,window.nativeStage,document.hidden,x.message||''])},true);
  await wait(()=>window.qa&&!document.getElementById('boot'),40000);
  const {renderer:r,lawn,state,scene}=qa,gl=r.getContext();
  const draw=r.render;
  let depth=0,phase='',stamp=0,peak=0;
  r.render=function(...args){
    const start=performance.now();
    depth++;
    try{return draw.apply(this,args)}finally{
      depth--;
      if(!depth&&args[0]===scene){
        pulses++;peak=Math.max(peak,r.info.render.triangles);
        if(phase&&stamp&&start-stamp>84)gaps.push([phase,round,Math.round(start-stamp),r.info.programs.length]);
        stamp=start;
      }
    }
  };
  const track=s=>{phase=window.nativeStage=s;stamp=0};
  async function still(){
    track('');await delay(175);const a=pulses;
    await delay(247);cold.push(pulses-a);
    if(a!==pulses)throw Error('Static pause kept drawing '+(pulses-a));
  }
  const renders=async n=>{const p=pulses;await wait(()=>pulses-p>=n)};
  state.cycle=false;state.hour=15.3;state.frameLimit=30;
  await renders(9);
  const sample=()=>[r.info.memory.geometries,r.info.memory.textures,r.info.programs.length,scene.children.length];
  for(round=1;round<=7;round++){
    track('disc-'+round);click('pause');click('lawnMenu');
    document.querySelector('[data-relay="practice"]').click();
    click('lfStart');await wait(()=>lawn.active);
    await renders(8);press('Space',true);
    await wait(()=>lawn.game.power>=lawn.game.ideal-.019);press('Space',false);
    await wait(()=>lawn.game.phase==='out');await renders(3);
    if(round%3===0)window.dispatchEvent(new Event('blur'));else click('lfPause');
    await wait(()=>document.querySelector('#lawnHub[open]'));
    const frozen=lawn.game.elapsed;await still();
    if(frozen!==lawn.game.elapsed)throw Error('Time ran while paused');
    click('lfContinue');track('catch-'+round);
    await wait(()=>lawn.game.phase==='turn');
    press('KeyD',true);await wait(()=>lawn.game.x>=1);press('KeyD',false);
    await wait(()=>lawn.game.caught===1);
    click('lfPause');click('lfHome');track('exit-'+round);await renders(6);
    if(lawn.active||scene.getObjectByName('中央大草坪 · 飞盘接力')||!qa.actor.root.visible)throw Error('Disc cleanup');
    track('kite-'+round);click('pause');click('kiteMenu');click('kiteFree');
    await wait(()=>qa.kite3d?.game?.time>.22);
    click('kite3dView');await renders(6);click('kite3dPause');await still();
    click('kite3dContinue');track('continued-'+round);await renders(6);
    click('kite3dExit');track('exit-'+round);await renders(9);
    if(qa.kite3d?.active||scene.getObjectByName('九龙湖 · 三维风筝活动')||!qa.actor.root.visible)throw Error('Kite cleanup');
    mem.push(sample());
    if(gl.getError()||gl.isContextLost())throw Error('WebGL error');
  }
  click('save');await delay(200);
  window.nativeResult={drawn:peak,frames:pulses,rounds:round-1,events,mem,cold,gaps};
})().catch(e=>window.nativeResult={error:e.message,stage:window.nativeStage,stack:e.stack||'',events:window.testEvents,
  visible:!document.hidden,phase:window.qa?.lawn?.game?.phase,open:[...document.querySelectorAll('dialog[open]')].map(d=>d.id)});
void 0;
