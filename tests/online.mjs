// Launch two independent local profiles against an isolated loopback relay.
import './chrome-shutdown.mjs';
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {mkdirSync,readFileSync} from 'node:fs';
import {createHash,X509Certificate} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {roomService} from '../server/room.mjs';
import {flags as F,protocol} from '../src/online/protocol.js';
import {WebSocket} from 'ws';
import {once} from 'node:events';
const tls=process.env.ROOM_KEY&&{key:readFileSync(process.env.ROOM_KEY),cert:readFileSync(process.env.ROOM_CERT)};
const args=['--enable-gpu','--disable-renderer-backgrounding','--disable-background-timer-throttling'];
if(process.platform==='darwin')args.push('--use-angle=metal');
if(tls){
 const pk=new X509Certificate(tls.cert).publicKey.export({type:'spki',format:'der'});
 args.push('--ignore-certificate-errors-spki-list='+createHash('sha256').update(pk).digest('base64'));
}
const service=roomService({tls}),{port}=await service.listen();
const server=(tls?'wss':'ws')+'://127.0.0.1:'+port+'/';
const file=pathToFileURL(resolve(process.env.GAME||'output/九龙湖来信.html')).href+'#title-qa';
const out=process.env.SHOTS||'.tmp/rooms';
mkdirSync(out,{recursive:true});
const errors=[],browsers=[],clients=[];
async function create(tag){
 const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true,args});
 browsers.push(browser);
 const p=await browser.newPage({viewport:tag==='a'?{width:1430,height:880}:{width:960,height:640},reducedMotion:'reduce'});
 clients.push(p);
 p.on('console',m=>{if(m.type()==='error')console.log(tag,m.text().slice(0,400))});
 p.on('pageerror',e=>{errors.push(e.message);console.log(tag,e.stack?.slice(0,340))});
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('External request')});
 p.on('websocket',s=>assert(s.url().startsWith(server)));
 p.setDefaultTimeout(12000);
 await p.addInitScript(()=>{localStorage.setItem('jiulonghu-letters-v1','{"pos":[12,55],"term":{"stage":3}}')});
 await p.goto(file);await p.waitForSelector('#online');
 return p;
}
const snap=async(p,name)=>{await p.mouse.move(8,5);await p.screenshot({path:out+'/'+name+'.jpg',quality:95})};
const wait=(p,fn,args)=>p.waitForFunction(fn,args,{timeout:30000});
async function begin(p,name,invite){
 await p.click('#online');await p.fill('#nickname',name);
 if(invite){
   await p.click('#joinRoom');await p.click('[data-outfit=club]');await p.click('[data-look="female"]');
   await p.fill('#invitation',invite);
 }else{await p.click('#customRelay');await p.fill('#roomAddress',server)}
 await snap(p,invite?'join':'host');
 await p.click('#roomGo');
 await p.waitForFunction(()=>!!window.qa||document.querySelector('#boot')?.innerText.includes('失败')||
   document.querySelector('#titleScreen')?.shadowRoot?.getElementById('roomProblem')?.innerText?.length>0,null,{timeout:85000});
 const status=await p.evaluate(()=>window.qa?'ready':document.querySelector('#boot')?.innerText+' / '+
   document.querySelector('#titleScreen')?.shadowRoot?.getElementById('roomProblem')?.innerText);
 assert.equal(status,'ready');
 assert(await p.evaluate(()=>!!qa.online&&qa.foot.z<-625&&!qa.social&&!qa.hall.year&&window.campusSave()===null));
 for(const s of ['#quest','#handsetToggle','#save','#termMenu','#handsetMenu','#swapPlayer'])assert(!await p.isVisible(s),s);
 return p.evaluate(()=>qa.online.room.invite);
}
// The two full game clients are joined by four protocol clients. Exercise
// each pooled avatar on both renderers without launching six GPU processes.
async function fullRoom(a,b){
 const {x,y,z,yaw,code}=await a.evaluate(()=>({
   x:qa.foot.x,y:qa.foot.y,z:qa.foot.z,
   yaw:qa.state.yaw,code:qa.online.room.code
 }));
 const extra=[],c=Math.cos(yaw),s=Math.sin(yaw);
 try{
   for(const [name,side,front,flag,outfit] of [
     ['松风',-4.15,3.9,F.bike,'team'],['月白',-1.1,2.35,F.female,'grad'],
     ['知行',-2.55,3.4,F.skate,'formal'],['南枝',2.45,3.15,F.female|F.bike,'campus']
   ]){
     const ws=new WebSocket(server,tls?{ca:tls.cert}:{});
     extra.push(ws);
     await once(ws,'open');
     const welcome=once(ws,'message');
     ws.send(JSON.stringify({t:'join',name,v:protocol,code,outfit}));
     const m=JSON.parse((await welcome)[0].toString());
     assert.equal(m.t,'welcome');
     const p=[x+side*c-front*s,y,z-side*s-front*c,yaw,0,flag,0,0,0,0,0];
     ws.send(JSON.stringify({t:'pose',p}));
   }
   for(const pg of [a,b])await wait(pg,()=>qa.online.tracks.size===5&&[...qa.online.tracks.values()].every(s=>s.root.visible));
   const ids=await a.evaluate(()=>[...qa.online.room.players.values()].map(p=>p.outfit).sort());
   assert.deepEqual(ids,['campus','club','formal','grad','team']);
   assert(await b.evaluate(()=>qa.state.wardrobe.female.outfit==='varsity'&&qa.state.wardrobe.female.hat==='phones'));
   assert(!await b.isVisible('#studioMenu'));
   await b.keyboard.press('u');assert(!await b.isVisible('#dressingRoom'));
   await a.waitForTimeout(650);await snap(a,'six');
   await a.keyboard.press('Enter');
   await a.waitForSelector('#roomRoster div:nth-child(6)');
   await snap(a,'roster');
   await a.locator('#roomRoster > div').last().getByText('静音',{exact:true}).click();
   extra.at(-1).send(JSON.stringify({t:'say',text:'出发吧'}));
   await wait(b,()=>document.getElementById('roomHistory').textContent.includes('出发吧'));
   extra.at(-1).send(JSON.stringify({t:'wave'}));
   await wait(b,()=>document.getElementById('roomHistory').textContent.includes('挥了挥手'));
   await a.keyboard.press('Escape');await a.waitForTimeout(240);
   assert(!await a.evaluate(()=>document.getElementById('roomHistory').textContent.includes('出发吧')));
   assert.equal(await a.evaluate(()=>qa.renderer.getContext().getError()),0);
 }finally{for(const ws of extra)ws.close()}
 for(const pg of [a,b])await wait(pg,()=>qa.online.tracks.size===1&&document.querySelectorAll('.roomTag:not([hidden])').length<=1);
 console.log('PASS full room, 5 other avatars on each renderer, mute, leave and cleanup');
}
try{
 const a=await create('a');
 await snap(a,'menu');
 const invite=await begin(a,'江南');assert(invite.startsWith(server));
 console.log('Host ready',tls?'WSS':'WS');
 const b=await create('b');
 assert.equal(await begin(b,'鹿鸣',invite),invite);
 for(const p of [a,b])await wait(p,()=>[...qa.online.tracks.values()][0]?.root.visible);
 console.log('Both online');
 await snap(a,'pair');
 await fullRoom(a,b);
 await b.keyboard.press('Enter');await b.fill('#roomInput','图书馆见！ / 1N <花开>');
 await b.press('#roomInput','Enter');
 await wait(a,()=>document.getElementById('roomHistory').textContent.includes('图书馆见！'));
 assert(await b.evaluate(()=>!qa.keys.size&&!qa.state.bike&&qa.foot.z<-625));
 await a.keyboard.press('Enter');await a.click('#wave');
 await wait(b,()=>document.querySelectorAll('#roomHistory > div').length>0&&[...document.querySelectorAll('#roomHistory > div')].some(el=>el.innerText.includes('江南')&&el.innerText.includes('挥了挥手')));
 await a.fill('#roomInput','好，我在北门等你。');await a.press('#roomInput','Enter');
 await snap(a,'chat');
 for(const p of [a,b])await p.keyboard.press('Escape');
 await b.keyboard.press('b');await wait(a,n=>[...qa.online.room.players.values()][0]?.p[5]&n,F.bike);
 await b.keyboard.press('b');await b.keyboard.press('k');
 await wait(a,n=>[...qa.online.room.players.values()][0]?.p[5]&n,F.skate);
 await b.keyboard.down('w');await b.waitForTimeout(850);await b.keyboard.up('w');
 await wait(a,()=>[...qa.online.room.players.values()][0]?.p[4]>0||[...qa.online.room.players.values()][0]?.p[2]>-644);
 await b.keyboard.press('k');await b.keyboard.press('g');
 await wait(a,n=>[...qa.online.room.players.values()][0]?.p[5]&n,F.flight);
 console.log('Chat, gesture, cycling, skating, motion and flight');
 await b.keyboard.press('3');
 await wait(a,()=>Math.abs([...qa.online.room.players.values()][0].p[0]-6)<5);
 await a.keyboard.press('Enter');await a.click('#roomRoster button:first-of-type');
 await wait(a,()=>Math.hypot(qa.foot.x-6,qa.foot.z-113)<6);
 await a.waitForTimeout(750);await snap(a,'meet');
 for(const k of ['j','n','l','c'])await a.keyboard.press(k);
 assert(await a.evaluate(()=>!document.querySelector('dialog[open]')&&qa.state.gender==='male'));
 await a.keyboard.press('x');await a.waitForSelector('#blinkWindow[open]');
 assert(!await a.getByText('室内',{exact:true}).isVisible());await a.keyboard.press('Escape');
 await a.keyboard.press('m');await a.waitForSelector('#atlas[open]');await a.keyboard.press('Escape');
 await a.keyboard.press('Escape');await a.waitForSelector('#panel[open]');
 await a.selectOption('#textures','1');await a.keyboard.press('Escape');
 await wait(a,()=>qa.hd.active&&qa.hd.ready);
 await snap(a,'hd-online');
 assert(await b.evaluate(()=>!qa.hd.enabled));
 await b.keyboard.press('Escape');await b.click('#returnTitle');await b.waitForSelector('#online');
 await wait(a,()=>qa.online.tracks.size===0&&!qa.online.room.players.size);
 await a.keyboard.press('Escape');await a.click('#returnTitle');await a.waitForSelector('#online');
 for(const p of [a,b]){
   const store=await p.evaluate(()=>Object.keys(localStorage).filter(k=>!k.endsWith('.settings.v1')).map(k=>[k,localStorage.getItem(k)]));
   assert.deepEqual(store,[['jiulonghu-letters-v1','{"pos":[12,55],"term":{"stage":3}}']]);
 }
 assert.equal(service.count,0);
 assert.deepEqual(errors,[]);
 console.log('PASS two clients, isolated settings, outdoor map, meet, HD, disconnect, unchanged solo progress');
}catch(e){
 for(const [i,p] of clients.entries())try{
   console.log(i,await p.evaluate(()=>[document.querySelector('#boot')?.innerText,document.querySelector('dialog[open]')?.id,
     document.getElementById('roomCount')?.innerText,window.qa?.foot.toArray(),window.qa?.online?.tracks.size]));
   await snap(p,'failed'+i);
 }catch{}
 throw e;
}finally{
 // Release the temporary port before waiting for either WebGL browser
 // process to shut down. Close the pages before their browser processes.
 try{await service.close()}finally{
   await Promise.allSettled(clients.map(p=>p.close()));
   await Promise.all(browsers.map(b=>b.close()));
 }
 console.log('PASS loopback relay and both test browsers closed');
}
