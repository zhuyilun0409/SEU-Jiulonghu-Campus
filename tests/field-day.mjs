import './chrome-shutdown.mjs';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {resolve} from 'node:path';
import {mkdirSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {testSite,server} from '../web/tests/server.mjs';

const mobile=process.argv.includes('--mobile');
const folder='.tmp/field-day-'+(mobile?'mobile':'desktop');
mkdirSync(folder,{recursive:true});
const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true,
 args:process.platform==='darwin'?['--enable-gpu','--use-angle=metal']:['--enable-gpu']});
const viewport=mobile?{width:412,height:892}:{width:1320,height:780};
const p=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile,offline:!mobile});
p.setDefaultTimeout(11600);
const errors=[],key=k=>p.keyboard.press(k),pause=m=>p.waitForTimeout(m);
p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
const shot=async id=>{await pause(160);await p.screenshot({path:folder+'/'+id+'.jpg',quality:95,scale:'css'})};
const tap=selector=>mobile?p.tap(selector):p.click(selector);
const route=id=>tap('#handset [data-do="'+id+'"]');
const ready=async()=>{
 if(mobile)await tap('#startGame');
 await p.waitForFunction(()=>window.qa&&!document.getElementById('boot'),null,{timeout:84000});
};



const script=readFileSync(new URL('./native-field-day.mjs',import.meta.url),'utf8');
try{
 const loc=mobile?await testSite():pathToFileURL(resolve(process.env.GAME||'output/九龙湖来信.html')).href;
 await p.exposeFunction('captureField',shot);
 await p.goto(loc+'#qa',{waitUntil:'domcontentloaded',timeout:76000});
 await ready();await pause(200);
 async function play(resume){
   await p.evaluate(r=>{window.stopField=!r;window.resumeField=r},resume);
   await p.evaluate(script);
   await p.waitForFunction(()=>!!window.nativeResult,null,{timeout:69000});
   const result=await p.evaluate(()=>window.nativeResult);
   assert(!result.error,JSON.stringify(result));
   return result;
 }
 assert((await play(false)).split);
 await p.reload({waitUntil:'domcontentloaded'});await ready();await pause(200);
 const data=await play(true);
 assert.equal(data.card.scores.length,5);
 const [dl]=await Promise.all([p.waitForEvent('download'),tap('#dmPrint')]);
 await dl.saveAs(folder+'/final.jpg');
 await tap('#dmReturn');await tap('#dmClose');await tap('#gbClose');
 assert(await p.evaluate(()=>!qa.party.active&&!qa.football.active&&!qa.shuttle.active&&!qa.duel.active&&!dayMeet.open));
 assert.deepEqual(errors,[]);console.log('PASS',mobile?'phone layout':'desktop',data);
}catch(e){
 console.log('stage',await p.evaluate(()=>[window.nativeStage,qa.state.fieldDay,dayMeet.dataset.view]).catch(()=>null));
 await shot('error').catch(()=>{});throw e;
}finally{await browser.close();if(server.listening)server.close()}
