import './chrome-shutdown.mjs';
// Exercise the exact local build offline in a new profile. No real saves are opened.
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {bindings,stops} from '../src/settings/keymap.js';
const url=pathToFileURL(resolve(process.env.GAME||'output/九龙湖来信.html')).href+'#title-qa';
const out=process.env.SHOTS||'.tmp/keys';
mkdirSync(out,{recursive:true});
const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true,
  args:process.platform==='darwin'?['--enable-gpu','--use-angle=metal']:['--enable-gpu']});
const p=await browser.newPage({viewport:{width:1440,height:900},offline:true,reducedMotion:'reduce',acceptDownloads:false});
const errors=[];
p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack?.slice(0,320))});
p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url().slice(0,100))});
p.setDefaultTimeout(8500);
const click=s=>p.locator(s).click();
const press=code=>p.keyboard.press(code);
const text=s=>p.locator(s).textContent();
const visible=s=>p.locator(s).isVisible();
const shot=async name=>{
  await p.mouse.move(1,1);
  await p.evaluate(()=>document.fonts.ready);
  await p.screenshot({path:out+'/'+name+'.jpg',quality:96,style:'#notice{visibility:hidden}'});
};
const when=fn=>p.waitForFunction(fn,null,{timeout:80000});
const ready=()=>when(()=>window.qa&&!document.querySelector('#titleScreen')&&!document.querySelector('#boot'));
const current=async scene=>assert.equal(await p.locator('#keyboard').getAttribute('data-mode'),scene);
const cap=code=>text('[data-code="'+code+'"] small');
const choice=(name,value)=>'[data-option="'+name+'"]'+(value===undefined?'':'[data-value="'+value+'"]');
const pref=()=>p.evaluate(()=>[qa.state.quality,qa.state.frameLimit,qa.state.sound,qa.state.idleSaver,!document.getElementById('fps').hidden]);
const snapshot=()=>p.evaluate(()=>[qa.state.pos,qa.state.gender,qa.state.hour,qa.state.angle,qa.state.bike,qa.state.skate,qa.flight.active,
  qa.garage.current?.id,qa.gum.read().number,qa.gum.aiming,qa.keys.size,qa.reel.active,document.querySelector('dialog[open]')?.id]);
const close=async()=>{await press('Escape');assert(!(await visible('#settingsDialog')))};
const choose=async mode=>{await click('[data-scene="'+mode+'"]');await current(mode)};
async function fits(desktop){
  const issues=await p.evaluate(wide=>{
    const root=document.getElementById('gameSettings').shadowRoot,result=[];
    const pages=root.getElementById('pages');
    if(pages.scrollWidth>pages.clientWidth+1)result.push('horizontal overflow');
    if(wide&&pages.scrollHeight>pages.clientHeight+1)result.push('vertical overflow '+[pages.scrollHeight,pages.clientHeight]);
    for(const b of root.querySelectorAll('.key,header,nav,#scenes,button')){
      if(b.offsetWidth>0&&b.scrollWidth>b.clientWidth+2)result.push([b.dataset.code||b.textContent.trim().slice(0,16),b.scrollWidth,b.clientWidth]);
    }
    return result;
  },desktop);
  assert.deepEqual(issues,[]);
}
try{
  await p.goto(url);await p.waitForSelector('#settings');
  await shot('home');
  await press('/');await current('all');await fits(true);await close();
  await click('#settings');await shot('keyboard');
  const mapped=await p.locator('#keyboard button').evaluateAll(nodes=>nodes.map(b=>b.dataset.code));
  assert.deepEqual(mapped.sort(),Object.keys(bindings).sort());
  assert.deepEqual(await p.locator('#hdStops button').allTextContents(),stops);
  for(const code of mapped){
    await click('[data-code="'+code+'"]');
    assert.equal(await text('#inspectHint'),bindings[code].help,code);
  }
  for(const [mode,caption] of [['air','上升'],['car','刹车'],['bike','刹车'],['skate','跳跃'],['desk','起身'],['reel','下一镜'],['walk','跳跃']]){
    await choose(mode);assert.equal(await cap('Space'),caption);await fits(true);
    if(mode==='car')assert.equal(await cap('KeyS'),'倒车');
    if(mode==='desk')assert.equal(await cap('KeyR'),'主操作');
    if(mode==='desk'||mode==='walk')assert.equal(await cap('KeyY'),'云课堂');
  }
  await choose('all');
  await press('8');assert.match(await text('#inspectHint'),/健雄书院正门/);
  await press('r');assert.match(await text('#inspectHint'),/准心/);await shot('bubble');
  await press('y');assert.equal(await text('#inspectLabel'),'云课堂');assert.match(await text('#inspectHint'),/自由上课/);
  await press('o');assert.equal(await text('#inspectLabel'),'大乱斗');assert.match(await text('#inspectHint'),/躲猫猫/);
  await press('z');assert.equal(await text('#inspectLabel'),'异能对决');assert.match(await text('#inspectHint'),/打断蓄力/);
  await press('9');assert.equal(await text('#inspectLabel'),'未分配');
  await press('F3');assert.equal(await text('#inspectLabel'),'帧率');
  await click('#typeTab');await shot('typefaces');
  assert(await visible('[data-type=kai][aria-pressed=true]'));
  assert.equal(await text('[data-type=kai] em'),'默认');
  assert.equal(await p.locator('#fontChoices em').count(),1);
  assert.equal(await p.locator('html').getAttribute('data-typeface'),'kai');
  await click('[data-type=round]');
  assert.equal(await p.locator('html').getAttribute('data-typeface'),'round');
  await click('#displayTab');
  assert.equal(await p.inputValue('#stepVolume'),'65');
  await p.focus('#stepVolume');await press('ArrowLeft');
  assert.equal(await text('#stepVolumeValue'),'64%');
  await click(choice('quality',0));await click(choice('frameLimit',60));
  for(const name of ['adaptiveScale','idleSaver','sound','stats','bubbleStats','duelShake','duelFlash'])await click(choice(name));
  for(const [channel,level] of [['ambienceLevel',35],['actionLevel',60],['cueLevel',75]]){
    await p.locator('[data-level="'+channel+'"]').fill(String(level));
    assert.equal(await p.inputValue('[data-level="'+channel+'"]'),String(level));
  }
  await shot('display');await close();
  assert.equal(await p.evaluate(()=>Object.keys(localStorage).filter(k=>k.includes('.student.')).length),0);
  await p.reload();await p.waitForSelector('#settings');await press('F1');await current('all');
  await click('#typeTab');assert(await visible('[data-type=round][aria-pressed=true]'));
  assert.equal(await p.locator('html').getAttribute('data-typeface'),'round');
  await click('[data-type=kai]');
  assert.equal(await p.locator('html').getAttribute('data-typeface'),'kai');
  await click('#displayTab');assert(await visible(choice('quality',0)+'[aria-pressed=true]'));
  assert(await visible(choice('adaptiveScale')+'[aria-checked=false]'));
  assert.equal(await p.inputValue('#stepVolume'),'64');
  assert(await visible(choice('sound')+'[aria-checked=false]'));await press('F1');
  await click('#guide');await click('#guideKeys');await current('all');await close();
  assert(await visible('#guidePage'));await press('Escape');
  await click('#create');await p.focus('#studentName');await press('/');
  assert(!(await visible('#settingsDialog')));assert.match(await p.inputValue('#studentName'),/\//);
  await p.fill('#studentName','林知夏');
  await click('#schoolButton');await press('/');assert(!(await visible('#settingsDialog')));
  await press('Escape');await click('#begin');await ready();
  assert(await p.evaluate(()=>!qa.state.adaptiveScale&&!qa.state.duelShake&&qa.state.duelFlash&&!qa.state.bubbleStats));
  assert.deepEqual(await p.evaluate(()=>[qa.state.ambienceLevel,qa.state.actionLevel,qa.state.cueLevel]),[35,60,75]);
  assert.deepEqual(await pref(),[0,60,false,false,true]);
  console.log('PASS title, '+mapped.length+' keycaps, 8 scenes, destination names, guide, preferences, name and school input');
  await shot('hud');await click('#quickKeys');await current('all');
  const before=await snapshot();
  for(const key of ['c','f','b','n','g','k','r','x','v','j','p','m','e','1','8','F3','ArrowRight','w','s','Shift','Space']){
    await press(key);
  }
  assert.equal(await text('#inspectLabel'),'跳跃');
  assert.deepEqual(await snapshot(),before);assert.deepEqual(await pref(),[0,60,false,false,true]);
  await shot('playing');await close();
  assert(!(await visible('#panel')));
  await press('Escape');await shot('pause');await click('#keyOverview');await current('all');
  // Physics resumed between the two dialogs. Compare positions within this pause.
  const pausedPosition=(await snapshot())[0];
  await press('3');assert.deepEqual((await snapshot())[0],pausedPosition);
  await click('#displayTab');await click('#defaultSettings');assert.deepEqual(await pref(),[1,30,true,true,false]);
  assert(await p.evaluate(()=>qa.state.adaptiveScale));
  assert(await p.evaluate(()=>qa.state.duelShake&&!qa.state.duelFlash&&qa.state.bubbleStats&&qa.state.cueLevel===100));
  await close();assert(await visible('#panel'));assert.equal(await p.inputValue('#quality'),'1');
  await click('#audioSettings');assert(await visible('#mixer'));
  assert.equal(await p.inputValue('#stepVolume'),'65');await close();
  assert(await p.isChecked('#sound'));assert(!(await p.isChecked('#stats')));
  await p.selectOption('#quality','0');await p.uncheck('#sound');
  await press('/');await click('#displayTab');
  assert(await visible(choice('quality',0)+'[aria-pressed=true]'));
  assert(await visible(choice('adaptiveScale')+'[aria-checked=true]'));
  assert(await visible(choice('sound')+'[aria-checked=false]'));
  await close();await press('Escape');assert(!(await visible('#panel')));
  await press('F3');assert((await pref())[4]);await press('F3');
  await p.keyboard.down('w');await p.keyboard.down('r');
  await when(()=>qa.gum.aiming);await press('/');
  await p.keyboard.up('r');await p.keyboard.up('w');
  assert.deepEqual(await p.evaluate(()=>[qa.keys.size,qa.gum.aiming,qa.gum.read().number]),[0,false,0]);
  await press('/');await when(()=>qa.velocity<.05);
  assert.deepEqual(await p.evaluate(()=>[qa.keys.size,qa.gum.read().number]),[0,0]);
  await press('n');await p.waitForSelector('#handset[open]');await press('n');
  console.log('PASS HUD, pause stack, settings sync, F3, shortcuts isolated, no stuck movement, no accidental shots');
  await press('b');await press('/');await current('bike');assert.equal(await cap('KeyH'),'车铃');await close();
  await press('b');await press('k');await press('F1');await current('skate');assert.equal(await cap('KeyS'),'减速');await close();
  await press('k');await press('g');await when(()=>qa.flight.active);await press('Shift+/');
  await current('air');assert.equal(await cap('Space'),'上升');await shot('air');await close();
  await p.evaluate(()=>{
    const v=qa.garage.vehicles.find(c=>c.id==='north-car'),a=v.angle;
    qa.teleport(['停车点',v.x-1.73*Math.cos(a)+.72*Math.sin(a),v.z+1.73*Math.sin(a)+.72*Math.cos(a),a]);
  });
  await when(()=>!document.getElementById('vehicleUse').hidden);
  await press('f');await when(()=>qa.garage.driving);await press('/');
  await current('car');await shot('driving');
  await press('f');await press('h');await press('Space');await close();assert(await p.evaluate(()=>qa.garage.driving));
  await press('f');await when(()=>!qa.garage.driving);
  await press('v');await when(()=>qa.reel.active);await press('/');await current('reel');
  await close();await press('Escape');await when(()=>!qa.reel.active);
  await press('m');await p.waitForSelector('#atlas[open]');
  await click('#atlas .top h2');await press('F1');await click('#typeTab');await click('[data-type=serif]');await close();
  assert(await visible('#atlas[open]'));await when(()=>document.getElementById('large').getContext('2d').font.includes('JLH-serif'));
  await p.focus('#poiQuery');await press('/');
  assert(!(await visible('#settingsDialog')));await press('Escape');await press('Escape');
  if(!await visible('#panel'))await click('#pause');
  await click('#returnTitle');await p.waitForSelector('#resume');await shot('resume');
  await click('#settings');await click('#displayTab');
  assert(await visible(choice('quality',0)+'[aria-pressed=true]'));assert(await visible(choice('adaptiveScale')+'[aria-checked=true]'));
  assert(await visible(choice('sound')+'[aria-checked=false]'));
  await click('#typeTab');assert(await visible('[data-type=serif][aria-pressed=true]'));
  await close();await click('#resume');await ready();
  assert.deepEqual(await pref(),[0,30,false,true,false]);
  assert.deepEqual(errors,[]);
  console.log('PASS contextual bike, skate, flight, driving, tour, map input, return to title, reload and resume');
}catch(error){
  await shot('keys-failure').catch(()=>{});
  throw error;
}finally{
  await p.close();await Promise.race([browser.close(),new Promise(done=>setTimeout(done,4000).unref())]);
}
