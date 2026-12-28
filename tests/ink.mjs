import './chrome-shutdown.mjs';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {resolve} from 'node:path';
import {mkdirSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {testSite,server} from '../web/tests/server.mjs';

const mobile=process.argv.includes('--mobile');
const folder='.tmp/ink-'+(mobile?'mobile':'desktop');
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
try{
 const site=mobile?await testSite()+'?mode=lite':pathToFileURL(resolve(process.env.GAME||'output/九龙湖来信.html')).href;
 await p.goto(site+'#qa',{waitUntil:'domcontentloaded',timeout:76000});await ready();
 const go=id=>tap('[data-ink="'+id+'"]');
 const game=()=>p.evaluate(()=>qa.sketch.game);
 const phase=async k=>p.waitForFunction(k=>qa.sketch.phase===k,k);
 const load=()=>p.evaluate(()=>JSON.parse(campusSave()).sketch);
 const enter=async()=>{await tap('#handsetToggle');await route('leisure:all');await route('ink');await phase('menu')};
 const captures=mobile?[[320,568],[568,320],[390,844],[844,390],[412,892]]:[[800,600],[1280,720],[1320,780]];
 const check=async label=>{
   for(const [width,height] of captures){
     await p.setViewportSize({width,height});await pause(85);
     const issues=await p.evaluate(()=>{
       const d=inkDesk,bad=[];
       for(const o of [d,ikSide,ikNote,ikBanner,...d.querySelectorAll('button')]){
         if(!o.offsetWidth)continue;
         if(o.scrollWidth>o.clientWidth+2||o===d&&o.scrollHeight>o.clientHeight+2)
           bad.push([o.id||o.dataset.ink,o.scrollWidth-o.clientWidth,o.scrollHeight-o.clientHeight]);
       }
       return bad;
     });
     assert.deepEqual(issues,[],label+' '+width+'x'+height);
     await shot(label+width);
   }
 };
 await enter();await check('menu');await go('day');await phase('guess');
 const first=await game();
 await check('guess');
 for(let n=0;n<6;n++){
   const {answer,choices}=await game();
   assert.equal(choices.length,6);
   const id=choices.indexOf(answer);assert(id>-1);
   if(!n){await go('hint');await go('guess'+((id+1)%6));await shot('hint')}
   if(mobile)await go('guess'+id);else await key(String(id+1));
   await phase('show');if(n===0)await shot('correct');
   await go('next');
 }
 await phase('result');await shot('result');
 const s=await load();assert.equal(s.correct,6);assert.equal(s.learned.length,6);assert(s.day===s.best&&s.day>450);
 await go('again');assert.equal((await game()).answer,first.answer);
 await go('skip');await go('home');await go('accept');await go('album');await shot('album');await go('home');
 await go('studio');await check('paint');await go('size2');await go('color2');
 async function draw(){
   const b=await p.locator('#ikPaper').boundingBox();
   const at=(x,y)=>[b.x+b.width*x,b.y+b.height*y];
   if(mobile){
     await p.touchscreen.tap(...at(.4,.55));await p.touchscreen.tap(...at(.65,.55));
   }else{
     await p.mouse.move(...at(.23,.4));await p.mouse.down();await p.mouse.move(...at(.35,.2),{steps:8});
     await p.mouse.move(...at(.6,.4),{steps:6});await p.mouse.up();await p.mouse.click(...at(.45,.6));
   }
 }
 await draw();const painted=(await load()).lines;
 assert.equal(painted.length,2);assert.deepEqual(painted[0].slice(0,2),[2,2]);
 await go('undo');assert.equal((await load()).lines.length,1);
 await go('redo');assert.deepEqual((await load()).lines,painted);
 await go('color10');await draw();await go('undo');await go('undo');await shot('drawing');
 const download=p.waitForEvent('download');await go('print');assert((await download).suggestedFilename().endsWith('.jpg'));
 await go('home');await go('share');await go('players3');await go('begin');
 for(let n=0;n<3;n++){
   await phase('hand');await go('take');await phase('choose');await go('pick0');
   await phase('draw');await draw();await go('pass');await phase('relay');
   assert(await p.evaluate(()=>ikPaper.hidden&&ikVeil.offsetWidth>90));
   if(n===0)await shot('relay');
   await go('take');const {answer,choices}=await game();const k=choices.indexOf(answer);
   if(n===1){await go('guess'+((k+1)%6));await go('guess'+((k+2)%6))}
   else await go('guess'+k);
   await go('next');
 }
 await phase('result');const g=await game();assert.equal(g.correct,2);assert.equal(g.score,200);
 assert.deepEqual((await load()).lines,painted);
 await go('home');await go('studio');await shot('restored');await go('clear');await go('back');
 assert.deepEqual((await load()).lines,painted);await go('clear');await go('accept');assert.deepEqual((await load()).lines,[]);
 await tap('#inkClose');await p.waitForFunction(()=>!inkDesk.open&&!qa.keys.size);
 assert.deepEqual(errors,[]);
 console.log('PASS',mobile?'mobile':'desktop','six correct, replay, mistakes, handoff, saved sketch, download');
}catch(e){console.log(errors);await shot('error').catch(()=>{});throw e}
finally{await browser.close();if(server.listening)server.close()}
