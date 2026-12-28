// Exercise the shared keyboard on a real WKWebView using a disposable slot.
window.offscreenFrames=true;
(async()=>{
 const $=id=>document.getElementById(id),wait=n=>new Promise(r=>setTimeout(r,n));
 const check=(ok,k)=>{if(!ok)throw Error(k)};
 const click=id=>$(id).click(),pick=s=>document.querySelector(s).click();
 const key=(code,down=true)=>dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true,cancelable:true}));
 const hit=code=>{key(code);key(code,false)};
 for(let i=0;(!window.qa||$('boot'))&&i<1450;i++)await wait(50);
 const r=qa.renderer,gl=r.getContext(),stats={hidden:document.hidden,drawn:0};
 const scene=qa.scene,roots=[qa.actor.root,qa.peer.root],orig=roots.map(o=>o.parent);
 const solo=()=>JSON.stringify([qa.state.kitchen,qa.state.lantern,qa.state.post]);
 const before=solo();
 function open(id){
   window.nativeStage=id;
   click('pause');click('openGallery');check(activityBook.open,'gallery');
   pick('#gbTabs [data-filter="同屏"]');
   pick('#gbList [data-game="'+id+'"]');click('gbLaunch');
 }
 function drawn(){
   const n=r.info.render.triangles;
   check(n>500&&!gl.getError(),'renderer');
   stats.drawn+=n;
 }
 function free(){
   check(roots.every((o,i)=>o.parent===orig[i]),'models');
   check(!scene.getObjectByName('湖畔邮差')&&qa.keys.size===0,'input and scene');
 }
 open('mailRide');pick('[data-pm-leg="0"]');pick('[data-pm-mode="1"]');click('pmGo');
 const tour=qa.post;
 for(let i=0;i<19;i++)tour.frame(.1,false);
 const g=tour.game;
 check(g.localPair&&g.team===1&&tour.ready,'ride');
 for(const [i,e] of g.mail.entries()){
   const l=e.side===1?'KeyA':'KeyD',b=e.side===1?'ArrowLeft':'ArrowRight';
   g.t=e.time-(e.seal?29:0);for(const seat of g.seats)seat.lock=0;
   key(l);key(b);g.t=e.time;key(l,false);
   if(e.seal)check(g.seats[1].grip===e.side&&!g.seats[0].grip,'independent hold');
   key(b,false);tour.frame(.02,false);
   check(g.together===i+1,'missed sync '+i);
 }
 drawn();stats.letters=g.together;
 g.t=g.duration-1;tour.frame(.03,false);click('pmGo');check(tour.game.localPair&&!tour.game.score,'post repeat');
 tour.finish();free();
 open('canteenRush');click('ktStart');
 const kt=qa.kitchen,k=kt.game;
 check(k.localPair&&!k.live,'team kitchen');
 for(const c of ['Digit1','KeyI','Digit2','KeyJ'])hit(c);
 for(const t of [120,243]){
   for(const p of k.pans)p.elapsed=t;kt.frame(.01,false);
   hit('Space');hit('Enter');
 }
 check(k.flip===2&&k.hands.join(',')==='1,1'&&k.energy===4,'kitchen timing');
 hit('KeyF');check(k.rush>0,'rush');
 drawn();k.tick=6299;kt.frame(.05,false);
 click('ktReturn');check(kt.game.localPair&&!kt.game.served,'kitchen repeat');
 kt.finish();free();
 open('lantern');pick('[data-ll-buddy="2"]');click('llGo');
 const l=qa.lantern,v=l.game;
 check(v.localPair&&v.seats[1].major===2,'paired');
 for(let n=0;n<17;n++)l.frame(.1,false);
 key('KeyA');key('ArrowRight');l.frame(.04,false);
 check(v.seats[0].held===25&&v.seats[1].held===9,'directions');
 key('KeyA',false);key('ArrowRight',false);
 for(const p of v.seats)p.charge=100;
 hit('KeyE');hit('KeyM');l.frame(.04,false);
 check(v.seats.every(p=>p.casts===1),'two bursts');drawn();
 v.light=v.target;l.frame(.04,false);
 hit('Digit9');l.frame(.04,false);check(v.seats[1].picked===2&&v.seats[0].picked<0,'study');
 hit('Digit2');l.frame(.04,false);check(v.phase==='wave'&&v.seats.every(p=>p.c.includes(1)),'next wave');
 v.remaining=1;l.frame(.04,false);
 click('llGo');check(l.game.localPair&&!l.game.score,'lantern repeat');
 l.finish();free();check(before===solo(),'solo changed');
 stats.saves=JSON.parse(campusSave()).together;
 for(const id of ['lantern','mailRide','canteenRush'])check(stats.saves[id].played===1&&stats.saves[id].best>0,'save '+id);
 window.nativeResult=stats;
})().catch(e=>window.nativeResult={error:String(e),stage:window.nativeStage,stack:e.stack});
void 0;
