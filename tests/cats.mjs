import './chrome-shutdown.mjs';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {resolve} from 'node:path';
import {mkdirSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {testSite,server} from '../web/tests/server.mjs';

const mobile=process.argv.includes('--mobile');
const folder='.tmp/cats-'+(mobile?'mobile':'desktop');
mkdirSync(folder,{recursive:true});
const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true,
 args:process.platform==='darwin'?['--enable-gpu','--use-angle=metal']:['--enable-gpu']});
const viewport=mobile?{width:412,height:892}:{width:1320,height:780};
const p=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile,offline:!mobile});
p.setDefaultTimeout(11600);
const errors=[],key=k=>p.keyboard.press(k),pause=m=>p.waitForTimeout(m);
p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
const shot=async id=>{await pause(160);await p.screenshot({path:folder+'/'+id+'.jpg',quality:95,scale:'css'})};
const tap=selector=>mobile?p.tap(selector):p.click(selector);
const route=id=>tap('#handset [data-do="'+id+'"]');
const ready=async()=>{
 if(mobile)await tap('#startGame');
 await p.waitForFunction(()=>window.qa&&!document.getElementById('boot'),null,{timeout:84000});
};

const saved=()=>p.evaluate(()=>JSON.parse(campusSave()).catBook);
const wait=fn=>p.waitForFunction(fn,null,{timeout:9200});
async function visible(){
 const cropped=await p.evaluate(()=>{
  const list=[];
  for(const el of document.querySelectorAll('#ctDesk button,#ctFinder button,#ctTop,#ctInfo,#ctBottom,#ctHint')){
   const b=el.getBoundingClientRect();
   if(!b.width||!b.height)continue;
   if(b.top<-.5||b.left<-.5||b.right>innerWidth+.5||b.bottom>innerHeight+.5)list.push([el.id,b.x,b.y,b.width,b.height]);
   if(el.matches('button:enabled')&&!el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)))list.push([el.id,'covered']);
  }
  return list;
 });
 assert.deepEqual(cropped,[]);
}
async function compose(){
 const data=await p.evaluate(()=>{
   const c=qa.catwalk,g=c.game,o=g.objective,k=code=>c.keydown({code});
   if(o===1||o===4)k(o===1?'KeyE':'KeyF');
   g.low=true;c.frame(.66,false);
   c.frame(o===1?.45:o===4?1.24:3.1,false);
   k('KeyZ');c.frame(0,false);
   const r=g.report;
   if(r.stars!==3)throw Error('focus '+JSON.stringify([g.focus,r,g.index]));
   k('Space');
   return [g.index,r.score,qa.renderer.info.render.triangles,qa.renderer.getContext().getError()];
 });
 assert(data[1]>=82&&data[2]>9000&&!data[3]);
 await wait(()=>ctPhoto.complete&&ctPhoto.naturalWidth>0);
 await visible();
 return data;
}
try{
 const site=mobile?await testSite():pathToFileURL(resolve(process.env.GAME||'output/九龙湖来信.html')).href;
 await p.goto(site+'#qa',{waitUntil:'domcontentloaded',timeout:76000});await ready();
 if(mobile){await tap('#handsetToggle');await route('leisure:all');await route('cats')}
 else await key('h');
 await wait(()=>ctDesk.open);
 assert.equal(await p.locator('#ctList button').count(),8);
 assert.equal(await p.locator('#ctFollow').isDisabled(),true);
 await shot('book');await visible();
 if(!mobile){await key('ArrowRight');await key('ArrowLeft')}
 await tap('#ctGo');await wait(()=>qa.catwalk?.game?.report);
 await visible();await shot('aim');
 if(!mobile){
   await key('Escape');await wait(()=>!ctPaused.hidden);
   const t=await p.evaluate(()=>qa.catwalk.game.t);
   await pause(145);assert.equal(await p.evaluate(()=>qa.catwalk.game.t),t);
   await tap('#ctResume');await key('c');assert(await p.evaluate(()=>qa.catwalk.game.low));
   await p.mouse.move(610,320);await p.mouse.wheel(0,-180);
   await wait(()=>qa.catwalk.game.zoom>1.04);
   await p.keyboard.down('q');await wait(()=>qa.catwalk.game.eye<-.05);await p.keyboard.up('q');
 }else{
   await tap('#ctLow');await tap('#ctZoom button:first-child');await wait(()=>qa.catwalk.game.zoom>1.03);
   await tap('#ctCenter');await tap('#ctSides button:last-child');await wait(()=>qa.catwalk.game.eye>0);
   await p.setViewportSize({width:844,height:390});await pause(320);await visible();await shot('landscape');
 }
 await p.evaluate(()=>{const c=qa.catwalk;c.game.x=-2.8;c.game.zoom=2.8;c.frame(0,false);ctSnap.click()});
 assert(await p.locator('#ctKeep').isDisabled());assert.equal((await saved()).photos,0);
 await tap('#ctAgain');await tap('#ctCenter');await tap('#ctCall');
 await wait(()=>qa.catwalk.game.pose===1);await shot('call');
 if(mobile)await tap('#ctSnap');else await key('Space');
 assert((await saved()).pages[0].stars>=2);
 if(!mobile){
   const done=p.waitForEvent('download');await tap('#ctPrint');const file=await done;
   assert.match(file.suggestedFilename(),/^九龙湖-烧麦-回眸-\d+\.jpg$/);
   const {readFileSync}=await import('node:fs');
   const a=readFileSync(await file.path());
   assert(a.length>20000&&a[0]===255&&a[1]===216);
 }
 await tap('#ctToBook');await visible();
 assert.equal(await p.locator('[data-ct-pose]').count(),6);
 await tap('[data-ct-pose="5"]');await tap('#ctGo');await wait(()=>qa.catwalk.game?.objective===5);
 await compose();assert.equal((await saved()).pages[0].bits,34);
 await tap('#ctToBook');
 if(mobile){await p.setViewportSize(viewport);await pause(220)}
 const reports=[];
 for(let i=0;i<8;i++){
   await tap('[data-ct-index="'+i+'"]');await tap('#ctGo');await wait(()=>qa.catwalk.game?.report);
   reports.push(await compose());if(i===7)await shot('leap');
   await tap('#ctKeep');assert((await saved()).pages[i].picture);
   await tap('#ctToBook');await wait(()=>document.querySelector('#ctCard img')?.naturalWidth>0);
 }
 const album=(await saved()).pages.map(a=>a.picture);
 assert.equal(new Set(album).size,8);
 await tap('#ctDaily');await shot('daily');assert.equal(await p.locator('#ctList button').count(),3);
 for(let j=0;j<3;j++){
   await tap('#ctList button:nth-child('+(j+1)+')');await tap('#ctGo');await wait(()=>qa.catwalk.game?.report);
   await compose();await tap('#ctToBook');
 }
 const b=await saved();
 assert.deepEqual(b.pages.map(a=>a.picture),album);
 assert.equal(b.won,1);assert(b.best>=246);
 await tap('#ctAll');await tap('[data-ct-index="6"]');await tap('#ctGo');await wait(()=>qa.catwalk.active);await tap('#ctBack');
 await tap('#ctFollow');await wait(()=>qa.catwalk.pets.friend?.root.visible);
 assert.equal((await saved()).friend,6);
 if(!mobile){await p.keyboard.down('s');await pause(330);await p.keyboard.up('s')}
 await pause(530);await shot('together');
 assert(await p.evaluate(()=>qa.catwalk.pets.friend.root.position.distanceTo(qa.foot)<3));
 await p.reload({waitUntil:'domcontentloaded'});await ready();
 assert.deepEqual((await saved()).pages,b.pages);
 await wait(()=>qa.catwalk.pets.friend?.root.visible);await key('h');await wait(()=>ctDesk.open);
 for(let i=0;i<8;i++){
   await tap('[data-ct-index="'+i+'"]');
   await wait(()=>document.querySelector('#ctCard img')?.naturalWidth>0);
 }
 await tap('[data-ct-index="6"]');await tap('#ctFollow');
 await wait(()=>!qa.catwalk.pets.friend);
 assert.equal((await saved()).friend,-1);
 await p.evaluate(()=>qa.catwalk.open(3,true));
 await wait(()=>qa.catwalk.game?.report);
 await tap('#ctBack');await tap('#ctExit');await wait(()=>!ctNear.hidden);
 await tap('#ctNear');await wait(()=>qa.catwalk.game?.index===3);
 await tap('#ctBack');await tap('#ctExit');assert.deepEqual(errors,[]);
 console.log('PASS',mobile?'touch':'desktop','8 cat locations, saved shots, 3 commissions, follow, reload, campus encounter',reports.map(r=>r[1]));
}catch(e){await shot('error').catch(()=>{});throw e}
finally{await browser.close();if(server.listening)server.close()}
