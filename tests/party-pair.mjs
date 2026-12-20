import './chrome-shutdown.mjs';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {chromium} from 'playwright-core';
import {roomService} from '../server/room.mjs';

export async function pair(dir){
  const service=roomService();
  const relay='ws://127.0.0.1:'+(await service.listen()).port+'/';
  const file=pathToFileURL(resolve(process.env.GAME||'output/九龙湖来信.html')).href+'#title-qa';
  mkdirSync(dir,{recursive:true});
  const browsers=[],pages=[],errors=[];
  async function client(name,invitation){
    const args=['--enable-gpu','--disable-renderer-backgrounding','--disable-background-timer-throttling','--disable-backgrounding-occluded-windows'];
    if(process.platform==='darwin')args.push('--use-angle=metal');
    const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true,args});
    browsers.push(browser);
    const p=await browser.newPage({viewport:{width:1120,height:700},reducedMotion:'reduce'});
    pages.push(p);
    p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack?.slice(0,360))});
    p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('Unexpected network')});
    p.on('websocket',socket=>assert.equal(socket.url(),relay));
    p.setDefaultTimeout(16000);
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
  const shot=async(p,name)=>{await p.mouse.move(5,5);await p.screenshot({path:dir+'/'+name+'.jpg',quality:93})};
  const both=fn=>Promise.all(pages.map(fn));
  async function close(){
    try{await service.close()}finally{
      await Promise.allSettled(pages.map(p=>p.close()));
      await Promise.all(browsers.map(b=>b.close()));
    }
  }
  return {client,shot,both,pages,errors,close};
}
