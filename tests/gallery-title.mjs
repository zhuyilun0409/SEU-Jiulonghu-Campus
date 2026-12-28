import './chrome-shutdown.mjs';
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {mkdirSync} from 'node:fs';
const url=pathToFileURL(resolve(process.env.GAME||'output/九龙湖来信.html')).href+'#title-qa';
const out=process.env.SHOTS||'.tmp/gallery-title';
mkdirSync(out,{recursive:true});
const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true,args:['--enable-gpu','--use-angle=metal']});
const p=await browser.newPage({viewport:{width:1440,height:900},offline:true,acceptDownloads:false,reducedMotion:'reduce'});
const errors=[];
p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack?.slice(0,500))});
p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url().slice(0,160))});
p.setDefaultTimeout(9500);
const click=s=>p.click(s);
const press=s=>p.keyboard.press(s);
const wait=s=>p.waitForSelector(s,{timeout:26000});
const shot=async name=>{
  await p.evaluate(()=>document.fonts.ready);
  await p.screenshot({path:out+'/'+name+'.jpg',quality:94,style:'#notice{visibility:hidden}'});
};
const choose=name=>p.getByRole('button',{name,exact:true}).click();
const ready=async()=>{
  await p.waitForFunction(()=>window.qa&&!document.querySelector('#titleScreen')||document.getElementById('boot')?.innerText.includes('失败'),null,{timeout:85000});
  const info=await p.evaluate(()=>{
    if(!window.qa)throw Error(boot.innerText);
    return [qa.state.profile,qa.social.name(),qa.social.other(),qa.state.term.stage];
  });
  console.log('World',info);return info;
};
async function goHome(){
 await click('#pause');
 await click('#returnTitle');
 await wait('#resume');
}
const newRole=async name=>{
 await click('#create');await p.fill('#studentName',name);await click('#begin');
 const [data]=await ready();assert.equal(data.name,name);
 return data.id;
};
try{
 await p.goto(url);await wait('#create');assert(!await p.isVisible('#activityShortcut'));
 const id=await newRole('常玩甲');await press('Shift+o');await click('#gbStar');await press('Escape');
 await goHome();
 assert.match(await p.textContent('#activityStudent'),/常玩甲/);
 for(const [width,height] of [[320,568],[568,320],[844,390],[390,844],[800,600],[1440,900]]){
  await p.setViewportSize({width,height});await p.waitForTimeout(160);
  const errors=await p.locator('#titleHome').evaluate(k=>[...k.querySelectorAll('button:not([hidden])')].filter(b=>{
   const r=b.getBoundingClientRect();
   return r.x<0||r.y<0||r.right>innerWidth||r.bottom>innerHeight||!b.contains(k.getRootNode().elementFromPoint(r.x+12,r.y+r.height/2));
  }).map(b=>b.id));
  assert.deepEqual(errors,[]);await shot('title-'+width);
 }
 const second=await newRole('常玩乙');assert.notEqual(id,second);await goHome();
 assert.match(await p.textContent('#activityStudent'),/常玩乙/);
 await click('#activityShortcut');await ready();await wait('#activityBook[open]');
 assert.deepEqual(await p.evaluate(()=>[qa.state.profile.name,qa.state.handset.starredGames]),['常玩乙',[]]);
 await click('#gbClose');await goHome();await click('#load');await click('[data-slot="'+id+'"]');
 await ready();await goHome();await click('#activityShortcut');await ready();await wait('#activityBook[open]');
 assert.deepEqual(await p.evaluate(()=>[qa.state.profile.name,qa.state.handset.starredGames]),['常玩甲',['lantern']]);
 await click('#gbLaunch');await wait('#lanternDoor[open]');await click('#llClose');
 assert.deepEqual(errors,[]);console.log('PASS title shortcut isolated by role, switching saves and six viewport sizes');
}catch(e){await shot('error');throw e}
finally{await p.close();await browser.close()}
