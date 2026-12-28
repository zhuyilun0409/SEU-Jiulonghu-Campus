// Disposable QA app with its own save. Verify the images and controls in WebKit.
window.offscreenFrames=true;
(async()=>{
 const $=id=>document.getElementById(id),wait=n=>new Promise(r=>setTimeout(r,n));
 const check=(ok,k)=>{if(!ok)throw Error(k)};
 const tap=id=>$(id).click();
 for(let i=0;(!window.qa||$('boot'))&&i<1250;i++)await wait(54);
 const r=qa.renderer,stats={hidden:document.hidden,drawn:r.info.render.triangles};
 tap('pause');tap('openGallery');
 check(activityBook.open&&!panel.open,'pause');window.nativeStage='covers';
 const images=[...gbList.querySelectorAll('img')];
 await Promise.all(images.map(img=>{img.loading='eager';return img.decode()}));
 stats.covers=images.filter(i=>i.naturalWidth>240).length;
 check(stats.covers===images.length&&images.length>=28,'invalid covers');
 gbQuery.value='湖心 守灯';gbQuery.dispatchEvent(new Event('input'));
 check(gbList.children.length===1&&gbList.firstElementChild.dataset.game==='lantern','search');
 window.nativeStage='launch';tap('gbStar');tap('gbLaunch');check(lanternDoor.open,'door');
 tap('llGo');
 if(document.hidden){for(let i=0;i<26;i++)qa.lantern.frame(.1,false)}
 else await wait(2180);
 check(qa.lantern.ready,'boot match');stats.drawn+=r.info.render.triangles;
 tap('llPause');tap('llReturn');await wait(150);
 tap('pause');tap('openGallery');check(activityBook.open,'reopen');
 check(gbStar.getAttribute('aria-pressed')==='true','favorite');
 stats.recent=JSON.parse(campusSave()).handset.recentGames;
 check(stats.recent.at(-1)==='lantern','recent');
 tap('gbClose');check(panel.open&&!activityBook.open,'back');
 check(!r.getContext().getError(),'gl');
 window.nativeResult=stats;
})().catch(e=>window.nativeResult={error:String(e),stage:window.nativeStage,stack:e.stack});
void 0;
