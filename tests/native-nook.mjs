// Actual signed WKWebView, isolated --textures student and screenshots.
window.offscreenFrames=true;
(async()=>{
 const $=id=>document.getElementById(id),wait=n=>new Promise(r=>setTimeout(r,n));
 const check=(ok,k)=>{if(!ok)throw Error(k)};
 const tap=id=>$(id).click(),pick=selector=>document.querySelector(selector).click();
 const key=code=>['keydown','keyup'].forEach(type=>dispatchEvent(new KeyboardEvent(type,{code,bubbles:true,cancelable:true})));
 window.nativeStage='boot';
 for(let i=0;(!window.qa||$('boot'))&&i<1250;i++)await wait(54);
 const r=qa.renderer,n=qa.nook,s=qa.state,stats={hidden:document.hidden,drawn:0,loaded:!!window.testRestore};
 const current=()=>JSON.parse(campusSave()).nook;
 if(stats.loaded){
   check(current().photo===0&&current().best[0]===3&&current().layouts[0].some(a=>a.id==='frame'),'persistence');
   check(s.catBook.pages[0].picture,'photo reference');
 }else{
   window.nativeStage='cat';
   const c=qa.catwalk;c.open(0,true);ctCall.click();c.frame(.75,false);ctCenter.click();c.frame(0,false);
   ctSnap.click();ctKeep.click();ctExit.click();
   check(s.catBook.pages[0].picture,'cat image');
 }
 window.nativeStage='studio';
 n.open();n.frame();check(n.active&&nkStudio.open,'nook');
 const orig=r.render;let draws=0;
 r.render=function(scene,camera){if(scene===n.world?.scene)draws++;return orig.apply(this,arguments)};
 await wait(300);
 const first=draws;await wait(440);stats.static=draws-first;
 check(!stats.static,'idle repaint');
 if(!stats.loaded){
   pick('[data-nk-id="frame"]');tap('nkPick');pick('[data-nk-photo="0"]');tap('nkPlace');
   check(current().photo===0&&n.game.placed('frame'),'display portrait');
 }
 await wait(100);n.frame();
 stats.drawn=r.info.render.triangles;stats.calls=r.info.render.calls;
 check(stats.drawn>35000&&!r.getContext().getError(),'scene');
 for(let i=0;i<3;i++){key('KeyT');key('KeyV');n.frame();check(r.info.render.triangles>30000,'lighting')}
 window.nativeStage='export';tap('nkShot');await $('nkPreview').decode();
 stats.pixels=[nkPreview.naturalWidth,nkPreview.naturalHeight];check(stats.pixels[0]===1536,'photo resolution');
 pick('[data-nk-act="print"]');tap('nkBack');
 if(!stats.loaded){
   window.nativeStage='puzzle';tap('nkModes');pick('[data-nk-order="1"]');
   const g=n.game;
   for(const a of g.stage.sample){
     pick('[data-nk-id="'+a.id+'"]');
     Object.assign(g.selected,a);n.refresh();n.frame();tap('nkPlace');
   }
   tap('nkNext');check(n.overlay==='result'&&current().best[0]===3,'three stars');
   pick('[data-nk-act="copy"]');tap('nkUndo');check(n.game.placed('frame'),'undo adopted layout');
 }
 tap('nkClose');window.nativeStage='C310';
 s.term.stage=3;qa.enterRoom('suite',null,[-.67,1.331,Math.PI/2]);
 n.inSuite(qa.hall.room.scene,true,true);
 check(n.mini?.root?.visible,'suite');stats.parts=n.mini.root.children.length;
 key('KeyV');check(n.active,'room shortcut');key('Escape');
 check(!n.active&&!nkStudio.open&&s.interior.id==='suite','exit');
 await wait(200);window.nativeResult=stats;
})().catch(e=>window.nativeResult={error:String(e),stage:window.nativeStage,stack:e.stack});
void 0;
