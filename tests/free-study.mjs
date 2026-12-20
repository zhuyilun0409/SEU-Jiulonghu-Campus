// Exercise the packaged clients without visiting the university or using an account.
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {server,testSite} from '../web/tests/server.mjs';
import {teachingPorches} from '../src/academics.js';
import {studyAreas} from '../src/free-study.js';

const mobile=process.argv.includes('--mobile'),mode=mobile?'touch':'desktop';
const out=process.env.SHOTS||'.tmp/free-study';
mkdirSync(out,{recursive:true});
const site='https://cvs.seu.edu.cn/',visits=[],errors=[];
const porch=studyAreas([]);
for(const [name,x,z] of teachingPorches){
  assert(porch({x,y:0,z}),name);
  assert(!porch({x,y:4,z}),name+' upper floor');
}
const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true,
  args:process.platform==='darwin'?['--use-angle=metal','--enable-gpu']:['--enable-gpu']});
const ctx=await browser.newContext({acceptDownloads:false,serviceWorkers:'block',isMobile:mobile,hasTouch:mobile,
  viewport:mobile?{width:390,height:844}:{width:1440,height:900},reducedMotion:'reduce'});
await ctx.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{
  async writeText(value){
    if(window.noCopy)throw new Error('Clipboard blocked');
    window.copiedURL=value;
  }
}}));
const p=await ctx.newPage();
p.on('pageerror',e=>errors.push(e.message));
p.setDefaultTimeout(13000);
const tap=selector=>mobile?p.tap(selector):p.click(selector);
const wait=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
const shot=async name=>{await wait();await p.screenshot({path:out+'/'+mode+'-'+name+'.jpg',quality:94,scale:'css',style:'#notice{visibility:hidden}'})};
const visible=id=>p.locator(id).isVisible();
async function checkButton(){
  await p.waitForSelector('#freeStudy');
  const obstruction=await p.evaluate(()=>{
    const button=document.getElementById('freeStudy'),r=button.getBoundingClientRect();
    const visible=button.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    const overlaps=[...document.querySelectorAll('#hud button,#radar,#target,#stick,#place,#time')].filter(el=>{
      const b=el.getBoundingClientRect();
      return b.width>0&&b.height>0&&getComputedStyle(el).visibility==='visible'&&
        Math.min(r.right,b.right)-Math.max(r.left,b.left)>2&&Math.min(r.bottom,b.bottom)-Math.max(r.top,b.top)>2;
    }).map(el=>el.id);
    return {visible,inside:r.left>=0&&r.right<=innerWidth+1&&r.top>=0&&r.bottom<=innerHeight+1&&r.height>=43,overlaps}
  });
  assert.deepEqual(obstruction,{visible:true,inside:true,overlaps:[]});
}
async function go(name){
  assert(await p.evaluate(name=>qa.teleport(qa.places.find(x=>x[0]===name)),name),name);
  await wait();
}
async function progress(){
  return p.evaluate(()=>({term:qa.state.term,room:qa.state.interior?.id,x:qa.foot.x,z:qa.foot.z,hour:qa.state.hour}));
}
async function openClass(useKey=false){
  const n=visits.length;
  const popup=ctx.waitForEvent('page',{timeout:7500});
  const before=await progress(),start=p.url();
  if(useKey)await p.keyboard.press('y');else await tap('#freeStudy');
  const tab=await popup;
  await tab.waitForURL(site,{waitUntil:'domcontentloaded',timeout:7500});
  assert.equal(tab.url(),site);assert(await tab.evaluate(()=>window.opener===null&&!document.referrer));
  assert.deepEqual(visits.slice(n),[{url:site,method:'GET',referrer:'',body:null}]);
  await tab.close();await p.bringToFront();
  assert.equal(p.url(),start);
  await p.waitForSelector('#studyBreak[open]');
  assert.equal(await p.inputValue('#studyURL'),site);
  assert.equal(await p.locator('#studyBreak input[type=password]').count(),0);
  await p.keyboard.press('y');assert.equal(visits.length,n+1);
  await shot(mobile&&p.viewportSize().width>p.viewportSize().height?'return-wide':'return');
  await p.evaluate(blocked=>{window.copiedURL='';window.noCopy=blocked},useKey);
  await tap('#studyCopy');
  await p.waitForFunction(()=>/已复制|已选中/.test(document.getElementById('studyFeedback').textContent));
  assert.equal(await p.evaluate(()=>window.copiedURL),useKey?'':site);
  if(useKey)assert.equal(await p.evaluate(()=>window.getSelection().toString()),site);
  if(useKey)await p.keyboard.press('Escape');else await tap('#studyResume');
  await p.waitForSelector('#studyBreak',{state:'hidden'});await wait();
  const after=await progress();
  assert.deepEqual(after.term,before.term);
  assert.equal(after.room,before.room);assert.equal(after.hour,before.hour);
  // Allow millimetres of settling in the physics controller after unpausing.
  assert(Math.hypot(after.x-before.x,after.z-before.z)<.01);
  assert.equal(visits.length,n+1);
}
try{
  const entry=mobile?await testSite():pathToFileURL(resolve(process.env.GAME||'output/九龙湖来信.html')).href;
  await ctx.route('https://**/*',async route=>{
    const req=route.request();
    visits.push({url:req.url(),method:req.method(),referrer:req.headers().referer||'',body:req.postData()});
    await route.fulfill({status:200,contentType:'text/html',body:'<!doctype html><title>Local navigation test</title>'});
  });
  await p.goto(entry+'#qa',{waitUntil:'domcontentloaded',timeout:65000});
  if(mobile)await tap('#startGame');
  await p.waitForFunction(()=>!!window.qa&&!document.querySelector('#welcome:not([hidden])'),null,{timeout:85000});
  await p.evaluate(()=>{qa.state.cycle=false;qa.state.hour=15.42});
  await wait();assert(!await visible('#freeStudy'));
  await p.keyboard.press('y');assert.equal(visits.length,0);
  await tap('#radar');await p.fill('#poiQuery','东大云课堂');
  assert.equal(await p.locator('#places button:visible').count(),9);
  await p.keyboard.press('y');assert.equal(visits.length,0);
  await tap('#atlas .close');
  if(mobile)await tap('#blink');else await p.keyboard.press('x');
  await p.fill('#blinkQuery','自由上课');
  const item='.blinkItem[data-key="out-教学楼1"]';
  await p.waitForSelector(item);
  assert.equal(await p.locator('.blinkItem[data-key^="out-教学楼"]:visible').count(),8);
  await tap(item);assert.match(await p.innerText('#blinkHint'),/自由上课/);
  await tap('#blinkGo');await p.waitForSelector('#blinkWindow[open]',{state:'hidden'});
  await checkButton();assert.equal(await p.innerText('#academyLabel'),'进入教一');
  assert.equal(visits.length,0);await shot('door');
  console.log('PASS search, independent interaction at J1, no automatic navigation',mode);
  await openClass(!mobile);
  await p.evaluate(()=>{qa.state.pin=qa.places.find(p=>p[0]==='南门')});
  await p.waitForSelector('#target');await checkButton();await shot('pin');
  if(mobile){
    for(const [width,height] of [[320,568],[568,320],[844,390],[768,1024],[1024,768],[390,844]]){
      await p.setViewportSize({width,height});await wait();await checkButton();
      if(width===568)await shot('compact');
    }
  }else{
    for(const [width,height] of [[740,480],[790,590],[960,600],[1024,768],[1440,900]]){
      await p.setViewportSize({width,height});await p.waitForTimeout(350);await checkButton();
      for(const id of ['quickParty','quickDuel']){
        assert(await visible('#'+id+' kbd'));
        await p.click('#'+id,{trial:true});
      }
      await p.click('#handsetToggle',{trial:true});
    }
    console.log('PASS campus shortcuts beside study, navigation and phone controls');
  }
  await p.evaluate(()=>{qa.state.pin=null});
  if(mobile)await tap('#academyUse');else await p.keyboard.press('e');
  await p.waitForFunction(()=>qa.state.interior?.id==='teaching'&&!qa.hall.busy);
  await checkButton();await shot('inside');await openClass();
  if(mobile){
    await p.setViewportSize({width:844,height:390});await wait();
    await checkButton();await shot('landscape');await openClass();
  }
  await p.evaluate(()=>{
    qa.state.yaw=0;qa.keys.add('KeyW');
    for(let i=0;i<54;i++)qa.tick();
    qa.keys.clear();for(let i=0;i<15;i++)qa.tick();
  });
  await tap('#rest');await p.waitForFunction(()=>qa.indoor.activity==='lesson0'&&qa.indoor.time>.94);
  await checkButton();await shot('seated');await openClass(!mobile);
  assert.equal(await p.evaluate(()=>qa.indoor.activity),'lesson0');
  await tap('#rest');await p.waitForFunction(()=>!qa.indoor.activity);
  for(const id of ['exam','lecture','classroom']){
    await p.evaluate(id=>qa.enterRoom(id),id);
    await checkButton();assert(await visible('#freeStudy'));
  }
  await p.evaluate(()=>qa.enterRoom('library'));await wait();assert(!await visible('#freeStudy'));
  console.log('PASS browser handoff, no opener, no referral, non-progress return, interiors',mode);
  for(const label of [...Array.from({length:8},(_,i)=>'教学楼'+(i+1)),'纪忠楼南门']){
    await go(label);await checkButton();
    if(label==='教学楼3')await shot('third');
  }
  await go('教学楼3');await p.keyboard.press('g');await wait();assert(!await visible('#freeStudy'));
  await go('南门');assert(!await visible('#freeStudy'));await p.keyboard.press('y');
  await go('教学楼1');await checkButton();
  const count=visits.length;
  await p.evaluate(()=>{
    window.classCalls=[];
    Object.defineProperty(window,'webkit',{configurable:true,value:{messageHandlers:{courseSite:{
      postMessage:async message=>{window.classCalls.push(message);return !window.blockBrowser}
    }}}});
  });
  await tap('#freeStudy');await p.waitForSelector('#studyBreak[open]');
  assert.deepEqual(await p.evaluate(()=>window.classCalls),['open']);assert.equal(visits.length,count);
  await tap('#studyResume');
  await p.evaluate(()=>{window.blockBrowser=true});
  await checkButton();await tap('#freeStudy');
  await p.waitForFunction(()=>document.getElementById('studyFeedback').textContent.includes('未能启动'));
  await tap('#studyBreak .studyHead .close');assert.equal(visits.length,count);
  assert.deepEqual(errors,[]);
  console.log('PASS 8 halls, lecture hall, visibility, fixed Mac bridge request',mode);
}catch(e){
  console.error('state',await p.evaluate(()=>({where:window.qa?.foot.toArray(),place:document.getElementById('studyPlace')?.textContent,
    dialogs:[...document.querySelectorAll('dialog[open]')].map(d=>d.id),error:document.getElementById('boot')?.textContent?.slice(-100)})).catch(()=>null),errors.slice(0,3));
  await shot('error').catch(()=>{});throw e;
}finally{await browser.close();if(server.listening)server.close()}
