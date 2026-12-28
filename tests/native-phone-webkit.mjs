import {spawn,execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
import {once} from 'node:events';
import {randomInt} from 'node:crypto';
import {mkdirSync,mkdtempSync} from 'node:fs';
import assert from 'node:assert/strict';
mkdirSync('.tmp',{recursive:true});
const exe=resolve(mkdtempSync('.tmp/guest-webkit-'),'PhoneWebKit');
execFileSync('clang',['-fobjc-arc','-mmacosx-version-min=14','-O2','-framework','Cocoa','-framework','WebKit','tests/phone-webkit.m','-o',exe]);
const app=resolve(process.env.APP||'output/九龙湖来信.app','Contents/MacOS/Campus');
const PIN='aB'+randomInt(10,100);
const mac=spawn(app,['--test-peer','--test-phone'],{stdio:['ignore','pipe','inherit'],env:{...process.env,CAMPUS_TEST_PIN:PIN}});
const host=once(mac,'exit'),timeout=ms=>new Promise((_,reject)=>setTimeout(()=>reject(Error('Native QR timeout')),ms).unref());
let web;
try{
  const INVITE=await Promise.race([once(mac.stdout,'data').then(([b])=>b.toString().trim()),host.then(()=>{throw Error('Host stopped')}),timeout(35000)]);
  assert.match(INVITE,/^http:\/\/127\.0\.0\.1:\d+\/[a-f0-9]{32}\/#/);
  web=spawn(exe,[],{env:{...process.env,PIN,INVITE},stdio:'inherit'});
  const [client]=await once(web,'exit');assert.equal(client,0);
  const [status]=await Promise.race([host,timeout(6000)]);assert.equal(status,0);
}finally{
  if(mac.exitCode===null)mac.kill();
  if(web&&web.exitCode===null)web.kill();
}
