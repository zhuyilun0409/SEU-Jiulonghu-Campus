import {Scene,Vector3,PerspectiveCamera,DirectionalLight} from 'three';
import assert from 'node:assert/strict';
import {lightBudget} from '../src/light-budget.js';
import {waterSchedule} from '../src/planar.js';
function simulate(rate,quality,step,n=210){
 const scene=new Scene(),sun=new DirectionalLight();
 const schedule=lightBudget(scene,sun),pos=new Vector3(),dir=new Vector3(0,1,0);
 const camera=new PerspectiveCamera(60,1,.1,1000);
 const light={t:{value:0},solar:{value:{x:0,y:1}},day:{value:1},overcast:{value:0},wet:{value:0},afterHours:{value:0}};
 const target={width:960,height:540};
 const plane={position:new Vector3(),quaternion:camera.quaternion.clone(),getRenderTarget:()=>target};
 const water=waterSchedule(plane,light);
 let waterOnly=0,both=0,sunOnly=0,lastShadow=0;
 for(let i=0;i<n;i++){
   pos.x=i*step;camera.position.copy(pos);light.t.value=i/rate;
   schedule(pos,dir,light.t.value,quality,rate);
   const shade=sun.shadow.needsUpdate;
   if(!i)assert(shade);
   sun.shadow.needsUpdate=false;sun.shadow.map??={};
   const reflect=water(scene,camera,.032,.108);
   if(shade){
     if(quality===2&&rate===60)assert(i-lastShadow<=3);
     lastShadow=i;
     if(reflect)both++;else sunOnly++;
   }else if(reflect)waterOnly++;
 }
 const urgent=(t,q=quality)=>{
   sun.shadow.needsUpdate=false;
   schedule(pos,dir,t,q,rate);
   assert(sun.shadow.needsUpdate);sun.shadow.needsUpdate=false;
 };
 // Teleport, change the sun, change quality and rewind the scene clock.
 const t=(n-1)/rate;
 pos.z=4;urgent(t+.001);dir.x=.09;urgent(t+.002);urgent(t+.003,quality===2?1:2);urgent(t-1,quality===2?1:2);
 return {both,waterOnly,sunOnly,lastShadow};
}
const ride=simulate(60,2,.158);
assert.equal(ride.both,1);assert(ride.waterOnly>100&&ride.sunOnly>100);
const idle=simulate(15,2,0);
// At 15 Hz both keep their existing 0.19 second interval.
assert.equal(idle.both,70);assert.equal(idle.waterOnly+idle.sunOnly,0);
const fast=simulate(60,2,1.3);
assert.equal(fast.both,210);
const cap=simulate(30,1,0);
assert(cap.sunOnly+cap.both===105);
console.log('PASS',ride,idle,cap,fast);
