import './chrome-shutdown.mjs';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright-core';
import {testSite,server} from '../web/tests/server.mjs';
import {rushSolo,rushInput,stepRush,rushKey,rushDistance} from '../src/party/rush.js';
import {useGifts} from './rush-drive.mjs';

const touch=process.argv.includes('--mobile'),course=touch&&!process.argv.includes('--late')?'normal':'late';
const dir='.tmp/rush-'+(touch?'mobile':'desktop');
mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true,
  args:process.platform==='darwin'?['--enable-gpu','--use-angle=metal']:['--enable-gpu']});
const viewport=touch?{width:390,height:844}:{width:1366,height:768};
const p=await browser.newPage({viewport,isMobile:touch,hasTouch:touch,serviceWorkers:'block',offline:!touch});
const cdp=touch?await p.context().newCDPSession(p):null,errors=[];
p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
p.on('websocket',()=>errors.push('unexpected solo network activity'));
p.setDefaultTimeout(15000);
const tap=s=>touch?p.tap(s):p.click(s);
const act=async(action,button=false)=>{
  if(!touch)return p.keyboard.press({left:'a',right:'d',duck:'s',jump:'Space',use:'e'}[action]);
  if(button||action==='use')return tap('[data-rush="'+action+'"]');
  const [dx,dy]={left:[-81,0],right:[81,0],jump:[0,-81],duck:[0,81]}[action];
  const {width,height}=p.viewportSize();
  const wave=(type,f)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:f===undefined?[]:[
    {id:1,x:width*.5+dx*f,y:height*.53+dy*f}
  ]});
  await wave('touchStart',0);await wave('touchMove',.6);await wave('touchMove',1);await wave('touchEnd');
};
const shot=name=>p.screenshot({path:dir+'/'+name+'.jpg',quality:92});
const entry=async()=>{
  if(touch){await tap('#pause');await tap('#partyMenu')}
  else await p.keyboard.press('o');
  await tap('[data-mode=rush]');
  await tap('[data-course='+course+']');
};
const original=()=>p.evaluate(()=>[qa.state.hour,qa.state.term.stage,qa.state.gender,qa.state.zoom,qa.state.skate,qa.state.bike,
  qa.foot.x.toFixed(2),qa.foot.z.toFixed(2),qa.state.interior?.id||null,qa.scene.getObjectByName('接驳站牌 · 教八站')?.visible]);
const issues=async name=>{
  const issues=await p.evaluate(()=>{
    const failed=[],view=document.getElementById('party').dataset.view,menu=document.getElementById('cupBoard');
    const visible=el=>el?.offsetWidth>0&&el.offsetHeight>0;
    if(view==='setup'&&innerWidth>=620&&innerHeight>=360&&menu.scrollHeight>menu.clientHeight+1)
      failed.push(['setup height',menu.scrollHeight,menu.clientHeight]);
    for(const b of document.querySelectorAll('#cupBoard, #party button, #rushHUD>div:not(#rushMotion)')){
      if(!visible(b))continue;
      if(b.scrollWidth>b.clientWidth+3)failed.push([b.id||b.dataset.mode||b.textContent,b.scrollWidth,b.clientWidth]);
      if(view!=='play')continue;
      const r=b.getBoundingClientRect();
      if(r.left<0||r.top<0||r.right>innerWidth+1||r.bottom>innerHeight+1)failed.push([b.id,'outside']);
    }
    if(view==='play'){
      const boxes=[...document.querySelectorAll('#rushHUD>div:not(#rushMotion,#rushTouch),#rushTouch button,#rushUse,#cupPause')].filter(visible);
      for(let i=0;i<boxes.length;i++)for(const b of boxes.slice(i+1)){
        const a=boxes[i],r=a.getBoundingClientRect(),s=b.getBoundingClientRect();
        if(Math.min(r.bottom,s.bottom)>Math.max(r.top,s.top)+1&&Math.min(r.right,s.right)>Math.max(r.left,s.left)+1)
          failed.push([a.id,b.id,'overlap']);
      }
    }
    return failed;
  });
  assert.deepEqual(issues,[],name);
};
const rotate=async name=>{
  if(!touch)return;
  for(const [width,height] of [[320,568],[360,740],[568,320],[620,360],[667,375],[844,390],[768,1024],[390,844]]){
    await p.setViewportSize({width,height});await p.waitForTimeout(80);
    if(name!=='pause')await advance(1,0);
    await issues(name+' '+width+'x'+height);
    if(width===320||width===568||width===844)await shot(name+'-'+width);
  }
};
// Freeze the ambient clock and drive the normal fixed step through the party
// render loop. The game receives keyboard, real touch and button events only.
const advance=(frames=1,dt=1/15)=>p.evaluate(({frames,dt})=>{
  const {party}=qa,g=party.game,me=g.players[0];
  for(let i=0;i<frames;i++)party.frame(window.testTime+=dt*1000,dt);
  const people=qa.scene.getObjectByName('早八 · 同路的同学');
  return {phase:g.phase,d:me.d,lane:me.target,jumps:me.jumps,slide:me.slide,boost:me.boost,stage:g.stage,
    crowd:people.getObjectByName('同学 · 接触阴影').count,marked:qa.scene.getObjectByName('早八 · 避让黄圈').count,
    badges:me.badges,air:me.airBadges,pocket:me.pocket,credit:me.credit,glide:me.glide,focus:me.focus,hits:me.hits,saves:me.saves,finish:me.finish,clock:g.elapsed,gl:qa.renderer.getContext().getError()};
},{frames,dt});
const close=async()=>{await tap('#cupPause');await tap('#cupBack')};
const ready=async(button='#cupGo')=>{
  await tap(button);const s=await advance(45);
  assert.equal(s.phase,'live');assert.equal(s.d,0);
};
try{
  await p.addInitScript(()=>{
    const raf=window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame=cb=>raf(function frame(t){if(window.manual)raf(frame);else cb(t)});
  });
  await p.goto(touch?(await testSite())+'#qa':pathToFileURL(resolve(process.env.GAME||'output/九龙湖来信.html')).href+'#title-qa',{timeout:85000});
  if(touch)await tap('#startGame');
  else{await tap('#create');await p.fill('#studentName','青禾');await tap('#begin')}
  await p.waitForFunction(()=>window.qa&&!document.getElementById('boot'),null,{timeout:85000});
  await p.evaluate(()=>{qa.state.cycle=false;qa.visit(2)});
  await p.waitForTimeout(420);
  const before=await original();
  await entry();await issues('picker');await shot('picker');
  if(touch){
    for(const [width,height] of [[320,568],[360,740],[620,360],[667,375],[844,390],[768,1024],[390,844]]){
      await p.setViewportSize({width,height});await p.waitForTimeout(90);
      await issues('picker '+width+'x'+height);await shot('picker-'+width);
    }
  }
  await p.evaluate(()=>{window.manual=true;window.testTime=performance.now()});
  await tap('#cupGo');await advance(2);await rotate('ready');await advance(43);
  await act('left');assert.equal((await advance()).lane,-1);
  await act('right',true);assert.equal((await advance()).lane,0);
  await act('jump');await act('jump');assert.equal((await advance(3)).jumps,2);
  await act('jump',true);assert.equal((await advance()).jumps,2);
  await act('duck');assert((await advance(4)).slide>0);
  await shot('slide');await issues('slide');
  await tap('#cupPause');const paused=await advance(3);
  await act('left');assert.deepEqual(await advance(7),paused);await tap('#cupGo');
  const resumed=await advance();assert(resumed.d>paused.d&&resumed.lane===paused.lane);
  assert((await advance(52)).hits>0,'idle player must yield');
  const pattern=()=>p.evaluate(()=>JSON.stringify(qa.party.game.lines));
  const courseLayout=await pattern();
  await tap('#cupPause');await issues('retry during pause');await rotate('pause');await ready('#rushRetry');
  assert.equal(await pattern(),courseLayout);
  const fresh=await advance();assert(!fresh.hits&&!fresh.badges&&!fresh.boost);
  await close();assert.deepEqual(await original(),before);
  console.log('PASS rapid double jump, slide, gestures and buttons, pause, brake, reset');
  await entry();await ready();
  const seed=await p.evaluate(()=>qa.party.game.seed);
  const g=rushSolo({student:{},seed,course});
  for(let i=0;i<180;i++)stepRush(g);
  const features=new Set();
  let peak=0,marked=0;
  for(let i=0;i<2000&&g.phase!=='end';i++){
    const input=useGifts(g),runner=g.players[0];
    if(touch&&runner.glide&&runner.d>815&&runner.d<822)input.push('duck');
    for(const action of input)await act(action);
    rushInput(g,input);for(let j=0;j<4;j++)stepRush(g);
    const state=await advance(),me=g.players[0];
    assert.equal(state.gl,0);
    assert.equal(state.phase,g.phase);
    if(state.phase==='live'){
      const visible=g.objects.filter(o=>o.kind==='student'&&o.d<=me.d+94&&rushDistance(o,me)>=-2.32);
      assert.equal(state.marked,visible.length,'missing hazard markers at '+me.d);
      assert(state.crowd>=state.marked&&state.crowd<=38,'dropped classmates');
      peak=Math.max(peak,state.crowd);marked=Math.max(marked,state.marked);
    }
    assert(Math.abs(state.d-me.d)<.001,'divergence at '+i+' seed '+seed+' '+JSON.stringify(state));
    assert.equal(state.lane,me.target);assert.equal(state.jumps,me.jumps);
    assert.equal(state.badges,me.badges);assert.equal(state.air,me.airBadges);
    for(const k of ['pocket','credit','glide','focus'])assert.equal(state[k],me[k]);
    const test=async name=>{
      if(features.has(name))return;features.add(name);
      await issues(name);await shot(name);
      if(['double','bike','arrival','watch','glide','carry','card'].includes(name))await rotate(name);
      if(['carry','watch','glide'].includes(name)){
        await tap('#cupPause');
        assert.deepEqual(await advance(8),state,'timer ran while paused during '+name);
        await tap('#cupGo');
      }
    };
    if(i%50===0)await issues('frame '+i);
    if(me.d>5&&me.d<8)await test('first-group');
    if(me.d>25&&me.d<28)await test('walkers');
    if(me.d>496&&me.d<500)await test('between-groups');
    if(me.d>1097&&me.d<1100)await test('final-group');
    if(me.jumps===2&&me.y>2.25)await test('double');
    if(me.boost>6)await test('bike');
    if(me.magnet>5)await test('coffee');
    if(me.d>38&&me.d<40)await test('card-ahead');
    if(me.credit>7)await test('card');
    if(me.pocket==='watch')await test('carry');
    if(me.focus>2.2&&me.magnet)await test('watch');
    if(me.d>372&&me.d<374)await test('wing-ahead');
    if(me.glide>1.2&&me.air>.71)await test('glide');
    if(me.glide>1&&me.d>780)await test('plaza-flight');
    if(touch&&me.d>815&&me.d<833&&me.slide)await test('dive');
    if(me.d>860&&me.d<864)await test('choice');
    if(me.d>=785)await test('plaza');
    if(g.arrival>1)await test('arrival');
  }
  for(const m of ['double','bike','coffee','plaza','arrival','card-ahead','card','carry','watch','wing-ahead','glide','plaza-flight','choice'])
    assert(features.has(m),'missing '+m);
  if(touch)assert(features.has('dive'),'the downward swipe did not fold the wing');
  assert.equal(g.phase,'end');
  assert(marked>=(course==='normal'?8:12)&&peak>marked);
  console.log('PASS rendered traffic, peak students / marked',peak,marked);
  const me=g.players[0];assert.equal(me.hits+me.saves,0);
  assert.equal(me.bikes,4);assert(me.finish<g.duration);
  assert(me.cards===3&&me.watches>=2&&me.flights>=2&&me.airBadges>=15&&me.extra>0);
  assert.equal(await p.innerText('#cupTitle'),'准时到达');
  assert.equal(await p.evaluate(k=>JSON.parse(window.campusSave()).partyRecords[k],rushKey(course)),me.finish);
  assert.equal(await p.evaluate(k=>JSON.parse(window.campusSave()).partyRecords[k+'Score'],rushKey(course)),me.points);
  assert.equal(await p.locator('#rushRecords .beat').count(),2);
  await tap('#rushPace');assert.equal(await p.getAttribute('#rushPace','aria-pressed'),'false');
  await tap('#rushPace');assert.equal(await p.getAttribute('#rushPace','aria-pressed'),'true');
  await shot('result');await issues('result');
  if(touch){
    for(const [width,height] of [[320,568],[660,360],[844,390],[390,844]]){
      await p.setViewportSize({width,height});await p.waitForTimeout(60);
      await issues('result '+width);await shot('result-'+width);
    }
  }
  const resultBefore=await p.evaluate(()=>[JSON.stringify(qa.party.game.players[0]),JSON.stringify(qa.state.partyRecords),qa.actor.gender]);
  await tap('#rrOpen');await advance(4);
  assert.equal(await p.getAttribute('#party','data-view'),'review');
  assert(!await p.isVisible('#rrSeat'));
  await tap('#rrPlay');await advance(3);const atTime=await p.inputValue('#rrRange');
  await advance(3);assert.equal(await p.inputValue('#rrRange'),atTime);
  await tap('#rrNext');await advance();assert(+await p.inputValue('#rrRange')>+atTime);
  const launch=await p.locator('#rrMarks option').filter({hasText:'展开纸翼'}).last().getAttribute('value');
  const seek=async t=>{
    await p.locator('#rrRange').evaluate((el,k)=>{el.value=k;el.dispatchEvent(new Event('input'))},t);
    await advance();
  };
  await seek(+launch+131);
  const pos=async()=>p.evaluate(()=>qa.actor.root.position.toArray());
  const airPosition=await pos();await shot('review');
  if(touch)for(const [width,height] of [[320,568],[568,320],[844,390],[390,844]]){
    await p.setViewportSize({width,height});await p.waitForTimeout(100);await advance(1,0);
    assert(Math.abs(await p.evaluate(()=>qa.camera.aspect)-width/height)<.001);
    const bad=await p.locator('#rrHud').evaluate(h=>[...h.querySelectorAll('button,select,#rrBar,#rrTop,.rrButtons')]
      .filter(e=>e.offsetWidth>0&&(e.scrollWidth>e.clientWidth+1||e.getBoundingClientRect().right>innerWidth+1)).map(e=>e.id));
    assert.deepEqual(bad,[],'review '+width+': '+bad);await shot('review-'+width);
  }
  await tap('#rrView');await advance();await shot('side');
  await tap('#rrView');await advance();await shot('front');
  await tap('#rrSnap');await advance();
  await p.locator('#rrImage').evaluate(el=>el.decode());
  const print=await p.locator('#rrImage').evaluate(el=>[el.naturalWidth,el.naturalHeight,el.src.length]);
  assert(print[0]>300&&print[1]>300&&print[2]>22000,print.join('/'));
  await shot('print');await tap('#rrReturn');
  await tap('#rrHide');assert(!await p.isVisible('#rrBar'));await tap('#rrHud');
  await seek(183);await seek(+launch+131);assert.deepEqual(await pos(),airPosition);
  await tap('#rrSpeed');await tap('#rrPlay');await advance(4);
  assert(+await p.inputValue('#rrRange')>+launch+143);
  await seek(15000);await shot('reviewEnd');
  assert.equal(await p.getAttribute('#rrPlay','data-mode'),'end');
  await tap('#rrPlay');await advance();assert.equal(+(await p.inputValue('#rrRange')),180);
  if(touch)await tap('#rrClose');else await p.keyboard.press('Escape');
  assert.equal(await p.getAttribute('#party','data-view'),'summary');
  assert.deepEqual(await p.evaluate(()=>[JSON.stringify(qa.party.game.players[0]),JSON.stringify(qa.state.partyRecords),qa.actor.gender]),resultBefore);
  console.log('PASS replay, seek backwards through a paper-wing flight, 3 cameras, no score changes');
  await ready('#rushRetry');assert.equal(await pattern(),JSON.stringify(g.lines));
  const replay=await advance();
  assert.equal(replay.badges,0);assert.equal(replay.pocket,'');
  assert(!replay.credit&&!replay.focus&&!replay.glide&&!replay.air);
  await act('left');await advance(14);
  await p.waitForTimeout(150);await advance(2);
  assert(await p.evaluate(()=>qa.party.game.ghost&&qa.party.game.paceEnabled&&
    qa.scene.getObjectByName('早八冲刺 · 上次跑法')?.visible));
  await shot('ghost');await issues('ghost');
  await tap('#cupPause');await tap('#rushPace');await tap('#cupGo');await advance();
  assert(await p.evaluate(()=>!qa.party.game.ghost&&!qa.scene.getObjectByName('早八冲刺 · 上次跑法').visible));
  await close();await entry();await ready();
  assert(await p.evaluate(()=>!qa.party.game.hasPace));
  await advance(620, .25);
  assert.equal(await p.innerText('#cupTitle').then(s=>s.startsWith('迟到了')),true);
  assert.equal(await p.evaluate(k=>JSON.parse(window.campusSave()).partyRecords[k],rushKey(course)),me.finish);
  await ready();assert.equal((await advance()).badges,0);
  await close();assert.deepEqual(await original(),before);
  assert(await p.evaluate(()=>!qa.party.active&&!qa.keys.size&&qa.actor.root.visible&&qa.actor.root.rotation.order==='XYZ'));
  await p.evaluate(()=>window.manual=false);await p.waitForTimeout(250);
  if(!touch){
    await tap('#pause');await tap('#returnTitle');await p.waitForSelector('#resume',{timeout:30000});
    await tap('#resume');await p.waitForFunction(()=>window.qa&&!document.getElementById('boot'),null,{timeout:85000});
  }
  await entry();assert.match(await p.innerText('#cupBest'),/个人最佳/);
  assert((await p.innerText('#cupBest')).includes(me.points+' 分'));
  await issues('with record');
  await tap('[data-course='+(course==='normal'?'late':'normal')+']');assert.equal(await p.innerText('#cupBest'),'');
  await tap('[data-mode=basket]');await tap('#cupGo');
  await p.waitForFunction(()=>qa.party.game?.kind==='basket');
  assert(!await p.isVisible('#rushHUD'));await close();
  assert.deepEqual(errors,[]);
  console.log('PASS',course,seed,'run with zero hits, score',me.points,'finish',me.finish.toFixed(2),'replay and course record');
}catch(e){
  await shot('fail').catch(()=>{});throw e;
}finally{
  if(server.listening)server.close();
  await p.close().catch(()=>{});await browser.close();
}
