import './chrome-shutdown.mjs';
import assert from 'node:assert/strict';
import {steer} from './kite-steer.mjs';
import {mark} from '../src/kite/stars.js';
import {pair} from './party-pair.mjs';
import {station} from '../src/kite/guest.js';
import {broadcastStyle} from '../src/kite/link.js';
import {createFlight,defaultKite} from '../src/kite/model.js';
import {connectRoom} from '../src/online/connection.js';

const {client,shot,errors,close}=await pair('.tmp/kite-full');
const peers=[];
try{
  const p=await client('松风'),addr=await p.evaluate(()=>({code:qa.online.room.code,url:qa.online.room.url}));
  await p.setViewportSize({width:1440,height:900});
  const positions=Array.from({length:6},(_,i)=>station(i).slice(1));
  const ground=await p.evaluate(spots=>spots.map(([x,z])=>{
    const y=qa.ground(x,z,1);
    return{y,clear:qa.clear(x,y,z)};
  }),positions);
  assert(ground.every(v=>v.clear&&v.y<.5));
  const names=['小雨','北雁','青柚','晓寒','久别重逢的桃园同学'];
  for(let i=1;i<6;i++){
    const c=await connectRoom({...addr,name:names[i-1]});
    const [x,z,angle]=positions[i],a=[x,ground[i].y,z,angle,0,i%2,0,0,0,0,0];
    const design=defaultKite(['star','swallow','ginkgo','star','swallow','lake'][i]);
    const send=broadcastStyle(design);
    c.place=(x,y,f=0)=>c.send({t:'pose',p:a,f,k:send({...createFlight(true),x,y},{})});
    c.land=()=>c.send({t:'pose',p:a});
    peers.push(c);c.place(.5,[.48,.3,.71,.55,.39,.82][i]);
  }
  await p.click('#roomButton');await p.waitForFunction(()=>document.getElementById('roomKite').textContent.includes('5 人'));
  await shot(p,'lobby');
  await p.click('#roomKite');await p.click('#kiteFree');
  await p.waitForFunction(()=>document.querySelectorAll('.kite-tag:not([hidden])').length===6);
  await p.waitForTimeout(2240);await shot(p,'fleet');
  const capture=()=>p.evaluate(()=>{
    const v=qa.foot.clone(),cam=qa.camera;
    const subjects=qa.scene.children.filter(x=>x.name==='好友 · 放风筝'||x.name==='九龙湖 · 三维风筝活动')
      .concat([...qa.online.tracks.values()].map(t=>t.root),qa.actor.root);
    return subjects.map(x=>v.copy(x.position).project(cam).toArray().map(n=>+n.toFixed(3)));
  });
  const test=async()=>{
    const points=await capture();
    console.log('extents',points.length,Math.max(...points.map(p=>Math.abs(p[0]))),Math.max(...points.map(p=>Math.abs(p[1]))));
    assert.equal(points.length,12);
    assert(points.every(([x,y,z])=>Math.abs(x)<.97&&Math.abs(y)<.995&&Math.abs(z)<1));
  };
  await test();
  for(const [i,c] of peers.entries())c.place(i%2?.08:.92,.8-.15*i);
  await p.waitForTimeout(800);await shot(p,'edges');await test();
  await p.setViewportSize({width:844,height:390});await p.waitForTimeout(1100);await shot(p,'landscape');await test();
  await p.setViewportSize({width:390,height:844});await p.waitForTimeout(1700);await shot(p,'portrait');await test();
  assert(await p.evaluate(()=>qa.camera.position.y>9),'camera clipped the red photo frame');
  await p.setViewportSize({width:1440,height:900});await p.waitForTimeout(1350);
  if(process.argv.includes('--stars')){
    await p.evaluate(()=>{qa.state.hour=20.45});
    for(const c of peers)c.place(.5,.48,1);
    await p.keyboard.press('g');
    for(let i=0;i<5;i++){
      await p.waitForFunction(i=>qa.online.room.starMap?.slots.length===6&&kite3dHud.dataset.step===String(i),i);
      const next=await p.evaluate(()=>qa.online.room.starMap);
      const align=()=>{
        for(const c of peers){
          const t=mark(i,next.slots.indexOf(c.slot),6);c.place(t.x,t.y,1);
        }
      };
      align();
      const me=steer(p);
      await p.waitForTimeout(740);align();await me;
      await p.waitForFunction(()=>kite3dHud.dataset.lit==='63');
      await p.waitForTimeout(440);await shot(p,'light-'+i);
      await test();
    }
    await p.setViewportSize({width:390,height:844});await p.waitForTimeout(1700);
    await test();await shot(p,'light-touch');
    await p.setViewportSize({width:1440,height:900});
    await p.keyboard.press('g');for(const c of peers)c.place(.5,.48);
    await p.waitForFunction(()=>qa.online.room.starMap.slots.length===0);
    await p.waitForTimeout(740);
    console.log('PASS six flying together, five stages, 63 lights mask');
  }
  async function count(n){
    await p.waitForFunction(n=>qa.scene.children.filter(x=>x.name==='好友 · 放风筝').length===n,n);
    await p.waitForTimeout(260);
    return await p.evaluate(()=>({...qa.renderer.info.memory}));
  }
  const high=await count(5),low=[];
  for(let j=0;j<4;j++){
    for(const c of peers)c.land();
    low.push(await count(0));
    for(const c of peers)c.place(.5,.36);
    const again=await count(5);
    assert(again.textures<=high.textures+2&&again.geometries<=high.geometries+5);
  }
  console.log('high',high,'low',low[0],low.at(-1));
  assert(low.at(-1).textures<=low[0].textures&&low.at(-1).geometries<=low[0].geometries);
  await p.click('#kite3dExit');await p.waitForTimeout(410);
  assert(!await p.locator('.kite-tag').count());assert.deepEqual(errors,[]);
  console.log('PASS six occupied reels, 3 viewports, repeated release, no extra GPU maps or meshes');
}finally{
  for(const c of peers)c.close();
  await close();
}
