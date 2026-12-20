// npm run build && node tests/roof-motion.mjs
import assert from 'node:assert/strict';
import {replay} from './blink-replay.mjs';

await replay({width:900,height:580},async page=>{
  const read=(frames=3)=>page.evaluate(async n=>{
    while(n--)await advance(100);
    const {foot,state,velocity,actor}=qa;
    return {x:foot.x,y:foot.y,z:foot.z,gender:state.gender,visible:actor.root.visible,
      bike:state.bike,velocity,kmh:Number(document.getElementById('kmh').textContent)};
  },frames);
  async function land(x,z,yaw){
    await page.evaluate(([x,z,yaw])=>{
      const {state,blink,flight,tick}=qa;
      state.pin=['自定义标记',x,z,yaw];
      blink.open();
      document.getElementById('byAir').click();
      document.getElementById('blinkGo').click();
      flight.toggle();
      for(let i=0;i<240;i++)tick();
      state.yaw=state.angle=yaw;state.pitch=.04;
    },[x,z,yaw]);
    return read(12);
  }
  async function reload(){
    await page.keyboard.press('Escape');
    await page.evaluate(()=>document.getElementById('save').click());
    await page.reload({timeout:85000});
    await page.waitForFunction(()=>window.qa,null,{timeout:85000});
    await page.evaluate(()=>{
      Object.assign(qa.state,{frameLimit:0,idleSaver:false,cycle:false});
      window.gameAt=performance.now();
    });
    return read();
  }
  const swap=async()=>{await page.keyboard.press('c');return read()};
  const gym=await land(708,89,.063);
  assert.ok(gym.y>35&&gym.visible);
  function onRoof(p){
    assert.equal(p.gender,gym.gender);
    assert.ok(p.visible&&Math.hypot(p.x-gym.x,p.y-gym.y,p.z-gym.z)<.1,JSON.stringify(p));
  }
  const other=await swap();
  assert.notEqual(other.gender,gym.gender);
  onRoof(await swap());
  onRoof(await reload());
  await swap();
  assert.equal((await reload()).gender,other.gender);
  onRoof(await swap());
  await page.keyboard.down('s');
  const walk=await read(30);
  await page.keyboard.up('s');
  assert.ok(walk.visible&&walk.y>35&&walk.z>gym.z+6,JSON.stringify(walk));

  const yaw=.063;
  const library=await land(50*Math.cos(yaw),-50*Math.sin(yaw),Math.PI/2+yaw);
  assert.ok(library.y>24);
  await page.keyboard.press('b');
  await page.keyboard.down('w');
  const moving=await read(7),blocked=await read(20),held=await read(13);
  await page.keyboard.up('w');
  assert.ok(moving.bike&&moving.kmh>2&&moving.x<library.x-.5);
  assert.ok(Math.hypot(blocked.x-held.x,blocked.z-held.z)<.03);
  for(const p of [blocked,held]){
    assert.ok(p.bike&&p.kmh===0&&Math.abs(p.velocity)<.04,JSON.stringify(p));
  }
  await page.keyboard.down('s');
  const reverse=await read(7);
  await page.keyboard.up('s');
  assert.ok(reverse.velocity<0&&reverse.kmh>2&&reverse.x>held.x+.6);
  console.log('Gym roof after swaps & reloads:',gym.y,'bike km/h:',[moving,blocked,held,reverse].map(p=>p.kmh));

  // Exercise all three rail normals. A single zero on the HUD could hide
  // alternating thrust and solver corrections between two rendered frames.
  for(const [u,v,a] of [[50,0,Math.PI/2],[30,31,0],[22,-31,Math.PI]]){
    if((await read()).bike)await page.keyboard.press('b');
    await land(u*Math.cos(yaw)+v*Math.sin(yaw),v*Math.cos(yaw)-u*Math.sin(yaw),yaw+a);
    await page.keyboard.press('b');
    const still=await page.evaluate(()=>{
      const {keys,tick,foot}=qa;
      keys.add('KeyW');
      for(let i=0;i<180;i++)tick();
      const start=foot.clone();
      let peak=0;
      for(let i=0;i<600;i++){tick();peak=Math.max(peak,Math.abs(qa.velocity))}
      const drift=Math.hypot(foot.x-start.x,foot.z-start.z);
      keys.add('KeyD');
      for(let i=0;i<110;i++)tick();
      keys.clear();
      return {peak,drift,escape:foot.distanceTo(start)};
    });
    assert.ok(still.drift<.012&&still.peak*3.6<.5&&still.escape>.5,JSON.stringify(still));
  }
});
