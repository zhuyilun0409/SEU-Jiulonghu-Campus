// Exercise the actual browser API and keyboard events without using any real saves.
import './chrome-shutdown.mjs';
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

// Use an active tab in a disposable profile. Chrome can reject fullscreen
// in its initial automation tab even after a genuine click.
const browser=await chromium.launchPersistentContext('',{channel:'chrome',chromiumSandbox:true,
  viewport:{width:1440,height:900},offline:true,reducedMotion:'reduce',
  args:['--enable-gpu','--window-size=1440,900',...(process.platform==='darwin'?['--use-angle=metal']:[])]});
const p=await browser.newPage();
const errors=[];
p.on('pageerror',e=>errors.push(e.message));
const url=pathToFileURL(resolve(process.env.GAME||'output/九龙湖来信.html')).href+'#title-qa';
const out=process.env.SHOTS||'.tmp/fullscreen';
mkdirSync(out,{recursive:true});
const shot=async name=>{
  await p.mouse.move(0,0);await p.evaluate(()=>document.fonts.ready);
  await p.screenshot({path:out+'/'+name+'.jpg',quality:93});
};
const mode=async (id,active)=>{
  await p.waitForFunction(v=>v?document.fullscreenElement===document.documentElement:!document.fullscreenElement,active,{timeout:5000});
  // An external exit resolves before the next fullscreenchange event.
  await p.locator('#'+id+'[aria-pressed="'+active+'"]').waitFor({state:'attached',timeout:3000});
  assert.equal(await p.getAttribute('#'+id,'aria-label'),active?'退出全屏':'进入全屏');
};
try{
  await p.goto(url);
  await p.waitForSelector('#titleWide');
  await p.click('#titleWide');await mode('titleWide',true);
  await p.keyboard.press('F11');await mode('titleWide',false);
  await shot('home');
  await p.click('#titleWide');await mode('titleWide',true);
  await p.click('#create');
  await p.fill('#studentName','');await p.locator('#studentName').pressSequentially('wasd');
  assert.equal(await p.inputValue('#studentName'),'wasd');
  await p.fill('#studentName','小湖');await p.click('#begin');
  await p.waitForFunction(()=>window.qa&&!document.getElementById('titleScreen'),null,{timeout:85000});
  await mode('quickWide',true);await shot('campus');
  await p.click('#quickWide');await mode('quickWide',false);
  await p.click('#pause');await p.waitForSelector('#panel[open]');
  await p.click('#panelWide');await mode('panelWide',true);
  assert(await p.isVisible('#panel'));await shot('panel');
  await p.evaluate(()=>document.exitFullscreen());await mode('panelWide',false);
  await p.click('#panel .close');
  await p.evaluate(()=>{
    window.claimed=[];
    window.addEventListener('keydown',e=>claimed.push([e.code,e.repeat,e.defaultPrevented]));
  });
  for(const key of ['w','a','s','d','ArrowLeft','ArrowRight','ArrowUp','ArrowDown']){
    await p.keyboard.down(key);await p.keyboard.down(key);
    await p.keyboard.up(key);
  }
  const pressed=await p.evaluate(()=>claimed);
  assert.equal(pressed.length,16);
  assert(pressed.every(([,repeat,handled],i)=>handled&&repeat===!!(i%2)),JSON.stringify(pressed));
  assert.equal(await p.evaluate(()=>qa.keys.size),0);
  await p.keyboard.press('m');await p.waitForSelector('#atlas[open]');
  await p.fill('#poiQuery','');await p.locator('#poiQuery').pressSequentially('wasd');
  assert.equal(await p.inputValue('#poiQuery'),'wasd');
  // Escape belongs to the native search field until its text has been cleared.
  await p.keyboard.press('Escape');
  if(await p.isVisible('#atlas[open]')){
    assert.equal(await p.inputValue('#poiQuery'),'');
    await p.click('#atlas .close');
  }
  await p.waitForSelector('#atlas[open]',{state:'detached'});
  await p.setViewportSize({width:780,height:550});
  await p.click('#pause');await p.waitForSelector('#panel[open]');
  assert(!await p.isVisible('#quickWide'));assert(await p.isVisible('#panelWide'));
  await p.click('#panelWide');await mode('panelWide',true);
  await p.click('#panelWide');await mode('panelWide',false);
  await p.click('#panel .close');
  await p.waitForFunction(()=>Math.abs(qa.camera.aspect-innerWidth/innerHeight)<.001);
  assert.deepEqual(errors,[]);
  console.log('PASS fullscreen, shortcut, title handoff, pause, native browser exit, resize, key repeats and search');
}finally{
  await p.close();await browser.close();
}
