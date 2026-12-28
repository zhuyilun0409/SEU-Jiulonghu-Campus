import './chrome-shutdown.mjs';
import {runSpeed} from '../src/on-foot.js';
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {copyFileSync,mkdirSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
const candidate=resolve(process.env.GAME||'output/九龙湖来信.html');
const previous=process.env.V20_GAME;
// For a real in-place upgrade, both binaries must open at the same file URL.
// Only ever replace the copy in a fresh directory with a disposable browser profile.
const temp=previous&&mkdtempSync(resolve(tmpdir(),'jiulonghu-upgrade-'));
const entry=temp?resolve(temp,'九龙湖来信.html'):candidate;
const url=pathToFileURL(entry).href+'#title-qa';
let onV20=Boolean(previous);
const out=process.env.SHOTS||'.tmp/title-review';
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
async function arrive(selector,gender){
  if(onV20){await click(selector);return ready()}
  await p.evaluate(()=>{
    // The title and its slotted runner disappear together on the first world frame.
    const track=document.getElementById('campusRun'),bar=document.getElementById('meter');
    const rows=[];
    const record=()=>{
      if(track.hidden)return;
      const n=Number(bar.getAttribute('aria-valuenow'));
      const hair=track.querySelector('.longHair');
      rows.push({n,text:track.querySelector('#percent').textContent,gender:track.dataset.gender,
        visible:bar.getBoundingClientRect().width>0,long:getComputedStyle(hair).display!=='none',
        paused:getComputedStyle(track.querySelector('.runner')).animationPlayState==='paused'});
    };
    const seen=new MutationObserver(record);
    seen.observe(bar,{attributes:true,attributeFilter:['aria-valuenow']});
    window.takeArrivals=()=>{seen.disconnect();return rows};
  });
  await click(selector);
  const result=await ready();
  const rows=await p.evaluate(()=>window.takeArrivals());
  assert.ok(rows.length>2,'expected multiple loading phases');
  assert.equal(rows.at(-1).n,100);
  assert.ok(rows.every(({n,text,gender:g},i)=>n>=0&&n<=100&&g===gender&&text===n+'%'&&(!i||rows[i-1].n<=n)),JSON.stringify(rows));
  const shown=rows.filter(r=>r.visible);
  assert.ok(shown.length&&shown.every(r=>r.long===(gender==='female')&&r.paused),'runner appearance / reduced motion');
  return result;
}
async function goHome(){
 await click('#pause');
 await click('#returnTitle');
 await wait('#resume');
}
const readTime=async()=>p.evaluate(()=>JSON.parse(window.campusSave()).savedAt);
try{
  if(onV20)copyFileSync(previous,entry);
  await p.goto(url);
  await wait('#create');
  await shot('home');
  assert.equal(await p.locator('#resume').isVisible(),false);
  await click('#load');assert.equal(await p.locator('.slot').count(),0);
  await click('#another');await click('[data-avatar=female]');
  assert.equal(await p.inputValue('#studentName'),'南枝');
  for(const invalid of ['  ','<bad>','1234567890123']){
    await p.fill('#studentName',invalid);await click('#begin');
    assert.equal(await p.locator('#nameHint').isVisible(),true);
  }
  await p.fill('#studentName','林知夏');
  await click('#schoolButton');
  assert.equal(await p.locator('[data-school]').count(),40);
  await shot('schools');
  await p.fill('#query','不存在的学院');assert.equal(await p.locator('[data-school]').count(),0);
  await p.fill('#query','计科');await press('Enter');
  assert.equal(await p.textContent('#schoolName'),'计算机科学与工程学院');
  await p.mouse.move(0,0);await shot('create');
  const [first,mate,other,stage]=await arrive('#begin','female');
  assert.deepEqual([first.name,first.gender,first.schoolId,mate,other,stage],['林知夏','female','cse','林知夏','松风',0]);
  const firstTime=await readTime();
  await press('n');await click('#hDock [data-do=profile]');
  assert.match(await p.textContent('.h-id'),/林知夏.*计算机科学与工程学院/);
  await shot('profile');
  await press('n');await press('j');await wait('#journal[open]');
  assert.match(await p.textContent('#journal .top'),/计算机科学与工程学院.*林知夏/);
  await choose('前往迎新引导处');
  await p.waitForFunction(()=>qa.hall.action(qa.foot)==='welcome');
  await press('e');
  await p.getByRole('button',{name:/我是 .* 班的林知夏/}).click();
  await choose('请带我过去');
  await p.waitForFunction(()=>qa.hall.action(qa.foot)==='enter'&&!qa.hall.busy);
  await press('e');await p.waitForFunction(()=>qa.state.academy&&!qa.hall.busy);
  await p.evaluate(ticks=>{
    qa.state.yaw=-Math.PI/2;qa.keys.add('KeyW');for(let i=0;i<ticks;i++)qa.tick();
    qa.keys.clear();for(let i=0;i<15;i++)qa.tick();
  },Math.round(3.51*60/runSpeed));
  await p.waitForFunction(()=>qa.hall.action(qa.foot)==='mentor');
  await press('e');await click('#checkin');
  assert.match(await p.innerText('#message'),/林知夏[\s\S]*计算机科学与工程学院/);
  await shot('registration');
  await choose('确认报到，领取钥匙');await choose('收好钥匙');
  assert.equal(await p.evaluate(()=>qa.state.term.stage),2);
  await click('#shoot');
  const album=await p.evaluate(id=>Object.keys(localStorage).find(k=>k.includes(id)&&k.endsWith('-handset-photos-v1')),first.id);
  assert.ok(album);
  const readPhoto=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key))[0],album);
  const initialShot=await readPhoto();
  assert.ok(initialShot.url.startsWith('data:image/jpeg;base64,'));
  await press('c');assert.equal(await p.evaluate(()=>qa.social.name()),'松风');
  await press('c');assert.equal(await p.evaluate(()=>qa.social.name()),'林知夏');
  await goHome();await shot('return');
  await click('#create');
  await p.fill('#studentName','沈砚');
  const [second,secondName,secondPeer,secondStage]=await arrive('#begin','male');
  assert.notEqual(second.id,first.id);
  assert.deepEqual([secondName,secondPeer,second.schoolId,secondStage],['沈砚','南枝','wjx',0]);
  await press('n');await click('#hDock [data-do=profile]');await click('#hScreen [data-do=album]');
  assert.equal(await p.locator('.h-photos img').count(),0);await press('n');
  await press('c');await goHome();
  if(onV20){
    await p.goto('about:blank');
    copyFileSync(candidate,entry);
    onV20=false;
    await p.goto(url);await wait('#resume');
    console.log('Reopened the same file URL in the candidate after saving two v2.0 profiles');
  }
  await click('#load');
  await shot('saves');
  assert.equal(await p.locator('.slot').count(),2);
  assert.equal(await p.locator('.slot').first().getAttribute('data-slot'),second.id);
  const [restored,name,,progress]=await arrive('[data-slot="'+first.id+'"]','female');
  assert.deepEqual([restored,name,progress],[first,'林知夏',2]);
  assert.ok(await p.evaluate(()=>qa.state.academy));
  assert.ok(await readTime()>=firstTime);
  await press('n');await click('#hDock [data-do=profile]');await click('#hScreen [data-do=album]');
  assert.equal(await p.locator('.h-photos img').count(),1);
  assert.equal(await p.locator('.h-photos small').textContent(),initialShot.caption);
  assert.ok((await readPhoto()).url===initialShot.url,'photo changed after loading the other slot');
  await press('n');await goHome();await click('#load');
  const [student,active,peer]=await arrive('[data-slot="'+second.id+'"]','female');
  assert.deepEqual([student,active,peer],[second,'南枝','沈砚']);
  await press('c');await goHome();
  assert.equal((await arrive('#resume','male'))[1],'沈砚');
  assert.deepEqual(errors,[]);
  console.log('PASS title / create / school / registration / pause and return / 2 slots / album / role swap / continue / progress and active runner / offline');
}catch(e){
 console.error(await p.evaluate(()=>({boot:document.querySelector('#boot')?.innerText,menu:document.querySelector('#titleScreen')?.shadowRoot?.querySelector('#desk')?.innerText?.slice(-440),
 scene:window.qa?.state.term.stage,dialog:document.querySelector('dialog[open]')?.innerText?.slice(0,210),action:window.qa?.hall.action(qa.foot)})).catch(()=>null));
 await shot('error').catch(()=>{});throw e;
}finally{
  await browser.close();
  if(temp)rmSync(temp,{recursive:true,force:true});
}
