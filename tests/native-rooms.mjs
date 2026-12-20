// Use the macOS app's built-in private host and join from a real HTML client.
import './chrome-shutdown.mjs';
import {spawn} from 'node:child_process';
import {randomInt} from 'node:crypto';
import {publicOrigin,validCode,normalizeCode} from '../src/online/protocol.js';
import {once} from 'node:events';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
const app=resolve(process.env.APP||'output/九龙湖来信.app');
const file=pathToFileURL(resolve(process.env.GAME||'output/九龙湖来信.html')).href;
const live=process.argv.includes('--public'),locked=process.argv.includes('--locked');
const pin=locked?'0'+randomInt(100,1000):'';
const child=spawn(resolve(app,'Contents/MacOS/Campus'),['--test-peer',...(live?['--test-public']:[])],
  {stdio:['ignore','pipe','inherit'],env:{...process.env,CAMPUS_TEST_PIN:pin}});
const exit=once(child,'exit');
const timeout=ms=>new Promise((_,reject)=>setTimeout(()=>reject(Error('Room timed out')),ms).unref());
let browser,p;
try{
 const invite=await Promise.race([once(child.stdout,'data').then(([v])=>v.toString().trim()),exit.then(()=>{throw Error('Room exited')}),timeout(47000)]);
 assert(validCode(normalizeCode(new URL(invite).hash.slice(1))));
 if(live)assert(invite.startsWith(publicOrigin+'/#'));
 else assert(/^ws:\/\/127\.0\.0\.1:\d+\/#[A-Z2-9]{5}-[A-Z2-9]{5}$/.test(invite));
 console.log('Mac room ready');
 browser=await chromium.launch({channel:'chrome',chromiumSandbox:true,args:['--enable-gpu','--use-angle=metal']});
 p=await browser.newPage({viewport:{width:1264,height:792}});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.goto(file+'#title-qa');await p.click('#online');await p.click('#joinRoom');
 await p.fill('#nickname','东风');await p.click('[data-look=female]');await p.fill('#invitation',invite);
 if(locked)await p.fill('#roomPassword',pin);
 await p.click('#roomGo');
 await p.waitForFunction(()=>[...window.qa?.online?.tracks?.values()||[]][0]?.root.visible,null,{timeout:46000});
 assert.equal(await p.evaluate(()=>qa.online.room.locked),locked);
 if(!live){
   assert(await p.evaluate(()=>qa.online.room.party));
   await p.keyboard.press('o');await p.click('[data-mode="cup"]');await p.click('#cupGo');
   await p.waitForFunction(()=>qa.party.table?.index===0&&qa.party.table.mode==='cup');
   assert(await p.isDisabled('#cupGo'));
   await p.click('#cupBack');await p.waitForFunction(()=>!qa.party.table&&!qa.party.active);
   assert(await p.evaluate(()=>qa.online.room.duel));
   await p.click('#quickDuel');await p.click('[data-power="flare"]');await p.click('#cupGo');
   await p.waitForFunction(()=>qa.party.table?.index===0&&qa.party.table.mode==='duel'&&qa.party.table.powers[0]==='flare');
   await p.click('#cupBack');await p.waitForFunction(()=>!qa.party.table&&!qa.party.active);
   console.log('PASS macOS local party and duel invitations and cancellation');
 }
 await p.keyboard.press('Enter');
 await p.fill('#roomInput','北门集合');await p.press('#roomInput','Enter');
 await p.waitForFunction(()=>document.getElementById('roomHistory').textContent.includes('已到北门'));
 if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/cross.jpg',quality:96});
 await p.fill('#roomInput','客户端已收到');await p.press('#roomInput','Enter');
 const [status]=await Promise.race([exit,timeout(16000)]);assert.equal(status,0);
 await p.waitForFunction(publicHost=>qa.online.room.connected===publicHost&&qa.online.tracks.size===0,live);
 assert.equal(await p.evaluate(()=>window.campusSave()),null);
 if(!live){assert(await p.isVisible('#roomBack'));await p.click('#roomBack');await p.waitForSelector('#online')}
 assert.equal(await p.evaluate(()=>localStorage.length),0);
 assert.deepEqual(errors,[]);
 console.log('PASS macOS',live?'public relay':'embedded relay',locked?'password':'open',', HTML guest, both avatars, chat round trip, departure and no saves');
}finally{
 if(child.exitCode===null)child.kill();
 await p?.close().catch(()=>{});
 await browser?.close();
}
