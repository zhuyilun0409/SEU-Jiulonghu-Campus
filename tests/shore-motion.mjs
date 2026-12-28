// Wall-clock measurements of actual draws. No fixed-step replay or screenshots
// during measurement. Use QUALITY=1 RATE=30 for the standard 30 FPS profile.
import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {testSite,server} from '../web/tests/server.mjs';
import {bridgePin} from '../src/lake-bridge.js';
import {courtPin} from '../src/library-plan.js';

const web=process.argv.includes('--web'),env=process.env;
const width=+(env.W||(web?844:1280)),height=+(env.H||(web?390:720));
const fps=+(env.RATE??30),quality=+(env.QUALITY??(web?0:1));
const folder=env.OUT||'.tmp/shore-motion',duration=+(env.MS||3600);
fs.mkdirSync(folder,{recursive:true});
const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true,args:['--enable-gpu','--use-angle=metal']});
const page=await browser.newPage({viewport:{width,height},offline:!web,hasTouch:web,isMobile:web,deviceScaleFactor:web?2:1});
const errors=[];
page.on('pageerror',e=>errors.push(e.message.slice(0,260)));
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(-350))});
try{
 const url=web?(await testSite())+'?mode=lite':pathToFileURL(resolve(env.GAME||'output/九龙湖来信.html')).href;
 if(process.env.HD==='1')await page.addInitScript(()=>localStorage.setItem('jiulonghu-letters-v1.settings.v1','{"textures":1}'));
 await page.goto(url+'#qa',{waitUntil:'domcontentloaded'});
 const start=Date.now();
 if(web)await page.tap('#startGame');
 await page.waitForFunction(w=>window.qa&&(!w||document.getElementById('welcome').hidden),web,{timeout:95000});
 const startup=Date.now()-start;
 const config=await page.evaluate(({fps,quality,duration})=>{
   const {renderer:r,camera,scene,state:s}=qa;
   const control=document.getElementById('quality');control.value=quality;control.dispatchEvent(new Event('change'));
   Object.assign(s,{frameLimit:fps,idleSaver:false,adaptiveScale:false,cycle:false,weather:0});
   dispatchEvent(new Event('resize'));
   const render=r.render;
   let measured=false,metrics=[];
   r.render=function(sceneArg,eye){
     const out=render.apply(this,arguments);
     if(measured&&sceneArg===scene&&eye===camera){
       const {calls,triangles}=r.info.render;
       metrics.push([performance.now(),calls,triangles]);
     }
     return out;
   };
   const frames=async n=>{while(n-->0)await new Promise(res=>requestAnimationFrame(res))};
   window.section=async({name,point,angle,air,hour})=>{
     const {foot,flight,keys,hd}=qa;
     keys.clear();
     if(!qa.teleport(point))throw Error('Cannot land '+name);
     Object.assign(s,{hour,angle:point[3],pitch:angle,zoom:5.1});
     if(air){flight.toggle();flight.hover();foot.y=air}
     await frames(16);
     if(hd)for(let i=0;!hd.ready&&i<180;i++)await frames(1);
     await frames(12);
     const from=foot.toArray(),start=performance.now();
     metrics=[];measured=true;
     keys.add('KeyW');
     if(air)keys.add('ShiftLeft');
     while(performance.now()-start<duration)await frames(1);
     keys.clear();measured=false;
     const to=foot.toArray();
     const gl=r.getContext();
     return {metrics,from,to,swim:qa.swim.active,air:flight.active,gl:gl.getError(),lost:gl.isContextLost(),
      geometry:r.info.memory.geometries,textures:r.info.memory.textures,programs:r.info.programs.length};
   };
   const gl=r.getContext();
   return {w:gl.drawingBufferWidth,h:gl.drawingBufferHeight,quality:s.quality,fps:s.frameLimit,web:!!document.getElementById('welcome'),hd:!!qa.hd};
 },{fps,quality,duration});
 const result={config,startup,duration,sections:{}};
 const trace=env.TRACE==='1';
 console.log(config,'entry',startup);
 const paths=[
   ...(process.argv.includes('--activities')?[
     ['lawn',courtPin('草坪',-17,299),-.095,0,17.25],
     ['disc',courtPin('飞盘区',18.5,311),-.095,0,16.8],
     ['courts',['桃园球场',898,-149,.035],-.13,0,15.8],
     ['westcourt',['橘园球场',-325.6,642,.04],-.14,0,15.95],
     ['night',courtPin('草坪',-13,282),-.12,0,19.75],
     ['arrival',['北门',372.957897946,-647.48857315,Math.PI+.245],-.09,0,14.3]
   ]:[]),
   ['library',courtPin('台阶',-2,91),.039,0,15.12],
   ['pool',courtPin('喷泉',7,166),-.055,0,19.18],
   ['bridge',bridgePin,-.148,0,14.53],
   ['trees',['林荫',-240.51,83.3,.003],-.108,0,15.43],
   ['pavilion',['至善亭',-18,-279,.07],.045,0,16.15],
   ['air',['越过湖面',-189,139,.125],-.365,48,14.52]
 ];
 for(const [name,point,angle,air,hour] of paths){
   if(env.ONLY&&!env.ONLY.split(',').includes(name))continue;
   const {metrics,...info}=await page.evaluate(x=>section(x),{name,point,angle,air,hour});
   assert(metrics.length>=6,name+' missing draws');
   if(trace){
     const first=metrics[0][0];
     const rows=metrics.map(([t,draws,triangles],i)=>[(t-first).toFixed(2),i?(t-metrics[i-1][0]).toFixed(2):'',draws,triangles]);
     fs.writeFileSync(folder+'/'+name+'.csv',['elapsed_ms,frame_ms,calls,triangles',...rows.map(row=>row.join(','))].join('\n')+'\n');
   }
   const gaps=metrics.slice(1).map((v,i)=>v[0]-metrics[i][0]).sort((a,b)=>a-b);
   const quantile=t=>+gaps[Math.floor((gaps.length-1)*t)].toFixed(2);
   const mean=i=>Math.round(metrics.reduce((s,r)=>s+r[i],0)/metrics.length);
   const rate=+(1000*gaps.length/(metrics.at(-1)[0]-metrics[0][0])).toFixed(2);
   const stats={fps:rate,frames:metrics.length,p50:quantile(.5),p95:quantile(.95),p99:quantile(.99),worst:quantile(1),
     long:gaps.filter(v=>v>67).length,calls:mean(1),triangles:mean(2),...info};
   result.sections[name]=stats;
   console.log(name,rate,'fps p95',stats.p95,'ms >67',stats.long,stats.triangles,stats.calls,info.to.map(v=>+v.toFixed(2)));
   assert(!info.gl&&!info.lost&&info.air===!!air&&!info.swim&&info.to[2]!==info.from[2],JSON.stringify(info));
   if(air)assert(info.to[1]>25);
   fs.writeFileSync(folder+'/motion.json',JSON.stringify(result,null,2));
 }
 assert.deepEqual(errors,[]);
}finally{server.close();await page.close();await browser.close()}
