import {steer} from './kite-steer.mjs';
import assert from 'node:assert/strict';
import {pair,matchLayout} from './party-pair.mjs';
import {mkdtempSync,statSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const touch=process.argv.includes('--touch');
const {pages,both,shot,client,errors,close}=await pair('.tmp/stars-'+(touch?'touch':'pair'),{touch});
const click=(p,s)=>touch&&p===pages[1]?p.tap(s):p.click(s);
const ready=p=>p.waitForFunction(()=>qa.kite3d?.active&&qa.kite3d.game.time>.3);
const sleep=t=>new Promise(r=>setTimeout(r,t));

try{
  const a=await client('南枝'),b=await client('秋声',await a.evaluate(()=>qa.online.room.invite));
  const ctx=touch?await b.context().newCDPSession(b):null;
  for(const [i,p] of pages.entries()){
    assert(await p.evaluate(()=>qa.online.room.stars));
    await click(p,'#roomButton');await click(p,'#roomKite');
    await click(p,i?'[data-pattern=swallow]':'[data-pattern=ginkgo]');
    await click(p,'#kiteFree');await ready(p);
  }
  await both(async p=>{if(await p.isVisible('#kiteBreak'))await click(p,'#kite3dContinue')});
  await a.keyboard.press('g');
  await b.waitForFunction(()=>kiteStars.textContent==='加入连星');
  assert(!await b.evaluate(()=>qa.kite3d.goal));
  await shot(b,'join');await click(b,'#kiteStars');
  for(let i=0;i<5;i++){
    await both(p=>p.waitForFunction(i=>qa.online.room.starMap?.round===i&&!!qa.kite3d.goal&&kite3dHud.dataset.step===String(i),i,{timeout:6000}));
    if(touch&&i===2)await b.setViewportSize({width:568,height:320});
    if(touch&&i===3)await b.setViewportSize({width:844,height:390});
    await both(p=>matchLayout(p,['#kiteStars','#kite3dView','#kite3dPause','#kite3dExit','#kite3dBoost','#kite3dReel']));
    await shot(b,'target-'+i);
    await Promise.all([steer(a),steer(b,ctx)]);
    await both(p=>p.waitForFunction(()=>kite3dHud.dataset.lit==='3'));
    await sleep(430);await shot(a,'stage-'+i);
    if(i===0||i===4)await shot(b,'team-'+i);
    console.log('PASS both gathered',i+1);
  }
  await a.keyboard.press('p');
  const [dl]=await Promise.all([a.waitForEvent('download'),a.click('#kite3dPhoto')]);
  const file=join(mkdtempSync(join(tmpdir(),'星河-')),'合影.jpg');
  await dl.saveAs(file);assert(statSync(file).size>30000);
  await a.click('#kite3dContinue');
  await click(b,'#kiteStars');
  await both(p=>p.waitForFunction(()=>!qa.kite3d.goal&&qa.online.room.starMap.slots.length===1));
  await click(b,'#kiteStars');
  await both(p=>p.waitForFunction(()=>qa.kite3d.goal&&qa.online.room.starMap.round===0));
  await click(a,'#kite3dExit');
  await b.waitForFunction(()=>!qa.kite3d.goal&&qa.online.room.starMap.slots.length===1);
  await click(b,'#kite3dExit');
  for(const p of pages){
    assert(await p.evaluate(()=>!document.querySelector('.kite-tag')&&!qa.scene.getObjectByName('风筝 · 连星')&&
      qa.online.room.connected&&window.campusSave()===null&&qa.renderer.getContext().getError()===0));
  }
  assert.deepEqual(errors,[]);
  console.log('PASS all five formations, participant choice, photo, return and cleanup');
}catch(e){
  for(const [i,p] of pages.entries()){
    await shot(p,'fail-'+i).catch(()=>{});
    console.log(i,await p.evaluate(()=>({map:qa.online?.room.starMap,goal:qa.kite3d?.goal,x:qa.kite3d?.game.x,y:qa.kite3d?.game.y,
      active:qa.kite3d?.active,paused:kiteBreak.open})).catch(()=>{}));
  }
  throw e;
}finally{await close()}
