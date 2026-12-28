import './chrome-shutdown.mjs';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {resolve} from 'node:path';
import {mkdirSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {testSite,server} from '../web/tests/server.mjs';
const mobile=process.argv.includes('--mobile');
const folder='.tmp/arena-'+(mobile?'mobile':'desktop');
mkdirSync(folder,{recursive:true});
const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true,
 args:process.platform==='darwin'?['--enable-gpu','--use-angle=metal']:['--enable-gpu']});
const viewport=mobile?{width:390,height:844}:{width:1410,height:836};
const p=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile,offline:!mobile});
p.setDefaultTimeout(16700);
const errors=[],key=k=>p.keyboard.press(k),pause=m=>p.waitForTimeout(m);
p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
const shot=async id=>{await pause(110);await p.screenshot({path:folder+'/'+id+'.jpg',quality:95,scale:'css'})};
const tap=selector=>mobile?p.tap(selector):p.click(selector);
const cd=mobile?await p.context().newCDPSession(p):null;
const down=key=>p.keyboard.down(key),up=key=>p.keyboard.up(key);
const ctrl=(i,k)=>'[data-ba-pad="'+i+'"][data-ba-key="'+k+'"]';
const set=(k,n)=>tap('[data-ba-choice="'+k+'"][data-value="'+n+'"]');
const saved=()=>p.evaluate(()=>JSON.parse(campusSave()).ascent);
const ready=()=>p.waitForFunction(()=>qa.ascent.phase==='play'&&qa.ascent.ready);
const result=()=>p.waitForFunction(()=>qa.ascent.phase==='end',null,{timeout:43000});
const issues=[];
async function hit(...sels){
 const q=[];
 for(const s of sels){
   const b=await p.locator(s).boundingBox();assert(b,s);
   q.push({x:b.x+b.width/2,y:b.y+b.height/2,id:1+q.length});
 }
 await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:q});
}
const fingersOff=()=>cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
async function check(id,snap=true){
 if(snap)await shot(id);
 const bad=await p.evaluate(id=>{
   const list=[];
   if(booksDesk.open){
     if(booksDesk.scrollWidth>booksDesk.clientWidth+1)list.push([id,'scrollX',booksDesk.scrollWidth,booksDesk.clientWidth]);
     if(booksDesk.scrollHeight>booksDesk.clientHeight+3&&innerHeight>=375&&innerWidth>375)list.push([id,'scrollY',booksDesk.scrollHeight,booksDesk.clientHeight]);
   }
   const els=booksDesk.open?'#baMenu button':'#baOverlay button,#baScores .baSheet,#baClock';
   for(const el of document.querySelectorAll(els)){
     const r=el.getBoundingClientRect();if(!r.width)continue;
     const label=el.id||el.textContent;
     if(r.left<-1||r.right>innerWidth+1||r.top<-1||!booksDesk.open&&r.bottom>innerHeight+1)list.push([id,'bounds',label,r.left,r.right,r.bottom]);
     if(el.clientWidth+2<el.scrollWidth)list.push([id,'overflow',label,el.clientWidth,el.scrollWidth]);
     if(el.matches('button')&&!el.disabled&&r.bottom<innerHeight-4&&r.top>5&&!el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))list.push([id,'intercepted',label]);
   }
   if(!booksDesk.open)for(const el of document.querySelectorAll('.baSheet')){
     const children=[...el.children].slice(0,5);
     for(let i=0;i<5;i++)for(let j=i+1;j<5;j++){
       const rect=v=>{const q=document.createRange();q.selectNodeContents(v);return q.getBoundingClientRect()};
       const a=rect(children[i]),b=rect(children[j]);
       if(Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>3&&Math.min(a.right,b.right)-Math.max(a.left,b.left)>.7)
         list.push([id,'collision',children[i].textContent,children[j].textContent]);
     }
   }
   return list;
 },id);
 issues.push(...bad);
}
async function layout(id){
 const sizes=mobile?[[320,568],[360,800],[390,844],[428,926],[568,320],[667,375],[740,360],[844,390],[932,430],[768,1024],[1024,768]]:[[960,650],[1152,751],[1330,760],[1548,982]];
 for(const [width,height] of sizes){
   await p.setViewportSize({width,height});await pause(125);await check(id+width);
 }
 await p.setViewportSize(viewport);await pause(165);
}
async function open(duo){
 if(mobile){await tap('#pause');await tap('#openGallery')}else await key('Shift+o');
 await p.waitForSelector('#activityBook[open]');
 if(duo)await tap('#gbTabs [data-filter="同屏"]');
 else await p.fill('#gbQuery','文具枪战');
 await tap('#gbList [data-game="ascent"]');await shot(duo?'same':'gallery');await tap('#gbLaunch');
 await p.waitForSelector('#baMenu');
}
const leave=async()=>{
 if(!await p.isVisible('#booksDesk'))await tap('#baPause');
 await tap('#baExit');
 await p.waitForFunction(()=>!qa.ascent.active&&!booksDesk.open&&!document.body.classList.contains('sbPlaying'));
 assert(await p.evaluate(()=>qa.actor.root.parent===qa.scene&&qa.renderer.getContext().getError()===0));
};
try{
 const loc=mobile?await testSite():pathToFileURL(resolve(process.env.GAME||'output/九龙湖来信.html')).href;
 await p.goto(loc+'#qa',{waitUntil:'domcontentloaded',timeout:76000});
 if(mobile)await tap('#startGame');
 await p.waitForFunction(()=>window.qa&&!document.getElementById('boot'),null,{timeout:90000});
 await pause(520);
 const before=await saved();
 await open(false);await layout('menu');
 await tap('#baCourse');await check('course');
 if(mobile)await layout('course');
 for(let i=0;i<6;i++){
   await tap('[data-ba-lesson="'+i+'"]');
   assert.equal(await p.getAttribute('[data-ba-lesson="'+i+'"]','aria-pressed'),'true');
 }
 await tap('[data-ba-lesson="0"]');await tap('#baGo');await ready();
 assert(await p.evaluate(()=>qa.ascent.game.lesson===0&&qa.ascent.game.seats.every(p=>p.item===2)));
 // Force one late fall only. Leave the outcome, awarding, and advancement
 // logic, as well as the other complete match in this test, untouched.
 await p.evaluate(()=>Object.assign(qa.ascent.game.seats[1],{lives:1,y:-4888,vy:-90,on:-1,source:0,hitAt:qa.ascent.game.t}));
 await result();await check('passed');
 assert.equal((await saved()).arena.marks[0],2);
 await tap('#baGo');await ready();
 assert(await p.evaluate(()=>qa.ascent.game.lesson===1&&qa.ascent.game.seats.every(p=>p.item===5)));
 await tap('#baPause');await tap('#baSwap');assert(await p.isVisible('#baLessons'));
 await tap('#baCourse');
 const afterCourse=await saved();
 await tap('#baManual');await check('help1');await tap('#baNext');await check('help2');
 await tap('#baNext');await tap('#baNext');await check('help4');await tap('#baGo');
 await tap('#baClassic');assert(await p.isVisible('#sbGo'));await tap('#sbBattle');
 await set('stage',2);await tap('#baTry');await ready();
 for(let i=0;i<7;i++){
   if(mobile)await tap('#baRack button:nth-child('+(i+1)+')');else await key(String(i+1));
   assert.equal(await p.evaluate(()=>qa.ascent.game.seats[0].item),i);
   await tap(ctrl(0,16));await pause(395);
 }
 assert(await p.evaluate(()=>qa.ascent.game.seats[0].shots>=7));
 await layout('trial');
 if(mobile){
   await tap('#baLock');
   await p.waitForFunction(()=>qa.ascent.game.seats[0].go===16);
   await tap('#baLock');await p.waitForFunction(()=>!qa.ascent.game.seats[0].go);
 }
 await tap('#baTarget');assert.equal(await p.evaluate(()=>qa.ascent.game.dummy),1);
 await key('t');assert.equal(await p.evaluate(()=>qa.ascent.game.dummy),2);
 await tap('#baTarget');assert.equal(await p.evaluate(()=>qa.ascent.game.dummy),0);
 if(mobile)await hit(ctrl(0,2),ctrl(0,4),ctrl(0,16));
 else{await down('d');await down('w');await down('e')}
 await p.waitForFunction(()=>{const s=qa.ascent.game.seats[0];return s.go===22&&s.on<0});
 if(mobile)await fingersOff();else{await up('d');await up('w');await up('e')}
 await tap(ctrl(0,4));await p.waitForFunction(()=>qa.ascent.game.seats[0].jumps===2);
 await tap(ctrl(0,32));await p.waitForFunction(()=>qa.ascent.game.cans[0]?.age>13);
 await tap(ctrl(0,32));await p.waitForFunction(()=>qa.ascent.game.fx.some(e=>e.type==='pop'));
 await shot('soda');await tap(ctrl(0,64));
 await tap('#baPause');await check('trialpause');await tap('#baGo');await ready();
 await leave();assert.deepEqual(await saved(),afterCourse);
 await open(false);await set('mode',0);await set('stage',0);await set('rule',2);await set('lives',3);
 await tap('#baGo');await ready();
 await check('duel');await down('a');await result();await up('a');
 const snap=await saved();assert.equal(snap.arena.played,2);assert.equal(snap.played,before.played);
 await check('loss');await tap('#baWatch');await p.waitForFunction(()=>qa.ascent.phase==='review');await shot('review');
 await result();assert.deepEqual(await saved(),snap);await tap('#baGo');await ready();
 assert(await p.evaluate(()=>qa.ascent.game.seats[0].lives===3));await leave();
 await open(true);await set('mode',1);await set('stage',1);await set('rule',0);await set('lives',7);
 await tap('#baGo');await ready();
 assert(await p.evaluate(()=>qa.ascent.game.localPair&&qa.ascent.game.people===2));
 await layout('four');
 if(mobile)await hit(ctrl(0,16),ctrl(1,16));else{await down('e');await down('j')}
 await p.waitForFunction(()=>qa.ascent.game.seats.slice(0,2).every(p=>p.go===16&&p.shots));
 if(mobile)await fingersOff();else{await up('j');await up('e')}
 await tap(ctrl(0,32));await tap(ctrl(1,64));await shot('pair');
 await tap('#baPause');assert(await p.evaluate(()=>qa.ascent.game.seats.every(p=>!p.go)));await check('pairpause');
 await tap('#baSwap');await set('mode',2);await set('stage',2);await set('rule',1);await tap('#baGo');await ready();
 await check('team');assert.deepEqual(await p.evaluate(()=>qa.ascent.game.seats.map(p=>p.team)),[0,0,1,1]);
 await leave();
 await open(false);await set('mode',1);await set('rule',0);await set('lives',3);await tap('#baGo');await ready();
 await p.evaluate(()=>Object.assign(qa.ascent.game.seats[0],{lives:1,y:-4200,vy:-100,on:-1}));
 await tap('#baFast');await check('spectate');
 assert.match(await p.innerText('#baFast'),/3/);assert(!await p.isVisible('#baHands'));
 const start=await p.evaluate(()=>qa.ascent.game.t);await pause(582);
 assert(await p.evaluate(()=>qa.ascent.game.t)>start+49);
 await leave();assert.deepEqual(errors,[]);
 console.log('layout',JSON.stringify(issues));assert.deepEqual(issues,[]);
 console.log('PASS book fight',mobile?'touch':'keys','solo, practice, replay, save, rematch, pair FFA, co-op and exit');
}catch(e){
 await shot('error').catch(()=>{});console.log('issues',JSON.stringify(issues));console.log('errors',errors);
 console.log('step',await p.evaluate(()=>[qa.ascent.phase,qa.ascent.game?.t,qa.ascent.game?.seats.map(v=>[v.x,v.y,v.go,v.tossed,v.shots,v.jumps])]).catch(()=>{}));throw e;
}finally{await browser.close();if(server.listening)server.close()}
