// Native v2.2 WebKit, disposable student data. The frame clock may be
// suspended while the app is fully occluded. Exercise the actual renderer.
window.offscreenFrames=true;
(async()=>{
 const $=id=>document.getElementById(id),wait=n=>new Promise(r=>setTimeout(r,n));
 const check=(ok,k)=>{if(!ok)throw Error(k)};
 const key=(code,down=true)=>dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true,cancelable:true}));
 for(let i=0;(!window.qa||$('boot'))&&i<1450;i++)await wait(51);
 const f=qa.post,r=qa.renderer,gl=r.getContext(),base=qa.foot.clone();
 const render=f.frame;f.frame=()=>{};
 const stats={hidden:document.hidden,drawn:0,routes:[]};
 for(let j=0;j<3;j++){
   window.nativeStage='ride '+j;f.open(j);
   document.querySelector('[data-pm-mode="1"]').click();pmGo.click();
   check(f.active&&f.game.leg===j,'start');
   for(let n=0;n<20;n++)render(.1,false);
   check(f.ready,'live');
   const g=f.game,p=g.seats[0],a=g.mail[0];
   g.t=a.time;render(.001,false);
   key('KeyA');key('KeyA',false);
   check(p.perfect===1,'first');
   for(let n=0;n<6;n++)render(.047,false);
   key('KeyP');check(f.phase==='pause','pause');
   pmGo.click();check(!postDesk.open&&f.ready,'continue with responsive input');
   for(const [i,e] of g.mail.entries()){
     if(i===0)continue;
     const code=e.side===1?'KeyA':'KeyD';
     g.t=e.time-(e.seal?27:0);p.lock=0;key(code);
     if(e.seal)g.t=e.time;
     key(code,false);render(.032,false);
     check(p.hits===i+1,'target '+i+' '+JSON.stringify([p.index,p.grip,p.results.at(-1),f.phase,f.ready]));
   }
   stats.drawn+=r.info.render.triangles;
   stats.routes.push({count:p.hits,score:p.score,geo:r.info.memory.geometries,tex:r.info.memory.textures,calls:r.info.render.calls});
   check(!gl.getError()&&r.info.render.triangles>1000,'draw');
   g.t=g.duration-1;render(.034,false);check(f.phase==='end','end');
   pmGo.click();check(f.game.seats[0].hits===0,'reset');f.finish();
   check(qa.actor.root.visible&&!qa.scene.getObjectByName('湖畔邮差')&&qa.foot.distanceTo(base)<.01,'restore');
 }
 f.frame=render;
 stats.stamps=JSON.parse(campusSave()).post.done;
 check(stats.stamps.join(',')==='3,3,3','stamps');
 window.nativeResult=stats;
})().catch(e=>window.nativeResult={error:String(e),stage:window.nativeStage,stack:e.stack});
void 0;
