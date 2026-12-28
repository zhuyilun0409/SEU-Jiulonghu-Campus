// Isolated release clone with disposable student data. In hidden WKWebView
// the window server can suspend rAF, so drive fixed ticks and test outputs.
window.offscreenFrames=true;
(async()=>{
 const $=id=>document.getElementById(id),wait=n=>new Promise(r=>setTimeout(r,n));
 const check=(ok,k)=>{if(!ok)throw Error(k)};
 const hit=(code,down)=>dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true,cancelable:true}));
 const key=c=>{hit(c,true);hit(c,false)};
 const tap=id=>$(id).click();
 for(let i=0;(!window.qa||$('boot'))&&i<1250;i++)await wait(54);
 const f=qa.lantern,r=qa.renderer,gl=r.getContext();
 const stats={hidden:document.hidden,drawn:0,attempts:[],baseline:r.info.memory.geometries};
 for(let i=0;i<3;i++){
   window.nativeStage='class '+i;
   f.open();
   document.querySelector('[data-ll-role="'+i+'"]').click();
   tap('llGo');
   check(f.active&&f.game.seats[0].major===i,'start');
   if(document.hidden){for(let j=0;j<20;j++)f.frame(.1,false)}
   else await wait(2180);
   check(f.ready,'waiting');
   hit('KeyD',true);key('Space');
   f.frame(.1,false);hit('KeyD',false);
   check(f.game.seats[0].x>1200&&f.game.seats[0].cd>0,'controls');
   key('Escape');check(f.phase==='pause','pause');
   tap('llGo');
   for(let j=0;j<20;j++)f.frame(.1,false);
   stats.drawn+=r.info.render.triangles;
   stats.attempts.push({peaks:f.world.peaks,calls:r.info.render.calls,geo:r.info.memory.geometries,tex:r.info.memory.textures});
   check(!gl.getError()&&r.info.render.calls<34&&r.info.render.triangles>15000,'draw');
   tap('llPause');tap('llReturn');
   check(!f.active&&qa.actor.root.parent===qa.scene,'return');
 }
 stats.resident=r.info.memory.geometries;
 check(stats.attempts.every(s=>s.geo===stats.attempts[0].geo&&s.tex===stats.attempts[0].tex),'unstable resources');
 check(!JSON.parse(campusSave()).lantern.played,'gave credit for quitting');
 window.nativeResult=stats;
})().catch(e=>window.nativeResult={error:String(e),stage:window.nativeStage,stack:e.stack});
void 0;
