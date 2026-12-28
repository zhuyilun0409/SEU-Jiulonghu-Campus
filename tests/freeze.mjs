import './chrome-shutdown.mjs';
import {chromium} from 'playwright-core';
import {testSite,server} from '../web/tests/server.mjs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {stampIds} from '../src/activity-stamps.js';

const mobile=process.argv.includes('--mobile');
const sport=process.argv.includes('--sports');
const dir='.tmp/'+(sport?'sports':'freeze')+(mobile?'-touch':'-keyboard');
mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true,
  args:process.platform==='darwin'?['--enable-gpu','--use-angle=metal']:['--enable-gpu']});
const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1440,height:900},hasTouch:mobile,isMobile:mobile,
  deviceScaleFactor:mobile?2:1,serviceWorkers:'block',reducedMotion:'reduce'});
p.setDefaultTimeout(13500);
const errors=[];
p.on('pageerror',e=>errors.push(e.message.slice(0,148)));
const shot=k=>p.screenshot({path:dir+'/'+k+'.jpg',quality:95,scale:'css'});
const tap=s=>mobile?p.tap(s):p.click(s);
try{
  const page=mobile?await testSite():pathToFileURL(resolve(process.env.GAME||'output/九龙湖来信.html')).href;
  await p.goto(page+'#qa');
  if(mobile)await p.tap('#startGame');
  await p.waitForFunction(()=>window.qa&&!document.getElementById('boot'),null,{timeout:90000});
  const key=code=>p.keyboard.press(code);
  const start=async mode=>{
    await tap('#pause');await tap('#partyMenu');await tap('[data-mode="'+mode+'"]');
  };
  const visible=async()=>p.waitForSelector('#freezeCam[open] #fcPrint:visible');
  const frames=()=>p.evaluate(()=>({memory:[qa.renderer.info.memory.geometries,qa.renderer.info.memory.textures],n:window.testRenders,
    time:qa.party.game?.left??(qa.duel.active?qa.duel.game.clock:qa.lawn.game?.elapsed??qa.kite3d?.game?.time??qa.state.hour),
    view:qa.camera.matrixWorld.toArray(),state:qa.foot.toArray(),width:qa.renderer.domElement.width}));
  const on=async(g,v)=>tap('[data-fc="'+g+'"] [data-opt="'+v+'"]');
  const wait=(ms=140)=>p.waitForTimeout(ms);
  const checkFit=async()=>{
    const d=await p.evaluate(()=>{
      const f=document.getElementById('freezeCam');
      const bad=[];
      for(const item of f.querySelectorAll('button,input,.fc-shell,#fcMat,#fcPrint,#fcPositive,.fc-tool,#fcExport')){
        if(item.offsetWidth<=0)continue;
        const r=item.getBoundingClientRect();
        if((!item.closest('#fcSettings,.fc-footer')&&(r.bottom>innerHeight+1||r.top<-.5))||r.left<-.5||r.right>innerWidth+.5||item.scrollWidth>item.clientWidth+2)
          bad.push([item.id||item.title||item.outerHTML.slice(0,45),Math.round(r.left),Math.round(r.width),item.scrollWidth]);
      }
      return bad;
    });
    assert.deepEqual(d,[]);
  };
  async function freeze(k){
    await visible();await wait(230);await checkFit();
    const a=await frames();
    await wait(315);const b=await frames();
    assert.deepEqual(a,b,'unchanged pause state and no background draws');
    await shot(k);
  }
  async function drag(dx,dy){
    const r=await p.locator('#fcPrint').boundingBox();
    const x=r.x+r.width*.5,y=r.y+r.height*.5;
    if(!mobile){await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+r.width*dx,y+r.height*dy,{steps:8});await p.mouse.up()}
    else{
      const session=await p.context().newCDPSession(p);
      const send=(type,list)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:list});
      await send('touchStart',[{x,y,id:0}]);
      await send('touchMove',[{x:x+r.width*dx,y:y+r.height*dy,id:0}]);
      await send('touchEnd',[]);await session.detach();
    }
    await wait();
  }
  async function print(k,download=false){
    await tap('#fcShoot');await p.waitForSelector('#fcPositive:visible');await wait(310);
    assert(!await p.isVisible('.fc-strip'));assert(await p.isVisible('#fcAdvice'));
    await p.evaluate(()=>document.getElementById('fcPositive').decode());
    await checkFit();await shot(k+'-review');
    const {url,size,expected,lit}=await p.evaluate(()=>{
      const i=document.getElementById('fcPositive'),a=document.createElement('canvas');
      a.width=80;a.height=60;const c=a.getContext('2d');
      c.drawImage(i,0,0,80,60);const pixels=c.getImageData(10,8,60,39).data;
      const lit=pixels.filter((n,j)=>j%4!==3&&n>20).length;
      return {url:i.src,size:[i.naturalWidth,i.naturalHeight],expected:document.getElementById('fcPixels').textContent,lit};
    });
    assert(lit>250,k+' image appears black');assert.equal(size.join(' × '),expected);
    const jpeg=Buffer.from(url.split(',')[1],'base64');
    writeFileSync(dir+'/'+k+'-full.jpg',jpeg);
    if(download){
      const [item]=await Promise.all([p.waitForEvent('download'),tap('#fcDownload')]);
      assert.deepEqual(jpeg,readFileSync(await item.path()));await tap('#fcAlbum');
      assert(await p.isDisabled('#fcAlbum'));
    }
    await tap('#fcReturn');await visible();console.log('print',k,size.join('x'),jpeg.length);
  }
  await p.evaluate(()=>{
    const r=qa.renderer,original=r.render;window.testRenders=0;
    r.render=function(...args){window.testRenders++;return original.apply(r,args)};
    qa.state.cycle=false;qa.state.hour=15.3;
  });
  await wait(480);
  if(sport){
    assert.deepEqual(await p.evaluate(()=>['fcClose','fcLeaveMenu','fcPosition'].map(id=>document.querySelectorAll('#'+id).length)),[1,1,1]);
    const snap=async(tag)=>{
      await freeze(tag);
      assert.equal(await p.locator('#fcPosition button').count(),4);
      const seals=await p.locator('#fcSeals button').evaluateAll(bs=>bs.map(b=>b.dataset.opt));
      assert.equal(seals[0],'');
      assert.ok(seals.slice(1).every(id=>stampIds.includes(id)));
      assert.equal(new Set(seals).size,seals.length);
      assert.equal(await p.locator('#fcEarned').innerText(),'已收集 '+(seals.length-1)+' / '+stampIds.length);
      const get=()=>p.evaluate(()=>fcPrint.toDataURL('image/jpeg',.35).slice(-2200));
      const keys=new Set();
      for(const n of [0,1,2,3]){
        await on('station',String(n));await wait(205);await checkFit();keys.add(await get());
        await shot(tag+n);
      }
      assert(keys.size>=3,'camera changes');
      await on('station','1');await on('crop','wide');await on('border','film');await wait(90);
      await print(tag,!mobile);
      if(!mobile){
        const caption=await p.evaluate(()=>{
          const k=Object.keys(localStorage).find(k=>k.endsWith('-handset-photos-v1'));
          return JSON.parse(localStorage.getItem(k))[0].caption;
        });
        assert.match(caption,tag==='goal'||tag==='football'?/三人足球.*带球/:/羽毛球.*近身/);
      }
      await tap('#fcClose');await wait(100);
    };
    await p.evaluate(()=>{
      const f=qa.football;f.open();
      document.querySelector('[data-fc-mode="2"]').click();fcGo.click();f.frame(116/60,false);
      const [forward,aim]=innerWidth<innerHeight?['KeyW','KeyA']:['KeyD','KeyW'];
      f.keydown({code:forward});f.keydown({code:'Space'});f.frame(92/60,false);
      f.keyup({code:forward});f.keyup({code:'Space'});f.frame(4/60,false);
      f.keydown({code:'KeyE'});f.keydown({code:aim});f.frame(28/60,false);
      f.keyup({code:'KeyE'});f.keyup({code:aim});f.frame(155/60,false);f.pause();
    });
    await tap('#fcFreezePlay');await snap('football');
    assert(await p.evaluate(()=>fcDesk.open&&qa.football.tape.clips.length>0));
    await tap('#fcReplay');
    await p.evaluate(()=>{fcScrub.value=Number(fcScrub.max)-79;fcScrub.dispatchEvent(new Event('input'))});
    const before=await p.evaluate(()=>[qa.football.game.t,qa.football.elapsed]);
    await tap('#fcSnap');await snap('goal');
    assert.deepEqual(await p.evaluate(()=>[qa.football.game.t,qa.football.elapsed]),before);
    await tap('#fcDone');await tap('#fcGo');await wait();
    await key('Shift+p');await visible();await tap('#fcClose');
    await p.waitForFunction(()=>qa.football.phase==='play');
    await tap('#fcPause');await tap('#fcExit');
    await p.evaluate(()=>{
      const s=qa.shuttle;s.open(true);bfGo.click();s.frame(85/60,false);
      s.keydown({code:'KeyQ'});s.frame(13/60,false);s.pause();
    });
    await tap('#bfFreezePlay');await snap('bird');
    assert(await p.evaluate(()=>birdDesk.open));await tap('#bfGo');
    await p.waitForFunction(()=>qa.shuttle.game.points===1);await tap('#bfPause');
    await tap('#bfView');await p.evaluate(()=>{bfSeek.value=17;bfSeek.dispatchEvent(new Event('input'))});
    await tap('#bfSnap');await snap('rally');
    assert.equal(await p.inputValue('#bfSeek'),'17');
    await tap('#bfCloseTape');await tap('#bfExit');
    await p.waitForFunction(()=>!qa.shuttle.active&&!qa.football.active&&!freezeCam.open);
    assert.equal(await p.evaluate(()=>qa.renderer.getContext().getError()),0);
    assert.deepEqual(errors,[]);console.log('PASS football and shuttle live and stopped review, camera stations, export and restore');
  }else{
  if(mobile){await tap('#pause');await tap('#fcMenu')}else await key('Shift+p');
  await freeze('gate');
  const before=await frames();await drag(-.12,.09);
  const after=await frames();assert(after.n>before.n);
  assert.deepEqual(after.view,before.view);
  await on('border','paper');await on('tone','amber');await on('crop','portrait');
  await tap('#fcThirds');await p.locator('#fcZoom').fill('1.24');
  await shot('view');await print('gate',true);
  if(mobile){
    for(const [width,height] of [[844,390],[568,320],[320,568],[390,844]]){
      await p.setViewportSize({width,height});await wait(200);await checkFit();await shot('fit'+width);
      if(width===320)await print('small');
    }
  }
  await tap('#fcClose');if(mobile)await key('Escape');
  await wait(260);assert(!await p.isVisible('#freezeCam'));
  await start('basket');await tap('[data-basket-type="three"]');await tap('#cupGo');
  await p.waitForFunction(()=>qa.party.game?.phase==='live');
  await key('F3');
  await p.keyboard.down('e');
  await p.waitForFunction(()=>qa.party.game.players[0].mt>.54&&qa.party.game.players[0].motion==='set');
  await p.keyboard.up('e');await p.waitForFunction(()=>qa.party.game.players[0].shots>0);
  await wait(115);await tap('#cupPause');await shot('basket-paused');await tap('#cupFreeze');
  await freeze('basket');await tap('#fcThirds');await drag(.06,.1);
  await on('border','film');await p.locator('#fcZoom').fill('1.11');
  await print('basket');await key('Escape');
  assert.equal(await p.getAttribute('#party','data-view'),'break');
  await tap('#cupGo');await p.waitForFunction(()=>qa.party.game.contest.index>0);
  await tap('#cupPause');await tap('#cupBack');await p.waitForFunction(()=>!qa.party.active);
  await tap('#pause');await tap('#lawnMenu');await tap('[data-relay="practice"]');await tap('#lfStart');await wait(480);
  await tap('#lfPause');await shot('disc-paused');await tap('#discFreeze');
  await freeze('disc');await on('crop','wide');await on('tone','blue');await print('disc');
  await tap('#fcClose');await tap('#lfHome');await p.waitForFunction(()=>!qa.lawn.active);
  await tap('#pause');await tap('#kiteMenu');await tap('#kiteFree');await wait(990);await tap('#kite3dPause');
  await shot('kite-paused');await tap('#kiteFreeze');await freeze('kite');
  await on('crop','story');await on('border','paper');await print('kite');
  await tap('#fcClose');await tap('#kite3dContinue');await tap('#kite3dExit');await wait(220);
  await tap('#pause');await tap('#duelMenu');await tap('#duelStart');await wait(2150);
  await tap('#duelPause');await shot('duel-paused');await tap('#duelFreeze');
  await freeze('duel');await on('crop','wide');await on('border','film');await print('duel');
  await tap('#fcClose');await tap('#duelResume');await wait(220);
  await key('Shift+p');await freeze('duel-key');await key('Escape');
  await p.waitForSelector('#duelSession[data-view="play"]');
  assert.equal(await p.evaluate(()=>qa.renderer.getContext().getError()),0);
  assert.deepEqual(errors,[]);console.log('PASS changing camera, JPEG, game album, pause and resume in 5 real scenes');
  }
}catch(e){
  console.log(errors,await p.evaluate(()=>({active:[...document.querySelectorAll('dialog[open]')].map(d=>d.id),
    msg:document.getElementById('fcError')?.textContent,phase:window.qa?.party?.game?.phase})).catch(()=>null));
  await shot('failed').catch(()=>{});throw e;
}finally{await p.close();await browser.close();if(server.listening)server.close()}
