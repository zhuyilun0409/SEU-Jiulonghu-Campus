import './chrome-shutdown.mjs';
import {chromium} from 'playwright-core';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true,args:process.platform==='darwin'?['--enable-gpu','--use-angle=metal']:['--enable-gpu']});
const src=pathToFileURL(resolve(process.env.GAME||'output/九龙湖来信.html')).href;
async function measure(on,interact){
 const p=await browser.newPage({viewport:{width:1280,height:760},offline:true,reducedMotion:'reduce'});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(sound=>{
   localStorage.setItem('jiulonghu-letters-v1.settings.v1',JSON.stringify({sound}));
   const Device=window.AudioContext;
   window.audioProbes=[];
   window.AudioContext=class extends Device{
     constructor(...args){
       const t=performance.now();super(...args);
       this.aProbe={cost:performance.now()-t,at:performance.now()};audioProbes.push(this.aProbe);
     }
     createGain(...a){const gain=super.createGain(...a);this.aProbe.main??=gain;return gain}
   };
 },on);
 await p.goto(src+(interact?'#title-qa':'#qa'),{waitUntil:'domcontentloaded',timeout:78000});
 if(interact){await p.click('#create');await p.fill('#studentName','小宁');await p.click('#begin')}
 await p.waitForFunction(()=>window.qa&&!document.getElementById('boot'),null,{timeout:79000});
 await p.waitForTimeout(370);
 const status=()=>p.evaluate(()=>audioProbes.map(({cost,main})=>[Math.round(cost),+main.gain.value.toFixed(2)]));
 const before=await status();
 if(interact&&on){assert.equal(before.length,1);assert.equal(before[0][1],0)}
 else assert.deepEqual(before,[]);
 assert.equal(await p.evaluate(()=>qa.state.sound),on);
 await p.keyboard.down('w');await p.waitForTimeout(350);await p.keyboard.up('w');
 const after=await status();assert.equal(after.length,+on);
 // The master starts at .4, then follows the walking mix toward .48.
 if(on)assert(after[0][1]>=.4&&after[0][1]<=.48);
 assert.deepEqual(errors,[]);console.log({on,interact,before,after});await p.close();
}
try{await measure(true,true);await measure(false,true);await measure(true,false)}
finally{await browser.close()}
