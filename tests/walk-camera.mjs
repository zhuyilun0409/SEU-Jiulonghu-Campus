// Follow the reported routes in real rooms. Check the view all the way in
// and out, including when the centre ray has just passed the column.
import assert from 'node:assert/strict';
import {replay} from './blink-replay.mjs';

await replay({width:900,height:580},async page=>{
  await page.evaluate(async()=>{
    const {state,hall}=qa;
    Object.assign(state,{cycle:false,quality:0,hour:7.75,sound:false});
    state.term.stage=3;state.handset.day=0;
    Object.assign(state.term.year,{phase:'term',index:0});
    await advance();
    hall.journal(1);
    document.querySelectorAll('#entry .course')[1].click();
    document.querySelector('#entry .choices button').click();
  });
  const wait=n=>page.evaluate(async n=>{while(n--)await advance(100)},n);
  async function route(label,key,frames,back,retreat){
    await wait(10);
    const result=await page.evaluate(async({key,frames,back,retreat})=>{
      const {keys,foot,actor,camera,cast}=qa;
      const start=foot.clone(),previous=camera.position.clone(),ray=foot.clone(),p=foot.clone();
      let minDistance=Infinity,maxJump=0,hidden=0,blocked=0,clipped=0;
      const walk=async(code,n)=>{
        keys.add(code);
        while(n--){
          await advance(1000/30);
          const eye=camera.position;
          if(!actor.root.visible)hidden++;
          maxJump=Math.max(maxJump,eye.distanceTo(previous));
          previous.copy(eye);
          p.copy(actor.root.position);p.y+=1.28;
          minDistance=Math.min(minDistance,eye.distanceTo(p));
          for(const h of [.83,1.55]){
            p.copy(actor.root.position);p.y+=h;
            ray.subVectors(eye,p);
            const len=ray.length();
            if(cast(p,ray.normalize(),len-.06)!=null)blocked++;
            p.project(camera);
            if(Math.abs(p.x)>.98||Math.abs(p.y)>.98||Math.abs(p.z)>=1)clipped++;
          }
        }
        keys.delete(code);
      };
      await walk(key,frames);
      const stop=foot.clone();
      await walk(back,retreat);
      return {minDistance,maxJump,hidden,blocked,clipped,advance:start.distanceTo(stop),return:stop.distanceTo(foot)};
    },{key,frames,back,retreat});
    console.log(label,JSON.stringify(result));
    assert.equal(result.hidden+result.blocked+result.clipped,0,label);
    assert.ok(result.minDistance>2&&result.maxJump<.65,label);
    assert.ok(result.advance>1&&result.return>1,label);
  }
  await wait(4);
  await page.evaluate(()=>{
    qa.hall.interact('class');
    document.querySelector('#message .choices button').click();
    [...document.querySelectorAll('#message .choices button')].find(b=>b.innerText.includes('下课')).click();
  });
  await route('教三306 下课','KeyS',90,'KeyW',52);

  await page.evaluate(()=>{
    qa.hall.journal(2);
    [...document.querySelectorAll('#entry .course')].find(b=>b.innerText.includes('第一次导师午谈')).click();
    document.querySelector('#entry .choices button').click();
  });
  await wait(4);
  await page.evaluate(()=>{
    qa.hall.interact('attendance');
    for(let i=0;i<2;i++)document.querySelector('#message .choices button').click();
    [...document.querySelectorAll('#message .choices button')].find(b=>b.innerText.includes('收好笔记')).click();
  });
  await route('导师午谈后','KeyS',60,'KeyW',35);

  for(const z of [-.89,.3,.92]){
    await page.evaluate(z=>{
      qa.enterHall([-13.934,z]);
      qa.state.angle=qa.state.yaw=0;qa.state.pitch=.04;
    },z);
    await route('JH01 横移 z='+z,'KeyD',65,'KeyA',58);
  }
});
