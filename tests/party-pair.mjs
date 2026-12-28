import './chrome-shutdown.mjs';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {chromium} from 'playwright-core';
import {phoneHost} from '../server/phone.mjs';
import {phonePack} from '../tools/phone-pack.mjs';
import {fileURLToPath} from 'node:url';
import {roomService} from '../server/room.mjs';

export async function pair(dir,{touch=false}={}){
  mkdirSync(dir,{recursive:true});
  // Release checks can point at the exact phone.pack inside the signed Mac app.
  const pack=process.env.PHONE_PACK?resolve(process.env.PHONE_PACK):resolve(dir,'phone.pack');
  if(touch&&!process.env.PHONE_PACK)phonePack(process.env.GUEST||fileURLToPath(new URL('../output/phone-room/',import.meta.url)),pack);
  const mobile=touch?phoneHost(pack):undefined;
  const service=roomService(mobile);
  const relay='ws://127.0.0.1:'+(await service.listen()).port+'/';
  const file=pathToFileURL(resolve(process.env.GAME||'output/九龙湖来信.html')).href+'#title-qa';
  const browsers=[],pages=[],errors=[];
  async function client(name,invitation){
    const args=['--enable-gpu','--disable-renderer-backgrounding','--disable-background-timer-throttling','--disable-backgrounding-occluded-windows'];
    if(process.platform==='darwin')args.push('--use-angle=metal');
    const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true,args});
    browsers.push(browser);
    const phone=touch&&!!invitation;
    const p=await browser.newPage({reducedMotion:'reduce',...phone?
      {viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true,locale:'zh-CN'}:
      {viewport:{width:1120,height:700}}});
    pages.push(p);
    p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack?.slice(0,360))});
    const url=phone?relay.slice(0,-1)+mobile.prefix:relay;
    const http=url.replace('ws:','http:');
    p.on('request',r=>{if(/^https?:/.test(r.url())&&!(phone&&r.url().startsWith(http)))errors.push('Unexpected network')});
    p.on('websocket',socket=>assert.equal(socket.url(),phone?url+'room':relay));
    p.setDefaultTimeout(16000);
    if(phone){
      await p.goto(http+new URL(invitation).hash);
      await p.waitForSelector('#phoneJoin[open]');
      await p.evaluate(()=>history.replaceState(null,'','#qa'));
      await p.fill('#guestName',name);await p.selectOption('#guestLook','female');
      await p.tap('#guestSubmit');
      await p.waitForFunction(()=>window.qa?.online?.room.connected,null,{timeout:70000});
      assert(await p.evaluate(()=>qa.online.room.party&&window.campusSave()===null));
      return p;
    }
    await p.goto(file);await p.click('#online');await p.fill('#nickname',name);
    if(invitation){
      await p.click('#joinRoom');await p.click('[data-look="female"]');await p.fill('#invitation',invitation);
    }else{
      await p.click('#customRelay');await p.fill('#roomAddress',relay);
    }
    await p.click('#roomGo');await p.waitForFunction(()=>window.qa?.online?.room.connected,null,{timeout:90000});
    assert(await p.evaluate(()=>qa.online.room.party&&window.campusSave()===null));
    return p;
  }
  const shot=async(p,name)=>{await p.mouse.move(5,5);await p.screenshot({path:dir+'/'+name+'.jpg',quality:93,scale:'css'})};
  const both=fn=>Promise.all(pages.map(fn));
  async function close(){
    try{await service.close()}finally{
      await Promise.allSettled(pages.map(p=>p.close()));
      await Promise.all(browsers.map(b=>b.close()));
    }
  }
  return {client,shot,both,pages,errors,close};
}

// A control can pass Playwright's auto-scrolling tap even when a player
// would never see it behind a sticky footer. Check every button in place.
export async function matchLayout(page,ids){
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  const bad=await page.evaluate(ids=>ids.filter(id=>{
    const b=document.querySelector(id),r=b.getBoundingClientRect();
    if(r.width<22||r.height<25||r.left<0||r.top<0||r.right>innerWidth+1||r.bottom>innerHeight+1)return true;
    return [.15,.85].some(k=>!b.contains(document.elementFromPoint(r.x+r.width/2,r.y+k*r.height)));
  }),ids);
  assert.deepEqual(bad,[]);
}
