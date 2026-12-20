// After npm run build, exercise the actual controller, collision shapes and water mask.
import assert from 'node:assert/strict';
import {replay} from './blink-replay.mjs';

await replay({width:900,height:580},async page=>{
  const {gym,crossings,sole}=await page.evaluate(async()=>{
    const {foot,keys,tick,teleport,ground,overWater,swim,actor,hall}=qa;
    const gym=[],crossings=[];
    function from(x,z,angle){
      const c=Math.cos(angle),s=Math.sin(angle);
      return {
        start:(u,v)=>teleport(['测试',x+u*c+v*s,z-u*s+v*c,angle]),
        depth:()=>(foot.x-x)*s+(foot.z-z)*c
      };
    }
    const door=from(712.82,165.33,.063);
    for(const u of [-4.7,-2.5,0,2.5,4.7]){
      door.start(u,3.2);
      keys.add('KeyW');
      for(let i=0;i<190;i++)tick();
      keys.delete('KeyW');
      await advance();
      gym.push({u,v:door.depth(),action:hall.action(foot),visible:actor.root.visible});
    }
    const gate=from(1008,-691,-.68);
    for(const u of [-3.52,-3,-1.5,0,1.5,3,3.52]){
      gate.start(u,24.5);
      for(const key of ['KeyW','KeyS']){
        let step=0,wet=false,missing=false,previous=ground(foot.x,foot.z,2.2);
        keys.add(key);
        for(let i=0;i<1500;i++){
          tick();
          const h=ground(foot.x,foot.z,2.2);
          if(!Number.isFinite(h)){missing=true;break}
          if(overWater(foot.x,foot.z)||swim.active){wet=true;break}
          step=Math.max(step,Math.abs(h-previous));
          previous=h;
          if(key==='KeyW'?gate.depth()<-29.4:gate.depth()>24)break;
        }
        keys.delete(key);
        crossings.push({u,key,v:gate.depth(),step,wet,missing});
      }
    }
    // The capsule can clear a ledge while a shoe is already inside it.
    // Sample the animated mesh in world space as the leading foot steps up.
    const shoes=[],p=foot.clone();
    actor.root.traverseVisible(m=>{if(m.isSkinnedMesh&&m.material.name==='shoes')shoes.push(m)});
    let sole=Infinity;
    gate.start(0,-8.5);
    qa.state.angle=qa.state.yaw=Math.PI-.68;
    for(let i=0;i<5;i++)await advance(100);
    keys.add('KeyW');
    for(let i=0;i<32;i++){
      await advance(1000/30);
      for(const mesh of shoes){
        for(let j=0;j<mesh.geometry.attributes.position.count;j+=24){
          mesh.getVertexPosition(j,p);
          mesh.localToWorld(p);
          const h=ground(p.x,p.z,.68);
          if(h!=null)sole=Math.min(sole,p.y-h);
        }
      }
    }
    keys.delete('KeyW');
    return {gym,crossings,sole};
  });
  for(const g of gym){
    assert.ok(g.visible&&g.v>.75&&g.v<1&&g.action==='arena',JSON.stringify(g));
  }
  for(const c of crossings){
    assert.ok(!c.wet&&!c.missing&&c.step<.04&&(c.key==='KeyW'?c.v<-29.4:c.v>24),JSON.stringify(c));
  }
  assert.ok(Number.isFinite(sole)&&sole>-.015,'shoe clearance: '+sole);
  console.log('Gym approaches:',gym.length,'dry crossings:',crossings.length,'largest step (m):',Math.max(...crossings.map(c=>c.step)),'shoe clearance:',sole);
});
