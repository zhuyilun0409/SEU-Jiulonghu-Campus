import assert from 'node:assert/strict';
import {replay} from './blink-replay.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';

const game=process.env.GAME||'';
const mobile=process.argv.includes('--mobile');
const dir='tests/blink-pixels/'+(game.includes('高清')?'hd':'roam')+(mobile?'-mobile':'');
mkdirSync(dir,{recursive:true});
await replay(mobile?{width:390,height:844}:{width:1440,height:900},async p=>{
  const ok=fn=>p.evaluate(fn).then(v=>assert(v,fn.toString()));
  await p.evaluate(()=>{
    const {actor,peer}=qa;
    const snapshot=a=>{
      const list=[];
      a.root.traverse(o=>{if(o.isMesh)list.push([o,o.material,o.customDepthMaterial])});
      return ()=>list.every(([o,m,d])=>o.material===m&&o.customDepthMaterial===d);
    };
    window.mine=snapshot(actor);window.theirs=snapshot(peer);
    window.cloud=()=>actor.root.getObjectByName('瞬移 · 像素归位');
    window.clean=()=>!qa.arrival.active&&!cloud()&&mine()&&theirs();
    window.go=async(key,air)=>{
      jumpTo(key,air);
      await Promise.resolve();
      await advance();
    };
  });
  await ok(()=>clean());
  // An unconfirmed map, a locked room, and a normal teleport don't start the effect.
  await p.evaluate(async()=>{
    qa.blink.open();await Promise.resolve();await advance();
    document.querySelector('[data-key="in-home"]').click();
    document.querySelector('#blinkGo').click();
  });
  await ok(()=>clean()&&document.querySelector('#blinkGo').disabled);
  await p.evaluate(async()=>{
    qa.blink.dialog.close();
    qa.teleport(qa.places[0]);await Promise.resolve();await advance();
  });
  await ok(()=>clean());
  // Verify the real screen location of the band travels monotonically up.
  // Project the feet with the close-up framing, and check the light depth pass.
  const trace=async(key,tag,hour,zoom,air=false)=>{
    const start=await p.evaluate(async({key,hour,zoom,air})=>{
      Object.assign(qa.state,{hour,zoom});
      await go(key,air);
      const {actor,arrival,camera,state,renderer}=qa,fx=cloud();
      if(!fx||!arrival.active)throw Error('no effect '+key);
      window.effectMesh??=fx;
      const body=actor.root.getObjectByName('J_Bip_C_Hips');
      let layer=body;
      while(layer.parent!==actor.root)layer=layer.parent;
      const missed=[];
      layer.traverseVisible(m=>{
        if(!m.isMesh)return;
        if(!m.material.customProgramCacheKey().endsWith('-blink-pixels'))missed.push(m.name);
        if(m.castShadow&&!m.customDepthMaterial?.customProgramCacheKey().endsWith('-blink-pixels'))missed.push('shadow '+m.name);
      });
      const p=actor.root.position.clone().project(camera);
      return {missed,reused:effectMesh===fx,peer:theirs(),count:fx.geometry.instanceCount,foot:p.y,
        active:!mine(),pitch:state.pitch,programs:renderer.info.programs.length,air:qa.flight.active};
    },{key,hour,zoom,air});
    assert.deepEqual(start.missed,[]);
    assert(start.peer&&start.reused&&start.active);
    assert(start.count>125&&start.count<480);
    assert.equal(start.air,air);
    assert(start.foot>=-.94&&start.foot<.6,start.foot);
    let progress=-Infinity;
    for(let i=0;i<=15;i++){
      const {front,gl,peer,photo}=await p.evaluate(async i=>{
        if(i)await advance(90);
        const {renderer}=qa;
        const photo=[2,6,9,14].includes(i)?renderer.domElement.toDataURL('image/jpeg',.95).split(',')[1]:'';
        return {front:cloud()?.material.uniforms.pixelFront.value,gl:renderer.getContext().getError(),peer:theirs(),photo};
      },i);
      if(photo)writeFileSync(dir+'/'+tag+'-'+i+'.jpg',Buffer.from(photo,'base64'));
      if(i<=13){assert(front>progress);progress=front}
      if(i===2)assert(front<7&&front>1);
      if(i===6)assert(front>17&&front<21);
      if(i===9)assert(front>28&&front<33);
      assert.equal(gl,0);assert(peer);
    }
    await ok(()=>clean());
    assert.deepEqual(await p.evaluate(()=>[qa.state.pitch,qa.state.zoom]),[start.pitch,zoom]);
    console.log(tag,start.count,'blocks',start.foot.toFixed(3),'shoe NDC');
  };
  await trace('out-李文正图书馆','男主',15.42,6.25);
  await p.evaluate(()=>document.querySelector('#swapPlayer').click());
  await trace('out-李文正图书馆','近景',18.45,2.3);
  await ok(()=>qa.state.gender==='female'&&qa.foot.distanceTo(qa.peer.root.position)>.8&&qa.social.near());
  await trace('in-one','室内',16,4.13);
  await p.evaluate(()=>{qa.state.term.stage=3;qa.state.zoom=6.25});
  for(const id of ['in-welcome','in-hall','in-tutor','in-room','in-coffee','in-one','in-exam','in-third','in-home']){
    const point=await p.evaluate(async id=>{
      await go(id);
      const {actor,arrival,camera,foot}=qa;
      return {visible:actor.root.visible&&arrival.active&&cloud()===effectMesh,shoe:foot.clone().project(camera).y};
    },id);
    assert(point.visible&&point.shoe>-.94,id+' '+JSON.stringify(point));
  }
  await trace('out-桃园','悬停',17.5,5.75,true);
  // Keep playing immediately. The cloud follows the moving pose and is
  // recycled on a second jump, including a change of room.
  const movement=await p.evaluate(async()=>{
    await go('out-南门');
    const initial=qa.foot.clone();
    qa.keys.add('KeyW');qa.keys.add('ShiftLeft');
    for(let i=0;i<5;i++)await advance(80);
    const drift=Math.max(...cloud().geometry.attributes.poseShift.array.map(Math.abs));
    const distance=initial.distanceTo(qa.foot);
    await go('in-coffee');
    return {drift,distance,reused:cloud()===effectMesh,reset:cloud().material.uniforms.pixelFront.value};
  });
  assert(movement.distance>1&&movement.drift>.015&&movement.reused&&movement.reset<0,JSON.stringify(movement));
  await p.evaluate(()=>document.querySelector('#swapPlayer').click());
  await ok(()=>clean());
  await p.evaluate(async()=>{
    await go('out-李文正图书馆');qa.blink.open();
    await Promise.resolve();await advance();
  });
  await ok(()=>clean());
  await p.evaluate(async()=>{
    qa.blink.dialog.close();await go('out-南门');
    const q=document.getElementById('quality');q.value='0';q.dispatchEvent(new Event('change'));
  });
  await ok(()=>qa.arrival.active);
  await p.emulateMedia({reducedMotion:'reduce'});
  await p.evaluate(()=>advance());
  await ok(()=>clean());
  await p.evaluate(()=>go('in-exam'));
  await ok(()=>clean()&&qa.state.interior.id==='exam');
  await p.emulateMedia({reducedMotion:'no-preference'});
  await trace('out-南门','轻量',20,5.2);
  await ok(()=>!qa.renderer.getContext().isContextLost()&&!/pixelFront|像素归位/.test(campusSave()));
});
console.log('PASS',dir,'both actors, shadows, close camera, walking, hover, interior, interruption, no-motion and restoration');
process.exit(0);
