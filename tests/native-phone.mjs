// Run a real signed Mac host without exposing a port to the LAN. The
// native harness reads the QR back from its pixels before returning it.
import './chrome-shutdown.mjs';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {randomInt} from 'node:crypto';
import {resolve} from 'node:path';
import {mkdirSync} from 'node:fs';
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {connectRoom} from '../src/online/connection.js';
import {normalizeCode,validCode} from '../src/online/protocol.js';
import {sprintClient} from '../src/party/sprint.js';
const app=resolve(process.env.APP||'output/九龙湖来信.app');
const limited=!process.argv.includes('--secure'),plain=process.argv.includes('--open');
const full=process.argv.includes('--full'),portrait={width:390,height:844},wide={width:844,height:390};
const pin=plain?'':'L'+randomInt(100,1000);
const folder=process.env.SHOTS||'.tmp/phone-'+(plain?'open':limited?'local':'secure');
mkdirSync(folder,{recursive:true});
const child=spawn(resolve(app,'Contents/MacOS/Campus'),['--test-peer','--test-phone'],{
  env:{...process.env,CAMPUS_TEST_PIN:pin},stdio:['ignore','pipe','inherit']});
const exit=once(child,'exit');
const timeout=ms=>new Promise((_,reject)=>setTimeout(()=>reject(Error('Room timed out')),ms).unref());
let browser,p,partner;
const errors=[],frames=[];
const snap=async name=>p.screenshot({path:folder+'/'+name+'.jpg',quality:94,scale:'css'});
try{
  const invite=await Promise.race([once(child.stdout,'data').then(([b])=>b.toString().trim()),exit.then(()=>{throw Error('Native host closed')}),timeout(38000)]);
  assert.match(invite,/^http:\/\/127\.0\.0\.1:\d+\/[a-f0-9]{32}\/#[A-Z2-9]{5}-[A-Z2-9]{5}$/);
  const u=new URL(invite),code=normalizeCode(u.hash.slice(1)),url='ws://'+u.host+'/';
  assert(validCode(code));
  console.log('PASS native QR decoded, single-use local path, no password in QR');
  const base=invite.split('#')[0];
  assert.equal((await fetch(base,{method:'HEAD'})).status,200);
  for(const key of ['/', 'campus.html','room.cjs','phone.pack','students','../index.html','files/','phone.json']){
    assert.equal((await fetch(new URL(key,u))).status,404,key);
  }
  assert.equal((await fetch(base,{method:'POST'})).status,405);
  assert.equal((await fetch(base,{headers:{Origin:'https://example.invalid'}})).status,404);
  browser=await chromium.launch({channel:'chrome',chromiumSandbox:true,args:['--enable-gpu','--use-angle=metal','--no-proxy-server']});
  p=await browser.newPage({viewport:portrait,deviceScaleFactor:2,isMobile:true,hasTouch:true,locale:'zh-CN'});
  p.setDefaultTimeout(11000);
  p.on('pageerror',e=>errors.push(e.message.slice(-250)));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(-175))});
  p.on('websocket',ws=>ws.on('framesent',ev=>frames.push(ev.payload)));
  if(limited)await p.addInitScript(()=>{Object.defineProperty(globalThis.crypto,'subtle',{value:undefined})});
  await p.goto(invite,{waitUntil:'domcontentloaded'});
  await p.waitForSelector('#phoneJoin[open]');
  assert.equal(await p.textContent('#guestRoom'),u.hash.slice(1));
  assert.equal(await p.evaluate(()=>!!crypto.subtle),!limited);
  await p.evaluate(()=>history.replaceState(null,'','#qa'));
  await p.tap('#guestSubmit');assert(await p.isVisible('#guestProblem'));
  await p.fill('#guestName','初晴');await p.selectOption('#guestLook','female');await p.selectOption('#guestKit','team');
  if(!plain){
    await p.fill('#guestPass','1');await p.tap('#guestSubmit');
    assert.match(await p.textContent('#guestProblem'),/4 位/);
    await p.fill('#guestPass','B098');await p.tap('#guestSubmit');
    await p.waitForSelector('#guestProblem:not([hidden])');
    assert.match(await p.textContent('#guestProblem'),/密码不正确/);
    assert.equal(await p.inputValue('#guestPass'),'');
    console.log('PASS password validation and retry');
    await p.fill('#guestName','初晴');
  }
  await snap('invite');
  await p.setViewportSize(wide);await snap('welcome');
  if(!plain)await p.fill('#guestPass',pin);
  await p.tap('#guestSubmit');
  await p.waitForFunction(()=>window.qa&&document.getElementById('welcome')?.hidden||
    document.getElementById('oops').open||document.getElementById('guestProblem')?.hidden===false,null,{timeout:32000});
  assert(await p.evaluate(()=>!!window.qa&&qa.online.room.connected));
  assert.equal(await p.evaluate(()=>qa.online.room.locked),!plain);
  assert.equal(await p.evaluate(()=>qa.state.gender),'female');
  assert.equal(await p.evaluate(()=>window.campusSave()),null);
  assert(!frames.some(payload=>String(payload).includes('"password"')||pin&&String(payload).includes('"'+pin+'"')));
  await p.waitForFunction(()=>[...qa.online.tracks.values()][0]?.root.visible);
  const frame=await p.evaluate(()=>({tri:qa.renderer.info.render.triangles,gl:qa.renderer.getContext().getError(),q:qa.state.quality}));
  assert(frame.tri>1500&&frame.gl===0);console.log('PASS mobile map, first player,',frame);
  await snap('north');
  for(const dim of [wide,{width:568,height:320},{width:320,height:568},{width:740,height:328},portrait]){
    await p.setViewportSize(dim);
    await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    const overlap=await p.evaluate(()=>{
      const rect=id=>document.getElementById(id).getBoundingClientRect();
      const box=rect('roomButton');
      return ['radar','pause','quickDuel','controls'].filter(id=>document.getElementById(id)).filter(id=>{
        const b=rect(id);
        return b.width&&box.left<b.right&&box.top<b.bottom&&box.right>b.left&&box.bottom>b.top;
      });
    });
    assert.deepEqual(overlap,[],JSON.stringify(dim));
    await p.tap('#roomButton');
    const failed=await p.evaluate(()=>{
      const ids=['roomInput','roomSend','copyRoom','roomLeisure','partyChat','roomHistory'];
      return ids.filter(id=>{
        const el=document.getElementById(id),b=el.getBoundingClientRect();
        return b.width<18||b.height<24||b.top<0||b.bottom>innerHeight||el.offsetWidth+2<el.scrollWidth;
      });
    });
    assert.deepEqual(failed,[],JSON.stringify(dim));
    await snap('room-'+dim.width);
    if(dim===wide){
      await p.tap('#roomInput');await p.setViewportSize({width:844,height:204});
      await p.waitForSelector('#roomChat.writing');await snap('keyboard');
      const b=await p.locator('#roomInput').boundingBox();
      assert(b.y>=0&&b.y+b.height<=204);
      await p.setViewportSize(wide);
    }
    await p.tap('#roomChat .close');
  }
  console.log('PASS five sizes and compressed keyboard view');
  await p.setViewportSize(portrait);await p.tap('#roomButton');
  assert(await p.isVisible('#roomChat'));assert.equal(await p.evaluate(()=>document.activeElement?.id==='roomInput'),false);
  await snap('roster');await p.tap('#roomChat .close');
  await p.setViewportSize(wide);
  if(full){
    const gate=await p.evaluate(()=>['北门',qa.foot.x,qa.foot.z,qa.state.yaw]);
    partner=await connectRoom({url,code,name:'小岚',password:pin});
    partner.send({t:'pose',p:[14,0,274,.04,0,0,0,0,0,0,0]});
    const views=[];
    partner.listenRelay(m=>{
      if(m.op==='room'&&m.state==='wait')partner.send({t:'relay',id:m.id,op:'join'});
      if(m.op==='view')views.push(m.game);
    });
    await p.tap('#roomButton');await p.tap('#roomRelay');await p.tap('#lfStart');
    await p.waitForFunction(()=>qa.lawn?.game?.phase==='ready');
    await snap('aim');
    const btn=await p.locator('#lfThrow').boundingBox(),cdp=await p.context().newCDPSession(p);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:btn.x+btn.width/2,y:btn.y+btn.height/2,id:1}]});
    await p.waitForFunction(()=>qa.lawn.game?.power>qa.lawn.game.ideal-.023);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await p.waitForFunction(()=>qa.lawn.game?.leg===1);
    const points=await p.evaluate(()=>qa.lawn.game.score);assert(points>0&&views.some(g=>g.score===points&&g.caught));
    await snap('caught');
    await p.tap('#lfPause');await p.waitForSelector('#lawnHub[open] #lfHome');await p.tap('#lfHome');
    await p.waitForFunction(()=>!qa.lawn.active);
    console.log('PASS touch LAN relay and matching scores',points);
    await p.waitForTimeout(250);
    let runner=null,bad=0;
    partner.listenParty(m=>{
      if(m.op==='room'&&m.mode==='rush'){
        if(!m.underway&&m.index===-1)partner.send({t:'party',id:m.id,op:'join'});
        if(m.underway&&m.index>=0)runner=sprintClient(m);
      }
      if(m.op==='run'&&runner&&!runner.receive(m))bad++;
    });
    assert(await p.evaluate(()=>qa.online.room.sprint&&qa.online.room.connected));
    await p.tap('#pause');await p.tap('#partyMenu');await p.tap('[data-mode="rush"]');
    await p.tap('[data-order="score"]');await snap('sprint-menu');await p.tap('#cupGo');
    await p.waitForFunction(()=>qa.party.table?.names.length===2);
    await p.tap('#cupGo');await p.waitForFunction(()=>qa.party.game?.phase==='live');
    await p.tap('[data-rush="right"]');await p.waitForFunction(()=>qa.party.game.players[0].target===1);
    partner.send({t:'party',id:runner.view.sprint.id,op:'input',input:{moves:['left','jump']}});
    await p.waitForFunction(()=>qa.party.game.sprint.team[1].jumps===1);
    assert.equal(runner.view.players[0].target,-1);
    assert.equal(runner.view.sprint.team[0].target,1);
    assert.equal(runner.view.sprint.order,'score');assert.equal(bad,0);
    await p.waitForTimeout(500);await snap('sprint');
    await p.tap('#cupPause');await p.tap('#cupBack');await p.waitForFunction(()=>!qa.party.active&&!qa.party.table);
    console.log('PASS LAN same-course sprint via the Mac QR, touch and desktop keys separated');
    let hidden;
    partner.listenDorm(m=>{
      if(m.op==='room'&&m.state==='wait'&&m.index<0)partner.send({t:'dorm',id:m.id,number:m.number,op:'join'});
      if(m.op==='deal')hidden=m.g;
    });
    await p.tap('#pause');await p.tap('#dormMenu');
    await p.tap('[data-dt="choose"][data-kind=mahjong]');await p.tap('[data-dt="start"]:enabled');
    await p.waitForSelector('#dtHand [data-piece]');
    const game=await p.evaluate(()=>qa.dorm.view);
    assert.equal(game.kind,'mahjong');
    assert.deepEqual(game.players.map(x=>x.hand.length),[14,0,0,0]);
    assert.deepEqual(hidden.players.map(x=>x.hand.length),[0,13,0,0]);
    await snap('tiles');await p.setViewportSize(portrait);await snap('tiles-port');
    await p.tap('[data-dt="exit"]');await p.tap('[data-dt="back"]');await p.tap('[data-dt="exit"]');
    partner.close();partner=null;await p.waitForFunction(()=>qa.online.tracks.size===1);
    assert(await p.evaluate(gate=>qa.teleport(gate),gate));
    console.log('PASS MCR privacy from touch client');
  }
  await p.waitForFunction(()=>[...qa.online.tracks.values()][0]?.root.visible);
  await p.tap('#roomButton');
  await p.fill('#roomInput','北门集合');await p.tap('#roomSend button[type=submit]');
  await p.waitForFunction(()=>document.getElementById('roomHistory').textContent.includes('已到北门'));
  await snap('chat');
  await p.fill('#roomInput','客户端已收到');await p.tap('#roomSend button[type=submit]');
  const [status]=await Promise.race([exit,timeout(10000)]);assert.equal(status,0);
  await p.waitForFunction(()=>!qa.online.room.connected&&!qa.online.tracks.size);
  assert.equal(await p.evaluate(()=>window.campusSave()),null);
  assert(await p.isVisible('#roomBack'));
  assert.equal(await p.evaluate(()=>localStorage.getItem('jiulonghu-letters-v1')),null);
  assert.deepEqual(errors,[]);
  await assert.rejects(fetch(base,{signal:AbortSignal.timeout(2100)}));
  console.log('PASS shared invitation closed, no local student, chat round trip');
}catch(error){
  if(p){
    console.log('errors',errors);
    console.log(await p.evaluate(()=>[...document.querySelectorAll('dialog[open],#stage,#boot')].map(d=>[d.id,d.innerText.slice(-170)])).catch(()=>null));
    await snap('error').catch(()=>{});
  }
  throw error;
}finally{
  partner?.close();if(child.exitCode===null)child.kill();await p?.close().catch(()=>{});await browser?.close();
}
