import './chrome-shutdown.mjs';
// node tests/north-arrival.mjs [--web]     GAME=... for another offline edition.
// Exercise the actual Rapier controller. The rooftop is reached using flight,
// and the following drop is strictly on foot. No pose or physics flags are set.
import {walkSpeed,sprintSpeed} from '../src/on-foot.js';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright-core';
import {server,testSite} from '../web/tests/server.mjs';
import {northEntry,northGate} from '../src/north-arrival.js';
import {diningDoor,diningUpper,diningSteps,diningPlaza,taobei,stairs} from '../src/taobei-plan.js';
const web=process.argv.includes('--web'),mobile=web||process.argv.includes('--mobile');
const game=process.env.GAME||'output/九龙湖来信.html';
const dir=process.env.SHOTS||'.tmp/north-check/'+(web?'web':mobile?'touch':game.includes('高清')?'hd':'standard');
mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--use-angle=metal']});
const p=await browser.newPage({offline:!web,isMobile:mobile,hasTouch:mobile,viewport:mobile?{width:393,height:852}:{width:1440,height:810}});
const errors=[];
p.on('pageerror',e=>errors.push(e.message));
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,275))});
p.setDefaultTimeout(10500);
const click=id=>mobile?p.tap('#'+id):p.click('#'+id);
const wait=()=>p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
const at=()=>p.evaluate(()=>[qa.foot.x,qa.foot.y,qa.foot.z,qa.hall.action(qa.foot),qa.state.interior?.id,qa.state.yaw]);
const dist=([x,,z],[,u,v])=>Math.hypot(x-u,z-v);
const ticksFor=metres=>Math.round(60*metres/walkSpeed);
const step=async(n,...keys)=>p.evaluate(([n,keys])=>walk(n,...keys),[n,keys]);
const go=async target=>{
 const ok=await p.evaluate(t=>{const v=qa.places.find(point=>point[0]===t);return !!v&&qa.teleport(v)},target[0]);
 assert(ok,target[0]);await step(12);await wait();
 const pos=await at();assert(dist(pos,target)<.14,target[0]+' landed off target '+pos);
 return pos;
};
const shot=async name=>{await wait();await p.screenshot({path:dir+'/'+name+'.jpg',quality:91})};
async function promptClear(){
 if(!mobile)return;
 await p.waitForFunction(()=>!document.getElementById('academyUse').hidden);
 const covered=await p.evaluate(()=>{
   const r=document.getElementById('academyUse').getBoundingClientRect();
   return [...document.querySelectorAll('#controls button,#stick')].filter(b=>{
     const a=b.getBoundingClientRect();
     return a.width&&a.height&&a.left<r.right&&a.right>r.left&&a.bottom>r.top&&a.top<r.bottom;
   }).map(b=>b.id);
 });
 assert.deepEqual(covered,[],'touch controls cover part of the interaction prompt');
}
async function enter(action,id){
 assert.equal((await at())[3],action);
 await p.waitForFunction(()=>!document.getElementById('academyUse').hidden);
 if(mobile)await click('academyUse');else await p.keyboard.press('e');
 await p.waitForFunction(id=>!qa.hall.busy&&(id?qa.state.interior?.id===id:!qa.hall.active),id);
 await wait();
}
async function ready(){
 if(web){await p.waitForSelector('#startGame',{timeout:60000});await click('startGame')}
 await p.waitForFunction(web=>window.qa&&(!web||document.getElementById('welcome').hidden),web,{timeout:85000});
 await p.evaluate(()=>{
   const q=qa;
   window.impacts=[];window.splashes=0;
   const touchdown=q.sounds.touchdown,splash=q.sounds.splash;
   q.sounds.touchdown=amount=>{impacts.push(amount);touchdown(amount)};
   q.sounds.splash=(...args)=>{splashes++;splash(...args)};
   q.state.cycle=false;
   window.walk=(n,...keys)=>{
     for(const k of keys)q.keys.add(k);
     let high=-Infinity,glide=0,brace=0;
     for(let i=0;i<n;i++){
       q.tick();high=Math.max(high,q.foot.y);glide=Math.max(glide,q.fall.glide);brace=Math.max(brace,q.fall.brace);
     }
     q.keys.clear();return {high,glide,brace};
   };
 });
 await p.keyboard.press('ControlLeft'); // Walk the route at the slower pace, including after reload.
 await wait();
}
async function reload(){
 const before=await at();
 await p.evaluate(()=>document.getElementById('save').click());
 await p.reload({waitUntil:'domcontentloaded'});await ready();
 const after=await at();
 assert(Math.hypot(...before.slice(0,3).map((x,i)=>x-after[i]))<.16,'reload '+before+' → '+after);
}
try{
 const url=web?(await testSite())+'?mode=lite':pathToFileURL(resolve(game)).href;
 await p.goto(url+'#qa',{waitUntil:'domcontentloaded'});
 await ready();
 const origin=await at();
 assert(dist(origin,northEntry)<.08&&origin[1]<.36&&Math.abs(origin[5]-northEntry[3])<.02,'fresh start '+origin);
 await shot('north');
 const walkIn=await step(ticksFor(23),'KeyW');await step(12);
 assert.equal((await at())[3],'welcome');assert(walkIn.high<.38);
 await shot('welcome');await promptClear();
 if(web){
   for(const [width,height] of [[320,568],[360,740],[568,320],[844,390],[393,852]]){
     await p.setViewportSize({width,height});await wait();
     // Wait for the existing 140 ms HUD transition after an orientation change.
     await p.evaluate(()=>Promise.allSettled(document.querySelector('#academyUse').getAnimations().map(a=>a.finished)));
     await promptClear();
   }
 }
 // A saved position below the sign should not resolve to the roof slab.
 assert(await p.evaluate(g=>qa.teleport(g),northGate.slice(0,4)));
 await step(10);await reload();assert((await at())[1]<.4);
 const jump=await p.evaluate(()=>{
   dispatchEvent(new KeyboardEvent('keydown',{code:'Space',bubbles:true}));
   dispatchEvent(new KeyboardEvent('keyup',{code:'Space',bubbles:true}));
   return walk(80);
 });
 assert(jump.high>1&&jump.glide===0&&jump.brace===0,'jump '+JSON.stringify(jump));
 // Sample the actual rig separately from the fixed-step collision test.
 const poses=await p.evaluate(()=>{
   const {actor}=qa;
   const joint=name=>actor.root.getObjectByName('J_Bip_'+name);
   const hips=joint('C_Hips'),knees=[joint('R_LowerLeg'),joint('L_LowerLeg')];
   const samples=[];
   for(let frame=0;frame<=68;frame++){
     const air=frame>0&&frame<43;
     actor.animate(1/60,0,false,air,0,0,false,false,false,0,false,0,air?6.6-.3*frame:-1);
     if([0,22,42,48,68].includes(frame)){
       samples.push({y:hips.position.y,bend:Math.max(...knees.map(k=>Math.abs(k.rotation.x)))});
     }
   }
   return samples;
 });
 const [rest,apex,reach,crouch,recovered]=poses;
 assert(apex.bend>reach.bend+.45&&crouch.y<rest.y-.09&&Math.abs(recovered.y-rest.y)<.01,JSON.stringify(poses));
 // Follow the same lead foot from knee drive through weight acceptance.
 const leapSamples=await p.evaluate(speed=>{
   const {actor}=qa;
   const bones=part=>['L','R'].map(side=>actor.root.getObjectByName('J_Bip_'+side+'_'+part));
   const knees=bones('LowerLeg'),feet=bones('Foot'),samples=[];
   for(const fps of [30,60]){
     const frames=[.23,.36,.56,.73,.8].map(t=>Math.round(t*fps));
     const poses=[];
     let lead;
     for(let i=-fps;i<=fps;i++){
       const t=i/fps,air=t>0&&t<.72;
       actor.animate(1/fps,speed,false,air,0,0,false,false,false,0,false,0,air?6.6-18*t:-1);
       if(!frames.includes(i))continue;
       const pos=feet.map(f=>actor.root.worldToLocal(f.getWorldPosition(f.position.clone())));
       lead??=pos[0].z<pos[1].z?0:1;
       const back=1-lead;
       poses.push({front:Math.abs(knees[lead].rotation.x),rear:Math.abs(knees[back].rotation.x),
         span:pos[back].z-pos[lead].z,frontY:pos[lead].y,rearY:pos[back].y,forward:-pos[lead].z});
     }
     samples.push(poses);
   }
   for(let i=0;i<40;i++)actor.animate(1/60,0,false,false);
   return samples;
 },sprintSpeed);
 for(const [rise,top,extend,contact,load] of leapSamples){
   for(const pose of [rise,top])assert(pose.front>1&&pose.rear<.42&&pose.span>.7,JSON.stringify(pose));
   assert(extend.front<top.front-.5&&extend.forward>top.forward,JSON.stringify(extend));
   assert(contact.frontY<.14&&contact.rearY>.28&&contact.span>.55,JSON.stringify(contact));
   assert(load.front>contact.front+.45&&load.frontY<.14&&load.rearY>.28,JSON.stringify(load));
   assert(Math.abs(contact.forward-load.forward-sprintSpeed/15)<.035,'landing shoe slid');
 }
 assert(Math.abs(leapSamples[0][3].front-leapSamples[1][3].front)<.16,'frame-dependent landing posture');
 for(const leap of [false,true]){
   const result=await p.evaluate(([[,x,z,a],leap,jumpAt])=>{
     const q=qa,yaw=a-Math.PI;
     impacts.length=0;
     q.teleport(['road',x-7*Math.sin(a),z-7*Math.cos(a),yaw]);
     q.flight.toggle();walk(66,'Space');q.flight.hover();walk(26,'KeyW');walk(55);q.flight.toggle();walk(163);
     const roof=q.foot.y,flying=q.flight.active;
     let flare=0,brace=0,last=0,v=0,lastSpeed,peak=roof;
     for(let i=0;i<320;i++){
       if(leap&&i===jumpAt){
         dispatchEvent(new KeyboardEvent('keydown',{code:'Space',bubbles:true}));
         dispatchEvent(new KeyboardEvent('keyup',{code:'Space',bubbles:true}));
       }
       const prev=q.foot.y;
       walk(1,'KeyW');const dy=(prev-q.foot.y)*60;
       peak=Math.max(peak,q.foot.y);
       if(q.foot.y>.42&&q.foot.y<.85)lastSpeed=dy;
       v=Math.max(v,dy);flare=Math.max(flare,q.fall.glide);brace=Math.max(brace,q.fall.brace);
       if(q.flight.active)throw Error('Natural fall toggled flight');
       last=q.fall.brace;
     }
     walk(14);return {roof,peak,flying,v,lastSpeed,flare,brace,last,y:q.foot.y,impacts:impacts.slice()};
   },[northGate,leap,ticksFor(1.8)]);
   console.log(leap?'jump from roof':'walk off roof',result);
   assert(!result.flying&&result.roof>7&&result.y<.4&&result.flare>.9&&result.brace>.66&&result.last===0);
   assert(leap?result.peak>result.roof+1:result.peak<result.roof+.08);
   assert(result.impacts.length===1&&result.v>result.lastSpeed+3);
 }
 await p.evaluate(()=>{impacts.length=0;qa.state.hour=13.65});
 const plaza=await go(diningPlaza);
 assert(Math.abs(plaza[5]-diningPlaza[3])<.01);
 const sign=await p.evaluate(()=>{
   const letters=qa.scene.getObjectByName('桃园北食堂 · 外廊题字');
   if(!letters)return null;
   letters.updateWorldMatrix(true,false);
   const v=qa.foot.clone(),positions=letters.geometry.attributes.position;
   let extent=0;
   for(let i=0;i<positions.count;i++){
     v.fromBufferAttribute(positions,i).applyMatrix4(letters.matrixWorld).project(qa.camera);
     extent=Math.max(extent,Math.abs(v.x),Math.abs(v.y));
   }
   const normal=v.set(0,0,1).transformDirection(letters.matrixWorld).toArray();
   return {normal,extent};
 });
 assert(sign&&sign.normal[0]>.94&&sign.normal[2]<-.2,'rendered sign faces the wrong side');
 assert(sign.extent<.95,'some of the raised characters are clipped '+sign.extent);
 console.log('plaza',sign);
 await shot('plaza');
 // Verify that neither the stale five-storey mesh nor the removed trees
 // leave collision behind. Walk off the actual replacement shop canopy.
 const exterior=await p.evaluate(([canopyTicks,lawnTicks])=>{
   const height=qa.ground(618.55,-212.89,25);
   const roof=qa.teleport(['link',623.23,-219.045,Math.PI*1.5+.073]);
   walk(12);impacts.length=0;
   const drop=walk(canopyTicks,'KeyW');walk(20);
   const atStreet=qa.foot.toArray(),hits=impacts.length;
   const lawn=qa.teleport(['lawn',681,-291,Math.PI]);
   walk(lawnTicks,'KeyW');walk(14);
   const lanes=qa.scene.userData.taoyuanLanes;
   return {height,roof,drop,atStreet,hits,lawn,across:qa.foot.toArray(),trees:lanes?.lawnTrees};
 },[ticksFor(21.35),ticksFor(56.43)]);
 console.log('shop canopy and lawn',exterior);
 assert(exterior.height>4&&exterior.height<5&&exterior.roof&&exterior.drop.glide>.15);
 assert(exterior.hits===1&&exterior.atStreet[0]>635&&exterior.atStreet[1]<.3);
 assert(exterior.lawn&&exterior.across[2]>-252&&exterior.across[1]<.3&&exterior.trees>0);
 await p.evaluate(()=>{impacts.length=0});
 assert.equal((await go(diningDoor))[3],'canteen');await shot('first-door');
 await enter('canteen','canteen');await step(ticksFor(2.24),'KeyS');await step(14);await enter('diningExit',null);
 assert(dist(await at(),diningDoor)<.18);
 assert.equal((await go(diningUpper))[3],'dining');
 // The same x,z below the landing must stay on the ground across reload.
 const below=await p.evaluate(([[x,z,a],ticks])=>{
    const u=-4.67,v=5.65;
    qa.teleport(['court',x+u*Math.cos(a)+v*Math.sin(a),z-u*Math.sin(a)+v*Math.cos(a),a]);
    walk(ticks,'KeyW');walk(15);return qa.foot.y;
 },[taobei,ticksFor(2.95)]);
 assert(below<.32&&dist(await at(),diningUpper)<.48);await reload();assert.equal((await at())[3],'');
 await go(diningSteps);await shot('stairs');
 const stairLimit=ticksFor(31);
 const ascent=await p.evaluate(limit=>{
   qa.keys.add('KeyW');const heights=[];
   let glide=0,brace=0;
   for(let i=0;i<limit;i++){
     qa.tick();heights.push(qa.foot.y);glide=Math.max(glide,qa.fall.glide);brace=Math.max(brace,qa.fall.brace);
     if(qa.hall.action(qa.foot)==='dining'&&qa.foot.y>4.9)break;
   }
   qa.keys.clear();walk(13);return {glide,brace,frames:heights.length,middle:heights.filter(h=>h>2.51&&h<2.62).length};
 },stairLimit);
 console.log('stairs',ascent);
 assert(!ascent.glide&&!ascent.brace&&ascent.middle>20&&ascent.frames<stairLimit);
 assert.equal((await at())[3],'dining');assert(Math.abs((await at())[1]-stairs.level)<.12);
 await shot('landing');await promptClear();await reload();assert.equal((await at())[3],'dining');
 await enter('dining','dining');const indoor=await at();
 assert(Math.abs(indoor[0]-4300)<.22&&Math.abs(indoor[2]-11.42)<.3,indoor.join());
 await shot('dining');await step(ticksFor(1.98),'KeyS');await step(12);await enter('diningExit',null);
 const upper=await at();assert(dist(upper,diningUpper)<.14&&upper[1]>4.86);
 await shot('return');
 const down=await step(ticksFor(18.3),'KeyW');await step(16);
 assert(!down.glide&&!down.brace&&(await at())[1]<.28&&dist(await at(),diningSteps)<.88);
 await p.evaluate(()=>qa.enterRoom('pool'));await step(ticksFor(6.8),'KeyW');
 assert.deepEqual(await p.evaluate(()=>[qa.swim.active,splashes,impacts.length,qa.fall.glide,qa.fall.brace]),[true,1,0,0,0]);
 if(process.argv.includes('--ride')){
   const ride=await p.evaluate(()=>{
     const guide=qa.guide;
     qa.teleport(qa.places.find(p=>p[0]==='桃园宿舍')||qa.places[0]);
     if(!guide.start(0))return null;
     let frames=0,passing=[];
     while(guide.auto&&frames++<31000){
       qa.tick();
       if(guide.m>=guide.route.stops[passing.length]?.m-.1)passing.push(guide.route.stops[passing.length].name);
     }
     return {frames,passing,ended:guide.ended,m:guide.m,length:guide.route.length};
   });
   console.log('guided ride',ride);assert(ride?.ended&&ride.passing.length===6&&ride.m>ride.length-.11);
 }
 assert.deepEqual(errors,[]);console.log('PASS north gate / welcome / reload / jump / flight / natural drop / stairs / both floors / swim');
}catch(e){
 console.log('state',await at().catch(()=>null),errors);
 await p.screenshot({path:dir+'/error.jpg'}).catch(()=>{});throw e;
}finally{await p.close();await browser.close();if(web)server.close()}
