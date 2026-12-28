import './chrome-shutdown.mjs';
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {testSite,server} from '../web/tests/server.mjs';

const mobile=process.argv.includes('--mobile');
const folder='.tmp/dorm-'+(mobile?'touch':'desktop');
mkdirSync(folder,{recursive:true});
const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true,
  args:process.platform==='darwin'?['--enable-gpu','--use-angle=metal']:['--enable-gpu']});
const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1320,height:790},isMobile:mobile,hasTouch:mobile});
const errors=[];
p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(7000);
const tap=selector=>mobile?p.tap(selector):p.click(selector);
const shot=name=>p.screenshot({path:folder+'/'+name+'.jpg',quality:94,scale:'css'});
try{
  const loc=mobile?await testSite():pathToFileURL(resolve(process.env.GAME||'output/九龙湖来信.html')).href;
  await p.goto(loc+'#qa',{waitUntil:'domcontentloaded',timeout:75000});
  if(mobile)await tap('#startGame');
  await p.waitForFunction(()=>window.qa&&!document.getElementById('boot'),null,{timeout:85000});
  const read=()=>p.evaluate(()=>qa.dorm.view);
  const doIt=x=>tap('[data-dt="'+x+'"]:visible');
  const choose=k=>tap('[data-dt="choose"][data-kind="'+k+'"]');
  const seat=async()=>{
    await p.evaluate(()=>{qa.state.term.stage=3;qa.enterRoom('suite',null,[.08,-1.1,-Math.PI/2]);qa.state.pitch=.22});
    await p.waitForFunction(()=>!document.getElementById('academyUse').hidden&&document.getElementById('academyLabel').textContent.includes('牌桌'));
    await p.waitForTimeout(320);await shot('suite');
    if(mobile)await tap('#academyUse');else await p.keyboard.press('e');
    await p.waitForSelector('#dormTable[open]');
  };
  const exit=async()=>{
    if(await p.isVisible('#dtShade'))await doIt('back');
    else if(await p.isVisible('#dtField')){await doIt('exit');await doIt('back')}
    await doIt('exit');await p.waitForFunction(()=>!document.querySelector('dialog[open]'));
  };
  const done=async mode=>{
    const seq=(await read()).seq;
    await doIt('auto');
    await p.waitForFunction(n=>qa.dorm.view.seq>n,seq);
    await p.waitForTimeout(1900);await shot(mode+'-play');
    await p.waitForSelector('#dtShade[data-view="end"]',{timeout:61500});
    const g=await read();assert.equal(g.phase,'over');
    assert.equal(g.delta.reduce((a,b)=>a+b,0),0);
    assert(g.kind!=='mahjong'||g.winner<0||g.scored.core>=8);
    await p.waitForTimeout(260);await shot(mode+'-end');
    await doIt('review');await p.waitForSelector('#dtShade[data-view=review]');await shot(mode+'-log');
    await doIt('dismiss');
    await doIt('again');await p.waitForFunction(()=>qa.dorm.view.phase!=='over');
    const next=await read();
    if(mode==='mahjong')assert.equal(next.handNo,1);else assert.equal(next.first,1);
    console.log('PASS',mode,'results review and next hand',g.reason,'moves',g.seq);
  };
  await seat();await shot('hall');await choose('landlord');
  await p.waitForFunction(()=>qa.dorm.view?.phase==='bid');
  await shot('deal');await tap('[data-bid="3"]');
  assert.equal((await read()).players[0].hand.length,20);
  await p.evaluate(()=>{
    const r=qa.renderer,old=r.render;
    window._roomFrames=0;r.render=function(...args){window._roomFrames++;return old.apply(this,args)};
  });
  const box=async n=>p.locator('#dtHand .dt-pocket').nth(n).boundingBox();
  const a=await box(0),b=await box(3);
  const x=a.x+a.width*.26,y=a.y+a.height*.45;
  if(mobile){
    const cdp=await p.context().newCDPSession(p);
    const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
    await touch('touchStart',{x,y,id:41});await touch('touchMove',{x:b.x+b.width*.24,y,id:41});await touch('touchEnd');
  }else{
    await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(b.x+b.width*.23,y,{steps:9});await p.mouse.up();
  }
  assert.equal(await p.locator('#dtHand [aria-pressed=true]').count(),4);
  await doIt('undo');await doIt('hint');await p.waitForTimeout(180);await shot('hand');
  assert((await p.locator('#dtHand [aria-pressed=true]').count())>0);
  await doIt('go');
  await doIt('rules');await p.waitForSelector('#dtShade[data-view=rules]');
  const beforePause=(await read()).seq;
  await p.waitForTimeout(1100);
  assert.equal((await read()).seq,beforePause);
  const extra=await p.evaluate(()=>window._roomFrames);
  assert(extra<3,'unnecessary GPU draws '+extra);console.log('PASS drag, hint, fan guide, pause and static GPU draws:',extra);
  await doIt('dismiss');
  await doIt('exit');await doIt('back');await p.waitForTimeout(250);
  if(!mobile){
    await doIt('exit');await p.waitForTimeout(240);
    const saved=await p.evaluate(()=>JSON.parse(window.campusSave()).dormStats.held.landlord);
    assert(saved&&saved.moves.length===beforePause&&!saved.players);
    await p.reload({waitUntil:'domcontentloaded',timeout:60000});
    await p.waitForFunction(()=>window.qa&&!document.getElementById('boot'),null,{timeout:85000});
    await tap('#pause');await tap('#dormMenu');
    console.log('PASS restart HTML and restore saved seat',JSON.stringify(saved).length,'bytes');
  }
  await choose('landlord');assert.equal((await read()).seq,beforePause);
  await doIt('pace');await doIt('pace');
  await done('landlord');await exit();
  await p.waitForTimeout(230);
  if(mobile)await tap('#handsetToggle');else await p.keyboard.press('n');
  await tap('#handset [data-do="search"]');await p.fill('#hQuery','麻将');
  await tap('#hResults [data-do="tableTile"]');
  await p.waitForSelector('#dormTable[open] #dtHand [data-piece]');
  await p.waitForTimeout(230);await shot('mahjong');
  const m=await read();assert.equal(m.turn,0);
  assert.equal(m.players[0].hand.length,14);
  assert(m.players.slice(1).every(p=>!p.hand.length));
  assert(!await p.isVisible('#handset'));
  await doIt('hint');
  const sel=await p.getAttribute('#dtHand [aria-pressed=true]','data-piece');assert(sel!==null);
  await doIt('go');
  assert.equal((await read()).last.cards[0],+sel);
  await tap('[data-dt=river][data-seat="0"]');await p.waitForSelector('#dtShade[data-view=river]');await shot('river');
  await doIt('dismiss');
  if(mobile){await p.setViewportSize({width:844,height:390});await p.waitForTimeout(180);await shot('landscape')}
  await done('mahjong');
  const stats=await p.evaluate(()=>qa.state.dormStats);
  assert.equal(stats.landlord.games,1);assert.equal(stats.mahjong.games,1);
  await exit();
  await tap('#pause');await tap('#dormMenu');await p.waitForSelector('#dormTable[open]');
  await doIt('exit');await p.waitForTimeout(230);
  assert.equal(await p.evaluate(()=>qa.state.interior.id),'suite');
  if(mobile)assert(await p.evaluate(()=>window._roomFrames>2));
  assert.deepEqual(errors,[]);
  console.log('PASS search, pause menu, stats and exit back to C310');
}catch(e){await shot('error');console.error(errors);throw e}
finally{await p.close();await browser.close();if(server.listening)server.close()}
