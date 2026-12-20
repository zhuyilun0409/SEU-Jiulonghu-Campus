// Use the real local player and web build. Freeze just the UI timeline for
// geometry assertions; let the normal clock handle cancellation and returns.
import './chrome-shutdown.mjs';
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {testSite,server} from '../web/tests/server.mjs';

const mobile=process.argv.includes('--mobile');
const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true,
  args:process.platform==='darwin'?['--enable-gpu','--use-angle=metal']:['--enable-gpu']});
const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1366,height:768},
  isMobile:mobile,hasTouch:mobile,serviceWorkers:'block',offline:!mobile,reducedMotion:'no-preference'});
const errors=[];
page.on('pageerror',error=>errors.push(error.message));
page.setDefaultTimeout(12000);
const tap=s=>mobile?page.tap(s):page.click(s);
const press=key=>page.keyboard.press(key);
const ready=()=>page.waitForFunction(()=>window.qa&&!document.querySelector('#boot'),null,{timeout:80000});
const clear=()=>page.waitForFunction(()=>!document.querySelector('.atlasPaper,.atlasMount,.atlasVeil,[data-unfolding],.mapPulse'));
const close=()=>mobile?tap('#atlas .close'):press('m');
const open=()=>mobile?tap('#radar'):press('m');
const shared=()=>page.evaluate(()=>[qa.state.term.stage,qa.state.gender,qa.foot.x,qa.foot.z]);
async function freeze(){
  return page.evaluate(()=>{
    document.querySelector('#radar').click();
    const paper=document.querySelector('.atlasPaper');
    if(!paper)return null;
    for(const a of document.getAnimations().filter(a=>a.id==='atlas-fold')){a.pause();a.currentTime=130}
    const leaves=[...paper.querySelectorAll('canvas')];
    const crease=leaves.map(el=>el.getBoundingClientRect());
    const target=document.getElementById('large'),r=target.getBoundingClientRect();
    const scale=Math.min(r.width/target.width,r.height/target.height);
    const left=r.left+(r.width-target.width*scale)/2,top=r.top+(r.height-target.height*scale)/2;
    const pin=[Math.round(left+scale*85),Math.round(top+scale*120)];
    return {
      leaves:leaves.length,inert:paper.inert,pointer:getComputedStyle(paper).pointerEvents,
      gap:Math.max(...crease.slice(1).map((r,i)=>Math.abs(r.left-crease[i].right))),
      fit:Math.max(Math.abs(parseFloat(paper.style.left)-left),Math.abs(parseFloat(paper.style.top)-top)),
      width:(crease.at(-1).right-crease[0].left)/(target.width*scale),
      pin,where:[(pin[0]-left)/scale-940,(pin[1]-top)/scale-780]
    };
  });
}
function checkGeometry(info){
  assert.equal(info.leaves,4);
  assert(info.inert&&info.pointer==='none');
  assert(info.width>.25&&info.width<.91&&info.gap<2&&info.fit<1,JSON.stringify(info));
}
try{
  const url=mobile?await testSite():pathToFileURL(resolve(process.env.GAME||'output/九龙湖来信.html')).href;
  await page.goto(url+'#qa',{timeout:75000});
  if(mobile)await tap('#startGame');
  await ready();
  await page.evaluate(()=>{qa.state.cycle=false;qa.visit(4)});
  await page.waitForTimeout(550);
  const initial=await shared(),info=await freeze();
  checkGeometry(info);
  if(mobile)await page.touchscreen.tap(...info.pin);else await page.mouse.click(...info.pin);
  const selected=await page.evaluate(()=>qa.state.pin);
  assert.equal(selected[0],'自定义标记');
  assert(Math.hypot(selected[1]-info.where[0],selected[2]-info.where[1])<2,JSON.stringify({selected,info}));
  assert.equal(await page.locator('.atlasPaper').count(),0);
  assert.equal(await page.locator('#atlas .mapPulse').count(),1);
  await tap('#unmark');
  await tap('#gateTab');await tap('#transit');await tap('#cycleTab');
  assert.equal(await page.locator('#cycleTab').getAttribute('aria-pressed'),'true');
  await close();
  assert(!await page.isVisible('#atlas'));
  await clear();
  console.log('PASS folds, hit area, selection and map tabs');
  if(!mobile){
    await tap('#quest');
    const sizes=await page.evaluate(()=>{
      const book=document.getElementById('journal'),first=book.offsetHeight;
      document.getElementById('classTab').click();
      const a=book.getAnimations().find(a=>a.id==='journal-size');
      if(!a)return [first,book.offsetHeight];
      a.pause();
      const heights=[0,60,175].map(t=>{a.currentTime=t;return book.offsetHeight});
      a.finish();
      return [first,...heights];
    });
    assert(Math.abs(sizes[0]-sizes[1])<2,'journal jumps on tab change');
    if(sizes.length>2)assert(sizes[1]<sizes[2]&&sizes[2]<sizes[3],'journal size should settle gradually');
    await tap('#journal .close');
  }
  checkGeometry(await freeze());
  await page.setViewportSize(mobile?{width:844,height:390}:{width:1030,height:645});
  await clear();
  assert.equal(await page.locator('#large').evaluate(el=>getComputedStyle(el).opacity),'1');
  await close();await clear();
  checkGeometry(await freeze());
  await tap('#blinkInMap');
  await page.waitForSelector('#blinkWindow[open]');
  await page.waitForSelector('#blinkChart[data-scale]');
  assert.equal(await page.locator('.atlasPaper').count(),0);
  await tap('#zoomPlus');await clear();
  assert.equal(await page.locator('#blinkWindow .mapPulse').count(),0);
  await tap('#blinkWindow .close');
  await tap('#quest');await tap('#classTab');await tap('#houseTab');await tap('#storyTab');
  assert.equal(await page.locator('#storyTab').getAttribute('aria-pressed'),'true');
  await tap('#journal .close');
  await open();await clear();
  assert.equal(await page.locator('#large').evaluate(el=>getComputedStyle(el).opacity),'1');
  await press('Escape');await clear();
  assert(!await page.isVisible('#atlas'));
  const end=await shared();
  assert.deepEqual(end.slice(0,2),initial.slice(0,2));
  // The idle physics solver continues to settle the avatar between menus.
  assert(Math.hypot(end[2]-initial[2],end[3]-initial[3])<.001,'menu changed the player position');
  console.log('PASS resize, instant travel, journal, normal completion, Esc');
  if(!mobile){
    const result=await page.evaluate(()=>{
      const atlas=document.getElementById('atlas'),radar=document.getElementById('radar');
      const close=()=>document.dispatchEvent(new KeyboardEvent('keydown',{bubbles:true,code:'KeyM',key:'m'}));
      let max=0;
      for(let i=0;i<8;i++){
        radar.click();
        for(const a of document.getAnimations().filter(a=>a.id==='atlas-fold')){a.pause();a.currentTime=150}
        close();
        max=Math.max(max,document.querySelectorAll('.atlasPaper').length);
        if(atlas.open)return {blocked:true};
      }
      return {max,reverse:!!document.querySelector('body>.atlasPaper')};
    });
    assert.deepEqual(result,{max:1,reverse:true});
    await clear();
    await press('n');await tap('[data-do="bus"]');await tap('[data-do="transit"]');
    assert.equal(await page.locator('#transit').getAttribute('aria-pressed'),'true');
    await clear();await close();await clear();
    await press('/');await tap('#displayTab');
    const button=page.locator('[data-option="motion"]');
    assert.equal(await button.getAttribute('aria-checked'),'true');
    await button.click();await tap('#closeSettings');
    assert.equal(await freeze(),null);
    await close();await clear();
    await page.reload({timeout:75000});await ready();
    assert.equal(await freeze(),null);
    await close();await press('/');await tap('#displayTab');
    assert.equal(await button.getAttribute('aria-checked'),'false');
    await tap('#defaultSettings');await tap('#closeSettings');
    checkGeometry(await freeze());
    await press('Escape');await clear();
    console.log('PASS rapid reversal, phone transit, preference reload and reset');
  }
  checkGeometry(await freeze());
  await page.emulateMedia({reducedMotion:'reduce'});await clear();
  await close();await clear();
  assert.equal(await freeze(),null);
  await tap('#places button:first-child');
  assert.equal(await page.locator('.mapPulse').count(),0);
  await close();await clear();
  assert.deepEqual(errors,[]);
  console.log('PASS reduced motion and cleanup',mobile?'touch':'desktop');
}finally{
  if(server.listening)server.close();
  await page.close().catch(()=>{});
  await browser.close();
}
