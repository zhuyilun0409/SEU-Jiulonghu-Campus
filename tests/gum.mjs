import {replay} from './blink-replay.mjs';
import assert from 'node:assert/strict';

await replay({width:1120,height:700},async p=>{
  p.on('pageerror',e=>console.error(e.stack?.slice(0,600)));
  const step=async(n=1,ms=1000/30)=>p.evaluate(async([n,ms])=>{while(n-->0)await advance(ms)},[n,ms]);
  const key=p.keyboard,mouse=p.mouse,middle={button:'middle'};
  const click=async()=>{await mouse.down();await mouse.up()};
  const group=await p.evaluate(()=>{
    const q=document.getElementById('quality');q.value=0;q.dispatchEvent(new Event('change'));
    window.lawn=(pitch=-.055,x=13.6,z=232,yaw=.062)=>{
      if(!qa.teleport(['草坪',x,z,yaw]))throw Error('bad spawn');
      Object.assign(qa.state,{yaw,angle:yaw,pitch,hour:15.1,zoom:4.42});
    };
    window.car=(offset,depth,pitch)=>{
      const v=qa.garage.vehicles.find(v=>v.id==='north-car'),a=v.angle,c=Math.cos(a),s=Math.sin(a);
      lawn(pitch,v.x-offset*c-depth*s,v.z+offset*s-depth*c,a+Math.PI);
    };
    window.readGum=()=>{
      const {camera,foot,gum,scene,population}=qa,b=gum.read(),target=b.preview?.clone().project(camera);
      const panel=document.getElementById('bubbleAim'),r=panel.querySelector('svg').getBoundingClientRect();
      const shot=b.lastShot,now=b.points.at(-1);
      const straight=now&&shot?now.clone().sub(shot.from).cross(shot.dir).length():null;
      const batch=scene.getObjectByName('异能 · 泡泡糖');
      return {aim:!panel.hidden,button:!document.getElementById('bubble').hidden,blocked:b.blocked,
        y:foot.y,mode:qa.state.gender,sight:b.sighted,charge:b.charge,count:b.number,kind:b.lastLanding?.kind,
        target:b.preview?.toArray(),landing:b.lastLanding?.point.toArray(),lineError:straight,
        cursor:Math.hypot(r.x+r.width/2-innerWidth/2,r.y+r.height/2-innerHeight/2),
        offset:target&&Math.hypot(target.x,target.y),bounced:b.lastBounce>0,balls:b.balls,pads:b.pads,
        splats:b.splats,react:population.visible.filter(a=>a.gumTime>0).length,
        air:qa.flight.active,active:batch.visible,batches:batch.children.length};
    };
    lawn();return readGum().batches;
  });
  const read=()=>p.evaluate(()=>readGum());
  const compare=(a,b,kind)=>{
    assert.equal(b.kind,kind,JSON.stringify(b));
    const err=Math.hypot(...a.target.map((x,i)=>x-b.landing[i]));
    assert(err<.018,JSON.stringify({err,a,b}));
    return err;
  };
  await step(5);await key.down('r');await step(36);
  let a=await read();
  assert(a.aim&&a.charge===1&&a.cursor<.1&&a.offset<.001,JSON.stringify(a));
  await key.up('r');
  for(const ms of [1000/60,1000/30,1000/24,1000/20,1000/60]){
    await step(2,ms);
    const b=await read();
    assert.equal(b.balls,1);
    assert(b.lineError<.00001&&b.count===1&&!b.aim,JSON.stringify(b));
  }
  await step(19);
  const error=compare(a,await read(),'pad');
  console.log('PASS straight flight at 20–60 fps, centre reticle, impact error',error.toFixed(6),'m');

  await key.press('c');await p.evaluate(()=>lawn(-.47));await step(4);
  await mouse.move(539,348);await mouse.down(middle);await step(17);
  a=await read();assert(a.aim&&a.sight&&a.mode==='female'&&a.offset<.001,JSON.stringify(a));
  await mouse.move(565,342,{steps:4});await step(4);
  const moved=await read();assert(Math.abs(moved.target[0]-a.target[0])>.1);
  await click();await step(6);let b=await read();
  assert(b.sight&&b.aim&&b.count===2&&b.pads===1);compare(moved,b,'pad');
  await click();await step(6);assert.equal((await read()).count,2,'cooldown');
  await click();await step(6);b=await read();
  assert.equal(b.count,3);assert.equal(b.pads,1,'no stacked impulses');
  await mouse.up(middle);await step(1);assert(!(await read()).aim);
  await p.evaluate(()=>lawn(-.46));await key.press('r');await step(13);
  a=await read();assert.equal(a.pads,1);
  await key.down('w');
  // Keep the height check relative to contact, independent of approach speed.
  await p.evaluate(async()=>{
    for(let i=0;i<130&&!qa.gum.read().lastBounce;i++)await advance(1000/30);
  });
  await key.up('w');await step(6);b=await read();
  assert(b.bounced&&!b.pads&&b.y>a.y+.48,JSON.stringify(b));
  assert.match(await p.innerText('#gumStreak'),/泡泡弹跳/);
  assert.equal(await p.evaluate(()=>qa.gum.read().streak.count),1);
  await step(27);
  assert.match(await p.innerText('#gumStreak'),/最高/);
  await step(55);assert(await p.isHidden('#gumStreak'));
  // These pitches place three separate pads on the grass along the
  // character's walking path. Only use real R shots and W movement.
  await p.evaluate(()=>lawn(-.21));
  for(const pitch of [-.21,-.30,-.46]){
    await p.evaluate(v=>qa.state.pitch=v,pitch);await step(3);
    await key.press('r');await step(18);
  }
  assert.equal((await read()).pads,3);
  await key.down('w');await step(105);await key.up('w');
  const chain=await p.evaluate(()=>qa.gum.read().streak);
  assert.equal(chain.count,3);assert(chain.air&&chain.peak>2);
  assert.match(await p.innerText('#gumStreak'),/3 连跳/);
  await p.screenshot({path:'.tmp/gum-triple.jpg',quality:93});
  await p.evaluate(()=>lawn(-.4));await step(3);assert(await p.isHidden('#gumStreak'));
  console.log('PASS mouse aiming, re-fire, cooldown, tap, bounce, both playable characters');

  for(const [u,d,pitch,blocked] of [[-.75,6.8,-.08,false],[.46,3.05,-.055,true]]){
    await p.evaluate(args=>car(...args),[u,d,pitch]);await key.down('r');await step(23);a=await read();
    assert.equal(a.blocked,blocked,JSON.stringify(a));
    await key.up('r');await step(8);b=await read();compare(a,b,'vehicle');
  }
  await step(5);await key.down('r');await step(8);await key.press('Escape');await key.up('r');await step(3);
  assert.equal((await read()).count,b.count);
  await key.press('f');await step(4);assert(!(await read()).button);
  await key.press('r');await step(3);assert.equal((await read()).count,b.count);
  console.log('PASS actual vehicle surfaces, intervening cover, cancel, vehicle guard');

  await p.evaluate(()=>lawn(-.37));await key.press('g');await key.down('Space');await step(22);await key.up('Space');
  await key.down('r');await step(25);a=await read();
  assert(a.aim&&a.air&&a.offset<.001&&a.y>3);
  await key.up('r');await step(24);compare(a,await read(),'pad');
  await p.evaluate(()=>lawn(.49));await step(2);
  await mouse.down(middle);await step(12);
  for(let i=0;i<11;i++){await click();await step(11)}
  a=await read();assert(a.balls>0&&a.balls<=7&&a.batches===group,JSON.stringify(a));
  await mouse.up(middle);await step(102);a=await read();assert(!a.balls&&!a.active&&!a.splats);
  console.log('PASS flight, finite range, bounded effects, expiry');

  await p.evaluate(()=>lawn(-.186,10.73,185));await step(6);
  await key.down('r');await step(26);await key.up('r');await step(16);
  a=await read();assert(a.kind==='lake'&&!a.pads,JSON.stringify(a));
  console.log('PASS water impact has no ground impulse');

  await p.evaluate(()=>lawn(-.12,5,119,.063));await step(9);
  await p.evaluate(()=>{
    const a=qa.population.visible.find(a=>a.lane.route&&a.lane.role==='walk'&&a.speed>.09&&a.root.position.distanceTo(qa.foot)<27);
    const t=a.lane.yaw+Math.PI,p=a.root.position;
    lawn(-.075,p.x+Math.sin(t)*5.5-.79*Math.cos(t),p.z+Math.cos(t)*5.5+.79*Math.sin(t),t);
  });
  await step(5);await mouse.down(middle);await step(18);await click();await step(8);
  a=await read();assert(a.kind==='student'&&a.react===1,JSON.stringify(a));
  await mouse.up(middle);await step(45);assert.equal((await read()).react,0);
  await p.evaluate(()=>lawn(.18));await key.down('r');await step(16);
  await key.press('m');await key.up('r');
  // The render clock intentionally stops while a static map is open.
  assert(!(await read()).aim);assert(await p.isVisible('#atlas'));
  await p.evaluate(()=>document.getElementById('atlas').close());await step(3);
  await p.evaluate(()=>lawn(-.32));await key.press('r');await step(12);
  assert((await read()).splats>0);await p.evaluate(()=>qa.enterRoom('library'));await step(4);
  a=await read();assert(!a.aim&&!a.button&&!a.active&&!a.balls&&!a.splats);
  await key.press('r');await step(6);assert.equal((await read()).count,a.count);
  console.log('PASS passer-by reacts and recovers, map cancellation, scene cleanup, indoor guard');
});
