// Loopback only. Simulate the ordinary HTTP environment on a phone by
// resolving a reserved test hostname here. No Wi-Fi listener during QA.
import {chromium} from 'playwright-core';
import {once} from 'node:events';
import {execFileSync,spawn} from 'node:child_process';
import {readFileSync,readdirSync,statSync} from 'node:fs';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';

const app=process.env.TRIAL||'output/手机扫码试玩.app';
const bin=resolve(app,'Contents/MacOS/LocalTrial');
const child=spawn(bin,['--local-test'],{stdio:['ignore','pipe','inherit']});
const exited=once(child,'exit');
const timeout=ms=>new Promise((_,reject)=>setTimeout(()=>reject(Error('trial timeout')),ms).unref());
let b;
try{
  const raw=await Promise.race([once(child.stdout,'data').then(([data])=>String(data).trim()),
    exited.then(([status])=>{throw Error('local launcher stopped '+status)}),timeout(15000)]);
  const base=new URL(raw);
  assert.equal(base.hostname,'127.0.0.1');
  assert.equal(base.search,'?mode=lite');
  assert.match(base.pathname,/^\/[0-9a-f]{32}\/$/);
  const root=resolve(app,'Contents/Resources/Site');
  const manifest=resolve(app,'Contents/Resources/site.plist');
  const names=JSON.parse(execFileSync('plutil',['-convert','json','-o','-',manifest],{encoding:'utf8'}));
  const bundled=readdirSync(root,{recursive:true}).filter(k=>statSync(resolve(root,k)).isFile());
  // exFAT volumes may contain AppleDouble metadata. It must never be served.
  const metadata=k=>k.split('/').some(name=>name.startsWith('._')||name==='.DS_Store');
  assert.deepEqual(bundled.filter(k=>!metadata(k)).sort(),names.slice().sort());
  for(const key of new Set(['._index.html','files/.DS_Store',...bundled.filter(metadata)])){
    assert.equal((await fetch(new URL(key,base))).status,404,key);
  }
  let files=0;
  for(const key of names){
    const response=await fetch(new URL(key,base));
    assert.equal(response.status,200,key);
    assert(Buffer.from(await response.arrayBuffer()).equals(readFileSync(resolve(root,key))),key);
    files++;
  }
  assert(files>30);
  for(const path of ['/','/credits.txt','/wrong-token/index.html','../../Info.plist','../','not-a-file','quick/%2e%2e/%2e%2e/Campus']){
    assert.equal((await fetch(new URL(path,base))).status,404,path);
  }
  assert.equal((await fetch(base,{method:'POST'})).status,405);
  assert.equal((await fetch(base,{method:'HEAD'})).status,200);
  b=await chromium.launch({channel:'chrome',chromiumSandbox:true,args:['--enable-gpu','--use-angle=metal','--no-proxy-server','--host-resolver-rules=MAP trial.test 127.0.0.1']});
  const p=await b.newPage({isMobile:true,hasTouch:true,viewport:{width:844,height:390},deviceScaleFactor:2,locale:'zh-CN'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message.slice(-300)));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(-350))});
  base.hostname='trial.test';base.hash='qa';
  await p.goto(base.href,{waitUntil:'domcontentloaded'});
  assert(!await p.evaluate(()=>window.isSecureContext));
  await p.tap('#startGame');
  await p.waitForFunction(()=>window.qa&&document.getElementById('welcome').hidden,null,{timeout:85000});
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const frame=await p.evaluate(()=>({gl:qa.renderer.getContext().getError(),drawn:qa.renderer.info.render.triangles,models:qa.scene.userData.details.templates}));
  if(process.env.PICTURE)await p.screenshot({path:process.env.PICTURE,quality:94,scale:'css'});
  assert(frame.drawn>2000&&frame.gl===0&&frame.models>=34);
  assert.deepEqual(errors,[]);
  console.log('PASS QR round trip, loopback-only HTTP,',files,'files, mobile welcome and scene',frame);
  await p.close();
}finally{
  child.kill('SIGTERM');
  await exited;
  if(b)await b.close();
}
