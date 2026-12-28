import {stampIds} from '../src/activity-stamps.js';
import './chrome-shutdown.mjs';
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {testSite,server} from '../web/tests/server.mjs';

const mobile=process.argv.includes('--mobile');
const folder='.tmp/stamps-'+(mobile?'touch':'desktop');
mkdirSync(folder,{recursive:true});
const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true,
  args:process.platform==='darwin'?['--enable-gpu','--use-angle=metal']:['--enable-gpu']});
const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1320,height:790},isMobile:mobile,hasTouch:mobile});
const errors=[];
p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});p.setDefaultTimeout(7000);
const tap=selector=>mobile?p.tap(selector):p.click(selector);
const shot=name=>p.screenshot({path:folder+'/'+name+'.jpg',quality:94,scale:'css'});
try{
  const loc=mobile?await testSite():pathToFileURL(resolve(process.env.GAME||'output/九龙湖来信.html')).href;
  await p.goto(loc+'#qa',{waitUntil:'domcontentloaded',timeout:75000});
  if(mobile)await tap('#startGame');
  await p.waitForFunction(()=>window.qa&&!document.getElementById('boot'),null,{timeout:85000});
  const go=id=>tap('#handset [data-do="'+id+'"]');
  const launch=async()=>{
    if(mobile)await tap('#handsetToggle');else await p.keyboard.press('n');
    await go('leisure:all');
    await p.waitForSelector('#hScreen[data-page="leisure"] .h-play-hero');
  };
  const layout=async()=>{
    assert(await p.evaluate(()=>['hScreen','hShell','hBar','hHeading'].every(id=>{
      const n=document.getElementById(id);
      return n.scrollWidth<=n.clientWidth+1;
    })));
  };
  const album=async()=>{
    await launch();await go('selectGames:album');await layout();
    assert.equal(await p.locator('#hScreen .h-stamp-item').count(),stampIds.length);
  };
  await album();
  await shot('fresh');
  assert.equal(await p.locator('#hScreen .h-stamp-item[data-level="0"]').count(),stampIds.length);
  await go('stamp:kite');assert(!await p.locator('[data-do="wear:kite"]').count());
  await go('back');await go('dismiss');
  await p.evaluate(()=>{
    const s=qa.state;
    s.fair.played[0]=s.fair.won[0]=1;s.gala.wins[0]=1;s.football.goals=5;s.sketch.correct=4;s.nook.best[0]=2;
    Object.assign(s.catBook.pages[0],{stars:2,best:78});
    Object.assign(s,{dispatch:{...s.dispatch,stars:1,completed:1},shuttle:{...s.shuttle,ranks:[true,false,false],played:2,won:1},ascent:{...s.ascent,played:1,clear:[1,0,0,0]},post:{...s.post,played:1,done:[1,0,0],sent:17},lantern:{played:1,wins:1,won:[1,0,0]},nightwatch:{seen:[1]},putting:{...s.putting,best:[1],leaves:[true],played:1},trials:{...s.trials,depth:1},kitchen:{...s.kitchen,bestServed:1},angling:{...s.angling,total:1,catches:{carp:{length:51,n:1,bank:0,slot:2}}},kiteBest:1590,photoBest:430,photoCorrect:4,
      partyRecords:{lap1:42.11,lap2:80.12,rushNormal:96,rushNormalScore:2710,shootGym:7,threeOutdoor:18,hideBest:32,cupBest:172},
      discStats:{...s.discStats,games:5,chain:5,score:825},
      rangeBests:{'bow-fixed-25':62,'pistol-signal-18':92}});
    s.duel.record={wind1:[2,4],flare1:[3,7],wind0:[1,1]};
    Object.assign(s.dormStats.mahjong,{games:60,matches:3,firsts:2,high:32});
    Object.assign(s.dormStats.landlord,{games:4,won:3});
  });
  await p.waitForTimeout(300);
  await launch();
  assert.equal(await p.locator('.h-has-prize[data-do="selectGames:album"]').count(),1);
  await go('selectGames:album');assert.equal(await p.locator('.h-has-prize').count(),0);
  assert.equal(await p.locator('#hScreen .h-stamp-item[data-level="3"]').count(),4);
  await shot('album');
  for(const name of stampIds){
    await go('stamp:'+name);await layout();
    assert.equal(await p.locator('.h-stamp-detail ol li').count(),3);
    assert(!/undefined|NaN/.test(await p.innerText('#hScreen')));
    if(name==='duel')assert((await p.innerText('#hScreen')).includes('2 种'));
    if(name==='basket'||name==='tiles')await shot(name);
    await go('back');
  }
  await go('keepsake:day');
  const verify=async which=>{
    await p.waitForFunction(()=>document.querySelector('#hCardPreview')?.naturalWidth===1500);
    await layout();
    assert.equal(await p.evaluate(()=>hCardPreview.naturalHeight),2100);
    const url=await p.getAttribute('#hCardPreview','src');
    assert(url.startsWith('data:image/jpeg;base64,'));
    const data=Buffer.from(url.split(',')[1],'base64');
    assert(data.length>150000&&data.length<1600000);
    writeFileSync(folder+'/'+which+'.jpg',data);
    await shot(which+'-preview');
    return data;
  };
  const sun=await verify('day');
  await go('printStyle:night');const moon=await verify('night');assert(!sun.equals(moon));
  const dl=p.waitForEvent('download');await go('printCard');const file=await dl;
  assert.equal(file.suggestedFilename(),'九龙湖来信-集章纪念卡.jpg');
  assert(readFileSync(await file.path()).equals(moon));
  await go('back');
  assert(!await p.locator('#hCardPreview').count());
  await go('stamp:tiles');await go('wear:tiles');
  await p.waitForSelector('#kiteSession[open]');await shot('trial');
  const read=()=>p.evaluate(()=>qa.kite.design);
  const trial=await read();assert.equal(trial.stamp.id,'tiles');
  assert(!await p.evaluate(()=>qa.state.kiteDesign?.stamp));
  await tap('#kiteUndo');assert(!(await read()).stamp);
  await tap('#kiteRedo');assert.deepEqual(await read(),trial);
  await tap('#kiteMark');await shot('shelf');
  assert.equal(await p.locator('.ks-entry').count(),stampIds.length);
  assert(await p.evaluate(()=>[...document.querySelectorAll('.ks-entry')].every(el=>{
    const [mark,caption]=el.children,a=mark.getBoundingClientRect(),b=caption.getBoundingClientRect(),r=el.getBoundingClientRect();
    return a.top>=r.top&&a.bottom<=b.top+1&&b.bottom<=r.bottom+1&&a.width>=38;
  })),'stamp glyphs must not overlap their captions');
  await tap('[data-seal=post]');assert.equal((await read()).stamp.id,'post');
  await tap('#kiteMark');
  await tap('[data-seal=cup]');assert.equal((await read()).stamp.id,'cup');
  await tap('#kiteMark');await tap('[data-seal=""]');
  assert(!(await read()).stamp);assert.deepEqual((await read()).strokes,trial.strokes);
  await tap('#kiteMark');await tap('[data-seal=disc]');await tap('#kiteSave');
  await tap('#kiteFree');await p.waitForFunction(()=>qa.kite3d?.game.time>.5);
  if(!mobile)await p.keyboard.press('v');
  await p.waitForTimeout(990);await shot('flying');
  assert.equal(await p.evaluate(()=>qa.state.kiteDesign.stamp.id),'disc');
  assert(!await p.evaluate(()=>qa.renderer.getContext().getError()));
  await tap('#kite3dExit');await p.waitForFunction(()=>!qa.kite3d?.active);
  await p.waitForTimeout(390);
  await p.evaluate(()=>document.getElementById('save').click());
  await p.reload();if(mobile&&await p.isVisible('#startGame'))await tap('#startGame');
  await p.waitForFunction(()=>window.qa&&!document.getElementById('boot'),null,{timeout:85000});
  await album();
  assert.equal(await p.locator('[data-do="stamp:cup"]').getAttribute('data-level'),'2');
  assert.equal(await p.locator('[data-do="stamp:hide"]').getAttribute('data-level'),'1');
  assert.equal(await p.evaluate(()=>qa.state.kiteDesign?.stamp?.id),'disc');
  await p.evaluate(()=>qa.state.handset.dark='dark');
  for(const [width,height] of [[320,568],[568,320],[844,390],[390,844]]){
    await p.setViewportSize({width,height});await p.waitForTimeout(140);
    await go('selectGames:album');await layout();await shot('album'+width);
    await go('stamp:race');await layout();await shot('detail'+width);await go('back');
    await go('keepsake:day');await layout();await go('printStyle:night');await layout();await go('back');
  }
  await go('stamp:basket');await go('party:basket');
  await p.waitForSelector('#party[open][data-view="setup"]');
  assert.equal(await p.locator('button[data-basket-type=three]').getAttribute('aria-pressed'),'true');
  assert.deepEqual(errors,[]);console.log('PASS stamp collection, daily/nightly prints, saved bytes, reversible kite patch, reload, 4 compact sizes and challenge link');
}catch(e){console.log('failed',errors);await shot('failure').catch(()=>{});throw e}
finally{await p.close();await browser.close();if(server.listening)server.close()}
