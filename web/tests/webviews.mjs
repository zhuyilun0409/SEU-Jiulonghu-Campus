// Fault injection and touch regression in Chromium. These profiles exercise
// WebView code paths without claiming to emulate a physical phone's RAM limit.
import {strict as assert} from 'node:assert';
import {chromium} from 'playwright-core';
import {mkdirSync} from 'node:fs';
import {server,testSite} from './server.mjs';
const photos=process.env.CAMPUS_SHOTS||'.tmp/web-tests';
mkdirSync(photos,{recursive:true});
const errors=[];
const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true,
 args:process.platform==='darwin'?['--enable-gpu','--use-angle=metal']:['--enable-gpu']});
const root=await testSite();
const capture=(p,name)=>p.screenshot({path:photos+'/'+name+'.jpg',quality:92,scale:'css'});
async function page(app){
 const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'zh-CN',
   deviceScaleFactor:2.7,userAgent:'Mozilla/5.0 (Linux; Android 13; wv) AppleWebKit/537.36 Version/4.0 Chrome/121.0.6167.183 Mobile Safari/537.36 '+app});
 const p=await ctx.newPage();p.setDefaultTimeout(55000);
 p.on('pageerror',e=>errors.push(e.message));
 return p;
}
const sizes=[[320,568],[390,844],[844,390],[568,320]];
async function targets(p,ids){
 for(const [width,height] of sizes){
   await p.setViewportSize({width,height});await p.waitForTimeout(115);
   const covered=await p.evaluate(ids=>ids.filter(id=>{
     const b=document.querySelector(id),r=b.getBoundingClientRect();
     const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
     return r.left<0||r.right>innerWidth+1||r.top<0||r.bottom>innerHeight+1||!b.contains(hit);
   }),ids);
   assert.deepEqual(covered,[],'Unreachable controls at '+width+' × '+height+': '+covered.join(', '));
 }
 await p.setViewportSize({width:390,height:844});
}
async function waitForPlay(p){
 await p.waitForFunction(()=>document.getElementById('oops').open||
   window.qa&&document.getElementById('welcome').hidden);
 assert(!await p.isVisible('#oops'),await p.innerText('#oopsText'));
 const frame=await p.evaluate(()=>[qa.renderer.info.render.triangles,qa.renderer.getContext().getError(),__lettersPage.light]);
 assert(frame[0]>5000&&frame[1]===0&&frame[2],JSON.stringify(frame));
}
try{
 const p=await page('MicroMessenger/8.0.52');
 // Never settle the native cache call, and drop one image event specifically
 // at the former “布置校园” stall. Remaining materials must still load.
 await p.addInitScript(()=>{
   const never=()=>new Promise(()=>{});
   if('CacheStorage' in window)CacheStorage.prototype.open=never;
   const proto=HTMLImageElement.prototype,desc=Object.getOwnPropertyDescriptor(proto,'src');
   Object.defineProperty(proto,'src',{...desc,set(value){
     const at=document.getElementById('stage')?.textContent;
     if(!window.lostImage&&at==='布置图书馆和湖岸'&&value.startsWith('data:image/')){
       window.lostImage=true;return;
     }
     desc.set.call(this,value);
   }});
 });
 await p.goto(root+'#qa',{waitUntil:'domcontentloaded'});
 await targets(p,['#modeChoice','#tour','#startGame','#how','#repo']);
 assert.equal(await p.getAttribute('#modeChoice','aria-pressed'),'true');
 await p.tap('#modeChoice');assert.equal(await p.getAttribute('#modeChoice','aria-pressed'),'false');
 await p.tap('#modeChoice');await p.tap('#startGame');
 await p.waitForFunction(()=>window.lostImage);
 await capture(p,'webview-material');await waitForPlay(p);
 await capture(p,'webview-courtyard');
 assert.equal(await p.evaluate(()=>sessionStorage.getItem('jiulonghu-incomplete-start-v1')),null);
 await p.context().close();
 console.log('PASS blocked CacheStorage, stalled image at 87%, first 3D frame');
 const r=await page('XiaoHongShu/8.57');
 const binaries=[];
 r.on('request',req=>{if(req.url().endsWith('.bin'))binaries.push(req.url())});
 await r.addInitScript(()=>{
   Object.defineProperty(window,'DecompressionStream',{value:undefined});
   Object.defineProperty(window,'WebAssembly',{value:undefined});
   Object.defineProperty(navigator,'clipboard',{value:undefined});
   const context=HTMLCanvasElement.prototype.getContext;
   HTMLCanvasElement.prototype.getContext=function(type,...args){
     if(type==='webgl2')return null;
     return context.call(this,type,...args);
   };
 });
 await r.goto(root+'#qa',{waitUntil:'domcontentloaded'});
 await r.tap('#startGame');await r.waitForSelector('#oops[open]');
 assert.equal(await r.locator('#oopsTitle').evaluate(el=>getComputedStyle(el).color),'rgb(21, 73, 67)');
 await r.tap('#copyTrial');assert(await r.isVisible('#trialURL'));
 assert.equal(new URL(await r.inputValue('#trialURL')).searchParams.get('mode'),'lite');
 await capture(r,'webview-retry');
 await r.tap('#quickRetry');await r.waitForSelector('main:visible');
 await r.evaluate(()=>location.hash='qa');await r.reload({waitUntil:'domcontentloaded'});
 await r.waitForFunction(()=>window.flightQA?.triangles>100);
 assert.equal(new Set(binaries).size,2);
 await targets(r,['#play','#stick','#up','#down','#next','#place','#prev']);
 const cdp=await r.context().newCDPSession(r);
 const touch=(type,...points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y],i)=>({id:i+1,x,y,radiusX:2,radiusY:2}))});
 const start=await r.evaluate(()=>({...flightQA.state}));
 const rect=await r.locator('#stick').boundingBox();
 const x=rect.x+rect.width/2,y=rect.y+rect.height/2;
 await touch('touchStart',[x,y],[130,402]);
 await touch('touchMove',[x,y-38],[195,402]);
 await r.waitForFunction(s=>Math.abs(s.yaw-flightQA.state.yaw)>.05&&Math.abs(s.z-flightQA.state.z)>.4,start);
 await touch('touchEnd');const up=await r.locator('#up').boundingBox();
 await touch('touchStart',[up.x+20,up.y+16]);
 await r.waitForFunction(s=>flightQA.state.y>s.y+.4,start);await touch('touchEnd');
 await r.tap('#next');await r.waitForTimeout(380);await capture(r,'quick-bridge');
 assert.equal(await r.innerText('strong'),'九曲桥');
 await r.tap('#place');await r.tap('#list button:nth-child(4)');
 await r.waitForTimeout(350);await capture(r,'quick-library');
 assert.equal(await r.innerText('strong'),'图书馆正门');
 for(const [label,tag] of [['南广场喷泉','jets'],['中央大草坪','heart'],['至善亭','pavilion'],['图书馆东 · 临水廊','garden']]){
   await r.tap('#place');await r.getByRole('button',{name:label,exact:true}).tap();
   await r.waitForTimeout(350);await capture(r,'quick-'+tag);
   assert.equal(await r.innerText('strong'),label);
 }
 assert.equal(await r.evaluate(()=>flightQA.gl.getError()),0);
 assert.deepEqual(errors,[]);await r.context().close();
 console.log('PASS WebGL 1 flight without Wasm/DecompressionStream, touch, altitude and camera presets');
}finally{await browser.close();if(server.listening)server.close()}
