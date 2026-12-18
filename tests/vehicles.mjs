// Use the same input events, offline saves, collisions and game clock as play.
import {replay} from './blink-replay.mjs';
import assert from 'node:assert/strict';

await replay({width:1120,height:700},async p=>{
  p.on('pageerror',e=>console.error(e.stack?.slice(0,600)));
  const advance=async(n=2)=>p.evaluate(async n=>{while(n-->0)await window.advance()},n);
  const pressed=key=>p.keyboard.press(key);
  const held=async(key,n)=>{await p.keyboard.down(key);await advance(n);await p.keyboard.up(key)};
  const read=()=>p.evaluate(()=>{
    const {state,foot,garage,actor,velocity}=qa,v=garage.current;
    const el=id=>document.getElementById(id);
    return {gear:el('gear').textContent,driving:garage.driving,dash:!el('dashboard').hidden,avatar:actor.root.visible,
      id:v?.id,near:garage.nearest()?.id,action:el('vehicleUse').hidden?'':el('vehicleLabel').textContent,
      speed:velocity,bike:state.bike,x:foot.x,z:foot.z,angle:state.angle,
      saved:JSON.parse(campusSave()).vehicles,gender:state.gender,sign:el('area').childElementCount};
  });
  const ready=async()=>{
    await p.waitForFunction(()=>window.qa?.garage,null,{timeout:78000});
    await p.evaluate(()=>{
      Object.assign(qa.state,{frameLimit:0,idleSaver:false,hour:15.3,cycle:false});
      if(!window.gameAt)window.gameAt=performance.now();
      const q=document.getElementById('quality');q.value=0;q.dispatchEvent(new Event('change'));
    });
    await advance(6);
  };
  const reload=async()=>{
    await pressed('Escape');await p.evaluate(()=>document.getElementById('save').click());
    await advance(2);const before=await read();
    await p.reload({timeout:85000});await ready();
    const after=await read();
    assert.equal(after.id,before.id);
    assert.equal(after.bike,before.bike);
    assert.deepEqual(after.saved.bays.map(v=>v[0]).sort(),before.saved.bays.map(v=>v[0]).sort());
    assert(Math.hypot(before.x-after.x,before.z-after.z)<.31,JSON.stringify([before,after]));
    return after;
  };
  const visit=async(id,u=1.75,t=0)=>{
    assert(await p.evaluate(([id,u,t])=>{
      const v=qa.garage.vehicles.find(c=>c.id===id),a=v.angle;
      return qa.teleport(['停车点',v.x+u*Math.cos(a)-t*Math.sin(a),v.z-u*Math.sin(a)-t*Math.cos(a),a]);
    },[id,u,t]));
    await advance(4);
    assert.equal((await read()).near,id);
  };
  await ready();
  const lots=await p.evaluate(()=>qa.garage.vehicles.map(v=>[v.id,v.kind]));
  assert.equal(lots.length,new Set(lots.map(v=>v[0])).size);
  assert(lots.filter(v=>v[1]==='car').length>=207&&lots.filter(v=>v[1]==='bike').length>=80);
  await visit('north-car',-1.73,-.72);
  let a=await read();assert.equal(a.action,'开走汽车');assert.equal(a.sign,0);
  await pressed('f');await advance();
  a=await read();assert.equal(a.id,'north-car');assert(a.driving&&a.dash&&!a.avatar);
  await held('w',52);let b=await read();
  assert(b.speed>5&&b.gear==='D'&&Math.hypot(b.x-a.x,b.z-a.z)>5);
  await held('d',7);a=await read();assert(Math.abs(Math.sin(a.angle-b.angle))>.05);
  await held('Space',32);assert.equal((await read()).speed,0);
  await held('s',16);assert.equal((await read()).gear,'R');
  await pressed('h');await pressed('c');await advance();
  assert.equal((await read()).gender,'female');assert((await read()).driving);
  a=await reload();assert(a.driving&&a.dash&&!a.avatar&&a.speed===0);
  await held('w',25);await pressed('f');await advance(27);
  a=await read();assert(!a.id&&a.avatar&&!a.dash&&a.near==='north-car');
  await reload();
  await pressed('f');await advance();assert((await read()).driving);
  await p.evaluate(()=>qa.teleport(qa.places[0]));await advance();
  assert(!(await read()).driving);assert((await read()).avatar);
  console.log('PASS drive, steer, brake, reverse, partner, reload, dismount, park on teleport');

  await visit('north-cycle',-.61,.92);
  assert.equal((await read()).action,'骑走单车');
  await p.evaluate(()=>document.getElementById('vehicleUse').click());await advance();
  a=await read();assert.equal(a.id,'north-cycle');assert(a.bike&&!a.driving);
  await held('w',42);
  b=await reload();assert.equal(b.id,'north-cycle');assert(Math.hypot(a.x-b.x,a.z-b.z)>2);
  await pressed('b');await advance();assert(!(await read()).bike);
  await pressed('b');await advance();assert((await read()).bike);assert(!(await read()).id);
  await pressed('b');await advance();
  await visit('traffic-north',1.98,1.16);
  assert.equal((await read()).action,'抢车');
  await pressed('f');await advance(3);
  assert.equal((await read()).id,'traffic-north');
  assert(await p.evaluate(()=>qa.population.visible.some(p=>p.lane?.activity==='driver')));
  await held('w',19);await pressed('f');await advance(26);
  assert(!(await read()).driving);
  console.log('PASS parked cycle, personal cycle, moving car takeover and driver');

  await p.evaluate(()=>{qa.state.hour=8;qa.teleport(qa.places[0])});await advance(7);
  const rider=await p.evaluate(()=>{
    const a=qa.population.visible.find(a=>a.lane?.role==='bike'&&a.root.position.y>.69);
    if(!a)return null;
    const {x,z}=a.root.position,angle=a.root.rotation.y;
    qa.teleport(['路边',x-Math.sin(angle)*1.43,z-Math.cos(angle)*1.43,angle]);
    return a.lane.id;
  });
  assert(rider!=null);await advance(3);
  a=await read();assert.equal(a.action,'抢下单车',JSON.stringify(a));
  await pressed('f');await advance();
  assert.equal((await read()).id,'ride'+rider);
  const walking=()=>p.evaluate(id=>qa.population.visible.find(a=>a.lane?.id===id)?.lane.role,rider);
  assert.equal(await walking(),'walk');await held('w',24);
  await pressed('f');await advance(3);
  a=await read();assert(!a.bike&&!a.id);assert(a.saved.bays.some(v=>v[0]==='ride'+rider));
  await reload();
  assert(await p.evaluate(id=>qa.garage.vehicles.filter(v=>v.id==='ride'+id).length===1,rider));
  assert.notEqual(await walking(),'bike');
  // Keep the moved Taoyuan North cycle even if a pre-realignment save
  // referred to the former x/z key instead of a persistent rack number.
  const rack='rack-桃园北食堂-0';
  await visit(rack,0,-1.46);
  await pressed('f');await advance();a=await read();assert.equal(a.id,rack);
  await held('w',45);b=await read();assert(Math.hypot(a.x-b.x,a.z-b.z)>2);
  await p.evaluate(id=>{
    const original=window.campusSave;
    window.campusSave=()=>{
      const data=JSON.parse(original());
      data.vehicles.active='b54496_-20448';
      data.vehicles.bays.find(v=>v[0]===id)[0]=data.vehicles.active;
      return JSON.stringify(data);
    };
    document.getElementById('save').click();
  },rack);
  await p.reload({timeout:85000});await ready();
  a=await read();assert.equal(a.id,rack,JSON.stringify(a));
  assert(a.bike&&Math.hypot(a.x-b.x,a.z-b.z)<.32);
  await pressed('f');await advance(4);assert(!(await read()).bike);
  await reload();
  console.log('PASS repositioned cycle rack, loading a legacy vehicle key, parking and reloading');
  await p.evaluate(()=>qa.enterRoom('library'));await advance(3);await pressed('f');await advance();
  assert(!(await read()).driving&&!(await read()).bike);
  console.log('PASS cyclist dismount, moved bicycle persistence, indoor guard, HUD text');
});
