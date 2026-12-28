import {localGames} from '../src/together.js';
import {pilot} from './books-pilot.mjs';
import './chrome-shutdown.mjs';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {resolve} from 'node:path';
import {mkdirSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {testSite,server} from '../web/tests/server.mjs';

const mobile=process.argv.includes('--mobile');
const folder='.tmp/books-'+(mobile?'mobile':'desktop');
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


const cd=mobile?await p.context().newCDPSession(p):null;
const down=key=>p.keyboard.down(key),up=key=>p.keyboard.up(key);
async function open(id,find=false,solo=false){
 if(mobile){await tap('#pause');await tap('#openGallery')}else await key('Shift+o');
 await p.waitForSelector('#activityBook[open]');
 if(!solo){
   if(find)await p.fill('#gbQuery','同屏');
   else await tap('#gbTabs [data-filter="同屏"]');
   assert.equal(await p.locator('#gbList button').count(),Object.keys(localGames).length);
 }
 await tap('#gbList [data-game="'+id+'"]');
 if(!solo){
   await shot(id+'-gallery');
   assert.match(await p.locator('#gbLaunch').textContent(),/双人/);
 }
 await tap('#gbLaunch');await pause(100);
 if(id==='ascent')await tap('#baClassic');
}
async function to(type,points){
 await cd.send('Input.dispatchTouchEvent',{type,touchPoints:points});
}
async function hit(...sels){
 const q=[];
 for(const s of sels){
   const b=await p.locator(s).boundingBox();assert(b,s);
   q.push({x:b.x+b.width/2,y:b.y+b.height/2,id:1+q.length});
 }
 return to('touchStart',q);
}
const json=()=>p.evaluate(()=>JSON.parse(campusSave()));
const read=()=>p.evaluate(()=>qa.ascent.game);
const awake=()=>p.waitForFunction(()=>qa.ascent.ready&&qa.ascent.phase==='play');
const over=()=>p.waitForFunction(()=>qa.ascent.phase==='end',null,{timeout:62000});
const buttons=(i,v)=>'[data-sb-pad="'+i+'"][data-sb-key="'+v+'"]';
const allIssues=[];
async function check(id){
 await shot(id);
 allIssues.push(...await p.evaluate(id=>{
   const list=[];
   // The heading is a full-width flex child. Test the glyph runs side by
   // side in phone landscape, not the empty space following the title.
   function textBox(el){
     const range=document.createRange();range.selectNodeContents(el);
     return range.getBoundingClientRect();
   }
   const a=textBox(sbByline),b=textBox(sbTitle);
   if(a.width&&a.right>b.left&&a.left<b.right&&a.bottom>b.top&&a.top<b.bottom)list.push([id,'title overlaps mode']);
   for(const item of document.querySelectorAll('#booksHud button,#sbHint,#sbBand,#sbTimer,#booksDesk')){
     const r=item.getBoundingClientRect();
     if(!r.width)continue;
     if(r.left<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5||r.top<-.5)list.push([id,'offscreen',item.id||item.outerHTML.slice(0,85)]);
     if(item.matches('button')&&!booksDesk.open&&!item.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)))list.push([id,'blocked',item.outerHTML.slice(0,80)]);
   }
   for(const el of [booksDesk,booksHud,sbWrap,sbHands,sbHint]){
     if(!el.clientWidth)continue;
     if(el.scrollWidth>el.clientWidth+1)list.push([id,'clipped',el.id,el.scrollWidth,el.clientWidth]);
   }
   return list;
 },id));
}
async function exit(){
 if(!await p.isVisible('#booksDesk'))await tap('#sbPause');
 await tap('#sbExit');
 await p.waitForFunction(()=>!qa.ascent.active&&!booksDesk.open);
 assert(await p.evaluate(()=>!document.body.classList.contains('sbPlaying')&&qa.actor.root.parent===qa.scene&&!qa.renderer.getContext().getError()));
}
async function flip(landscape){
 if(mobile){await p.setViewportSize(landscape?{width:892,height:412}:viewport);await pause(220)}
}
try{
 const loc=mobile?await testSite():pathToFileURL(resolve(process.env.GAME||'output/九龙湖来信.html')).href;
 await p.goto(loc+'#qa',{waitUntil:'domcontentloaded',timeout:76000});await ready();await pause(450);
 await open('ascent',false,true);
 for(let j=3;j>=0;j--){
    await tap('[data-sb-mode="'+j+'"]');await check('setup-'+j);
    assert(await p.evaluate(()=>sbPoster.complete&&sbPoster.naturalWidth>300));
 }
 if(mobile)for(const [width,height] of [[320,568],[568,320],[844,390],[768,1024],[412,892]]){
   await p.setViewportSize({width,height});await check('setup'+width);
 }
 await tap('#sbGo');await awake();await check('ready');
 let g=await read();assert.equal(g.t,0);assert.equal(g.camp,0);assert(!g.team);
 if(mobile)await hit(buttons(0,1),buttons(0,4));else{await down('a');await down('Space')}
 await p.waitForFunction(()=>qa.ascent.game.seats[0].flying);
 await shot('wings');
 if(mobile)await to('touchEnd',[]);else{await up('a');await up('Space')}
 await tap(buttons(0,16));
 await p.waitForFunction(()=>{const s=qa.ascent.game.seats[0];return s.falls>0&&s.on===0});
 assert.equal((await read()).penalty,90);
 await tap('#sbPause');await check('paused');
 const time=(await read()).t;await pause(260);assert.equal((await read()).t,time);
 await tap('#sbGo');await awake();await pilot(p);
 await p.waitForFunction(()=>qa.ascent.game.camp===4,null,{timeout:25000});
 await tap('#sbPause');await check('camp');await exit();
 const checkpt=(await json()).ascent.check;
 assert.equal(checkpt.camp,4);assert.equal(checkpt.falls,1);
 await p.reload({waitUntil:'domcontentloaded'});await ready();await pause(300);
 await open('ascent',false,true);
 assert.match(await p.innerText('#sbGo'),/继续/);assert(await p.isVisible('#sbNew'));
 await tap('#sbGo');await awake();
 g=await read();assert.equal(g.camp,4);assert.equal(g.t,checkpt.t);assert.equal(g.seats[0].on,4);
 await check('bookmark');await pilot(p);await over();await check('result');
 let data=(await json()).ascent;
 assert.equal(data.check,null);assert.equal(data.played,1);assert.equal(data.ghost[0],null);
 await tap('#sbGo');await awake();assert.equal((await read()).camp,0);
 await pilot(p,0,9);await over();await check('result2');
 data=(await json()).ascent;
 assert.equal(data.played,2);assert(data.ghost[0]?.length>10);assert.equal(data.found[0],3);
 await tap('#sbChange');await check('ghost');await tap('#sbGo');await awake();
 assert(await p.evaluate(()=>qa.ascent.flight));await key('Space');await pause(600);await check('chasing');
 await exit();
 await open('ascent');await check('pair-setup');await tap('#sbGo');await awake();await check('pair');
 await flip(true);await check('pair-wide');await flip(false);
 if(mobile){await hit(buttons(0,4),buttons(1,4))}else{await down('Space');await down('Enter')}
 await p.waitForFunction(()=>qa.ascent.game.seats.every(s=>s.on<0&&(s.go&4)));
 if(mobile)await to('touchEnd',[]);else{await up('Space');await up('Enter')}
 await p.waitForFunction(()=>qa.ascent.game.seats.every(s=>!s.go&&s.on===0));
 await pilot(p);
 await p.waitForFunction(()=>qa.ascent.game.seats[0].on===4,null,{timeout:20000});
 await check('pair-wait');
 if(mobile)await tap(buttons(0,8));else await key('e');
 await p.waitForFunction(()=>qa.ascent.game.seats[0].link>0);
 await check('pair-invite');
 if(mobile)await tap(buttons(1,8));else await key('m');
 await p.waitForFunction(()=>qa.ascent.game.seats[1].haul>0);await shot('pair-rope');
 await p.waitForFunction(()=>qa.ascent.game.camp===4);
 await pilot(p,1,22);await over();await check('pair-result');
 g=await read();assert(g.localPair&&g.reason==='top'&&g.seats[0].saved===1);
 const s=await json();assert.equal(s.together.ascent.played,1);assert.equal(s.together.ascent.best,g.score);
 assert.deepEqual(s.ascent,data);
 await tap('#sbGo');await awake();assert.equal((await read()).seats[0].saved,0);
 await exit();
 assert.deepEqual(errors,[]);assert.deepEqual(allIssues,[]);
 console.log('PASS',mobile?'touch':'keyboard','glide, fall, restore, 3 feathers, personal ghost, shared rescue, win and rematch',g.score,g.t);
}catch(e){
 await shot('error').catch(()=>{});console.log(allIssues,errors,await read().then(g=>g?.seats).catch(()=>{}));throw e;
}finally{await browser.close();if(server.listening)server.close()}
