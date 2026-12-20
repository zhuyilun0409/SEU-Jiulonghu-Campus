// Test the packaged project under a subpath, or set CAMPUS_URL to the live Pages URL.
import assert from 'node:assert/strict';
import {checkJizhong} from '../../tests/jizhong-signs.mjs';
import {server,testSite} from './server.mjs';
import {mkdirSync} from 'node:fs';
import {chromium} from 'playwright-core';
const env=process.env;
const shots=env.CAMPUS_SHOTS||'.tmp/web-tests';
mkdirSync(shots,{recursive:true});
const errors=[];
let browser;
try{
 const root=await testSite();
 browser=await chromium.launch({channel:'chrome',chromiumSandbox:true,
   args:process.platform==='darwin'?['--enable-gpu','--use-angle=metal']:['--enable-gpu']});
 const ctx=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:3,locale:'zh-CN',isMobile:true,hasTouch:true});
 const p=await ctx.newPage();
 p.setDefaultTimeout(18000);
 p.on('pageerror',e=>{errors.push(e.message);console.log('page error',e.message.slice(0,250))});
 p.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(0,200));console.log(errors.at(-1))}});
 const binary=[];
 p.on('request',r=>{if(r.url().endsWith('.bin'))binary.push(r.url())});
 const cdp=await ctx.newCDPSession(p);
 const tap=id=>p.tap(id);
 const until=fn=>p.waitForFunction(fn);
 const shot=name=>p.screenshot({path:shots+'/'+name+'.jpg',quality:91,scale:'css'});
 const resize=async(width,height)=>{await p.setViewportSize({width,height});await p.waitForTimeout(180)};
 const touch=(type,...pts)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts.map(([x,y],i)=>({id:i+1,x,y,radiusX:2,radiusY:2}))});
 const pos=async id=>{const r=await p.locator(id).boundingBox();assert(r,id);return [r.x+r.width/2,r.y+r.height/2]};
 const visible=async id=>{
   const [x,y]=await pos(id);
   assert(await p.evaluate(([id,x,y])=>document.querySelector(id)?.contains(document.elementFromPoint(x,y)),[id,x,y]),id+' is covered');
 };
 const checkHUD=async name=>{
   for(const id of ['#radar','#quest','#pause','#stick','#bike','#skate','#jump','#blink','#shoot','#flight','#bubble'])await visible(id);
   const issues=await p.evaluate(()=>[...document.querySelectorAll('#hud button')].filter(b=>{
      const r=b.getBoundingClientRect();return r.width>0&&(r.left<0||r.right>innerWidth+1||r.top<0||r.bottom>innerHeight+1);
   }).map(b=>b.id));
   assert.deepEqual(issues,[],name);
 };
 async function launch(){
   await tap('#startGame');
   await p.waitForFunction(()=>document.querySelector('#oops')?.open||(window.qa&&document.querySelector('#welcome').hidden),null,{timeout:100000});
   assert(!await p.isVisible('#oops'),await p.locator('#oopsText').textContent());
   const frame=await p.evaluate(()=>{
     const gl=qa.renderer.getContext();
     return [qa.renderer.info.render.calls,qa.renderer.info.render.triangles,gl.drawingBufferWidth,gl.drawingBufferHeight,gl.getError(),gl.isContextLost()];
   });
   assert(frame[0]>0&&frame[1]>300&&frame[2]*frame[3]<=530000&&frame[4]===0&&!frame[5],JSON.stringify(frame));
   if(!env.CAMPUS_URL)await checkJizhong(p,true);
   console.log('Rendered',frame);
 }
 try{
   await p.goto(root+'#qa',{waitUntil:'domcontentloaded',timeout:60000});
   const buildId=await p.getAttribute('html','data-build');assert(buildId);
   console.log('Edition',buildId);
   await until(()=>document.querySelector('#view img.shown')?.naturalWidth>0);
   await p.emulateMedia({reducedMotion:'reduce'});
   await shot('cover');
   await tap('#nextScene');await until(()=>document.querySelector('#captionPlace').textContent.includes('九曲桥'));
   await tap('#prevScene');await until(()=>document.querySelector('#captionPlace').textContent.includes('图书馆'));
   await visible('#coverSettings');await tap('#coverSettings');assert(await p.isVisible('#settingsDialog'));
   await tap('[data-scene=air]');await shot('key-guide');
   assert.equal(await p.locator('[data-code=Space] small').textContent(),'上升');
   await tap('#typeTab');
   assert(await p.isVisible('[data-type=kai][aria-pressed=true]'));
   assert.equal(await p.getAttribute('html','data-typeface'),'kai');
   await tap('[data-type=round]');
   await tap('#displayTab');assert(await p.isDisabled('[data-option=quality][data-value="2"]'));
   await tap('[data-option=sound]');await tap('#closeSettings');
   await tap('#how');await tap('#keyTab');assert(await p.isVisible('#keyCopy'));await tap('#touchTab');await tap('#gotIt');
   assert.equal(binary.length,0,'Only the cover should download before launch');
   await launch();assert(binary.length>0);
   console.log('First load',new Set(binary).size,'game files');
   await shot('library');
   assert(await p.evaluate(()=>qa.state.sound===false));
   await tap('#pause');await tap('#keyOverview');await tap('[data-scene=car]');
   assert.equal(await p.locator('[data-code=Space] small').textContent(),'刹车');
   await tap('#typeTab');
   assert(await p.isVisible('[data-type=round][aria-pressed=true]'));
   await tap('[data-type=kai]');
   assert.equal(await p.getAttribute('html','data-typeface'),'kai');
   await tap('#displayTab');await tap('[data-option=sound]');await tap('#closeSettings');
   assert(await p.evaluate(()=>qa.state.sound&&document.getElementById('panel').open));
   await tap('#panel .top .close');
   for(const [w,h]of [[390,844],[320,568],[568,320],[844,390],[768,1024]]){
     await resize(w,h);await shot('hud-'+w);await checkHUD('HUD at '+w);
   }
   await resize(390,844);
   await tap('#quest');await until(()=>document.querySelector('#journal').open);await shot('journal');await tap('#journal .close');
   const zoom=await p.evaluate(()=>qa.state.zoom);
   await touch('touchStart',[120,340],[260,340]);
   await touch('touchMove',[90,340],[310,340]);await touch('touchEnd');
   await p.waitForFunction(z=>qa.state.zoom<z-.3,zoom);
   const start=await p.evaluate(()=>[qa.foot.x,qa.foot.z,qa.state.yaw]);
   const [x,y]=await pos('#stick');
   await touch('touchStart',[x,y],[175,376]);
   await touch('touchMove',[x,y-49],[235,376]);
   await p.waitForFunction(([x,z,yaw])=>Math.hypot(qa.foot.x-x,qa.foot.z-z)>.38&&Math.abs(qa.state.yaw-yaw)>.09,start);
   await touch('touchEnd');
   console.log('Touch movement, simultaneous turn and pinch passed');
   await tap('#skate');await until(()=>qa.state.skate);await tap('#skate');
   await tap('#bike');await until(()=>qa.state.bike);
   await touch('touchStart',await pos('#jump'));await until(()=>qa.keys.has('Space'));
   await touch('touchEnd');await until(()=>!qa.keys.has('Space'));await tap('#bike');
   await tap('#flight');await until(()=>qa.flight.active);
   await touch('touchStart',await pos('#jump'));await until(()=>qa.foot.y>2.5);await touch('touchEnd');
   await visible('#descend');await touch('touchStart',await pos('#descend'));await until(()=>qa.keys.has('descend'));await touch('touchEnd');
   await shot('flight');await tap('#flight');await until(()=>!qa.flight.active);
   await tap('#radar');await tap('#cycleTab');await p.locator('#cycleStops button').nth(1).tap();await shot('route');
   await tap('#cycleStart');await until(()=>qa.guide.auto&&qa.velocity>0);
   await shot('bicycle');await tap('#cycleAuto');await until(()=>!qa.guide.auto);
   await tap('#cycleEnd');await tap('#bike');await until(()=>!qa.state.bike);
   await resize(844,390);
   await tap('#blink');await p.fill('#blinkQuery','九曲桥');await p.locator('#blinkPlaces button:visible').first().tap();
   await shot('teleport');await tap('#blinkGo');await until(()=>!qa.blink.dialog.open&&!qa.arrival.active);await p.waitForTimeout(360);
   await shot('bridge');
   console.log('Skate, bicycle, braking, flight, auto ride, teleport passed');
   await resize(390,844);await tap('#pause');await p.selectOption('#weather','1');
   await tap('#phoneTips');await until(()=>document.querySelector('#phoneHelp').open);await tap('#helpExit');
   const pinned=await p.evaluate(async id=>{
     const key=new URL('__last_playable__',location.href);
     for(let attempt=0;attempt<150;attempt++){
       const response=await caches.match(key);
       if(response&&(await response.text()).includes('data-build="'+id+'"'))return true;
       await new Promise(done=>setTimeout(done,200));
     }
     return false;
   },buildId);
   assert(pinned,'The current build must be playable offline before leaving');
   await tap('#returnHome');await p.waitForSelector('#startGame:visible');
   await until(()=>document.querySelector('#label').innerText==='继续漫游');
   const saved=await p.evaluate(()=>JSON.parse(localStorage.getItem('jiulonghu-letters-v1')));
   assert.equal(saved.weather,1);
   // A worker may still reach loopback in an emulated offline tab.
   // Stop the test server as well to exercise real navigation fallback.
   if(server.listening){server.close();server.closeAllConnections()}
   await ctx.setOffline(true);binary.length=0;
   await p.goto(new URL('./',root).href+'?offline-check=1#qa',{waitUntil:'domcontentloaded'});
   await until(()=>document.querySelector('#weight').innerText.includes('已缓存'));
   assert.equal(await p.getAttribute('html','data-build'),buildId);
   await launch();assert.equal(binary.length,0);
   assert.equal(await p.evaluate(()=>qa.state.weather),1);
   const posError=await p.evaluate(([x,z])=>Math.hypot(qa.foot.x-x,qa.foot.z-z),saved.pos);
   assert(posError<1.4,'offline checkpoint moved '+posError);
   await shot('offline');assert.deepEqual(errors,[]);
   console.log('PASS offline restart, same character location and weather, zero binary requests');
 }catch(e){
   await shot('failure').catch(()=>{});
   console.log('Last state',await p.evaluate(()=>[...document.querySelectorAll('dialog[open],#stage,#oopsText,#label')].map(b=>[b.id,b.textContent.trim().slice(0,64)])).catch(()=>[]));
   throw e;
 }
}finally{await browser?.close();if(server.listening)server.close()}
