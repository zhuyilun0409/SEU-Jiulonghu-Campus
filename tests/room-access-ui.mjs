// Runs both clients in fresh browser profiles. The ephemeral test password
// never goes in a URL, screenshot filename, log, or browser profile on disk.
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {randomInt} from 'node:crypto';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {roomService} from '../server/room.mjs';
import {sameSite,staticFiles} from '../server/static.mjs';
import {validCode,normalizeCode,publicOrigin} from '../src/online/protocol.js';
import {courtCenter} from '../src/stone-court-plan.js';

const mode=process.argv[2]||'web';
const local=mode==='local',cross=mode==='cross';
const out=process.env.SHOTS||'.tmp/access';
const key='Qm'+randomInt(10,100);
const state=[],pages=[];
mkdirSync(out,{recursive:true});
let relay,url=process.env.CAMPUS_SITE,localAddress;
if(local){
  relay=roomService();
  localAddress='ws://127.0.0.1:'+(await relay.listen()).port+'/';
}else if(!url){
  assert(!cross,'Cross-play needs the live URL');
  relay=roomService({serve:staticFiles('output/site-rooms/public'),acceptUpgrade:sameSite});
  url='http://127.0.0.1:'+(await relay.listen()).port+'/';
}
const desktop=pathToFileURL(resolve(process.env.GAME||'output/九龙湖来信.html')).href;
const args=['--enable-gpu','--disable-renderer-backgrounding','--disable-background-timer-throttling'];
if(process.platform==='darwin')args.push('--use-angle=metal');
const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true,args});
const shot=async(p,id)=>p.screenshot({path:out+'/'+mode+'-'+id+'.jpg',quality:91,scale:'css',timeout:15000});
const control=p=>p.locator('#roomPassword');
async function client(disk,width,height,invite){
  const p=await browser.newPage({viewport:{width,height},reducedMotion:'reduce',acceptDownloads:false});
  p.setDefaultTimeout(42000);
  pages.push(p);
  p.on('pageerror',e=>state.push('Page error '+e.name));
  p.on('websocket',ws=>{
    const allowed=local?localAddress:(disk?publicOrigin.replace(/^https:/,'wss:')+'/rooms/app':new URL('/rooms',url).href.replace(/^http/,'ws'));
    if(ws.url()!==allowed)state.push('Unexpected endpoint');
    for(const event of ['framesent','framereceived'])ws.on(event,f=>{
      if(String(f.payload).includes(JSON.stringify(key)))state.push('Plain password on the wire');
    });
  });
  const target=disk?desktop+'#title-qa':(invite||url+'#title-qa');
  await p.goto(target,{timeout:80000,waitUntil:'domcontentloaded'});
  if(!invite||disk){
    await p.click('#online');
    if(invite){await p.click('#joinRoom');await p.fill('#invitation',invite)}
  }else{
    await p.waitForSelector('#nickname');
    assert.equal(new URL(p.url()).hash,'');
    await p.evaluate(()=>history.replaceState(null,'','#title-qa'));
  }
  await p.waitForFunction(()=>document.getElementById('titleScreen')?.shadowRoot?.getElementById('scenery')?.complete);
  if(!disk)assert(!await p.isVisible('#roomNetwork'));
  if(disk&&!local)assert.equal(await p.getAttribute('#officialRelay','aria-pressed'),'true');
  return p;
}
async function ready(p){
  await p.waitForFunction(()=>!!window.qa?.online&&!document.getElementById('titleScreen')||
    document.getElementById('boot')?.innerText.includes('失败')||
    document.getElementById('titleScreen')?.shadowRoot?.getElementById('roomProblem')?.innerText,null,{timeout:210000});
  const ready=await p.evaluate(()=>!!window.qa?.online?.room.connected&&qa.online.room.locked&&
    document.getElementById('roomLock').hidden===false&&window.campusSave()===null);
  if(!ready)throw Error('Room did not start: '+await p.evaluate(()=>document.querySelector('#titleScreen')?.shadowRoot?.getElementById('roomProblem')?.textContent||'loading'));
  assert(await p.evaluate(()=>qa.renderer.getContext().getError()===0));
}
async function error(p,expected){
  await p.locator('#roomProblem').filter({hasText:expected}).waitFor({state:'visible'});
  assert(await p.locator('#roomGo').isEnabled());
  assert.equal(await control(p).inputValue(),'');
}
async function play(){
  const a=await client(local||cross,1340,820);
  if(local){await a.click('#customRelay');await a.fill('#roomAddress',localAddress)}
  await a.fill('#nickname','南风');
  assert.equal(await a.getAttribute('#openRoom','aria-pressed'),'true');
  assert(!await a.isVisible('#roomPassword'));
  await a.click('#protectRoom');
  assert.equal(await control(a).getAttribute('maxlength'),'4');
  for(const s of ['abc','!aA9','输入中文','Z 00']){
    await a.fill('#roomPassword',s);await a.click('#roomGo');
    assert.match(await a.textContent('#roomProblem'),/4 位数字或英文字母/);
  }
  await a.click('#showPassword');assert.equal(await control(a).getAttribute('type'),'text');
  await a.click('#openRoom');await a.click('#protectRoom');
  assert.equal(await control(a).getAttribute('type'),'password');assert.equal(await control(a).inputValue(),'');
  await a.fill('#roomPassword',key);
  await a.mouse.move(5,5);await shot(a,'create');
  await a.click('#roomGo');await ready(a);
  const invite=await a.evaluate(()=>qa.online.room.invite);
  assert(!invite.includes(key));
  assert(invite.startsWith((local?localAddress:url)+'#'));
  assert(validCode(normalizeCode(new URL(invite).hash.slice(1))));
  await a.keyboard.press('Enter');await a.waitForSelector('#roomLock');
  await a.click('#copyRoom');
  assert.equal(await a.inputValue('#inviteText'),invite);
  await a.locator('#roomTip').filter({hasText:/已复制邀请|邀请已选中/}).waitFor();
  assert.match(await a.textContent('#roomTip'),/不含密码/);
  await a.keyboard.press('Escape');
  console.log('PASS host access controls, password mask, validation, invite without password');
  const b=await client(local,1050,660,invite);
  assert(await b.isVisible('#roomPassword'));
  await b.fill('#nickname','湖光');await b.click('#roomGo');await error(b,'需要密码');
  assert.equal(await a.evaluate(()=>qa.online.room.players.size),0);
  await b.fill('#roomPassword',key.toLowerCase());await b.click('#roomGo');await error(b,'不正确');
  assert.equal(await a.evaluate(()=>qa.online.room.players.size),0);
  await shot(b,'denied');
  console.log('PASS missing and incorrect password blocked before entry');
  await b.fill('#roomPassword',key);await b.click('#roomGo');await ready(b);
  assert.equal(await b.evaluate(()=>qa.online.room.invite),invite);
  for(const p of [a,b])await p.waitForFunction(()=>[...qa.online.tracks.values()][0]?.root.visible);
  await b.keyboard.press('Enter');await b.fill('#roomInput','一起去九曲桥！');await b.press('#roomInput','Enter');
  await a.waitForFunction(()=>document.getElementById('roomHistory').textContent.includes('一起去九曲桥！'));
  await b.keyboard.press('Escape');
  await a.keyboard.press('Enter');await a.waitForSelector('#roomLock');
  await a.mouse.move(5,5);await shot(a,'friends');await a.keyboard.press('Escape');
  const z=await b.evaluate(()=>qa.foot.z);
  await b.keyboard.down('w');
  try{await a.waitForFunction(old=>Math.abs([...qa.online.room.players.values()][0]?.p[2]-old)>.55,z)}
  finally{await b.keyboard.up('w')}
  for(const p of [a,b]){
    assert(await p.evaluate(pass=>window.campusSave()===null&&![localStorage,sessionStorage].some(x=>JSON.stringify(x).includes(pass))&&
      !location.href.includes(pass)&&!document.documentElement.innerText.includes(pass),key));
  }
  console.log('PASS 2 players, 3D positions, message round trip, no plain password in network or storage');
  if(local){
    for(const p of [a,b]){
      assert(await p.evaluate(([x,z])=>!!qa.teleport(['湖畔石坪',x,z+2.5,0]),courtCenter));
      await p.waitForFunction(([x,z])=>Math.hypot(qa.foot.x-x,qa.foot.z-z)<4, courtCenter);
      await p.keyboard.press('e');await p.keyboard.press('z');
      await p.waitForSelector('#party[data-view="setup"] button[data-mode="duel"][aria-pressed="true"]');
      assert(await p.evaluate(()=>qa.online.room.connected&&qa.online.room.duel&&!qa.duel.active&&window.campusSave()===null&&
        !qa.scene.getObjectByName('湖畔石坪 · 异能对决')&&document.getElementById('academyUse').hidden&&
        document.getElementById('cupGo').textContent==='发起约战'));
      await p.keyboard.press('Escape');await p.waitForFunction(()=>!qa.party.active);
    }
    console.log('PASS online stone court stays in the room and Z opens the 1v1 lobby');
  }
  await b.close();
  await a.waitForFunction(()=>qa.online.room.players.size===0&&qa.online.tracks.size===0);
  await a.close();
  assert.deepEqual(state,[]);
  console.log('PASS guest departure',mode);
}
try{await play()}
catch(e){
  for(const [i,p] of pages.entries())if(!p.isClosed()){
    await p.evaluate(()=>{const pass=document.getElementById('titleScreen')?.shadowRoot?.getElementById('roomPassword');if(pass)pass.type='password'}).catch(()=>{});
    await shot(p,'failed-'+i).catch(()=>{});
  }
  throw e;
}finally{
  await Promise.allSettled(pages.filter(p=>!p.isClosed()).map(p=>p.close()));
  await browser.close();await relay?.close();
}
