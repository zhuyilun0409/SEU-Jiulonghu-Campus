import './chrome-shutdown.mjs';
import {chromium} from 'playwright-core';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
const sizes=[[320,568],[360,640],[375,667],[390,844],[430,932],[566,320],[667,375],[740,360],[844,390],[728,1024],[820,1180],[1024,768],[1280,720]];
const out='.tmp/fair-layout';
mkdirSync(out,{recursive:true});
const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true});
const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,offline:true,reducedMotion:'reduce'});
const errors=[];
p.on('pageerror',e=>errors.push(e.message));
try{
 await p.goto(pathToFileURL(resolve(process.env.GAME||'output/百团大战.html')).href+'#qa');
 const f=(k,i)=>p.click('[data-f="'+k+'"]'+(i==null?'':'[data-i="'+i+'"]'));
 async function check(tag,buttons){
  for(const [width,height] of sizes){
   await p.setViewportSize({width,height});await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   const misses=await p.evaluate(({btn,tag})=>{
    const issues=[];
    if(tag==='board'&&(document.querySelectorAll('.frCard').length!==8||!document.querySelector('.frExpected')))issues.push('full hand or hit preview missing');
    if(!document.querySelector(btn))issues.push('buttons missing');
    for(const box of document.querySelectorAll('.frExpected')){
     const r=box.getBoundingClientRect(),cell=box.closest('button').getBoundingClientRect();
     const target=box.parentElement.querySelector('.frToken strong').getBoundingClientRect();
     if(r.width>cell.width+1||r.bottom>target.top+1)issues.push('target '+Math.round(r.width-cell.width)+' '+Math.round(r.bottom-target.top));
    }
    for(const stack of document.querySelectorAll('.frCard>span:first-child')){
     if(stack.clientHeight<15||stack.clientWidth<20)issues.push('Art '+stack.clientHeight+' x '+stack.clientWidth);
    }
    for(const el of document.querySelectorAll(btn)){
     const r=el.getBoundingClientRect();
     if(!el.clientHeight||r.x<-1||r.y<-1||r.right>innerWidth+1||r.bottom>innerHeight+1||!el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))issues.push('unreachable '+el.dataset.f);
    }
    for(const el of document.querySelectorAll('.frCard strong')){
     const r=el.getBoundingClientRect(),hp=el.closest('button').querySelector('.frHp')?.getBoundingClientRect(),edge=el.closest('button').getBoundingClientRect();
     if(r.bottom>(hp?.top??edge.bottom)+.6||el.scrollWidth>el.clientWidth+1)issues.push(el.innerText+' '+(r.bottom-(hp?.top??edge.bottom)).toFixed(0));
    }
    return issues;
   },{btn:buttons,tag});
   if(misses.length)await p.screenshot({path:out+'/'+tag+width+'.jpg',quality:95});
   assert.deepEqual(misses,[],tag+' at '+width+'x'+height);
  }
 }
 await check('hall','.frLeader,[data-f="begin"],[data-f="drills"]');
 await f('drills');await f('puzzle',5);
 // Exercise the most crowded layout without relying on random deals.
 await p.evaluate(()=>{
   const v=qa.fair.state;v.g.p[0].hand=[44,37,39,38,42,41,40,43];
   document.querySelector('[data-f="cell"][data-i="1"]').click();
 });

 await check('board','.frCard,.frCell,[data-f="undo"],[data-f="restart"]');
 await f('returnTable');await f('home');await f('mode',2);await f('begin');await f('reveal');await f('ready');await f('reveal');
 await p.evaluate(()=>{const v=qa.fair.state;v.g.p[1].hand=[4,38,44,4];document.querySelector('[data-f=swap0]').click()});
 await check('swap','[data-f="ready"],[data-f="suggest"],.frOpening button');
 assert.deepEqual(errors,[]);
 console.log('PASS opening controls, eight cards and simultaneous damage labels at',sizes.length,'sizes');
}finally{await browser.close()}
