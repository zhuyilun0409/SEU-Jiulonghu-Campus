// Measure real racket heads on animated rigs. Advance to impact through the wind-up,
// including short reaction shots, instead of placing the character at the last tick.
import './chrome-shutdown.mjs';
import {chromium} from 'playwright-core';
import {build} from 'esbuild';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const model=await build({entryPoints:['src/shuttle/model.js'],bundle:true,write:false,format:'iife',globalName:'testBadminton'});
const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true,
  args:process.platform==='darwin'?['--enable-gpu','--use-angle=metal']:['--enable-gpu']});
try{
 const p=await browser.newPage({viewport:{width:1120,height:700},offline:true});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(pathToFileURL(resolve(process.env.GAME||'output/九龙湖来信.html')).href+'#qa');
 await p.waitForFunction(()=>window.qa&&!document.getElementById('boot'),null,{timeout:78000});
 await p.addScriptTag({content:model.outputFiles[0].text});
 const totals=await p.evaluate(()=>{
   const {match,press,tick,windowNow}=testBadminton;
   const f=qa.shuttle;
   f.open(true);bfGo.click();f.frame(.02,false);
   const ranges=[];
   for(const step of [1,2]){
     const byKind=[0,0,0,0,0],hits=[0,0],all=[];
     for(let seed=1;seed<50&&all.length<920;seed++){
       const g=match({mode:1,players:2,first:seed%2});
       let t=seed;
       const random=()=>((t=Math.imul(t,1664525)+1013904223>>>0)/4294967296);
       for(let frame=0;frame<13000&&!g.over;frame++){
         const i=g.receiver,p=g.seats[i],rig=f.world.people[i];
         if(g.stage==='serve'&&g.age===5)press(g,i,1+(frame+seed)%3);
         if(g.stage==='play'){
           const b=g.ball;
           if(b.age===1){
             if(random()<.54)press(g,i,4);
             b.threshold=Math.floor(random()*32)-7;
           }
           if(b.age===5&&random()<.24)press(g,i,5);
           if(windowNow(g)===b.threshold)press(g,i,Math.floor(1+random()*3));
         }
         if(frame%step===0&&(g.stage==='toss'||(g.stage==='play'&&windowNow(g)<=27)))rig.draw(g,step/60);
         tick(g);
         if(g.stage==='play'&&g.age===0&&!g.freeze&&g.ball.hit===i){
           rig.draw(g,frame%step===0?1/60:step/60);
           const d=rig.tip.distanceTo(g.shuttle);
           all.push(d);byKind[g.ball.shot]++;hits[i]++;
         }
       }
     }
     all.sort((a,b)=>a-b);
     ranges.push({hz:60/step,n:all.length,byKind,hits,p99:all[Math.floor(.99*all.length)],max:all.at(-1)});
   }
   f.finish();return ranges;
 });
 console.log(JSON.stringify(totals));
 assert.deepEqual(errors,[]);
 for(const stat of totals){
   assert.ok(stat.n>=920&&stat.hits.every(n=>n>410));
   assert.ok(stat.p99<.025&&stat.max<.084,'racket offset in metres '+JSON.stringify(stat));
 }
}finally{await browser.close()}
