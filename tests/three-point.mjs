import './chrome-shutdown.mjs';
import {installSight,checkSight,allViews} from './court-sight.mjs';
import {chromium} from 'playwright-core';
import {testSite,server} from '../web/tests/server.mjs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';

const mobile=process.argv.includes('--mobile'),gym=!process.argv.includes('--outdoor');
const venue=gym?'gym':'outdoor';
const dir='.tmp/three-'+venue+(mobile?'-touch':'-keyboard');
mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true,
  args:process.platform==='darwin'?['--enable-gpu','--use-angle=metal']:['--enable-gpu']});
const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1440,height:900},hasTouch:mobile,isMobile:mobile,
  deviceScaleFactor:mobile?2:1,serviceWorkers:'block',reducedMotion:'reduce'});
p.setDefaultTimeout(12000);
const errors=[];
p.on('pageerror',e=>errors.push(e.message.slice(0,148)));
const shot=k=>p.screenshot({path:dir+'/'+k+'.jpg',quality:95,scale:'css'});
const tap=s=>mobile?p.tap(s):p.click(s);
const c=mobile?await p.context().newCDPSession(p):null;
const contact=(type,touchPoints=[])=>c.send('Input.dispatchTouchEvent',{type,touchPoints});
const key='#cupActions button[data-act="1"]';
async function hold(){
  if(!mobile)return p.keyboard.down('e');
  const r=await p.locator(key).boundingBox();
  assert(r?.height>=44);
  await contact('touchStart',[{id:0,x:r.x+r.width/2,y:r.y+r.height/2}]);
}
const letGo=()=>mobile?contact('touchEnd'):p.keyboard.up('e');
try{
  const page=mobile?await testSite():pathToFileURL(resolve(process.env.GAME||'output/九龙湖来信.html')).href;
  await p.goto(page+'#qa');
  if(mobile)await p.tap('#startGame');
  await p.waitForFunction(()=>window.qa&&!document.getElementById('boot'),null,{timeout:90000});
  await tap('#pause');await tap('#partyMenu');await tap('[data-mode="basket"]');
  await tap('[data-basket-venue="'+venue+'"]');
  await tap('[data-basket-type="three"]');await shot('menu');
  await tap('#cupGo');
  await p.waitForFunction(()=>qa.party.game?.phase==='live'&&qa.party.game.contest);
  await installSight(p);
  await p.waitForTimeout(830);await shot('open');
  if(process.argv.includes('--views'))await allViews(p,shot,mobile);
  else {
  assert.equal(await p.locator('#cupSpots i').count(),15);
  assert(!await p.isVisible('#cupStick'));
  assert.equal(await p.locator('#cupActions button:visible').count(),1);
  for(let i=0;i<15;i++){
    if(mobile&&i%3===0){
      const [width,height]=[[390,844],[568,320],[844,390],[320,568],[390,844]][i/3];
      await p.setViewportSize({width,height});
    }
    await p.waitForFunction(i=>qa.party.game.contest.index===i&&qa.party.game.players[0].hasBall&&qa.party.game.phase==='live',i);
    if(i%3===0){
      await p.waitForTimeout(230);await shot('spot'+i);
      const metrics=await checkSight(p);
      console.log(i,JSON.stringify(metrics));
      assert.deepEqual(metrics.issues,[]);
      assert(metrics.meshes>0);
      assert(!metrics.err);
    }
    if(i===3){
      await tap('#cupPause');await shot('pause');const time=await p.evaluate(()=>qa.party.game.left);
      await p.waitForTimeout(160);assert.equal(time,await p.evaluate(()=>qa.party.game.left));
      await tap('#cupGo');
    }
    await hold();
    await p.waitForFunction(t=>qa.party.game.players[0].motion==='set'&&qa.party.game.players[0].mt>=t,i===1?.3:i===4?.82:.585);
    await letGo();
    await p.waitForFunction(i=>qa.party.game.players[0].shots>i,i);
    if(i%3===2){await p.waitForTimeout(302);await shot('gold'+i)}
    if(i===2||i===5){
      await p.waitForFunction(()=>qa.party.game.ball.mode==='rack');await p.waitForTimeout(630);await shot('run'+i);
    }
  }
  await p.waitForSelector('#spotReport');await shot('scores');
  const result=await p.evaluate(()=>{
    const g=qa.party.game;
    return {points:g.players[0].points,venue:g.court,marks:g.contest.values,
      made:g.players[0].made,records:qa.state.partyRecords,screen:spotReport.innerText};
  });
  assert.equal(result.marks.length,15);assert.equal(result.points,result.marks.reduce((a,x)=>a+x,0));
  assert.equal(result.venue,venue);
  assert(result.points>0&&result.points<=18);
  assert.equal(result.records[gym?'threeGym':'threeOutdoor'],result.points);
  assert(!result.records[gym?'shootGym':'shootOutdoor']);
  console.log(result.points+' points',result.marks.join(''));
  await tap('#cupGo');
  await p.waitForFunction(()=>qa.party.game.phase==='ready'&&qa.party.game.players[0].shots===0);
  await tap('#cupPause');await tap('#cupBack');
  await p.waitForFunction(()=>!qa.party.active);
  assert.deepEqual(errors,[]);
  console.log('PASS full five-spot contest, input timing, rotating viewport, record, replay and exit');
  }
}catch(e){
  console.log(errors,await p.evaluate(()=>({first:qa.party?.game?.contest?.index,ball:qa.party?.game?.ball?.mode,
    left:qa.party?.game?.left,board:document.getElementById('party')?.dataset.view})).catch(()=>null));
  await shot('failed').catch(()=>{});throw e;
}finally{await p.close();await browser.close();if(server.listening)server.close()}
