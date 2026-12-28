// Follow the actual takeoff route. Timing is diagnostic only: enforce the
// upload schedule and the visible materials, not the test machine's FPS.
import './chrome-shutdown.mjs';
import {chromium} from 'playwright-core';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const hd=process.argv.includes('--hd');
const url=pathToFileURL(resolve(process.env.GAME||'output/九龙湖来信.html')).href;
const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true,args:process.platform==='darwin'?['--enable-gpu','--use-angle=metal']:['--enable-gpu']});
try{
 const p=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:2,offline:true});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 if(hd)await p.addInitScript(()=>localStorage.setItem('jiulonghu-letters-v1.settings.v1','{"textures":1}'));
 await p.goto(url+'#title-qa',{waitUntil:'domcontentloaded',timeout:81000});
 await p.click('#create');await p.fill('#studentName','北门');await p.click('#begin');
 await p.waitForFunction(()=>window.qa&&!document.getElementById('boot'),null,{timeout:82000});
 const initial=await p.evaluate(()=>{
   const {scene,renderer:r,state:s}=qa;
   Object.assign(s,{quality:1,frameLimit:60,walkSaver:true,renderCap:1080,adaptiveScale:true,cycle:false,weather:0,season:1,hour:15.5});
   const facade=scene.getObjectByName('桃园北食堂 · 赤陶廊架');
   const targets=facade.children.filter(o=>o.name.endsWith(' · slab')||o.name.endsWith(' · clay'));
   const maps=targets.flatMap(o=>[o.material.map,o.material.normalMap]);
   window.ledger={uploads:[],visible:{},frames:[]};
   const init=r.initTexture,render=r.render;
   let frame=0;
   r.initTexture=function(t){
     if(maps.includes(t))ledger.uploads.push({frame,id:maps.indexOf(t),x:qa.foot.x});
     return init.call(this,t);
   };
   r.render=function(root,camera,...args){
     if(root===scene&&camera===qa.camera){
       frame++;
       ledger.frames.push([qa.foot.x,performance.now()]);
       for(const o of targets)if(o.visible&&!ledger.visible[o.name]){
         ledger.visible[o.name]={frame,ready:[o.material.map,o.material.normalMap].every(t=>r.properties.has(t))};
       }
     }
     return render.call(this,root,camera,...args);
   };
   return [targets.length,maps.length,qa.hd.stats().enabled];
 });
 assert.deepEqual(initial,[2,4,hd]);
 await p.keyboard.down('w');
 await p.waitForFunction(()=>qa.foot.x>381,null,{timeout:13000});
 await p.keyboard.up('w');
 await p.click('#flight');
 await p.keyboard.down('Space');await p.keyboard.down('w');await p.keyboard.down('Shift');
 await p.waitForFunction(()=>qa.foot.y>58,null,{timeout:12000});await p.keyboard.up('Space');
 await p.waitForFunction(()=>qa.foot.x>532,null,{timeout:17000});
 await p.keyboard.up('Shift');await p.keyboard.up('w');
 const {uploads,visible,frames,stats,error}=await p.evaluate(()=>({...ledger,stats:qa.hd.stats(),error:qa.renderer.getContext().getError()}));
 const sent=new Set(uploads.map(e=>e.id));
 const shown=Object.values(visible);
 console.log({hd,uploads,visible,readMiB:stats.read,errors:stats.errors});
 assert.equal(sent.size,4);
 assert.equal(new Set(uploads.map(e=>e.frame)).size,uploads.length,'duplicate map upload on one frame');
 assert.equal(shown.length,2);
 assert(shown.every(v=>v.ready),'facade appeared before the maps were ready');
 assert(uploads.every(({frame})=>frame<Math.min(...shown.map(v=>v.frame))));
 assert.deepEqual(errors,[]);assert.equal(error,0);assert.deepEqual(stats.errors,[]);
 if(hd)assert(stats.enabled&&stats.read>0);
 const samples=frames.filter(([x])=>x>440&&x<530);
 const dt=samples.slice(1).map(([,t],i)=>t-samples[i][1]).sort((a,b)=>a-b);
 console.log('PASS Taobei approach',dt.length,'frames, p95 / max ms',dt[Math.floor(dt.length*.95)],dt.at(-1));
}finally{await browser.close()}
