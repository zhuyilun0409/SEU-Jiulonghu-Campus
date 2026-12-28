// The public clients, a fresh profile and ordinary keyboard / touch events.
// This exercises entire matches without altering HP, CPU, clock or cooldowns.
import './chrome-shutdown.mjs';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {mkdirSync} from 'node:fs';
import {testSite,server} from '../web/tests/server.mjs';
import {tenths,campusSchools} from '../src/duel/powers.js';

const mobile=process.argv.includes('--mobile'),mode=mobile?'touch':'desktop';
const folder=process.env.SHOTS||'.tmp/duel-shots';
mkdirSync(folder,{recursive:true});
const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true,
  args:process.platform==='darwin'?['--use-angle=metal','--enable-gpu']:['--enable-gpu']});
const ctx=await browser.newContext({offline:!mobile,serviceWorkers:'block',acceptDownloads:false,
  viewport:mobile?{width:390,height:844}:{width:1440,height:900},isMobile:mobile,hasTouch:mobile});
const p=await ctx.newPage(),errors=[],cdp=mobile?await ctx.newCDPSession(p):null;
p.on('pageerror',e=>errors.push(e.message));
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,250))});
p.setDefaultTimeout(15000);
const tap=s=>mobile?p.tap(s):p.click(s);
const key=code=>p.keyboard.press(code);
const wait=()=>p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())))));
const view=v=>p.waitForFunction(v=>duelSession.open&&duelSession.dataset.view===v,v);
const shot=async id=>{
  await wait();
  await p.screenshot({path:folder+'/'+mode+'-'+id+'.jpg',quality:95,style:'#notice{visibility:hidden}',scale:'css'});
};
const current=()=>p.evaluate(()=>[qa.foot.x,qa.foot.z,qa.state.hour,qa.state.term.stage,qa.state.gender,qa.state.zoom]);
const saved=()=>p.evaluate(()=>JSON.parse(campusSave()).duel);
async function checkCampus(before){
  const after=await current();
  assert.deepEqual(after.slice(2),before.slice(2));
  assert(Math.hypot(before[0]-after[0],before[1]-after[1])<.012);
}
const state=()=>p.evaluate(()=>{
  const g=qa.duel.game,[a,b]=g.fighters;
  return {view:duelSession.dataset.view,clock:g.clock,stage:g.stage,round:g.round,time:g.tick,
    hero:a.id,rival:b.id,rank:g.rank,hp:a.hp,enemy:b.hp,cd:a.cd,lock:a.lock,step:a.step,action:a.action?.slot,
    incoming:b.action?.slot,threat:(g.bolts.find(s=>s.from===1)??b.action)?.due-g.tick,
    meters:[...duelTop.querySelectorAll('.duelLock')].map(m=>m.hidden?'':m.querySelector('time').textContent),
    remaining:[a.lock,b.lock],palms:a.palms,x:a.x,z:a.z,wins:g.wins,stats:g.stats,winner:g.winner};
});
const center=async id=>{
  const b=await p.locator(id).boundingBox();
  assert(b&&b.width>30&&b.height>30,id);
  return {x:b.x+b.width/2,y:b.y+b.height/2};
};
const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
async function screen(){
  const bad=await p.evaluate(()=>{
    const out=[];
    for(const b of duelSession.querySelectorAll('button,select')){
      const r=b.getBoundingClientRect();
      if(!r.width||!r.height)continue;
      if(r.left<0||r.right>innerWidth+2||r.top<0||r.bottom>innerHeight+2||
         !b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))out.push(b.id||b.innerText);
    }
    return out;
  });
  assert.deepEqual(bad,[],mode+' '+p.viewportSize().width+' '+bad);
}
async function checkRosterFit(){
  await screen();
  const bad=await p.evaluate(()=>{
    const root=document.querySelector('#duelSetup .duelRoster'),errors=[];
    if(root.scrollWidth>root.clientWidth+1||root.scrollHeight>root.clientHeight+1)errors.push('menu scroll');
    for(const el of root.querySelectorAll('button,#duelSkills small')){
      if(!el.clientWidth)continue;
      const r=el.getBoundingClientRect();
      const text=document.createRange();
      text.selectNodeContents(el);
      if(el.scrollWidth>el.clientWidth+1||text.getBoundingClientRect().width>r.width+1||
         (el.matches('button')&&r.height<35.9))errors.push(el.id||el.innerText);
    }
    return errors;
  });
  assert.deepEqual(bad,[],mode+' '+p.viewportSize().width+' '+bad);
}
async function checkCampusRoster(){
  await tap('[data-duel-category=campus]');
  assert.equal(await p.locator('[data-duel-power]').count(),campusSchools.length);
  for(const {id,moves} of campusSchools){
    await tap('[data-duel-power='+id+']');
    assert.equal((await state()).hero,id);
    assert.equal(await p.getAttribute('[data-duel-power='+id+']','aria-pressed'),'true');
    const labels=await p.locator('#duelSkills .duelSkill').evaluateAll(rows=>rows.map(row=>{
      const parts=['b','span','small'].map(selector=>row.querySelector(selector));
      const [name,role,brief]=parts.map(el=>el.getBoundingClientRect());
      return [...parts.map(el=>el.textContent),name.right<=role.left&&Math.max(name.bottom,role.bottom)<=brief.top+1];
    }));
    assert.deepEqual(labels,moves.map(m=>[m.name,m.role,m.brief,true]),id);
  }
  await tap('[data-duel-power=electronics]');
  const sizes=mobile?[[320,568],[360,740],[568,320],[844,390],[390,844]]:[[1280,720],[1440,900]];
  for(const [width,height] of sizes){
    await p.setViewportSize({width,height});await shot('campus-'+width);await checkRosterFit();
  }
  await tap('[data-duel-category=classic]');
  console.log('PASS',mode,'campus roster, 24 move descriptions, distinct role labels, switch to classic');
}
const skill=i=>mobile?tap('[data-duel-key="'+i+'"]'):key(i===0?'j':String(i));
const slip=sign=>mobile?tap('[data-duel-key="4"][data-side="'+sign+'"]'):key(sign<0?'a':'d');
async function begin(){
  await tap('#duelStart');await view('play');await screen();
  await p.waitForFunction(()=>qa.duel.game.stage==='live');await wait();
}
async function look(){
  const data=await p.evaluate(()=>{
    const {actors,camera}=qa.duel.scene;
    return actors.map(a=>{
      const q=a.focus.clone().project(camera);
      return [q.x,q.y,q.z,...a.palms.flatMap(v=>v.toArray())];
    });
  });
  assert(data.every(v=>v.every(Number.isFinite)&&Math.abs(v[0])<.98&&Math.abs(v[1])<.85));
  assert(data[0][0]<data[1][0]);
}
try{
  const file=pathToFileURL(resolve(process.env.GAME||'output/九龙湖来信.html')).href;
  await p.goto(mobile?(await testSite())+'#qa':file+'#title-qa',{waitUntil:'domcontentloaded',timeout:65000});
  if(mobile)await tap('#startGame');
  else{await tap('#create');await p.fill('#studentName','擂台测试');await tap('#begin')}
  await p.waitForFunction(()=>!!window.qa&&!document.querySelector('#welcome:not([hidden]),#titleScreen'),null,{timeout:85000});
  await p.evaluate(()=>Object.assign(qa.state,{cycle:false,hour:14.6,weather:0}));
  await wait();
  const spawn=await current();
  await shot('shortcuts');
  await tap('#quickParty');await tap('button[data-mode="duel"]');await shot('party');
  await tap('#cupGo');await view('setup');await p.waitForSelector('#duelStart:enabled');
  await tap('#duelSetup [data-duel-close]');await p.waitForSelector('#party[data-view="setup"]');
  assert.equal(await p.getAttribute('button[data-mode="duel"]','aria-pressed'),'true');
  await tap('#cupBack');await tap('#quickDuel');await view('setup');
  assert(!await p.evaluate(()=>qa.party.active));
  await tap('#duelSetup [data-duel-close]');await wait();await checkCampus(spawn);
  console.log('PASS',mode,'campus shortcuts, third party event, selection and back');
  if(mobile)await tap('#blink');else await key('x');
  await p.fill('#blinkQuery','异能对决');
  await tap('.blinkItem[data-key="out-异能对决 · 湖畔石坪"]');await tap('#blinkGo');
  await p.waitForSelector('#academyUse');await wait();await p.waitForTimeout(760);
  assert.match(await p.innerText('#academyLabel'),/异能对决/);
  const before=await current();
  await shot('door');
  if(mobile)await tap('#academyUse');else await key('e');
  await view('setup');await p.waitForSelector('#duelStart:enabled');
  await shot('setup');await screen();
  await checkCampusRoster();
  for(const id of ['veil','flare','frost','tide','ember','volt']){
    await tap('[data-duel-power='+id+']');
    assert.equal(await p.locator('[data-duel-power][aria-pressed=true]').count(),1);
    assert.equal(await p.locator('#duelSkills .duelSkill').count(),3);
    assert.equal((await state()).hero,id);
  }
  if(mobile){
    for(const [width,height] of [[360,740],[568,320],[844,390],[390,844]]){
      await p.setViewportSize({width,height});await wait();await shot('setup-'+width);await screen();
    }
  }
  const oldRecord=await p.evaluate(()=>JSON.stringify(qa.state.duel.record));
  await tap('[data-duel-power=flare]');await tap('#duelLearn');await view('play');await screen();
  await skill(1);
  await p.waitForFunction(()=>qa.duel.game.fighters[1].lock>0);
  await skill(2);
  await p.waitForFunction(()=>qa.duel.game.drill?.success===1);
  assert.match(await p.innerText('#duelTell'),/连招成功/);await shot('drill');
  if(mobile)await tap('#duelRetry');else await key('r');
  assert.equal((await state()).enemy,100);
  await tap('[data-drill=counter]');
  await p.waitForFunction(()=>qa.duel.game.fighters[1].action?.slot===2);
  await skill(0);
  await p.waitForFunction(()=>qa.duel.game.drill.result!=='');
  assert.match(await p.innerText('#duelTell'),/掌击打断/);await shot('parry');
  await tap('#duelPause');await tap('#duelPaused [data-duel-reset]');await view('setup');
  assert.equal(await p.evaluate(()=>JSON.stringify(qa.state.duel.record)),oldRecord);
  await tap('[data-duel-power=volt]');
  console.log('PASS',mode,'solo drill, actual bonus, reset and palm interrupt, no record');
  await tap('[data-duel-rank="2"]');
  await p.selectOption('#duelEnemy','tide');await begin();await look();
  assert.equal((await state()).rank,2);
  console.log('PASS',mode,'entrance, six schools, lock-on and layout');
  for(const code of ['c','g','x','u','r','z','o','5'])await key(code);
  await checkCampus(before);
  assert(!await p.evaluate(()=>qa.gum.active||qa.flight.active||qa.blink.dialog.open||qa.party.active));
  const dodger={...await center('[data-duel-key="4"][data-side="-1"]'),id:1};
  if(mobile)await touch('touchStart',dodger);else await p.keyboard.down('a');
  await p.waitForFunction(()=>qa.duel.game.fighters[0].x<-.3);
  await shot('left');
  if(mobile)await touch('touchEnd');else await p.keyboard.up('a');
  await slip(1);
  const held=await state();assert(held.cd[4]>0);
  await p.waitForFunction(()=>qa.duel.game.fighters[0].step===0);
  assert.equal((await state()).x,0);
  assert.equal(await p.evaluate(()=>qa.duel.game.events.filter(e=>e.tag==='step'&&e.n===0).length),1);
  await p.evaluate(()=>dispatchEvent(new Event('blur')));await view('pause');
  const clock=(await state()).clock;
  await shot('pause');await screen();await p.waitForTimeout(220);assert.equal((await state()).clock,clock);
  await tap('#duelResume');await view('play');
  // Wait out the first cast as well as the cooldown. At high difficulty
  // the opening bind can land between a readiness check and a touch event.
  await p.waitForFunction(()=>{
    const g=qa.duel.game,[f]=g.fighters;
    return g.tick>115&&!f.cd[4]&&!f.lock&&!g.bolts.some(s=>s.from===1);
  });
  await slip(1);await p.waitForFunction(()=>qa.duel.game.fighters[0].x>.35);await shot('right');
  await p.waitForFunction(()=>!qa.duel.game.fighters[0].step);
  await p.keyboard.down('w');await p.waitForTimeout(280);await p.keyboard.up('w');await key('Space');
  const still=await state();assert.equal(still.x,0);assert.equal(still.z,held.z);assert.equal(still.step,0);
  if(mobile){await p.setViewportSize({width:844,height:390});await wait();await screen();await shot('fight-wide')}
  if(mobile)await tap('#duelPause');else await key('Escape');
  await view('pause');await tap('#duelPaused [data-duel-reset]');await view('setup');
  if(mobile)await p.setViewportSize({width:390,height:844});
  assert.deepEqual((await saved()).record,{});
  await tap('[data-duel-rank="0"]');await p.selectOption('#duelEnemy','ember');
  // Count emitted palm casts. A slow screenshot can outlast a full refill,
  // so the number of remaining charges alone cannot prove single-fire.
  await p.evaluate(()=>{
    const original=qa.sounds.duel;window.palmCasts=0;
    qa.sounds.duel=e=>{if(!e.n&&e.tag==='cast'&&!e.slot)window.palmCasts++;original(e)};
  });
  await begin();
  const fire={...await center('[data-duel-key="0"]'),id:2};
  await p.waitForFunction(()=>qa.duel.game.fighters[1].action?.slot>0);
  if(mobile)await touch('touchStart',fire);else{await p.mouse.move(507,398);await p.mouse.down()}
  await p.waitForFunction(()=>qa.duel.game.stats[0].interrupts===1);
  await p.waitForFunction(()=>!qa.duel.game.fighters[0].cd[0]);
  await p.waitForTimeout(121);
  if(mobile)await touch('touchEnd');else await p.mouse.up();
  assert.equal(await p.evaluate(()=>window.palmCasts),1,'a held palm fired more than once');
  if((await state()).palms===2){
    await p.waitForFunction(()=>!qa.duel.game.fighters[0].lock);
    await skill(0);
    await p.waitForFunction(()=>!qa.duel.game.fighters[0].cd[0]&&qa.duel.game.fighters[0].palms===1);
  }
  await skill(0);await p.waitForFunction(()=>qa.duel.game.fighters[0].palms===0);
  await skill(0);assert.equal((await state()).palms,0);
  await shot('refill');
  await p.waitForFunction(()=>!qa.duel.game.fighters[0].lock&&!qa.duel.game.fighters[0].recovery&&!qa.duel.game.fighters[0].action);
  await skill(1);await shot('control');await look();
  await p.waitForFunction(()=>qa.duel.game.fighters[0].cd[1]>0);
  console.log('PASS',mode,'left/right, shared cooldown, no walking, blur, resume, held palm, interrupt, refill');
  const start=Date.now();
  let next=2,round=1,attacks=0;
  while(Date.now()-start<150000){
    const s=await state();
    if(s.view==='result')break;
    assert.equal(s.view,'play');assert.equal(s.hero,'volt');assert.equal(s.rival,'ember');
    assert.deepEqual(s.meters,s.remaining.map(n=>n?tenths(n)+'s':''));
    if(s.stage==='live'){
      if(round<s.round){round=s.round;next=1;await look()}
      if(s.threat>1&&s.threat<19&&!s.cd[4]&&!s.action&&!s.lock)await slip(attacks%2?1:-1);
      else if(!s.lock&&!s.step&&s.action===undefined){
        const i=[next,1,2,3,0].find(i=>!s.cd[i]);
        if(i!==undefined){
          await skill(i);
          if(i===next)next=next===3?1:next+1;
          if(++attacks===5)await shot('combat');
        }
      }
    }
    await p.waitForTimeout(106);
  }
  await view('result');await screen();await shot('result');
  const end=await state(),record=await saved();
  assert.equal(end.wins[end.winner],2);assert(end.round>=2&&end.round<=3);
  const {followUps,bonusDamage}=end.stats[0];
  assert.equal(await p.isVisible('#duelBonus'),followUps>0);
  if(followUps){
    const line=await p.innerText('#duelBonus');
    assert(line.includes('控制连击 '+followUps+' 次'));
    if(bonusDamage)assert(line.includes('额外伤害 +'+bonusDamage));
  }
  assert(end.stats[0].hits>0&&end.stats[0].interrupts>0);
  assert.deepEqual(record.record.volt0,[Number(end.winner===0),1]);
  console.log('PASS',mode,'best of three',end.wins,end.stats,attacks,'inputs');
  await tap('#duelWatch');await view('film');await tap('#dfNext');await wait();await shot('review');
  await tap('#dfExit');await view('result');assert.deepEqual(await saved(),record);
  await tap('#duelReplay');await view('play');
  assert.deepEqual((await state()).wins,[0,0]);
  if(mobile)await tap('#duelPause');else await key('p');
  await view('pause');await tap('#duelPaused [data-duel-close]');
  await wait();await checkCampus(before);await shot('return');
  if(mobile){await tap('#pause');await tap('#duelMenu')}else await key('z');
  await view('setup');await screen();assert.deepEqual(await saved(),record);
  if(mobile){
    await p.setViewportSize({width:568,height:320});await shot('history-short');await checkRosterFit();
    await p.setViewportSize({width:390,height:844});await wait();
  }
  await shot('history');await tap('#duelLast');await view('film');await tap('#dfExit');await view('setup');
  assert.deepEqual(await saved(),record);
  await tap('#duelSetup [data-duel-close]');await wait();await checkCampus(before);
  assert(!await p.evaluate(()=>qa.duel.active||qa.keys.size));
  if(!mobile){
    await key('o');await p.waitForSelector('#party[data-view="setup"]');await key('z');
    assert(await p.evaluate(()=>qa.party.active&&!qa.duel.active));
    await key('Escape');await p.waitForFunction(()=>!qa.party.active);
    await tap('#pause');await tap('#returnTitle');await p.waitForSelector('#resume',{timeout:30000});
    await tap('#resume');
    await p.waitForFunction(()=>window.qa&&!document.querySelector('#titleScreen,#boot'),null,{timeout:85000});
    assert.deepEqual(await saved(),record);
    await key('z');await view('setup');await tap('#duelLast');await view('film');
    await tap('#dfExit');await view('setup');await tap('#duelSetup [data-duel-close]');
    console.log('PASS party input isolation and title reload with completed record');
  }
  assert.deepEqual(errors,[]);
  console.log('PASS',mode,'record persisted once, replay, exit and campus restored');
}catch(err){
  console.error(err.stack.slice(0,580),errors.slice(0,4));
  await p.screenshot({path:folder+'/'+mode+'-error.jpg'}).catch(()=>{});
  process.exitCode=1;
}finally{
  await p.close();await browser.close();server.close();
}
