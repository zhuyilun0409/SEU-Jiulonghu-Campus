// Use the shipped clients and normal input paths. No game saves or public
// rooms are used. Only the test browser can see the projection diagnostics.
import './chrome-shutdown.mjs';
import {chromium} from 'playwright-core';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
import {testSite,server} from '../web/tests/server.mjs';
import {eye} from '../src/range/plan.js';

const mobile=process.argv.includes('--mobile'),mode=mobile?'touch':'desktop';
const folder=process.env.SHOTS||'.tmp/range-shots';
mkdirSync(folder,{recursive:true});
const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true,
  args:process.platform==='darwin'?['--use-angle=metal','--enable-gpu']:['--enable-gpu']});
const ctx=await browser.newContext({offline:!mobile,serviceWorkers:'block',acceptDownloads:false,
  viewport:mobile?{width:390,height:844}:{width:1440,height:900},isMobile:mobile,hasTouch:mobile});
const p=await ctx.newPage(),errors=[],cdp=mobile?await ctx.newCDPSession(p):null;
p.on('pageerror',e=>errors.push(e.message));
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(-160))});
p.setDefaultTimeout(10500);
const tap=s=>mobile?p.tap(s):p.click(s);
const press=code=>p.keyboard.press(code);
const wait=()=>p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())))));
const state=()=>p.evaluate(()=>qa.range.snapshot());
const shot=async id=>{
  await wait();
  await p.screenshot({path:folder+'/'+mode+'-'+id+'.jpg',quality:95,style:'#notice{visibility:hidden}',scale:'css'});
};
const ready=()=>p.waitForFunction(()=>!!window.qa&&!document.querySelector('#welcome:not([hidden]),#titleScreen'),null,{timeout:85000});
const view=v=>p.waitForFunction(v=>qa.range.snapshot().view===v,v);
const current=()=>p.evaluate(()=>[qa.foot.x,qa.foot.z,qa.state.hour,qa.state.term.stage,qa.state.gender,qa.state.zoom]);
async function checkCampus(before){
  const after=await current();
  assert.deepEqual(after.slice(2),before.slice(2));
  // Allow the character controller to finish settling at the apron.
  assert(Math.hypot(before[0]-after[0],before[1]-after[1])<.01);
}
const atLine=async()=>{
  await p.waitForSelector('#academyUse');
  assert.match(await p.innerText('#academyLabel'),/打靶/);
};
const enter=async()=>{
  if(mobile)await tap('#academyUse');else await press('e');
  await view('setup');await p.waitForSelector('#rangeStart');await wait();
};
const start=async()=>{
  await tap('#rangeStart');await view('play');await wait();
  if(!mobile)await p.mouse.move(665,426);
};
const centre=async id=>{
  const b=await p.locator(id).boundingBox();
  assert(b&&b.width>30&&b.height>30,id);
  return {x:b.x+b.width/2,y:b.y+b.height/2};
};
const touch=(type,...points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points});
const aim=async(x,y)=>{
  const g=await state(),px=g.metresPerPixel*(mobile?1.28:1);
  const dx=Math.round((x-g.x)/px),dy=Math.round((g.y-y)/px);
  if(mobile){
    const a={x:190,y:370,id:1};
    await touch('touchStart',a);
    await touch('touchMove',{x:a.x+dx,y:a.y+dy,id:1});
    await touch('touchEnd');
  }else{
    const pos=await p.evaluate(()=>window.rangeCursor);
    await p.mouse.move(pos[0]+dx,pos[1]+dy);
  }
  const after=await state();
  assert(Math.hypot(after.x-x,after.y-y)<Math.max(.026,px*1.5),JSON.stringify([x,y,after.x,after.y,dx,dy]));
};
async function onAxis(){
  await wait();
  const point=await p.evaluate(height=>{
    const q=qa.range.snapshot(),field=qa.scene.getObjectByName('桃园射箭场');
    const local=field.worldToLocal(qa.camera.position.clone());
    const hit=field.localToWorld(qa.foot.clone().set(q.x,height+q.y,-q.distance)).project(qa.camera);
    return [hit.x,hit.y,local.x-q.side,local.y-height,local.z-q.back,qa.actor.root.visible,qa.peer.root.visible];
  },eye);
  assert(point.slice(0,5).every(n=>Number.isFinite(n)&&Math.abs(n)<.0001),JSON.stringify(point));
  assert(!point[5]&&!point[6]);
}
async function checkScreen(){
  const bad=await p.evaluate(()=>{
    const out=[];
    const pane=document.querySelector('#rangeSession section:not([hidden])');
    if(pane&&pane.scrollWidth>pane.clientWidth+1)out.push('overflow');
    for(const el of document.querySelectorAll('#rangeSession button')){
      const b=el.getBoundingClientRect();
      if(!b.width||!b.height)continue;
      const top=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);
      if(b.left<0||b.right>innerWidth+1||b.top<0||b.bottom>innerHeight+1||!el.contains(top))out.push(el.id||el.innerText);
    }
    return out;
  });
  assert.deepEqual(bad,[]);
}
try{
  await p.addInitScript(()=>{
    window.rangeCursor=[0,0];
    addEventListener('mousemove',e=>window.rangeCursor=[e.clientX,e.clientY],true);
  });
  const file=pathToFileURL(resolve(process.env.GAME||'output/九龙湖来信.html')).href;
  await p.goto(mobile?(await testSite())+'#qa':file+'#title-qa',{waitUntil:'domcontentloaded',timeout:65000});
  if(mobile)await tap('#startGame');
  else{await tap('#create');await p.fill('#studentName','靶场测试');await tap('#begin')}
  await ready();
  await p.evaluate(()=>Object.assign(qa.state,{cycle:false,hour:15.15,weather:0}));
  await wait();
  if(mobile)await tap('#blink');else await press('x');
  await p.fill('#blinkQuery','打靶');
  await tap('.blinkItem[data-key="out-桃园射箭场"]');await tap('#blinkGo');
  await atLine();await wait();
  const before=await current();
  await p.keyboard.down('r');await wait();assert(!await p.evaluate(()=>qa.gum.aiming));await p.keyboard.up('r');
  await shot('door');await enter();await checkScreen();await shot('selection');
  if(mobile){
    for(const [width,height] of [[320,568],[568,320],[844,390],[390,844]]){
      await p.setViewportSize({width,height});await wait();await checkScreen();
    }
  }
  await start();await onAxis();
  console.log('PASS',mode,'entrance, setup, first-person eye height, pointer lock',await p.evaluate(()=>!!document.pointerLockElement));
  await press('c');await press('r');await press('x');await press('g');await press('5');
  await checkCampus(before);
  assert(!await p.evaluate(()=>qa.gum.active||qa.flight.active||qa.blink.dialog.open));
  const fire=mobile?{...await centre('#rangeFire'),id:2}:null;
  if(mobile){
    const a={...await centre('#rangeMove'),id:1};
    await touch('touchStart',a);await touch('touchMove',{...a,x:a.x+26,y:a.y+18});
    await p.waitForFunction(()=>qa.range.snapshot().side>.2);await touch('touchEnd');
  }else{
    await p.keyboard.down('d');await p.keyboard.down('s');
    await p.waitForFunction(()=>qa.range.snapshot().side>.24);
    await p.keyboard.up('d');await p.keyboard.up('s');
  }
  assert((await state()).back>.02);await onAxis();
  if(mobile)await touch('touchStart',fire);else await p.mouse.down();
  await p.waitForFunction(()=>qa.range.snapshot().held);
  await p.evaluate(()=>dispatchEvent(new Event('blur')));
  await view('pause');
  if(mobile)await touch('touchEnd');else await p.mouse.up();
  assert(!(await state()).held);assert.equal((await state()).shots.length,0);
  await checkScreen();await tap('#rangeResume');await view('play');
  if(!mobile)await p.mouse.move(660,436);
  await aim(-.012,.017);await onAxis();
  const holdBow=()=>mobile?touch('touchStart',fire):p.mouse.down();
  const letGo=()=>mobile?touch('touchEnd'):p.mouse.up();
  async function lower(){
    if(mobile){
      const b={...await centre('#rangeLower'),id:3};
      await touch('touchStart',fire,b);
    }else await press('r');
    await letGo();
    await p.waitForFunction(()=>{const g=qa.range.snapshot();return !g.held&&!g.lowering});
  }
  await holdBow();
  await p.waitForFunction(()=>qa.range.snapshot().draw>.35);
  await lower();
  assert.equal((await state()).shots.length,0);
  assert(!await p.evaluate(()=>qa.gum.active||qa.gum.aiming));
  await holdBow();
  await p.waitForFunction(()=>qa.range.snapshot().draw===1);
  await checkScreen();await shot('bow');
  await letGo();await holdBow();
  await p.waitForFunction(()=>qa.range.snapshot().shots.length===1);
  assert.equal((await state()).score,10);
  await shot('hit');await onAxis();
  await p.waitForFunction(()=>qa.range.snapshot().draw===1);
  await lower();assert.equal((await state()).shots.length,1);
  console.log('PASS',mode,'let-down, no lost draw during nocking, no stray arrow');
  if(mobile)await tap('#rangeStop');else await press('p');
  await view('pause');await tap('#rangePause [data-repick]');
  console.log('PASS',mode,'local movement, no leaked input, lost focus cancels draw, bullseye');
  await tap('[data-mode=track]');await tap('[data-distance="25"]');await start();
  await p.waitForFunction(()=>qa.range.snapshot().elapsed>.4);
  await onAxis();await shot('track');
  await press('p');await view('pause');const frozen=(await state()).elapsed;
  await p.waitForTimeout(160);assert.equal((await state()).elapsed,frozen);
  await tap('#rangeReset');await view('play');assert.equal((await state()).score,0);
  await press('Escape');await view('pause');await tap('#rangePause [data-repick]');
  await p.evaluate(()=>{qa.state.hour=20.15});
  await tap('[data-tool=pistol]');await tap('[data-mode=signal]');await tap('[data-distance="10"]');
  await start();await checkScreen();
  if(mobile)await tap('#rangeZoom');else await p.mouse.down({button:'right'});
  await p.waitForFunction(()=>qa.range.snapshot().zoom>.98);await onAxis();
  assert.equal((await state()).left,30);
  await aim(0,0);
  if(mobile)await tap('#rangeFire');else{await p.mouse.down();await p.mouse.up()}
  await p.waitForFunction(()=>qa.range.snapshot().shots.length===1);
  assert.equal((await state()).score,10);
  if(mobile)await tap('#rangeZoom');else await p.mouse.up({button:'right'});
  await p.waitForFunction(()=>qa.range.snapshot().zoom<.01);
  await shot('night');
  if(mobile){
    await p.setViewportSize({width:844,height:390});await wait();await checkScreen();await shot('wide');
    await p.setViewportSize({width:390,height:844});await wait();
  }
  await press('p');await view('pause');await tap('#rangePause [data-repick]');
  await p.evaluate(()=>{qa.state.hour=15.15});
  await tap('[data-mode=fixed]');await tap('[data-distance="18"]');await start();
  console.log('PASS',mode,'zoom, signal, movement, pause, restart and repick');
  const offsets=[[.13,-.18],[-.1,.16],[.03,-.012],[-.31,-.13],[.24,.19],[.029,.034],[-.09,-.18],[.06,.33],[.01,.15],[-.02,.015]];
  for(let i=0;i<offsets.length;i++){
    await p.waitForFunction(()=>qa.range.snapshot().ready===0);
    await aim(...offsets[i]);
    if(i===5){await onAxis();await shot('pistol')}
    if(mobile)await tap('#rangeFire');else{await p.mouse.down();await p.mouse.up()}
    await p.waitForFunction(i=>qa.range.snapshot().shots.length===i+1,i);
  }
  await view('result');await checkScreen();await shot('results');
  const end=await state(),score=end.score;
  assert(score>=78&&score<100);assert(end.record&&end.done);
  assert.equal(Number(await p.innerText('#rangeTotal')),score);
  assert.equal(await p.locator('#rangeSeries span').count(),10);
  assert.equal(await p.evaluate(()=>JSON.parse(campusSave()).rangeBests['pistol-fixed-18']),score);
  assert(await p.isHidden('#rangeCompare'));
  await tap('#rangeReplay');await view('play');
  await wait();if(!mobile)await p.mouse.move(665,426);
  for(let i=0;i<10;i++){
    await p.waitForFunction(()=>qa.range.snapshot().ready===0);
    await aim(.33,.26);
    if(mobile)await tap('#rangeFire');else{await p.mouse.down();await p.mouse.up()}
    await p.waitForFunction(i=>qa.range.snapshot().shots.length===i+1,i);
  }
  await view('result');await checkScreen();
  assert.match(await p.innerText('#rangeNote'),/偏右上/);
  const image=()=>p.locator('#rangePlot').evaluate(c=>c.toDataURL());
  const solo=await image();
  await tap('#rangeCompare');assert.notEqual(await image(),solo);
  assert.match(await p.innerText('#rangeCompare'),/蓝圈为上轮/);
  await shot('compare');
  await tap('#rangeCompare');assert.equal(await image(),solo);
  await tap('#rangeReplay');await view('play');assert.equal((await state()).shots.length,0);
  await press('p');await tap('#rangePause [data-leave]');await view('campus');
  await atLine();await wait();await checkCampus(before);
  assert(await p.evaluate(()=>qa.actor.root.visible&&qa.camera.fov===(innerWidth<innerHeight?68:55)&&!document.pointerLockElement));
  if(!mobile){
    await tap('#pause');await tap('#returnTitle');await p.waitForSelector('#resume',{timeout:30000});await tap('#resume');await ready();await atLine();
  }
  await enter();await tap('[data-tool=pistol]');assert.match(await p.innerText('#rangeBest'),new RegExp(score+' 环'));
  await tap('[data-tool=bow]');assert.match(await p.innerText('#rangeBest'),/暂无纪录/);
  await tap('#rangeLeave');await view('campus');await wait();
  await p.evaluate(()=>qa.teleport(['草坪',13.6,232,.062]));await wait();
  await p.keyboard.down('r');await p.waitForFunction(()=>qa.gum.aiming);await p.keyboard.up('r');
  assert.deepEqual(errors,[]);
  console.log('PASS',mode,'10 shots, score',score,'record, replay, exit and gum restored');
}catch(e){
  console.error(e.stack?.slice(0,650),errors.slice(0,3));
  console.error(await p.evaluate(()=>[window.qa?.range?.snapshot()?.view,document.querySelector('dialog[open]')?.id,document.activeElement?.id]).catch(()=>[]));
  await p.screenshot({path:folder+'/'+mode+'-error.jpg'}).catch(()=>{});process.exitCode=1;
}finally{
  if(server.listening)server.close();
  await p.close().catch(()=>{});
  await browser.close();
}
