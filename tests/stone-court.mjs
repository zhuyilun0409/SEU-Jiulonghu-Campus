// Approach from the road, cross the crest and try a seat in each wing.
// Use a real game instance and its collision world for both directions.
import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
import {server,testSite} from '../web/tests/server.mjs';
import {courtCenter,fanPoint,stonePin,stoneSeats,stoneY,rise,rows} from '../src/stone-court-plan.js';

const web=process.argv.includes('--web'),out=process.env.SHOTS;
const b=await chromium.launch({channel:'chrome',chromiumSandbox:true,args:['--enable-gpu','--use-angle=metal']});
const w=web?844:+(process.env.W||1408),h=web?390:Math.round(w*9/16);
const p=await b.newPage({viewport:{width:w,height:h},isMobile:web,hasTouch:web,offline:!web});
const errors=[];
p.on('pageerror',e=>errors.push(e.message.slice(0,230)));
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(-330))});
const wait=async(n=14)=>p.evaluate(async n=>{while(n-->0)await new Promise(r=>requestAnimationFrame(r))},n);
async function shot(name){
  if(!out)return;
  mkdirSync(out,{recursive:true});await wait(6);
  await p.screenshot({path:out+'/'+name+'.jpg',quality:94});
}
try{
  const url=web?(await testSite())+'?mode=lite':pathToFileURL(resolve(process.env.GAME||'output/九龙湖来信.html')).href;
  if(process.env.HD==='1')await p.addInitScript(()=>localStorage.setItem('jiulonghu-letters-v1.settings.v1','{"textures":1}'));
  await p.goto(url+'#qa',{waitUntil:'domcontentloaded'});
  if(web)await p.tap('#startGame');
  await p.waitForFunction(w=>window.qa&&(!w||document.getElementById('welcome').hidden),web,{timeout:93000});
  const stations=stoneSeats();
  await p.keyboard.press('ControlLeft');
  const a=await p.evaluate(({pin,c,road,top,stations,floor,unit})=>{
    const {tick,teleport,ground,foot,keys,state,scene,overWater}=qa;
    const rad=()=>Math.hypot(foot.x-c[0],foot.z-c[1]);
    const fail=[];
    if(!scene.getObjectByName('湖畔石坪 · 扇形看台'))fail.push('mesh');
    Object.assign(state,{weather:0,hour:16.39,cycle:false});
    if(!teleport(pin)||Math.abs(foot.y-top)>.09)fail.push(['pin',foot.toArray()]);
    for(const {x,z,y,yaw,row,side,slot} of stations){
      const check=(d,h)=>{
        const a=x+d*Math.sin(yaw),b=z+d*Math.cos(yaw),actual=ground(a,b,4.5);
        if(actual==null||Math.abs(actual-h)>.04||overWater(a,b))fail.push(['height',row,side,slot,d,h,actual]);
      };
      check(0,y+unit);check(.76,y);
    }
    const walk=(start,button,limit,gt)=>{
      if(!teleport(start))fail.push(['start',button]);
      for(let i=0;i<8;i++)tick();
      const initial=foot.toArray(),steps=[];
      let max=-10;
      keys.add(button);
      for(let i=0;i<1800;i++){
        tick();max=Math.max(max,foot.y);
        const r=rad();
        if(i%95===0)steps.push([+r.toFixed(2),+foot.y.toFixed(2)]);
        if(gt?r>limit:r<limit)break;
      }
      keys.clear();
      if((gt?rad()<limit:rad()>limit)||max<top-.035||max>top+.18||qa.swim.active||Math.abs(foot.y-floor)>.2)
        fail.push([button,initial,steps,foot.toArray()]);
      return {peak:max,finish:rad()};
    };
    const inward=walk(road,'KeyW',.84,false);
    const outward=walk(['中心',...c,pin[3]],'KeyS',38,true);
    teleport(pin);
    return {fail,inward,outward};
  },{pin:stonePin,c:courtCenter,road:['通道',...fanPoint(40.16),stonePin[3]],top:stoneY+rise*rows,stations,floor:stoneY,unit:rise});
  console.log(JSON.stringify(a));
  assert.deepEqual(a.fail,[]);
  await wait(45);
  await shot('landing');
  for(const side of [-1,1]){
    const s=stations.find(k=>k.side===side&&k.row===(side<0?4:2)&&k.slot===3);
    const pin=['看台',s.x+.78*Math.sin(s.yaw),s.z+.78*Math.cos(s.yaw),s.facing];
    assert(await p.evaluate(pin=>qa.teleport(pin),pin));
    await wait(26);
    await shot('before'+side);
    await p.waitForSelector('#rest:not([hidden])',{timeout:4000});
    assert.equal(await p.locator('#restLabel').textContent(),'坐下看湖');
    const use=()=>web?p.tap('#rest'):p.keyboard.press('e');
    await use();await wait(67);
    assert.equal(await p.locator('#rest').getAttribute('aria-pressed'),'true');
    const info=await p.evaluate(()=>({pos:qa.actor.root.position.toArray(),yaw:qa.state.yaw,gl:qa.renderer.getContext().getError()}));
    console.log(side,info);
    await shot('seated'+side);
    assert.equal(info.gl,0);
    assert(Math.hypot(info.pos[0]-s.x,info.pos[1]-s.y,info.pos[2]-s.z)<.042);
    assert(Math.cos(info.yaw-s.facing)>.996);
    if(out){
      await p.evaluate(()=>{qa.state.yaw+=1.46;qa.state.pitch=-.037;qa.state.zoom=4.12;});await wait(14);
      await shot('side'+side);
    }
    await use();await wait(19);
    assert.notEqual(await p.locator('#rest').getAttribute('aria-pressed'),'true');
  }
  assert.deepEqual(errors,[]);
  console.log('PASS courtyard, both ways, '+stations.length+' seat heights, both wings');
}finally{if(web)server.close();await p.close();await b.close()}
