import * as T from 'three';
import {waterLevel} from './lake.js';
import {waterSpray} from './splash.js';

export function swimming(scene,overWater,ground,clear,notify,motion,poolLevel=()=>null){
  const spray=waterSpray(scene,motion,waterLevel);
  const hit=motion.impact.value,velocity=motion.impulse.value;
  const centre=motion.wakeOrigin.value,tracks=motion.tracks.value;
  let active=false,delay=0,nextRing=0,enterY=0;
  function ripple(point,size){
    tracks[nextRing++%tracks.length].set(point.x,point.z,0,size);
    centre.set(point.x,point.z,1.95);
  }
  function enter(next,vx,vz,vy,riding){
    active=true;
    const force=T.MathUtils.clamp(.048*Math.hypot(vx,vz)+.062*Math.max(0,-vy)+(riding?.225:.03),.33,1.18);
    velocity.set(vx,vz).clampLength(0,12);
    hit.set(next.x,next.z,0,force);
    enterY=next.y;
    delay=.27;
    notify(poolLevel()==null?'落水 · 游泳':'入水 · 自由泳');
    return force;
  }
  function clearWaves(){
    hit.set(0,0,9,0);centre.z=-1;
    for(const ring of tracks)ring.w=0;
    spray(0);
  }
  function stop(){active=false;clearWaves()}
  function move(next,dx,dz,dt){
    // Water drag absorbs the remaining forward momentum over a few strokes.
    const drag=.67*Math.exp(-5.7*hit.z)*dt;
    dx+=velocity.x*drag;dz+=velocity.y*drag;
    const len=Math.hypot(dx,dz);
    if(len>0){
      const x=next.x+dx,z=next.z+dz;
      // Test beyond the capsule radius so the swimmer can clear the vertical bank.
      for(const step of [.44,.78,1.12]){
        const u=x+dx/len*step,v=z+dz/len*step;
        if(overWater(u,v))continue;
        const y=ground(u,v,1.65);
        if(y==null||y<-.08||y>1.25||!clear(u,y,v))continue;
        next.set(u,y+.024,v);active=false;notify('已上岸');return;
      }
      if(overWater(x,z)){next.x=x;next.z=z}
    }
    const depth=T.MathUtils.smoothstep(hit.z,0,.18);
    const dip=Math.sin(Math.PI*T.MathUtils.smoothstep(hit.z,.029,.54));
    next.y=T.MathUtils.lerp(enterY,(poolLevel()??waterLevel)-1.21,depth)-.39*dip*hit.w;
    delay-=dt;
    if(delay<=0){ripple(next,len?Math.min(1,.6+len*8):.37);delay=len?.267:.81}
  }
  // Fixed simulation clock. Pause menus freeze both the foam and the spray.
  function step(dt){
    if(hit.w&&((hit.z+=dt)>3.43))hit.w=0;
    if(centre.z>0){
      centre.z-=dt;
      for(const ring of tracks)if(ring.w&&(ring.z+=dt)>1.93)ring.w=0;
    }
  }
  return {get active(){return active},get strength(){return hit.w},get age(){return hit.z},
    get entering(){return !!hit.w&&hit.z<1.57},enter,stop,move,step,clearWaves,
    frame(day,parent){spray(day,parent,poolLevel()??waterLevel)}};
}
