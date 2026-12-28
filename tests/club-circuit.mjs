import {stampIds} from '../src/activity-stamps.js';
// Run a full sequence without reloading; resources held over by an activity
// also affect everything the student plays after it. Only a fresh profile.
import './chrome-shutdown.mjs';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {mkdirSync,writeFileSync} from 'node:fs';
import {testSite,server} from '../web/tests/server.mjs';

const phone=process.argv.includes('--mobile');
const folder='.tmp/circuit-'+(phone?'phone':'desktop');
mkdirSync(folder,{recursive:true});
const attempts=Number(process.env.CIRCUITS??4);
assert(Number.isInteger(attempts)&&attempts>0&&attempts<=20);
const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true,
  args:process.platform==='darwin'?['--enable-gpu','--use-angle=metal']:['--enable-gpu']});
const p=await browser.newPage({viewport:phone?{width:844,height:390}:{width:1440,height:900},isMobile:phone,hasTouch:phone,
  offline:!phone,deviceScaleFactor:phone?2:1,reducedMotion:'reduce',serviceWorkers:'block'});
const errors=[],memory=[],resumed=new Map();
// Count explicit GL allocations and releases on the isolated test page.
// Keep no references to the game buffers, maps or canvases.
await p.addInitScript(()=>{
  const counts=window.circuitGL={};
  for(const api of [window.WebGL2RenderingContext,window.WebGLRenderingContext]){
    if(!api)continue;
    const proto=api.prototype;
    for(const kind of ['Buffer','Texture','Program','Framebuffer','Renderbuffer']){
      counts[kind]=0;
      const create=proto['create'+kind],release=proto['delete'+kind];
      const live=new WeakSet();
      proto['create'+kind]=function(){
        const resource=create.apply(this,arguments);
        if(resource){counts[kind]++;live.add(resource)}
        return resource;
      };
      proto['delete'+kind]=function(resource){
        const result=release.apply(this,arguments);
        if(resource&&live.delete(resource))counts[kind]--;
        return result;
      };
    }
  }
});
p.on('pageerror',e=>errors.push(e.message));
p.setDefaultTimeout(7200);
let leg='boot';
const tap=q=>phone?p.tap(q):p.click(q);
const go=v=>tap('#handset [data-do="'+v+'"]:visible');
async function enter(id){
  leg=id;
  if(phone)await tap('#handsetToggle');else await p.keyboard.press('n');
  await go('leisure:all');
  await p.waitForSelector('#hScreen .h-play-hero');
  assert.equal(await p.locator('.h-play-start').count(),stampIds.length);
  await go(id);
}
async function campus(){
  await p.waitForFunction(()=>!document.querySelector('dialog[open]')&&
    !qa.lawn.active&&!qa.party.active&&!qa.kite3d?.active&&!qa.duel.active&&!qa.dorm.view);
  await p.waitForTimeout(205);
  const row=await p.evaluate(()=>{
    const {renderer:r,scene,actor}=qa,gl=r.getContext();
    const crowd=scene.getObjectByName('早八 · 同路的同学');
    // The extra mesh in this group contains contact shadows, not students.
    const layers=crowd?.children.filter(child=>child.geometry?.getAttribute('seuRow')).map(child=>child.geometry.id)||[];
    const shadow=crowd?.children.find(child=>child.name==='同学 · 接触阴影')?.geometry?.id;
    let nodes=0;
    scene.traverse(()=>nodes++);
    return {geo:r.info.memory.geometries,tex:r.info.memory.textures,programs:r.info.programs.length,objects:scene.children.length,
      layers,shadow,nodes,counts:{...window.circuitGL},
      actor:actor.root.visible,dialogs:document.querySelectorAll('dialog').length,canvas:document.querySelectorAll('canvas').length,
      gl:gl.getError(),lost:gl.isContextLost(),buildup:!!(scene.getObjectByName('中央大草坪 · 飞盘接力')||scene.getObjectByName('九龙湖 · 三维风筝活动'))};
  });
  console.log(memory.length,leg,[row.geo,row.tex,row.programs,row.objects,row.dialogs,row.canvas].join('/'));
  memory.push({leg,...row});
  assert.equal(row.gl,0);assert(!row.lost&&!row.buildup&&row.actor);
  assert.deepEqual(errors,[]);
}
try{
  const target=phone?await testSite():pathToFileURL(resolve(process.env.GAME||'output/九龙湖来信.html')).href;
  await p.goto(target+'#qa',{timeout:80000});
  if(phone)await p.tap('#startGame');
  await p.waitForFunction(()=>window.qa&&!document.getElementById('boot'),null,{timeout:90000});
  await p.evaluate(()=>{qa.state.cycle=false;qa.state.hour=15.5});
  for(let i=0;i<attempts;i++){
    await enter('disc');await tap('[data-relay="practice"]');await tap('#lfStart');
    await p.waitForFunction(()=>qa.lawn.active);
    await p.waitForTimeout(280);await tap('#lfPause');await tap('#lfHome');await campus();
    await enter('kite');await tap('[data-pattern="ginkgo"]');await tap('#kiteFree');
    await p.waitForFunction(()=>qa.kite3d?.game?.time>.28);await tap('#kite3dView');await tap('#kite3dPause');
    await tap('#kite3dReturn');await campus();
    for(const id of ['tableTile','tablePoker']){
      await enter(id);await p.waitForFunction(()=>!!qa.dorm.view);
      const hand=await p.evaluate(()=>{
        const v=qa.dorm.view,series=qa.state.dormStats.held[v.kind];
        return {num:series.num,seed:series.seed,tiles:v.players[0].hand};
      });
      if(resumed.has(id))assert.deepEqual(hand,resumed.get(id),'Resumed deal changed');
      resumed.set(id,hand);
      await tap('#dormTable [data-dt="rules"]:visible');await tap('#dormTable [data-dt="dismiss"]:visible');
      for(const action of ['exit','back','exit'])await tap('#dormTable [data-dt="'+action+'"]:visible');
      await campus();
    }
    await enter('party:basket');await tap('#party [data-basket-venue="gym"]');await tap('#party [data-basket-type="three"]');
    await tap('#cupGo');await p.waitForFunction(()=>!!qa.party.game?.contest);
    await p.waitForTimeout(500);await tap('#cupPause');await tap('#cupBack');await campus();
    await enter('party:rush');await tap('#cupGo');
    await p.waitForFunction(()=>qa.party.game?.kind==='rush');await p.waitForTimeout(400);
    await tap('#cupPause');await tap('#cupBack');await campus();
    await enter('party:duel');
    if(await p.isVisible('#cupGo'))await tap('#cupGo');
    await tap('#duelStart');await p.waitForFunction(()=>qa.duel.game?.stage==='live');
    await tap('#duelPause');await tap('#duelPaused [data-duel-close]');
    if(await p.isVisible('#cupBack'))await tap('#cupBack');
    await campus();
  }
  // The first appearance of a classmate style on a random route can upload
  // one of ten existing meshes. Distinguish that from allocating new actors.
  const base=memory.slice(7,14);
  for(const [i,row] of memory.slice(14).entries()){
    const prior=base[i%7];
    assert.equal(row.leg,prior.leg);
    assert.equal(row.layers.length,10);
    assert.deepEqual(row.layers,prior.layers);
    assert(Number.isInteger(row.shadow));assert.equal(row.shadow,prior.shadow);
    for(const [k,limit] of Object.entries({geo:10,tex:2,programs:2,objects:0,nodes:0,dialogs:0,canvas:0})){
      assert(row[k]<=prior[k]+limit,row.leg+' increasing '+k+' '+prior[k]+' -> '+row[k]);
    }
    const newStyles=Math.max(0,row.geo-prior.geo);
    for(const [k,limit] of Object.entries({Buffer:newStyles*7,Texture:2,Program:2,Framebuffer:0,Renderbuffer:0})){
      assert(row.counts[k]<=prior.counts[k]+limit,row.leg+' increasing GL '+k+' '+prior.counts[k]+' -> '+row.counts[k]);
    }
  }
  const final=memory.at(-1);
  assert(final.counts.Buffer>0&&final.counts.Texture>0);
  console.log('GL objects after each cycle',memory.filter(r=>r.leg==='party:duel').map(r=>Object.values(r.counts).join('/')));
  console.log('PASS',attempts,'cycles',memory.length,'returns to campus, exact table resumes, bounded GL objects and DOM counts');
}catch(e){
  console.error(leg,await p.evaluate(()=>[...document.querySelectorAll('dialog[open]')].map(el=>el.id+'/'+el.dataset.view)));
  await p.screenshot({path:folder+'/failure.jpg',quality:86});throw e;
}finally{
  writeFileSync(folder+'/report.json',JSON.stringify({errors,memory},null,2));
  await browser.close();if(server.listening)server.close();
}
