// Two real browser processes, a temporary loopback relay and clean profiles.
// Exercise an entire cup, including the blind window and shared finish order.
import './chrome-shutdown.mjs';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {chromium} from 'playwright-core';
import {roomService} from '../server/room.mjs';

const dir='.tmp/party-pair',service=roomService();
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
const underway=(kind,phase,timeout=20000)=>both(p=>p.waitForFunction(([k,s])=>qa.party.game?.kind===k&&qa.party.game.phase===s,[kind,phase],{timeout}));
async function start(a,b,mode){
  await a.keyboard.press('o');await a.click('[data-mode="'+mode+'"]');await a.click('#cupGo');
  await b.waitForSelector('#partyInvite');
  assert.equal(await b.evaluate(()=>qa.party.active),false);
  await b.click('#partyInvite');await b.click('#cupGo');
  await both(p=>p.waitForFunction(()=>qa.party.table?.names.length===2));
  assert(await b.isDisabled('#cupGo'));
  if(mode==='cup'){
    assert.equal(await b.locator('[data-choose]').count(),0);
    await a.click('[data-choose="1"]');await both(p=>p.waitForFunction(()=>qa.party.table.seeker===1));
    await a.click('[data-choose="0"]');await both(p=>p.waitForFunction(()=>qa.party.table.seeker===0));
  }
  await shot(a,'lobby');
  await a.click('#cupGo');
}
try{
  const a=await client('青梅'),b=await client('竹影',await a.evaluate(()=>qa.online.room.invite));
  const before=await both(p=>p.evaluate(()=>qa.foot.toArray()));
  await start(a,b,'cup');
  await underway('hide','cover');
  assert(await a.evaluate(()=>qa.party.index===0&&qa.party.game.players[1].x===undefined&&qa.party.game.players[1].form===undefined));
  assert(await b.evaluate(()=>qa.party.index===1&&qa.party.game.players[1].x===-6));
  await b.keyboard.press('e');await b.waitForFunction(()=>qa.party.game.players[1].form===2);
  await b.keyboard.press('f');await b.waitForFunction(()=>qa.party.game.players[1].locked);
  await b.keyboard.down('d');await b.waitForTimeout(320);await b.keyboard.up('d');
  assert.equal(await b.evaluate(()=>qa.party.game.players[1].x),-6);
  await shot(a,'blind');await shot(b,'disguise');
  console.log('PASS blind preparation and lock');
  await underway('hide','live');
  await a.keyboard.down('a');
  try{await a.waitForFunction(()=>qa.party.game.players[0].x< -3.15)}finally{await a.keyboard.up('a')}
  await a.mouse.move(650,260);await a.mouse.down();await a.mouse.move(488,260,{steps:4});await a.mouse.up();
  await a.waitForTimeout(350);await shot(a,'caught');await a.keyboard.press('e');
  await underway('hide','break',3800);
  await both(p=>p.waitForSelector('#cupStandings>div'));
  assert.equal(await a.evaluate(()=>qa.party.game.players[0].points),100);
  console.log('PASS server catch and intermission');
  await underway('race','ready');
  await both(p=>p.keyboard.down('w'));await a.keyboard.down('Shift');
  await underway('race','live');
  await both(p=>p.waitForFunction(()=>qa.party.game.players.every(v=>v.speed>10)));
  await shot(b,'race');
  await a.waitForFunction(()=>qa.party.game.players[0].d>89);
  await a.keyboard.up('Shift');
  await underway('race','end',78000);
  await both(p=>p.keyboard.up('w'));
  const final=await both(p=>p.evaluate(()=>qa.party.game.players.map(v=>[v.finish,v.gate,v.points,v.results])));
  assert.deepEqual(final[0],final[1]);assert(final[0].every(([t,n,,r])=>t>24&&n===6&&r.length===2));
  await shot(a,'result');
  console.log('PASS cup finishes',final[0]);
  await both(p=>p.click('#cupBack'));
  for(const [i,p] of pages.entries()){
    const pos=await p.evaluate(()=>qa.foot.toArray());
    assert(Math.hypot(pos[0]-before[i][0],pos[2]-before[i][2])<.05);
    assert(await p.evaluate(()=>!qa.party.active&&qa.online.room.connected&&window.campusSave()===null));
  }
  await start(a,b,'hide');await underway('hide','cover');
  await b.keyboard.press('Escape');await b.click('#cupBack');
  await a.waitForFunction(()=>qa.party.game?.cancelled&&qa.party.table===null);
  await a.click('#cupBack');
  await b.keyboard.press('Enter');await b.fill('#roomInput','还能聊天');await b.press('#roomInput','Enter');
  await a.waitForFunction(()=>document.getElementById('roomHistory').textContent.includes('还能聊天'));
  assert.deepEqual(errors,[]);
  console.log('PASS withdrawal, room still online, no save changes');
}catch(e){
  console.error(e);
  for(const [i,p] of pages.entries()){
    console.log(await p.evaluate(()=>[qa.party.table,qa.party.game?.phase,qa.party.game?.players,document.getElementById('cupProblem').innerText]).catch(()=>null));
    await shot(p,'fail-'+i).catch(()=>{});
  }
  throw e;
}finally{
  try{await service.close()}finally{
    await Promise.allSettled(pages.map(p=>p.close()));
    await Promise.all(browsers.map(b=>b.close()));
  }
}
