// Exercise the real parent scene, the dynamically mounted card atlases and
// handoff to the ordinary campus clock. Uses a clean offline test profile.
import './chrome-shutdown.mjs';
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true,args:['--enable-gpu',...(process.platform==='darwin'?['--use-angle=metal']:[])]});
const p=await browser.newPage({offline:true,viewport:{width:1440,height:900}});
const errors=[];
p.on('pageerror',e=>errors.push(e.message));
try{
 await p.goto(pathToFileURL(resolve(process.env.GAME||'output/九龙湖来信.html')).href+'#qa',{waitUntil:'domcontentloaded',timeout:82000});
 await p.waitForFunction(()=>window.qa?.fair&&!document.getElementById('boot'),null,{timeout:90000});
 const result=await p.evaluate(async()=>{
   const {fair,renderer}=qa,render=renderer.render;
   const host=document.getElementById('frRoot'),layer=document.getElementById('frFx');
   const sheets=()=>[...document.head.querySelectorAll('style')].filter(n=>n.textContent.startsWith('#fairDesk{--sheet0:')).length;
   const assert=(ok,m)=>{if(!ok)throw Error(m)};
   const wait=ms=>new Promise(r=>setTimeout(r,ms));
   const settled=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
   const press=(name,i)=>{
     const e=host.querySelector('[data-f="'+name+'"]'+(i==null?'':'[data-i="'+i+'"]'));
     assert(e&&!e.disabled,name);e.click();
   };
   const counts=[],open=[],redraw=[];
   let draws=0;
   renderer.render=function(...args){draws++;return render.apply(this,args)};
   try{
     await wait(600);await settled();
     assert(!sheets(),'eager loading');
     for(let k=0;k<12;k++){
       const t=performance.now();
       fair.open();await settled();
       assert(fair.active&&sheets()===1,'mount');
       open.push(Math.round(performance.now()-t));
       press('club',k%4);press('deck');press('group',1);press('cancelEdit');
       press('drills');press('puzzle',5);
       await wait(120);const draw=draws;
       for(let i=0;i<4;i++){press('hint');press('cell',fair.state.advice.to)}
       await wait(k===0?1100:580);
       assert(host.querySelector('.frMask')&&!layer.childElementCount,'labels during results');
       redraw.push(draws-draw);
       press('home');press('close');await settled();await wait(80);
       assert(!fair.active&&!fair.game&&!host.childElementCount&&!layer.childElementCount&&!sheets(),'retained art');
       assert(!renderer.getContext().getError(),'webgl error');
       counts.push([renderer.info.memory.geometries,renderer.info.memory.textures]);
     }
     const before=draws;
     await wait(520);assert(draws>before,'world did not resume');
     return {open,counts,redraw};
   }finally{renderer.render=render}
 });
 console.log(JSON.stringify(result));
 assert.deepEqual(errors,[]);
 assert(result.redraw.every(n=>n===0),'world still rendering under the table');
 console.log('PASS 12 round trips, no retained atlas style, nodes, effects, scene background rendering or WebGL errors');
}finally{await browser.close()}
