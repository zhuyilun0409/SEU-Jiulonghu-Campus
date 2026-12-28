import './chrome-shutdown.mjs';
import {chromium} from 'playwright-core';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';

const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true,args:process.platform==='darwin'?['--enable-gpu','--use-angle=metal']:['--enable-gpu']});
try{
 const p=await browser.newPage({viewport:{width:1280,height:760},offline:true});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(pathToFileURL(resolve(process.env.GAME||'output/九龙湖来信.html')).href+'#qa',{waitUntil:'domcontentloaded',timeout:73000});
 await p.waitForFunction(()=>window.qa&&!document.getElementById('boot'),null,{timeout:81000});
 await p.evaluate(()=>{
   const {state,hd}=qa;
   state.hour=15.3;state.cycle=false;state.quality=2;
   const real=hd.update;
   // This layer is the first subscriber to every outdoor visibility update,
   // whether or not a physical texture pack is selected.
   window.layers=[];
   hd.update=function(pos,q,...rest){layers.push([pos.x,pos.z,q]);return real.call(this,pos,q,...rest)};
 });
 for(const name of ['北门','李文正图书馆','桃园田径场','南门']){
   if(name==='桃园田径场'){
     await p.evaluate(()=>qa.nook.open());await p.waitForSelector('#nkStudio[open]');
     await p.keyboard.press('Escape');await p.waitForFunction(()=>!qa.nook.active);
   }
   assert(await p.evaluate(n=>{layers.length=0;return qa.teleport(qa.places.find(p=>p[0]===n))},name));
   await p.waitForFunction(()=>layers.length>=5,null,{timeout:6300});
   const [last,dx,tri,error]=await p.evaluate(()=>{
     const [x,z]=qa.state.pos,last=layers.at(-1);
     return [last,Math.hypot(x-last[0],z-last[1]),qa.renderer.info.render.triangles,qa.renderer.getContext().getError()];
   });
   assert(dx<.03&&last[2]===2&&tri>10000&&error===0,name);console.log(name,last,tri);
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
