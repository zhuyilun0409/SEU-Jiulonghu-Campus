// Disposable local WKWebView. --textures creates a fresh student in test-session.
window.offscreenFrames=true;
(async()=>{
 const $=id=>document.getElementById(id),wait=n=>new Promise(r=>setTimeout(r,n));
 const check=(ok,k)=>{if(!ok)throw Error(k)};
 const tap=id=>$(id).click();
 const key=code=>['keydown','keyup'].forEach(type=>dispatchEvent(new KeyboardEvent(type,{code,bubbles:true,cancelable:true})));
 window.nativeStage='boot';
 for(let i=0;(!window.qa||$('boot'))&&i<1250;i++)await wait(54);
 const r=qa.renderer,stats={hidden:document.hidden,drawn:0,photos:[],triangles:[],day:0,loaded:!!window.testRestore};
 const c=qa.catwalk,b=qa.state.catBook;
 const near=c.pets.nearby;
 key('KeyH');
 if(near!=null){
   check(c.active&&c.game.index===near,'nearby cat shortcut');
   stats.closeUp=near;tap('ctBack');
 }
 check(ctDesk.open&&!ctJournal.hidden,'book '+JSON.stringify([c.mode,near,Array.from(document.querySelectorAll('dialog[open]'),d=>d.id)]));
 if(stats.loaded){
   check(b.friend===7,'reload follower');
   for(let i=0;i<8;i++){
     const node=ctList.querySelector('[data-ct-index="'+i+'"]');node.click();
     const img=ctCard.querySelector('img');check(img,'image '+i);await img.decode();
     check(img.naturalWidth>190,'wrong image');stats.photos.push(img.naturalWidth);
   }
 }
 function snap(){
   tap('ctGo');const g=c.game,o=g.objective;
   if(o===1||o===4)key(o===1?'KeyE':'KeyF');
   key('KeyC');c.frame(.7,false);c.frame(o===1?.55:o===4?1.2:3.1,false);
   key('KeyZ');c.frame(0,false);
   const q=g.report;
   check(q?.stars===3,'site '+g.index+' '+JSON.stringify(q));
   key('Space');check(ctDesk.open&&!ctReview.hidden,'review');
   check(ctPhoto.src.length>16000&&!r.getContext().getError(),'jpeg or renderer');
   stats.drawn+=r.info.render.triangles;stats.triangles.push(r.info.render.triangles);
 }
 for(let i=0;i<8;i++){
   window.nativeStage='cat '+i;
   ctList.querySelector('[data-ct-index="'+i+'"]').click();
   snap();if(!i)tap('ctPrint');tap('ctKeep');check(ctKeep.disabled&&b.pages[i].picture,'keep');
   if(!stats.loaded)stats.photos.push(b.pages[i].best);
   tap('ctToBook');check(!c.active&&ctCard.querySelector('img'),'card');
 }
 if(!stats.loaded){
   tap('ctDaily');
   for(let i=0;i<3;i++){
     window.nativeStage='commission '+i;
     ctList.children[i].click();snap();tap('ctToBook');
   }
   check(b.won===1,'daily');tap('ctAll');
 }
 stats.day=b.best;
 ctList.querySelector('[data-ct-index="7"]').click();
 if(!stats.loaded)tap('ctFollow');else tap('ctExit');
 c.pets.frame(.1,true);
 check(!c.active&&!ctDesk.open&&b.friend===7&&c.pets.friend?.root.visible,'follower');
 check(!qa.keys.size,'latched controls');
 await wait(180);window.nativeResult=stats;
})().catch(e=>window.nativeResult={error:String(e),stage:window.nativeStage,stack:e.stack});
void 0;
