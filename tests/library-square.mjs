// Run after npm run build. Use --web against the mobile build or HD=1 for local high resolution textures.
import {chromium} from 'playwright-core';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {server,testSite} from '../web/tests/server.mjs';
import {axis,benchV,benchU,landingV,signV,frameV,inlay} from '../src/library-plan.js';
import {stonePin,stoneY,rows,rise} from '../src/stone-court-plan.js';
import {courtStops} from '../src/blink-list.js';
const web=process.argv.includes('--web'),mobile=web||process.argv.includes('--mobile');
const game=process.env.GAME||'output/九龙湖来信.html';
const dir=process.env.SHOTS||'.tmp/court-check/'+(web?'web':process.env.HD==='1'?'hd':'standard');
mkdirSync(dir,{recursive:true});
const b=await chromium.launch({channel:'chrome',args:['--enable-gpu','--use-angle=metal']});
const p=await b.newPage({offline:!web,hasTouch:mobile,isMobile:mobile,viewport:mobile?{width:393,height:852}:{width:1432,height:814}});
const errors=[];
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,512))});
p.on('pageerror',e=>errors.push(e.message));
const frame=async()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
const click=sel=>mobile?p.tap(sel):p.click(sel);
const capture=async name=>{await frame();await p.screenshot({path:dir+'/'+name+'.jpg',quality:91})};
const thresholds=[];
const expect=(condition,label)=>{if(!condition)thresholds.push(label)};
const url=web?(await testSite())+'?mode=lite':pathToFileURL(resolve(game)).href;
try{
  if(process.env.HD==='1')await p.addInitScript(()=>localStorage.setItem('jiulonghu-letters-v1.settings.v1','{"textures":1}'));
  await p.goto(url+'#qa',{waitUntil:'domcontentloaded'});
  if(web){await p.waitForSelector('#startGame',{timeout:60000});await click('#startGame')}
  await p.waitForFunction(w=>window.qa&&(!w||document.getElementById('welcome').hidden),web,{timeout:90000});
  await p.evaluate(a=>{
    const {foot,keys,state:q}=qa,c=Math.cos(a),s=Math.sin(a);
    q.cycle=false;q.hour=14.1;q.weather=0;
    window.readUv=()=>[c*foot.x-s*foot.z,s*foot.x+c*foot.z,foot.y].map(n=>+n.toFixed(3));
    window.advanceTicks=(n,...buttons)=>{
      for(const key of buttons)keys.add(key);
      let low=Infinity,high=-Infinity,wetTicks=0;
      for(let i=0;i<n;i++){
        qa.tick();low=Math.min(foot.y,low);high=Math.max(foot.y,high);
        if(qa.swim.active)wetTicks++;
      }
      keys.clear();return {low:+low.toFixed(3),high:+high.toFixed(3),wetTicks,at:readUv()};
    };
    window.home=(u,v,heading=0)=>{
      if(!qa.teleport(['试走',u*c+v*s,v*c-u*s,a+heading]))throw Error('cannot land '+u+','+v);
      advanceTicks(11);return readUv();
    };
  },axis);
  for(const [j,name] of ['中央大草坪',...courtStops.map(([pin])=>pin[0])].entries()){
    await p.evaluate(()=>qa.blink.open());
    await p.waitForSelector('#blinkWindow[open]');
    await p.fill('#blinkQuery',j===0?'我爱东大':name);
    await click('.blinkItem[data-key="out-'+name+'"]');
    const {landing:point,selected:{pin}}=await p.evaluate(()=>{
      const {landing,selected}=qa.blink.read();
      return {landing,selected:{pin:selected.pin}};
    });
    expect(point?.offset<.28,name+' preview '+JSON.stringify(point));
    await click('#blinkGo');
    await p.waitForSelector('#blinkWindow[open]',{state:'hidden',timeout:12000});
    await p.waitForFunction(()=>!qa.hd||qa.hd.ready,null,{timeout:90000});
    const landed=await p.evaluate(([,x,z])=>[...readUv(),Math.hypot(qa.foot.x-x,qa.foot.z-z)],pin);
    console.log(name,landed);
    // The new lakeside stop is on the highest tier, above the flat plazas.
    const heightOK=name===stonePin[0]?Math.abs(landed[2]-(stoneY+rows*rise))<.09:landed[2]<.89;
    expect(landed[3]<.14&&heightOK,name+' position');
    await p.waitForTimeout(name==='南广场喷泉'?1420:480);
    await capture('stop-'+j);
    if(name==='南广场喷泉'){
      const spray=await p.evaluate(()=>{
        const obj=qa.scene.getObjectByName('月华 · 水弦'),drops=qa.scene.getObjectByName('月华 · 飞沫与散雾');
        return [obj?.visible&&obj?.parent.visible,obj?.geometry.instanceCount,drops?.visible,drops?.geometry.instanceCount,
          qa.scene.getObjectByName('月华 · 浅水与图书馆倒影')?.visible,
          ...obj.material.uniforms.nozzleRaster.value.toArray()];
      });
      console.log('fountain',spray);
      expect(spray[0]&&spray[1]===51&&spray[2]&&spray[3]>500&&spray[4],'jet banks and mist');
      expect(spray[5]>=.00089&&spray[6]>=0&&spray[6]<=1&&(!web||spray[6]>=.8),'raster coverage');
      if(!mobile){
        await p.keyboard.press('5');await frame();
        const [px,pz]=await p.evaluate(()=>[qa.foot.x,qa.foot.z]);
        expect(Math.hypot(px-pin[1],pz-pin[2])<.14,'fountain hotkey');
      }
      const before=await p.evaluate(()=>[qa.state.hour,...readUv().slice(0,2)]);
      await click('#pause');await click('#nightReel');
      await p.waitForFunction(()=>qa.reel.active&&document.getElementById('shotName').textContent==='月华 · 南广场喷泉',
        null,{timeout:8000});
      await p.waitForTimeout(725);
      await capture('night-opening');
      expect(await p.evaluate(()=>qa.scene.getObjectByName('月华 · 水弦').parent.visible),'night fountain');
      await click('#leaveReel');await frame();
      const after=await p.evaluate(()=>[qa.state.hour,...readUv().slice(0,2)]);
      expect(before.every((v,i)=>Math.abs(v-after[i])<.08),'reel changed clock or location');
    }
    const district=await p.innerText('#area');
    const areas={'中央大草坪':'草坪','草坪取景框':'草坪','月牙湾 · 亲水台阶':'月牙湾','月牙湾 · 林荫路':'林荫路',
      '南门圆庭':'南门圆庭','南广场喷泉':'月牙湾','湖畔石坪':'湖畔石坪','异能对决 · 湖畔石坪':'湖畔石坪','图书馆东 · 临水廊':'临水廊'};
    expect(areas[name]&&district.includes(areas[name]),name+' area '+district);
    if(name==='异能对决 · 湖畔石坪'){
      await p.waitForSelector('#academyUse',{state:'visible',timeout:5000});
      assert.match(await p.innerText('#academyLabel'),/异能对决/);
    }
  }
  await p.evaluate(()=>qa.blink.open());
  await p.fill('#blinkQuery','行政楼');
  await click('.blinkItem[data-key="out-行政办公楼"]');await click('#blinkGo');
  await p.waitForFunction(()=>!document.getElementById('blinkWindow').open&&(!qa.hd||qa.hd.ready),null,{timeout:90000});
  await p.waitForTimeout(570);await capture('office-entry');
  const entrance=await p.evaluate(()=>readUv());
  expect(Math.abs(entrance[0]+139)<.15&&Math.abs(entrance[1]-699.38)<.15&&entrance[2]<.35,'office entry');
  const positions=await p.evaluate(({benchV,a,signV,frameV,landingV})=>{
    const ver={};
    function walk(key,u,v,angle,n){
      const start=home(u,v,angle),run=advanceTicks(n,'KeyW','ShiftLeft');
      ver[key]={start,...run};advanceTicks(18);
    }
    const covered=[];
    for(const [u,v] of [[-139,668.39],[-134.54,674.9],[-128.33,617.67],[195.29,63.22],[198.33,53.38]]){
      const x=u*Math.cos(a)+v*Math.sin(a),z=v*Math.cos(a)-u*Math.sin(a);
      const onMap=qa.resolveLanding(x,z);
      if(!qa.teleport(['读档',x,z,a],true))throw Error('restore in arcade');
      advanceTicks(12);covered.push({u,v,at:readUv(),offset:onMap.offset,surface:onMap.y});
    }
    for(const u of [-140.5,-139,-137.5])walk('arcade'+u,u,699.38,0,492);
    walk('pillar',-144.89,689.35,0,165);
    walk('crossOval',-171.66,689.35,-Math.PI/2,670);
    walk('sideRoad',-183.33,660.4,-Math.PI/2,820);
    walk('eastWalk',128.36,131.31,-Math.PI/2,966);
    walk('pergola',195.26,89.1,0,333);
    walk('crossRoom',214.74,53.51,Math.PI/2,216);
    walk('footbridge',198.4,34.37,1.135,268);
    walk('pond',154,69.2,-Math.PI/2,149);
    const pondExit=advanceTicks(540,'KeyW','ShiftLeft');
    walk('northAxis',-1.6,-142.64,0,943);
    walk('rearWalk',-29,-329.62,-Math.PI/2,536);
    for(const u of [-16,-7,0,7,16])walk('lawn'+u,u,-245.84,0,388);
    walk('inlay',0,153,0,704);
    walk('steps',6.4,155,0,547);
    walk('westRamp',-87,landingV,-Math.PI/2,216);
    walk('eastRamp',87,landingV,Math.PI/2,216);
    walk('treeWalk',-187.6,132.1,-Math.PI/2,716);
    walk('westBridge',-53.42,159,0,675);
    walk('eastBridge',48.63,159,0,675);
    walk('alongSign',-7,signV+3.18,-Math.PI/2,135);
    walk('sign',0,signV+4.1,0,85);
    walk('besideSign',4.76,signV+4.1,0,85);
    walk('frame',2.94,frameV+3.1,0,79);
    walk('southCourt',-3.71,702.14,0,117);
    walk('southLetter',1.06,702.14,0,95);
    walk('seal',-2,702.14,0,82);
    walk('swim',.13,160.24,Math.PI,83);
    const returnToBank=advanceTicks(409,'KeyW','ShiftLeft');
    const stops=qa.seats.filter(({point:p})=>Math.abs(p.x*Math.sin(a)+p.z*Math.cos(a)-benchV)<.01);
    const fountain=qa.scene.getObjectByName('月华 · 图书馆南广场');
    const marks=qa.scene.getObjectByName('中央大草坪 · I ♥ SEU');
    const plaza=qa.scene.getObjectByName('月牙湾 · 方圆拼花与花岗岩铺地');
    return {ver,covered,returnToBank,pondExit,seats:stops.length,mark:!!marks,plaza:!!plaza,hd:!!qa.hd?.enabled,
      fountain:fountain?fountain.position.x*Math.sin(a)+fountain.position.z*Math.cos(a):null};
  },{benchV,a:axis,signV,frameV,landingV});
  console.log(JSON.stringify(positions,null,0));
  const {ver:v,returnToBank:back}=positions;
  for(const [key,value] of Object.entries(v)){
    if(key!=='swim'&&key!=='pond')expect(!value.wetTicks,key+' submerged');
  }
  for(const {u,v,at,surface,offset} of positions.covered){
    expect(Math.hypot(u-at[0],v-at[1])<.08&&offset<.08&&at[2]<.54&&surface<.54,'arcade restore at '+u+','+v);
  }
  for(const u of [-140.5,-139,-137.5]){
    const p=v['arcade'+u];
    expect(p.at[1]<649&&p.at[1]>647&&p.high<.6,'walk to office '+u);
  }
  expect(v.pillar.at[1]>680.9&&v.pillar.at[1]<682,'walk into pillar');
  expect(v.crossOval.at[0]>-101&&v.sideRoad.at[0]>-98,'office crosswalks');
  expect(positions.mark&&positions.plaza&&positions.seats===4*benchU.length,'missing court fixtures');
  expect(Math.abs(positions.fountain-inlay.v)<.02,'fountain alignment');
  expect(v.pergola.at[1]<55&&v.crossRoom.at[0]<193,'gallery aisle');
  expect(v.eastWalk.at[0]>228&&v.footbridge.at[0]<174,'east walk or short bridge');
  expect(v.pond.wetTicks>0&&positions.pondExit.at[0]>187&&positions.pondExit.at[2]>=-.04,'east pond entry and exit');
  expect(v.northAxis.at[1]<-238&&v.rearWalk.at[0]>24,'pavilion paths');
  for(const u of [-16,-7,0,7,16])expect(v['lawn'+u].at[1]<-284&&v['lawn'+u].high<.41,'pavilion lawn '+u);
  expect(v.inlay.at[1]<91&&v.steps.at[1]<106,'library stair ascent');
  expect(v.westRamp.at[0]>-68&&v.eastRamp.at[0]<68&&v.westRamp.at[2]>.77&&v.eastRamp.at[2]>.77,'accessible ramps');
  expect(v.westBridge.at[1]<96&&v.eastBridge.at[1]<96,'bridge mouths');
  expect(v.treeWalk.at[0]>-118&&v.alongSign.at[0]>5.2,'promenade and arc');
  expect(v.sign.at[1]>signV+.54&&v.sign.at[1]<signV+1&&v.besideSign.at[1]<signV-2,'sign collision');
  expect(v.frame.at[1]>frameV+.32&&v.frame.at[1]<frameV+1.2,'frame collision');
  expect(v.southCourt.at[1]<694&&v.southLetter.at[1]>697.69&&v.seal.at[1]>698,'south lettering gaps');
  expect(v.swim.wetTicks>0&&back.at[1]>184&&back.wetTicks<406,'water entry and exit');
  await p.evaluate(([u,v])=>home(u+.54,v+.97),[benchU[0],benchV]);await frame();
  await p.waitForSelector('#rest:not([hidden])',{timeout:5000});await click('#rest');await frame();
  expect(await p.getAttribute('#rest','aria-pressed')==='true','sit');
  await capture('seat');
  await click('#rest');await frame();
  expect(await p.getAttribute('#rest','aria-pressed')!=='true','stand');
  const gl=await p.evaluate(()=>({error:qa.renderer.getContext().getError(),hd:qa.hd?.stats().errors}));
  console.log('GL',gl,'script',errors,'issues',thresholds);
  assert.equal(gl.error,0);assert.equal(gl.hd?.length||0,0);assert.deepEqual(errors,[]);assert.deepEqual(thresholds,[]);
}finally{await b.close();if(server.listening)server.close()}
