import './chrome-shutdown.mjs';
import {localGames} from '../src/together.js';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {resolve} from 'node:path';
import {mkdirSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {testSite,server} from '../web/tests/server.mjs';

const mobile=process.argv.includes('--mobile');
const folder='.tmp/football-'+(mobile?'mobile':'desktop');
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

const view=k=>p.waitForFunction(k=>qa.football?.phase===k&&(k==='play'?qa.football.ready:fcDesk.open),k);
const current=()=>p.evaluate(()=>JSON.parse(campusSave()).football);
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,250))});
async function check(name){
 const errs=await p.evaluate(()=>{
   const bad=[];
   const root=fcDesk.open?fcDesk:fcHud;
   for(const b of root.querySelectorAll('button,.fcStick,#fcBand')){
     if(!b.offsetWidth)continue;
     const r=b.getBoundingClientRect(),id=b.id||b.dataset.fck||b.className;
     if(r.left<-.5||r.right>innerWidth+.5||r.width<23||r.height<23)bad.push([id,'size',r.width,r.left]);
     if(root===fcHud&&(r.top<0||r.bottom>innerHeight+.5))bad.push([id,'height',r.top,r.height]);
     if(b.scrollWidth>b.clientWidth+2)bad.push([id,'crop']);
     if(root===fcHud&&b.tagName==='BUTTON'&&!b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))bad.push([id,'covered']);
   }
   return bad;
 });
 await shot(name);assert.deepEqual(errs,[],name);
}
const resize=async(width,height)=>{await p.setViewportSize({width,height});await pause(216)};
async function playToEnd(){
 const result=await p.evaluate(()=>{
   const f=qa.football,w=f.world,g=f.game,normal=w.draw;
   const prev=[new Set(),new Set()];
   const layout=[['KeyD','KeyA','KeyW','KeyS','KeyQ','KeyE','Space','KeyF'],['ArrowRight','ArrowLeft','ArrowUp','ArrowDown','KeyJ','KeyK','KeyI','KeyL']];
   let loops=0;
   w.draw=()=>{};
   try{
     for(;loops<3500&&f.phase==='play';loops++){
       for(let j=0;j<(g.localPair?2:1);j++){
         const p=g.line[g.control[j]],d=p.team?-1:1,b=g.ball,hold=b.owner===p.n;
         const next=new Set();
         const [r,l,u,v,q,e,s,c]=layout[j];
         if(g.stage==='play'){
           if(hold){
             if(Math.abs(p.z)>2.76)next.add(p.z>0?u:v);
             if(p.x*d<10.67){next.add(d>0?r:l);next.add(s)}
             else if(p.charge<27){next.add(e);next.add(p.z>0?u:v)}
           }else{
             if(Math.abs(b.x-p.x)>.22)next.add(b.x>p.x?r:l);
             if(Math.abs(b.z-p.z)>.22)next.add(b.z>p.z?v:u);
             if(Math.hypot(b.x-p.x,b.z-p.z)<1.4&&b.owner>=0&&!p.reach)next.add(e);
             next.add(s);
           }
         }
         for(const code of prev[j])if(!next.has(code))f.keyup({code});
         for(const code of next)if(!prev[j].has(code))f.keydown({code});
         prev[j]=next;
       }
       f.frame(4/60,false);
     }
   }finally{w.draw=normal}
   return [f.phase,loops,g.score,f.tape.clips.length,qa.renderer.getContext().getError()];
 });
 console.log('match',result);
 assert.equal(result[0],'end');assert.equal(result[4],0);
 return result;
}
try{
 const loc=mobile?await testSite()+'?mode=lite':pathToFileURL(resolve(process.env.GAME||'output/九龙湖来信.html')).href;
 await p.goto(loc+'#qa',{waitUntil:'domcontentloaded',timeout:76000});await ready();await pause(208);
 await p.evaluate(()=>qa.teleport(['桃园三人足球',970,-276,.02]));
 await p.waitForFunction(()=>!academyUse.hidden&&academyLabel.innerText.includes('足球'));
 await shot('stand');if(mobile)await tap('#academyUse');else await key('e');
 await view('menu');await check('menu');
 await tap('#fcLeaveMenu');await open('football');await view('menu');await check('local');
 await tap('#fcGo');await view('play');
 if(mobile){
   for(const [w,h] of [[320,568],[568,320],[390,844],[844,390]]){
     await resize(w,h);await check('duo'+w);
   }
   await hit('.fcP0 [data-fck="32"]','.fcP1 [data-fck="128"]');
   await pause(156);
   assert.deepEqual(await p.evaluate(()=>qa.football.game.held),[32,128]);
   await to('touchEnd',[]);
 }else{
   await down('d');await down('ArrowLeft');await down('Space');await down('i');await pause(230);
   assert.deepEqual(await p.evaluate(()=>qa.football.game.held),[18,17]);
   await up('d');await up('ArrowLeft');await up('Space');await up('i');
 }
 await check('duoStart');await tap('#fcCamera');await check('full');
 await tap('#fcPause');await view('pause');
 assert.deepEqual(await p.evaluate(()=>qa.football.game.held),[0,0]);
 await tap('#fcGo');await view('play');
 await playToEnd();await check('duoEnd');assert.equal((await current()).played,0);
 await tap('#fcGo');await view('play');assert.equal(await p.evaluate(()=>qa.football.game.first),1);
 await tap('#fcPause');await tap('#fcChange');await tap('[data-fc-mode="2"]');await tap('#fcGo');await view('play');
 assert(await p.evaluate(()=>qa.football.game.team));await check('partners');await tap('#fcPause');await tap('#fcExit');
 await open('football',false,true);await view('menu');await tap('#fcGo');await view('play');
 if(mobile){await resize(390,844);await check('portrait');await resize(844,390)}
 await tap('#fcCamera');await check('close');await tap('#fcCamera');await check('wide');await tap('#fcCamera');
 const match=await playToEnd();await shot('final');
 assert.equal((await current()).played,1);assert(match[3]>0);
 await tap('#fcReplay');await check('review');await tap('#fcPlay');
 const t=await p.evaluate(()=>qa.football.elapsed);
 await pause(240);assert.equal(await p.evaluate(()=>qa.football.elapsed),t);
 await tap('#fcSwitch');await check('net');await tap('#fcRateKey');await tap('#fcSwitch');await check('runner');
 await tap('#fcNext');await tap('#fcDone');await view('end');await tap('#fcExit');
 await p.waitForFunction(()=>!fcDesk.open&&!qa.football.active&&!qa.keys.size);
 await p.evaluate(()=>{qa.football.open();document.querySelector('[data-fc-mode="2"]').click();fcGo.click()});
 await view('play');assert(await p.evaluate(()=>qa.football.game.practice));await tap('#fcPause');await tap('#fcExit');
 assert.equal((await current()).played,1);assert.deepEqual(errors,[]);
 console.log('PASS',mobile?'touch':'desktop','entry, 3v3, roles, pair, rematch, practice, 3 cameras, replay, scores, exit');
}catch(e){
 console.log('stage',await p.evaluate(()=>[qa?.football?.phase,qa?.football?.game?.t,fcDesk.open,academyLabel.textContent]).catch(()=>{}),errors);
 await shot('error').catch(()=>{});throw e;
}finally{await browser.close();if(server.listening)server.close()}
