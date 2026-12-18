import * as T from 'three';
import R from '@dimforge/rapier3d-compat';
import {parking} from './vehicle-lots.js';
import {curbside} from './vehicle-roads.js';
import {automobile,bays} from './road-models.js';
import {roadPhysics,distanceToVehicle} from './driving.js';

const {abs,cos,hypot,sin}=Math;
const lift=new T.Vector3(),ray=new T.Vector3(),tint=new T.Color();
const point=v=>({x:v.x,y:v.y,z:v.z,angle:v.angle});
const rounded=x=>Math.round(x*1000)/1000;
export function transport(ctx,saved){
  const {scene,world,foot,state,actor,population,shape,ground,notify,sounds}=ctx;
  curbside(scene);
  const vehicles=parking(scene),physics=roadPhysics(ctx),index=new Map(),traffic=[];
  const driven=automobile(scene);
  let current=null;
  function setup(v){
    Object.assign(v,{turn:0,brake:false,speed:0,acceleration:0,travel:0,roll:0,pitch:0});
    index.set(v.id,v);v.origin=point(v);
    if(v.previousId)index.set(v.previousId,v);
  }
  for(const v of vehicles){
    // Cast before inserting parked bodies so neighbours do not stack. Stay
    // below canopies, roadside signs and the cycle shelters.
    const y=ground(v.x,v.z,.51);
    if(y!=null&&y>=-.04&&y<.49)v.y=y+.006;
    setup(v);
  }
  function riderBike(id,pos,angle,color){
    const v={id,kind:'bike',x:pos.x,y:pos.y,z:pos.z,angle,color,length:1,height:1,variant:0};
    setup(v);vehicles.push(v);return v;
  }
  if(Array.isArray(saved?.bays))for(const rec of saved.bays.slice(0,500)){
    if(!Array.isArray(rec))continue;
    const [id,x,y,z,angle,color]=rec;
    if(typeof id!=='string'||![x,y,z,angle].every(Number.isFinite)||abs(x)>1160||abs(z)>895||y<-.075||y>8)continue;
    const level=ground(x,z,y+.285);
    if(level==null||abs(level-y)>.244)continue;
    let v=index.get(id);
    if(!v&&/^ride\d{1,5}$/.test(id)&&Number.isInteger(color)&&population.onFoot(Number(id.slice(4)))){
      v=riderBike(id,{x,y:level+.006,z},angle,color&0xffffff);
    }
    if(!v)continue;
    Object.assign(v,{x,y:level+.006,z,angle,route:null,moved:true});
    // Both ids resolve to the same slot when restoring a ride in progress.
    if(v===index.get(saved.active))current=v;
  }
  for(const v of vehicles){
    physics.create(v);
    if(v.route){
      v.model=automobile(scene);traffic.push(v);
    }
  }
  const updateBays=bays(scene,vehicles);
  function enable(v,taken){
    v.taken=taken;v.collider.setEnabled(!taken);
    if(!taken)physics.position(v);
    v.invalidate?.();
    world.step();updateBays(foot,true);
  }
  if(current){
    enable(current,true);
    state.bike=current.kind==='bike';state.skate=false;
    actor.repaint(state.bike?current.color:undefined);
  }else world.step();

  function snapshot(){
    const bays=[];
    for(const v of vehicles)if(v.moved){
      const pos=v===current&&v.kind==='bike'?{...v.lastDry}:v;
      bays.push([v.id,rounded(pos.x),rounded(pos.y),rounded(pos.z),rounded(pos.angle),v.color]);
    }
    return {active:current?.id??null,bays};
  }
  function viewable(v){
    lift.copy(foot);lift.y+=1.09;
    ray.set(v.x,v.y+(v.kind==='bike'?.78:1.08),v.z).sub(lift);
    const len=ray.length();if(len<.05)return true;
    const hit=world.castRay(new R.Ray(lift,ray.normalize()),len,true,undefined,undefined,shape);
    return !hit||hit.collider.handle===v.collider?.handle;
  }
  function nearest(){
    if(current)return current;
    let best=null,score=Infinity;
    for(const v of vehicles){
      if(v.taken||abs(v.x-foot.x)>5.85||abs(v.z-foot.z)>5.85||abs(v.y-foot.y)>.81)continue;
      const bike=v.kind==='bike',reach=bike?1.84:v.route?2.78:2.1;
      const d=distanceToVehicle(v,foot);
      if(d>reach)continue;
      const s=d+.048*hypot(v.x-foot.x,v.z-foot.z);
      if(s<score&&viewable(v)){score=s;best=v}
    }
    for(const a of population.visible){
      if(a.lane?.role!=='bike'||!a.root.visible)continue;
      const p=a.root.position;
      if(abs(p.y-foot.y)>.73)continue;
      const d=p.distanceTo(foot);
      if(d>2.68||d*.785>=score)continue;
      const v={kind:'bike',id:'ride'+a.lane.id,x:p.x,y:p.y,z:p.z,angle:a.root.rotation.y,
        color:tint.fromArray(a.lane.colors,32).getHex(),rider:a};
      if(viewable(v)){best=v;score=d*.785}
    }
    return best;
  }
  function take(selected){
    if(current||!selected)return null;
    let v=selected;
    const bike=v.kind==='bike',moving=v.rider||v.route;
    if(v.rider){
      const aside=physics.beside(v,1);
      if(!aside||!population.onFoot(v.rider.lane.id,aside))return null;
      v=riderBike(v.id,v,v.angle,v.color);physics.create(v);
    }
    enable(v,true);
    if(v.route){
      const aside=physics.beside(v,-1);
      if(!aside){enable(v,false);return null}
      population.driver(aside,v.angle-1.57);v.model.show(null);
      v.route=null;v.model=null;
    }
    if(bike){
      // Pull the cycle into the aisle. Do not place the avatar inside a
      // full rack or trap its front wheel behind the steel rail.
      if(!moving){
        const forward=-(foot.x-v.x)*sin(v.angle)-(foot.z-v.z)*cos(v.angle);
        if(forward<0)v.angle+=Math.PI;
      }
      v.x=foot.x;v.y=foot.y;v.z=foot.z;
      v.lastDry=point(v);actor.repaint(v.color);sounds.bell();
    }else sounds.ignition();
    v.moved=true;v.speed=0;v.turn=0;v.travel=0;v.brake=false;v.stopping=false;current=v;
    if(moving)notify(bike?'同学喊道「诶，我的单车！」':'车主喊道「诶，我的车！」');
    return v;
  }
  function trackBike(){
    if(current?.kind!=='bike')return;
    const y=ground(foot.x,foot.z,foot.y+.24);
    if(y==null||y<-.045||y>7||abs(y-foot.y)>.18)return;
    const pose={x:foot.x,y:y+.006,z:foot.z,angle:state.angle};
    if(!physics.block(current,pose))current.lastDry=pose;
  }
  function park(exit=false){
    if(!current)return null;
    const v=current,bike=v.kind==='bike';
    if(bike){
      trackBike();
      Object.assign(v,v.lastDry||v.origin);
    }
    const side=exit?physics.beside(v,bike?1:-1):null;
    if(exit&&!side){notify('旁边没有落脚处，挪到空一点的地方');return null}
    if(bike)actor.repaint();else{driven.show(null);sounds.ignition(true)}
    v.speed=0;v.stopping=false;current=null;
    enable(v,false);
    return side;
  }
  function drive(dt,x,y,brake,boost){
    const v=current;
    physics.advance(v,dt,v.stopping?0:x,y,brake||v.stopping,boost);
    foot.set(v.x,v.y,v.z);state.angle=v.angle;
    return v.speed;
  }
  function tick(dt){
    for(const v of traffic)if(v.route)physics.traffic(v,dt,foot);
  }
  function frame(eye,night,dt){
    updateBays(eye,false,1-night);
    for(const v of traffic)if(v.route){
      const close=(v.x-eye.x)**2+(v.z-eye.z)**2<210**2;
      v.model.show(close?v:null,night,v.brake,dt,v.travel);v.travel=0;
    }
    if(current?.kind==='car'){
      driven.show(current,night,current.brake,dt,current.travel);current.travel=0;
    }
  }
  return {vehicles,nearest,take,park,tick,frame,drive,trackBike,snapshot,
    get current(){return current},get driving(){return current?.kind==='car'}};
}
