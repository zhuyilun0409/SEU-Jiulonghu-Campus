import './chrome-shutdown.mjs';
import {chromium} from 'playwright-core';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true,args:process.platform==='darwin'?['--enable-gpu','--use-angle=metal']:['--enable-gpu']});
const src=pathToFileURL(resolve(process.env.GAME||'output/九龙湖来信.html')).href;
async function measure(on,interact,masterVolume=100){
 const p=await browser.newPage({viewport:{width:1280,height:760},offline:true,reducedMotion:'reduce'});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(({sound,masterVolume})=>{
   localStorage.setItem('jiulonghu-letters-v1.settings.v1',JSON.stringify({sound,masterVolume}));
   const Device=window.AudioContext;
   window.audioProbes=[];
   window.AudioContext=class extends Device{
     constructor(...args){
       const t=performance.now();super(...args);
       this.aProbe={cost:performance.now()-t,at:performance.now()};audioProbes.push(this.aProbe);
     }
     // Follow the graph. Device volume and the first-input gate are now separate.
     createGain(...a){
       const gain=super.createGain(...a),connect=gain.connect.bind(gain);
       gain.connect=(to,...ports)=>{
         const result=connect(to,...ports);
         if(to===this.destination)this.aProbe.output=gain;
         else if(to===this.aProbe.output)this.aProbe.main=gain;
         return result;
       };
       return gain;
     }
   };
 },{sound:on,masterVolume});
 await p.goto(src+(interact?'#title-qa':'#qa'),{waitUntil:'domcontentloaded',timeout:78000});
 if(interact){await p.click('#create');await p.fill('#studentName','小宁');await p.click('#begin')}
 await p.waitForFunction(()=>window.qa&&!document.getElementById('boot'),null,{timeout:79000});
 await p.waitForTimeout(370);
 const status=()=>p.evaluate(()=>audioProbes.map(({cost,main,output})=>({
   ms:Math.round(cost),gate:+main.gain.value.toFixed(2),volume:+output.gain.value.toFixed(2)
 })));
 const before=await status();
 if(interact&&on){
   assert.equal(before.length,1);
   assert.equal(before[0].gate,0);
   assert.equal(before[0].volume,masterVolume/100);
 }
 else assert.deepEqual(before,[]);
 assert.equal(await p.evaluate(()=>qa.state.sound),on);
 await p.keyboard.down('w');await p.waitForTimeout(350);await p.keyboard.up('w');
 const after=await status();assert.equal(after.length,+on);
 // The master starts at .4, then follows the walking mix toward .48.
 if(on){
   assert(after[0].gate>=.4&&after[0].gate<=.48);
   assert.equal(after[0].volume,masterVolume/100);
 }
 assert.deepEqual(errors,[]);console.log({on,interact,before,after});await p.close();
}
try{await measure(true,true);await measure(false,true);await measure(true,false);await measure(true,true,50)}
finally{await browser.close()}
