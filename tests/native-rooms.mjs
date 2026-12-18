// Use the macOS app's built-in private host and join from a real HTML client.
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
const app=resolve(process.env.APP||'output/九龙湖来信.app');
const file=pathToFileURL(resolve(process.env.GAME||'output/九龙湖来信.html')).href;
const child=spawn(resolve(app,'Contents/MacOS/Campus'),['--test-peer'],{stdio:['ignore','pipe','inherit']});
const exit=once(child,'exit');
const timeout=ms=>new Promise((_,reject)=>setTimeout(()=>reject(Error('Room timed out')),ms).unref());
let browser;
try{
 const invite=await Promise.race([once(child.stdout,'data').then(([v])=>v.toString().trim()),exit.then(()=>{throw Error('Room exited')}),timeout(47000)]);
 assert.match(invite,/^ws:\/\/127\.0\.0\.1:\d+\/#[A-Z2-9]{5}-[A-Z2-9]{5}$/);
 console.log('Mac room ready');
 browser=await chromium.launch({channel:'chrome',chromiumSandbox:true,args:['--enable-gpu','--use-angle=metal']});
 const p=await browser.newPage({viewport:{width:1264,height:792}});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.goto(file+'#title-qa');await p.click('#online');await p.click('#joinRoom');
 await p.fill('#nickname','东风');await p.click('[data-look=female]');await p.fill('#invitation',invite);await p.click('#roomGo');
 await p.waitForFunction(()=>[...window.qa?.online?.tracks?.values()||[]][0]?.root.visible,null,{timeout:46000});
 await p.keyboard.press('Enter');
 await p.fill('#roomInput','北门集合');await p.press('#roomInput','Enter');
 await p.waitForFunction(()=>document.getElementById('roomHistory').textContent.includes('已到北门'));
 if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/cross.jpg',quality:96});
 await p.fill('#roomInput','客户端已收到');await p.press('#roomInput','Enter');
 const [status]=await Promise.race([exit,timeout(16000)]);assert.equal(status,0);
 await p.waitForFunction(()=>!qa.online.room.connected&&qa.online.tracks.size===0);
 assert.equal(await p.evaluate(()=>window.campusSave()),null);
 assert(await p.isVisible('#roomBack'));await p.click('#roomBack');await p.waitForSelector('#online');
 assert.equal(await p.evaluate(()=>localStorage.length),0);
 assert.deepEqual(errors,[]);
 console.log('PASS macOS embedded relay, HTML guest, both avatars, chat round trip, shutdown and no saves');
}finally{
 if(child.exitCode===null)child.kill();
 await browser?.close();
}
