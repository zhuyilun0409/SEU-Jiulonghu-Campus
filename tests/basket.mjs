import './chrome-shutdown.mjs';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {basketCourt as court} from '../src/party/basket.js';

const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true,
  args:process.platform==='darwin'?['--enable-gpu','--use-angle=metal']:['--enable-gpu']});
const p=await browser.newPage({viewport:{width:1366,height:768},serviceWorkers:'block'});
const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(20000);
const waitLive=()=>p.waitForFunction(()=>qa.party.game?.kind==='basket'&&qa.party.game.phase==='live');
async function verifyHalfCourt(){
  await p.keyboard.press('v');
  await p.waitForFunction(()=>qa.party.look.overview&&qa.camera.fov<35.15);
  const issues=await p.evaluate(c=>{
    const bad=[];
    const group=qa.scene.getObjectByName('篮球场 · 1 对 1');
    const names=['街篮 · 篮架','街篮 · 篮板','街篮 · 篮圈','街篮 · 篮网','街篮 · 半场地面'];
    const found=names.map(()=>[]);
    group.traverseVisible(o=>{const i=names.indexOf(o.name);if(i>=0)found[i].push(o)});
    if(found.some(items=>items.length!==1))return [found.map(items=>items.length)];
    const [,board,rim,net,floor]=found.map(items=>items[0]);
    const local=m=>m.getWorldPosition(group.position.clone()).sub(group.position);
    const near=(key,a,b)=>{if(Math.abs(a-b)>1e-4)bad.push([key,a,b])};
    near('board',local(board).z+board.geometry.parameters.depth/2,c.boardZ);
    near('rim',local(rim).z,c.hoopZ);near('net',local(net).z,c.hoopZ);
    near('height',local(rim).y+rim.geometry.parameters.tube-local(floor).y,c.rimHeight);
    near('inner diameter',2*(rim.geometry.parameters.radius-rim.geometry.parameters.tube),.45);
    const {width,height}=floor.geometry.parameters;
    const canvas=floor.material.map.image,ctx=canvas.getContext('2d');
    function line(x,z){
      const [r,g,b]=ctx.getImageData(Math.floor((.5+x/width)*canvas.width),Math.floor((.5+z/height)*canvas.height),1,1).data;
      if(Math.min(r,g,b)<213)bad.push(['missing paint',x,z,r,g,b]);
    }
    for(const sign of [-1,1]){
      for(const z of [c.baseline,c.midcourt]){
        const v=group.position.clone();v.x+=sign*c.width/2;v.z+=z;v.project(qa.camera);
        if(Math.max(Math.abs(v.x),Math.abs(v.y))>=.99)bad.push(['cropped corner',v.x,v.y]);
      }
      line(sign*6.575,-6.3);line(sign*6.575,-4.025);
      line(sign*2.425,-3.7);line(sign*1.275,-5.6);
      line(sign*7.525,3);line(sign*5,-7.025);
    }
    for(let n=0;n<=60;n++){
      const a=.215+(Math.PI-.43)*n/60;
      line((c.three-.025)*Math.cos(a),c.hoopZ+(c.three-.025)*Math.sin(a));
    }
    line(0,c.freeZ-.025);line(0,c.freeZ+1.75);line(0,c.hoopZ+1.275);
    line(0,c.midcourt);line(0,c.midcourt-1.775);
    return bad;
  },court);
  assert.deepEqual(issues,[]);
  await p.click('#cupCourtView');
  await p.waitForFunction(()=>!qa.party.look.overview&&qa.camera.fov>42.7);
  await p.waitForFunction(()=>Math.abs(qa.camera.rotation.x)<.34);
  const eye=await p.evaluate(()=>{
    const floor=qa.scene.getObjectByName('篮球场 · 1 对 1').position;
    return {y:qa.camera.position.y-floor.y,pitch:-qa.camera.rotation.x};
  });
  assert(eye.y>3.4&&eye.y<6.45&&eye.pitch>.28&&eye.pitch<.34,'low follow camera after overview');
}
try{
  await p.goto(pathToFileURL(resolve(process.env.GAME||'output/九龙湖来信.html')).href+'#title-qa',{timeout:80000});
  await p.click('#create');await p.fill('#studentName','南枝');await p.click('#begin');
  await p.waitForFunction(()=>window.qa&&!document.getElementById('boot'),null,{timeout:85000});
  await p.keyboard.press('o');await p.click('[data-mode="basket"]');
  assert.match(await p.innerText('#cupCategory'),/单人赛/);
  await p.click('[data-basket-venue="gym"]');
  await p.click('#cupGo');
  await p.waitForFunction(()=>qa.party.game?.kind==='basket');
  assert.equal(await p.evaluate(()=>qa.party.game.court),'gym');
  await p.evaluate(()=>qa.party.game.left=.01);await waitLive();
  await verifyHalfCourt();
  await p.keyboard.press('e');
  await p.waitForFunction(()=>qa.party.game.players[0].shots===1);
  assert.equal(await p.evaluate(()=>qa.party.game.players.length),1);
  await p.waitForFunction(()=>qa.party.game.signal.includes('空位'));
  await p.evaluate(()=>qa.party.game.left=.01);
  await p.waitForSelector('#shotReport:not([hidden])');
  assert.equal(await p.locator('#shotReport canvas').count(),1);
  assert.match(await p.innerText('#shotReport'),/三分命中/);
  await p.screenshot({path:'.tmp/basket-report.jpg',quality:92});
  await p.click('#cupBack');
  await p.waitForFunction(()=>!qa.party.active);
  await p.keyboard.press('o');await p.click('[data-mode="basket"]');
  await p.click('[data-basket-venue="outdoor"]');
  for(const type of ['shooter','drive','bot']){
    await p.click('[data-basket-type="'+type+'"]');
    assert.match(await p.innerText('#cupCategory'),/型人机/);
  }
  await p.click('#cupGo');
  await p.waitForFunction(()=>qa.party.game?.kind==='basket'&&qa.party.game.players.length===2);
  assert.equal(await p.evaluate(()=>qa.party.game.court),'outdoor');
  await p.evaluate(()=>qa.party.game.left=.01);await waitLive();
  await verifyHalfCourt();
  await p.keyboard.press('e');
  await p.waitForFunction(()=>qa.party.game.players[0].shots===1);
  assert.equal(await p.evaluate(()=>qa.party.game.players[1].bot),true);
  assert.deepEqual(errors,[]);
  console.log('PASS both half courts, single aligned hoop, floor markings, overview, follow, practice and bot');
}catch(error){
  console.error(error);await p.screenshot({path:'.tmp/basket-local-fail.jpg',quality:92}).catch(()=>{});throw error;
}finally{await p.close();await browser.close()}
