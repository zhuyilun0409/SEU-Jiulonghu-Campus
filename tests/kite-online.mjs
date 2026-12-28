import './chrome-shutdown.mjs';
import assert from 'node:assert/strict';
import {pair} from './party-pair.mjs';
import {mkdtempSync,statSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const {client,both,shot,pages,errors,close}=await pair('.tmp/kite-online');
const idle=p=>p.waitForFunction(()=>!qa.kite3d?.active);
const ready=p=>p.waitForFunction(()=>qa.kite3d?.active&&qa.kite3d.game.time>.3);
const pauseIf=p=>p.evaluate(()=>document.querySelector('#kiteBreak').open&&document.getElementById('kite3dContinue').click());
const labels=p=>p.waitForFunction(()=>document.querySelectorAll('.kite-tag:not([hidden])').length===2);
const visible=p=>p.waitForFunction(()=>[...qa.online.tracks.values()].some(t=>t.kite));
const guests=p=>p.evaluate(()=>[...qa.online.room.players.values()].map(o=>o.k));
const screenshots=mkdtempSync(join(tmpdir(),'kite-lan-'));
try{
  const a=await client('南枝'),b=await client('秋声',await a.evaluate(()=>qa.online.room.invite));
  assert.deepEqual(await both(p=>p.evaluate(()=>qa.online.room.kites)),[true,true]);
  await a.click('#pause');await a.click('#kiteMenu');
  await a.click('[data-pattern="ginkgo"]');
  await a.fill('#kiteName','属于我的名字');
  const box=await a.locator('#kiteEditor').boundingBox();
  await a.mouse.move(box.x+box.width*.43,box.y+box.height*.45);
  await a.mouse.down();await a.mouse.move(box.x+box.width*.56,box.y+box.height*.44,{steps:8});await a.mouse.up();
  await shot(a,'workshop');await a.click('#kiteFree');await ready(a);
  await b.waitForFunction(()=>document.getElementById('roomKite').textContent.includes('1 人'));
  const [k]=await guests(b);assert.equal(k.length,11);assert.equal(k[0],2);
  assert(!JSON.stringify(k).includes('属于'));
  await b.click('#roomButton');await shot(b,'join');
  await b.click('#roomKite');
  await b.click('[data-pattern="swallow"]');await b.click('#kiteFree');await ready(b);
  await both(pauseIf);await both(visible);
  await both(labels);
  const [pa,pb]=await both(p=>p.evaluate(()=>qa.foot.toArray()));
  assert(Math.hypot(pa[0]-pb[0],pa[2]-pb[2])>6);
  await a.keyboard.down('a');await b.keyboard.down('d');await b.keyboard.down('w');
  await b.waitForFunction(()=>[...qa.online.room.players.values()][0].k?.[5]<395);
  await a.waitForFunction(()=>[...qa.online.room.players.values()][0].k?.[5]>600);
  await a.keyboard.up('a');await b.keyboard.up('d');await b.keyboard.up('w');
  await b.waitForTimeout(550);await shot(a,'together');await shot(b,'friends');
  await a.keyboard.press('v');await a.waitForFunction(()=>!document.querySelector('.kite-tag:not([hidden])'));
  await a.waitForTimeout(720);await shot(a,'follow');
  await a.keyboard.press('v');await labels(a);await a.waitForTimeout(900);
  await a.keyboard.press('p');await shot(a,'pause');
  const [download]=await Promise.all([a.waitForEvent('download'),a.click('#kite3dPhoto')]);
  const name=join(screenshots,'group.jpg');await download.saveAs(name);
  assert(statSync(name).size>14000);
  await a.click('#kite3dReturn');await idle(a);
  await b.waitForFunction(()=>![...qa.online.tracks.values()][0].kite&&!qa.scene.getObjectByName('好友 · 放风筝'));
  await visible(a);await shot(a,'observer');
  await a.waitForSelector('#kiteUse');await a.keyboard.press('e');
  await a.click('#kiteLaunch3D');await ready(a);
  await both(visible);await shot(a,'rings');
  assert.equal((await guests(b))[0][10]&4,0);
  await b.evaluate(()=>qa.online.room.close());
  await a.waitForFunction(()=>!qa.online.tracks.size&&!qa.scene.getObjectByName('好友 · 放风筝'));
  await a.keyboard.press('e');await idle(a);
  assert(await a.evaluate(()=>!document.querySelector('.kite-tag')&&!qa.scene.getObjectByName('九龙湖 · 三维风筝活动')&&window.campusSave()===null));
  assert.deepEqual(errors,[]);
  console.log('PASS two kite workshops, distinct reels, motion, observer, group photo, free + challenge, no drawings on wire, exit and leave');
}catch(e){
  for(const [i,p] of pages.entries())if(!p.isClosed()){
    console.log(i,await p.evaluate(()=>({k:qa.kite3d?.game.time,active:qa.kite3d?.active,
      room:qa.online?.room.connected,peers:qa.online?.tracks.size,open:document.querySelector('dialog[open]')?.id})).catch(()=>{}));
    await shot(p,'fail'+i).catch(()=>{});
  }
  throw e;
}finally{await close()}
