import './chrome-shutdown.mjs';
// Check the fonts used for actual glyphs, including the journal, dialogue,
// phone, and in-game HUD. A matching CSS family alone cannot detect fallback.
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {mkdirSync} from 'node:fs';
import {initialType,typefaces} from '../src/settings/preferences.js';

const out=process.env.SHOTS||'.tmp/interface-type';
mkdirSync(out,{recursive:true});
const url=pathToFileURL(resolve(process.env.GAME||'output/九龙湖来信.html')).href+'#qa';
const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true,
  args:process.platform==='darwin'?['--enable-gpu','--use-angle=metal']:['--enable-gpu']});
const p=await browser.newPage({viewport:{width:1280,height:800},offline:true,deviceScaleFactor:1.5,reducedMotion:'reduce',acceptDownloads:false});
p.setDefaultTimeout(12000);
const errors=[];
p.on('pageerror',e=>errors.push(e.message));
p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url().slice(0,100))});
const key=code=>p.keyboard.press(code),click=s=>p.locator(s).click();
const frame=()=>p.evaluate(async()=>{await document.fonts.ready;await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))});
const shot=async(name,selector)=>{
  await p.mouse.move(1,1);await frame();
  const el=selector?p.locator(selector):p;
  await el.screenshot({path:out+'/'+name+'.jpg',quality:97,style:'#notice{visibility:hidden}'});
};
const font=async name=>{
  await key('/');await click('#typeTab');await click('[data-type="'+name+'"]');
  await frame();await key('Escape');
  await frame();
  assert.equal(await p.evaluate(()=>document.documentElement.dataset.typeface||'system'),name);
};
const flavors=Object.keys(typefaces);
const cdp=await p.context().newCDPSession(p);
async function rendered(selector,id){
  const {root}=await cdp.send('DOM.getDocument');
  const {nodeId}=await cdp.send('DOM.querySelector',{nodeId:root.nodeId,selector});
  assert(nodeId,selector);
  const {fonts}=await cdp.send('CSS.getPlatformFontsForNode',{nodeId});
  assert(fonts.length,selector);
  const own=fonts.filter(f=>f.isCustomFont&&f.glyphCount);
  if(id!=='system'){
    assert(own.some(f=>(f.familyName+' '+f.postScriptName).toLowerCase().includes(id)),selector+': '+id+' '+JSON.stringify(fonts));
  }else assert(!own.length,selector+' unexpected custom glyphs');
}
async function checkBounds(){
  const bad=await p.evaluate(()=>[...document.querySelectorAll('dialog[open],dialog[open] #entry,dialog[open] #message,#hScreen,#quest,#place')]
    .filter(e=>e.offsetWidth&&e.scrollWidth>e.clientWidth+3).map(e=>[e.id,e.clientWidth,e.scrollWidth]));
  assert.deepEqual(bad,[]);
}
try{
  await p.goto(url);await p.waitForFunction(()=>window.qa,null,{timeout:82000});
  await cdp.send('DOM.enable');await cdp.send('CSS.enable');
  await p.evaluate(()=>{qa.state.cycle=false;const q=document.getElementById('quality');q.value=0;q.dispatchEvent(new Event('change'))});
  await frame();await shot('entrance');await rendered('#area',initialType);await rendered('#questName',initialType);
  await key('j');await p.waitForSelector('#journal[open]');
  for(const id of flavors){
    await font(id);
    await checkBounds();await rendered('#entry p',id);await rendered('#questName',id);
    await shot('journal-'+id,'#journal');
    if(id===initialType)await shot('journal');
  }
  console.log('PASS all four journal and task faces render in a network-isolated build');
  await key('j');await key('n');await p.waitForSelector('#handset[open]');
  for(const id of flavors){
    await font(id);
    await checkBounds();await rendered('#hHeading',id);
    await shot('phone-'+id,'#handset');
  }
  await key('n');await p.waitForSelector('#handset',{state:'hidden'});
  await font(initialType);
  await p.evaluate(()=>qa.enterRoom('reading',null,[-15,0,Math.PI/2]));
  await p.waitForFunction(()=>!document.getElementById('rest').hidden);
  await key('e');await p.waitForFunction(()=>qa.indoor.activity==='reading'&&qa.indoor.time>1);
  await key('/');
  assert.equal(await p.locator('#keyboard').getAttribute('data-mode'),'desk');
  assert.equal(await p.locator('[data-code=KeyR] small').textContent(),'翻页');
  assert.equal(await p.locator('[data-code=KeyT] small').textContent(),'看书页');
  const previous=await p.evaluate(()=>qa.indoor.time);
  await key('t');await key('r');await shot('study-keys');
  assert.equal(await p.evaluate(()=>qa.indoor.time),previous);
  await key('Escape');await key('t');await p.waitForFunction(()=>document.getElementById('deskOther').textContent==='看人物');
  await key('e');await p.waitForFunction(()=>!qa.indoor.activity);
  console.log('PASS handset and reading desk, including R and T preview without executing');
  await p.evaluate(()=>{qa.state.term.stage=1;qa.enterHall([-13.934,-.89]);qa.hall.mentor();document.getElementById('checkin').click()});
  await p.waitForSelector('#episode[open]');
  for(const id of flavors){
    await font(id);
    await checkBounds();await rendered('#message p',id);
    await shot('dialog-'+id);
    for(const [width,height] of [[740,480],[390,844],[844,390]]){
      await p.setViewportSize({width,height});await frame();await checkBounds();
    }
    await p.setViewportSize({width:1280,height:800});await frame();
  }
  assert.deepEqual(errors,[]);
  console.log('PASS four typefaces in dialogue, including 740 × 480, portrait and landscape');
}catch(e){
  console.error('Browser errors:',errors.slice(0,4));
  await shot('type-failure').catch(()=>{});
  throw e;
}finally{
  await p.close();await Promise.race([browser.close(),new Promise(done=>setTimeout(done,4000).unref())]);
}
