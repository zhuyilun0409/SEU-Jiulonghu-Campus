// Signed, offline WebKit test. The host can be completely occluded, so drive
// its real fixed-step loop and on-screen buttons instead of measuring Hz.
window.offscreenFrames=true;
(async()=>{
 const $=id=>document.getElementById(id),wait=n=>new Promise(r=>setTimeout(r,n));
 const check=(ok,k)=>{if(!ok)throw Error(k)};
 const key=(code,down)=>dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true,cancelable:true}));
 for(let i=0;(!window.qa||$('boot'))&&i<1450;i++)await wait(51);
 const f=qa.ascent,r=qa.renderer,gl=r.getContext(),base=qa.foot.clone(),render=f.frame;
 const stats={hidden:document.hidden,drawn:0,checks:[],peak:0};
 f.frame=()=>{};
 const input=(side,code)=>{
   const earlier=f.game.seats[side].go;
   const keys=side?['ArrowLeft','ArrowRight','Enter','KeyM']:['KeyA','KeyD','Space','KeyE'];
   for(const [i,k] of keys.entries())if((earlier^code)&(1<<i))key(k,!!(code&(1<<i)));
 };
 function plan(g,i){
   const p=g.seats[i],here=g.pages[p.book],next=g.pages[p.book+1];
   const move=x=>x-p.x-2*p.dx<-60?1:x-p.x-2*p.dx>60?2:0;
   if(p.return||p.haul||!next||p.book>=g.camp+4)return 0;
   if(p.on<0){
     const x=next.x+(next.taken?0:next.stamp*.75);
     return move(x)|(p.dy<=0&&Math.abs(x-p.x)<710?0:4);
   }
   if(here.stamp&&!here.taken)return move(here.x+here.stamp);
   const d=Math.sign(next.x-here.x),edge=here.x+d*(.5*here.w-350);
   if(d*(edge-p.x)>240||p.on&&g.t-p.landing<10)return move(edge);
   return d<0?5:6;
 }
 for(let m=0;m<5;m++){
   window.nativeStage='climb '+m;
   const local=m===4;
   f.open(local);$('baClassic').click();document.querySelector('[data-sb-mode="'+m%4+'"]').click();$('sbGo').click();
   const g=f.game;
   for(let n=0;n<20&&!f.ready;n++)render(.099,false);
   check(f.ready,'input');
   const draw=f.world.draw;
   if(m===0||local){
     for(let n=0;!g.over&&n<1520;n++){
       for(let i=0;i<g.seats.length;i++){
         const waitForPartner=local&&!g.camp&&i===1;
         input(i,local&&g.seats[0].on===4&&!g.camp?8:waitForPartner?0:plan(g,i));
       }
       // Sample the genuine view and sounds at regular checkpoints. Keep
       // collision, inputs and HUD updates at every single 60 Hz tick.
       f.world.draw=n%9===0?draw:()=>{};
       render(1/60,false);
       if(!(n%90)){
         stats.drawn+=r.info.render.triangles;stats.peak=Math.max(stats.peak,r.info.memory.geometries);
         check(!gl.getError(),'draw');check(r.info.render.triangles>10000,'hero');
       }
     }
     f.world.draw=draw;
     check(g.over&&g.camp===12&&f.phase==='end','finish '+JSON.stringify([g.t,g.camp,g.seats.map(p=>p.falls)]));
     check(!local||g.seats[0].saved===1,'save');
     $('sbGo').click();check(f.game.t===0&&!f.game.peak,'restart');
     if(!local)check(f.flight,'ghost');
   }else{
     for(let n=0;n<55;n++){input(0,plan(g,0));render(1/30,false)}
     check(g.peak>=1,'page '+m);$('sbPause').click();check(f.phase==='pause','pause');$('sbGo').click();
   }
   stats.checks.push([m,g.peak,g.stamps,g.score,g.seats[0].saved,r.info.memory.textures]);
   f.finish();
   check(qa.actor.root.parent===qa.scene&&qa.foot.distanceTo(base)<.01&&!gl.getError(),'restore');
 }
 f.frame=render;
 const book=JSON.parse(campusSave());
 check(book.ascent.played===1&&book.together.ascent.played===1,'ledgers');
 window.nativeResult=stats;
})().catch(e=>window.nativeResult={error:String(e),stage:window.nativeStage,stack:e.stack});
void 0;
