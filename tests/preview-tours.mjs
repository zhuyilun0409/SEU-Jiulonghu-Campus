// Optional release QA. Uses real local files, no fixture assets or network.
import './chrome-shutdown.mjs';
import {chromium} from 'playwright-core';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {existsSync,mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
const src=resolve(process.argv[2]||'output/九龙湖来信 v2.2/实机演示');
const dest=process.env.SHOTS||'.tmp/tour-preview';mkdirSync(dest,{recursive:true});
const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true,args:['--mute-audio',...(process.platform==='darwin'?['--enable-gpu','--use-angle=metal']:[])]});
try{
 const page=await browser.newPage({viewport:{width:1440,height:900},offline:true,reducedMotion:'reduce'});
 const errors=[],clips=new Set();
 page.on('pageerror',e=>errors.push(e.message));
 page.on('request',r=>{
   if(!r.url().startsWith('file:'))errors.push('network');
   if(r.url().endsWith('.mp4'))clips.add(r.url());
 });
 const shot=name=>page.screenshot({path:join(dest,name+'.jpg'),type:'jpeg',quality:92});
 page.setDefaultTimeout(5000);
 await page.goto(pathToFileURL(join(src,'打开玩法图鉴.html')).href);
 await page.evaluate(()=>document.getElementById('cover').decode());
 assert.equal(clips.size,0);assert.equal(await page.locator('.card').count(),29);
 await shot('tour-desktop');
 // Decode every JPEG and check every link while disconnected.
 const checks=await page.evaluate(async()=>{
   const list=new Set(tours.flatMap(t=>t.images));
   for(const f of list){
     const img=new Image();img.src=href(f);
     try{await img.decode()}catch{throw Error(f)}
     if(!img.naturalWidth||!img.naturalHeight)throw Error(f);
   }
   return {count:list.size,links:[...document.links].map(a=>a.href),names:tours.map(t=>[t.title,!!t.video,t.images.length,t.runtime])};
 });
 assert.equal(clips.size,0);
 for(const a of checks.links)assert(existsSync(new URL(a)),a);
 console.log('Still images and local links',checks.count,checks.links.length);
 for(const [i,[name,video,length,time]] of checks.names.entries()){
   await page.locator('.card').nth(i).click();
   assert.equal(await page.innerText('#name'),name);
   await page.click('#large');await page.keyboard.press('ArrowLeft');
   await page.evaluate(()=>document.getElementById('full').decode());
   assert.equal(await page.innerText('#pos'),length+' / '+length);
   await page.click('#nextPhoto');await page.keyboard.press('Escape');
   assert.equal(await page.innerText('#pos'),'1 / '+length);
   if(!video)continue;
   await page.click('#film');
   await page.waitForFunction(()=>document.getElementById('player').currentTime>0);
   const secs=await page.evaluate(()=>document.getElementById('player').duration);
   console.log(name,secs);
   if(time)assert(Math.abs(secs-time.split(':').reduce((m,s)=>m*60+Number(s),0))<.6);
   await page.click('#closeBox');
   await page.waitForFunction(()=>!document.getElementById('player').hasAttribute('src'));
 }
 assert.equal(clips.size,checks.names.filter(n=>n[1]).length);
 for(const [width,height] of [[320,568],[390,844],[844,390],[768,1024],[951,720],[1170,760],[1440,900]]){
   await page.setViewportSize({width,height});
   const pick=async group=>page.getByRole('button',{name:group,exact:true}).click();
   await pick('录像');assert.equal(await page.locator('.card:visible').count(),clips.size);
   await pick('同屏');assert.equal(await page.locator('.card:visible').count(),11);
   await pick('全部');
   await page.fill('#find','定向');await page.locator('.card:visible').first().click();
   assert.equal(await page.innerText('#name'),'看图猜校园');
   await page.evaluate(()=>document.getElementById('cover').decode());
   await shot('tour-'+width);
   const overflow=await page.evaluate(()=>{
     let max=0;
     for(const t of tours){
       show(t,false);
       max=Math.max(max,document.documentElement.scrollWidth-innerWidth,document.querySelector('aside').scrollWidth-document.querySelector('aside').clientWidth);
     }
     return max;
   });
   assert(overflow<2,width+' overflow '+overflow);
   await page.fill('#find','xxxxxyyyyy');assert(await page.isVisible('#none'));await page.click('#reset');
   assert.equal(await page.locator('.card:visible').count(),checks.names.length);
 }
 if(await page.isVisible('#highlight')){
   await page.click('#highlight');
   await page.waitForFunction(()=>document.getElementById('player').currentTime>0);
   const menu=page.locator('#chapters button');
   assert.equal(await menu.count(),11);
   for(const n of [10,0,7]){
     await menu.nth(n).click();
     await page.waitForFunction(k=>{
       const t=document.getElementById('player').currentTime;
       return Math.abs(t-parts[k][0])<2&&document.getElementById('chapters').children[k].getAttribute('aria-current')==='true';
     },n);
   }
   await page.waitForTimeout(660);
   await shot('tour-reel');await page.keyboard.press('Escape');
   assert.equal(clips.size,16);
   console.log('Overview clip, chapters and seek OK');
 }
 assert.deepEqual(errors,[]);
 console.log('PASS media playback, no prefetch, stills, links, keyboard, search, filters and 7 viewports');
}finally{await browser.close()}
