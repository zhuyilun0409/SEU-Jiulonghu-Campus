import * as T from 'three';
import {makeActor} from './actor.js';
import {rng} from './world.js';
import {roads} from './map.js';

export function students(scene,ground){
  const rand=rng(1919),routes=[];
  function lane(a,b,count){
    const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
    if(len<14)return;
    for(let j=0;j<count;j++){
      const side=rand()>.5?1:-1;
      routes.push({a,len,x:dx/len,z:dz/len,speed:1.05+.68*rand(),phase:(j+.2+.6*rand())/count*len+(side>0?0:len),lane:side*rand()*.85,day:rand()});
    }
  }
  for(const road of roads)for(let i=1;i<road.length;i++){
    const p=road[i-1],q=road[i];
    lane(p,q,Math.ceil(Math.hypot(p[0]-q[0],p[1]-q[1])/34));
  }
  // Walking routes in the library forecourt, central lawn, and by the pavilion.
  for(const a of [-7.4,8.1]){
    lane([a+4,83],[a+6.5,127],3);
    lane([a-17,-298],[a-11,-164],4);
  }
  lane([-26,95],[33,91],4);lane([-18,87],[38,83],3);
  const shirts=[0x486994,0x167d69,0xb9842a,0x713a58,0x596774,0xb18e70,0x306974,0x90402d];
  const pool=Array.from({length:18},(_,i)=>{
    const actor=makeActor(scene,shirts[i%shirts.length],false);
    actor.root.scale.setScalar(.88+rand()*.13);
    actor.root.visible=false;
    return actor;
  });
  let nextScan=0;
  function where(r,t){
    const q=(t*r.speed+r.phase)%(2*r.len),u=Math.min(q,2*r.len-q);
    r.px=r.a[0]+r.x*u-r.z*r.lane;
    r.pz=r.a[1]+r.z*u+r.x*r.lane;
    r.yaw=Math.atan2(-r.x,-r.z)+(q>r.len?Math.PI:0);
  }
  return (foot,time,hour,dt)=>{
    if(time>=nextScan){
      const busy=hour<6||hour>22?.11:hour<8||Math.abs(hour-12)<1||Math.abs(hour-17)<1?1:.78;
      const near=[];
      for(const r of routes){
        where(r,time);
        r.d=Math.hypot(foot.x-r.px,foot.z-r.pz);
        if(r.d<78&&r.day<busy)near.push(r);
      }
      const chosen=near.sort((a,b)=>a.d-b.d).slice(0,pool.length);
      for(const actor of pool)if(!chosen.includes(actor.lane))actor.lane=null;
      for(const r of chosen)if(!pool.some(a=>a.lane===r))pool.find(a=>!a.lane).lane=r;
      nextScan=time+.36;
    }
    for(const actor of pool){
      const r=actor.lane;
      actor.root.visible=!!r;
      if(!r)continue;
      where(r,time);
      const height=ground(r.px,r.pz,2.2);
      if(height==null||height>1.65){actor.root.visible=false;continue}
      actor.root.position.set(r.px,height+.015,r.pz);
      actor.root.rotation.y=r.yaw;
      actor.animate(dt,r.speed,false,false);
    }
  };
}

export function contactShadow(scene){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=96;
  const ctx=canvas.getContext('2d'),g=ctx.createRadialGradient(48,48,0,48,48,48);
  g.addColorStop(0,'#17202ae0');g.addColorStop(.35,'#17202a8a');g.addColorStop(1,'#17202a00');
  ctx.fillStyle=g;ctx.fillRect(0,0,96,96);
  const s=new T.Mesh(new T.PlaneGeometry(1.25,1.16),new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:new T.CanvasTexture(canvas),polygonOffset:true,polygonOffsetFactor:-1}));
  s.rotation.x=-Math.PI/2;scene.add(s);
  return (foot,ground,bike,riding)=>{
    if(riding){s.visible=false;return}
    const floor=ground(foot.x,foot.z,foot.y+.16);
    s.visible=floor!=null;
    if(!s.visible)return;
    s.position.set(foot.x,floor+.013,foot.z);
    s.scale.y=bike?1.4:1;s.material.opacity=.87/(1+Math.max(0,foot.y-floor));
  };
}
