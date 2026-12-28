import './chrome-shutdown.mjs';
import {localGames} from '../src/together.js';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {resolve} from 'node:path';
import {mkdirSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {testSite,server} from '../web/tests/server.mjs';

const mobile=process.argv.includes('--mobile');
const folder='.tmp/basket-shared-'+(mobile?'mobile':'desktop');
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
   assert.match(await p.locator('#gbLaunch').textContent(),/双人|同屏/);
 }
 await tap('#gbLaunch');await pause(100);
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

const view=v=>p.waitForFunction(v=>party.open&&party.dataset.view===v,v);
const json=()=>p.evaluate(()=>JSON.parse(campusSave()));
const live=()=>p.waitForFunction(()=>qa.party.game?.phase==='live');
const tag=i=>'[data-bc-side="'+i+'"] ';
const move=(i,k)=>tag(i)+'[data-bc-move="'+k+'"]';
const menu=async id=>{
 await shot(id);
 const layout=await p.evaluate(()=>{
   const buttons=[...cupBasketType.children];
   return {
     bad:buttons.filter(b=>b.scrollWidth>b.clientWidth+1||!b.offsetWidth).map(b=>b.textContent),
     rows:buttons.map(b=>b.getBoundingClientRect().top+b.offsetHeight/2)
       .sort((a,b)=>a-b).filter((v,i,a)=>!i||v>a[i-1]+5).length,
     outside:cupGo.getBoundingClientRect().bottom>innerHeight
   };
 });
 assert.deepEqual(layout.bad,[]);assert(layout.rows<=2,JSON.stringify(layout));assert(!layout.outside,id);
};
async function size(w,h){await p.setViewportSize({width:w,height:h});await pause(230)}
async function play(first,advance=false){
 await tap('#cupGo');await view('play');
 assert.deepEqual(await p.evaluate(()=>[qa.party.game.first,...qa.party.game.players.map(p=>p.points)]),[first,0,0]);
 if(advance)await p.evaluate(()=>qa.party.game.left=.01);
 await live();
 assert(await p.evaluate(i=>qa.party.game.localPair&&qa.party.game.ball.owner===i&&qa.party.game.players.every(p=>!p.bot),first));
 // Predictable, favourable roll for two otherwise ordinary timed shots.
 await p.evaluate(()=>qa.party.game.random=()=>.07);
}
async function dual(){
 if(mobile){
   const both=[];
   for(let i=0;i<2;i++){
     const b=await p.locator(tag(i)+'.bcStick').boundingBox();
     both.push({id:i+1,x:b.x+b.width/2,y:b.y+b.height/2});
   }
   await to('touchStart',both);
   await to('touchMove',both.map((pt,i)=>({...pt,x:pt.x+(i?-1:1)*48})));
 }else{await down('d');await down('ArrowLeft')}
 await p.waitForFunction(()=>qa.party.game.inputs[0].x>.6&&qa.party.game.inputs[1].x<-.6);
 if(mobile)await to('touchEnd',[]);else{await up('d');await up('ArrowLeft')}
 await p.waitForFunction(()=>qa.party.game.inputs.every(s=>!s.x&&!s.y));
 if(mobile){await hit(move(0,3),move(1,3));await to('touchEnd',[])}
 else{await down('f');await down('l');await up('f');await up('l')}
 await p.waitForFunction(()=>qa.party.game.players.every(p=>!!p.motion));
 await shot('feint');
 await p.waitForFunction(()=>qa.party.game.players.every(p=>!p.motion));
}
async function jumper(i){
 const k=i?'k':'e';
 if(mobile)await hit(move(i,1));else await down(k);
 await p.waitForFunction(i=>qa.party.game.players[i].motion==='set'&&!cupRelease.hidden,i);
 assert(!await p.evaluate(i=>qa.party.game.inputs[1-i].aim,i));
 await p.waitForFunction(i=>qa.party.game.players[i].mt>=.595,i);
 if(mobile)await to('touchEnd',[]);else await up(k);
 await p.waitForFunction(i=>qa.party.game.ball.mode==='shot'&&qa.party.game.ball.owner===i,i);
 await shot('shoot'+i);
 await p.waitForFunction(i=>qa.party.game.ball.mode==='held'&&qa.party.game.ball.owner===1-i,i);
 await pause(400);
 assert(await p.evaluate(i=>qa.party.game.charts[i][0].made&&qa.party.game.players[i].points>0,i));
}
async function final(){
 await p.evaluate(()=>qa.party.game.left=.01);
 await view('summary');
 assert.equal(await p.locator('#shotReport[data-compare] canvas').count(),2);
}
try{
 const loc=mobile?await testSite():pathToFileURL(resolve(process.env.GAME||'output/九龙湖来信.html')).href;
 await p.goto(loc+'#qa',{waitUntil:'domcontentloaded',timeout:76000});await ready();await pause(300);
 const start=await json();
 await open('party:basket');await view('setup');await menu('start');
 if(mobile){
   await size(568,320);await menu('tiny');await size(844,390);await menu('wide');
 }else await tap('[data-basket-venue=gym]');
 await play(0);await pause(600);await shot('ready');
 assert(await p.evaluate(()=>{
   const a=cupPrompt.getBoundingClientRect();
   return !a.width||[...document.querySelectorAll('.bcSide')].every(el=>{
     const b=el.getBoundingClientRect();
     return a.bottom<=b.top||a.top>=b.bottom||a.right<=b.left||b.right<=a.left;
   });
 }),'callout obscures controls');
 await dual();
 if(mobile)await tap('#cupPause');else await key('p');
 await view('break');
 const tick=await p.evaluate(()=>qa.party.game.elapsed);await pause(310);assert.equal(tick,await p.evaluate(()=>qa.party.game.elapsed));
 if(mobile)await tap('#cupGo');else await key('p');
 await view('play');await jumper(0);await jumper(1);
 if(mobile){await size(390,844);await shot('portrait')}
 await final();await shot('charts');
 const one=await json();assert.deepEqual(one.partyRecords,start.partyRecords);assert.equal(one.together['party:basket'].played,1);
 await play(1,true);await jumper(1);await final();
 const duo=(await json()).together['party:basket'];
 assert.equal(duo.played,2);assert(duo.wins[1]>0);
 await tap('#cupBack');await p.waitForFunction(()=>!party.open);await pause(220);
 await key('o');await view('setup');await tap('#party [data-mode=basket]');
 await tap('[data-basket-type=practice]');await tap('#cupGo');await view('play');
 assert(await p.evaluate(()=>!qa.party.game.localPair&&!party.hasAttribute('data-shared-court')&&qa.party.game.practice&&getComputedStyle(pairCourt).display==='none'));
 await key('Escape');await tap('#cupBack');
 assert.deepEqual(errors,[]);console.log('PASS',mobile?'touch':'desktop','dual actions, shared court, replay with alternate serve, practice',duo);
}catch(e){await shot('error').catch(()=>{});console.error(errors);throw e}
finally{await browser.close();if(server.listening)server.close()}
