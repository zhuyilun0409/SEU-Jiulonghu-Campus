import * as T from 'three';
import R from '@dimforge/rapier3d-compat';

const {sin,cos,tan,atan2,hypot,abs,min,max,sign}=Math;
const {damp,clamp}=T.MathUtils;
const approach=(x,y,d)=>x+clamp(y-x,-d,d);
const up=new T.Vector3(0,1,0),q=new T.Quaternion(),probe=new T.Vector3();
export function relative(v,side,front){
  const c=cos(v.angle),s=sin(v.angle);
  return new T.Vector3(v.x+side*c-front*s,v.y,v.z-side*s-front*c);
}
export function distanceToVehicle(v,point){
  const c=cos(v.angle),s=sin(v.angle),dx=point.x-v.x,dz=point.z-v.z,bike=v.kind==='bike';
  return hypot(max(0,abs(dx*c-dz*s)-(bike?.21:.91)),max(0,abs(dx*s+dz*c)-(bike?.87:2.26*v.length)));
}
export function roadPhysics({world,shape,ground,clear,overWater,bus,population,peer}){
  const car=new R.Cuboid(.902,.544,2.209),cycle=new R.Cuboid(.212,.462,.813);
  function block(v,p=v,margin=0){
    const bike=v.kind==='bike',box=bike?cycle:car;
    if(!bike)box.halfExtents.z=2.209*v.length+margin;
    probe.set(p.x,p.y+(bike?.599:.846),p.z);
    q.setFromAxisAngle(up,p.angle);
    return world.intersectionWithShape(probe,q,box,undefined,undefined,shape,undefined,
      col=>col.handle!==v.collider?.handle);
  }
  function create(v){
    const bike=v.kind==='bike';
    const desc=bike?R.ColliderDesc.cuboid(.206,.51,.83):
      R.ColliderDesc.cuboid(.904,[.666,.704,.781][v.variant]*v.height,2.216*v.length);
    v.center=bike?.571:[.72,.756,.843][v.variant]*v.height;
    v.collider=world.createCollider(desc.setTranslation(v.x,v.y+v.center,v.z).setRotation(q.setFromAxisAngle(up,v.angle)));
  }
  function position(v){
    v.collider.setTranslation(probe.set(v.x,v.y+v.center,v.z));
    v.collider.setRotation(q.setFromAxisAngle(up,v.angle));
  }
  function beside(v,side=1){
    const bike=v.kind==='bike';
    const gap=bike?.86:1.61,tail=bike?1.53:2.94;
    const offsets=[[side*gap,.26],[-side*gap,.26],[side*gap,-.83],[-side*gap,-.83],[0,-tail],[0,tail]];
    for(let i=0;i<20;i++){
      const r=tail+.41+.097*i;
      offsets.push([r*sin(i*2.4),r*cos(i*2.4)]);
    }
    for(const [u,t] of offsets){
      const p=relative(v,u,t);
      const y=ground(p.x,p.z,v.y+.46);
      if(y==null||y<-.06||abs(y-v.y)>.395||!clear(p.x,y+.017,p.z))continue;
      p.y=y+.02;
      if(population.visible.some(a=>a.root.position.distanceToSquared(p)<.395))continue;
      if(peer.root.visible&&peer.root.position.distanceToSquared(p)<.49)continue;
      return p;
    }
    return null;
  }
  // Four contacts, not the student's narrow capsule. Detect missing road,
  // high kerbs and changes of grade before committing the chassis transform.
  function surface(v,p){
    const c=cos(p.angle),s=sin(p.angle),h=1.351*v.length;
    const u=ground(p.x-h*s-.788*c,p.z-h*c+.788*s,v.y+.355);
    const w=ground(p.x-h*s+.788*c,p.z-h*c-.788*s,v.y+.355);
    const a=ground(p.x+h*s-.788*c,p.z+h*c+.788*s,v.y+.355);
    const b=ground(p.x+h*s+.788*c,p.z+h*c-.788*s,v.y+.355);
    if(u==null||w==null||a==null||b==null||min(u,w,a,b)<-.06||max(u,w,a,b)-min(u,w,a,b)>.349)return false;
    p.y=(u+w+a+b)*.25+.006;
    if(abs(p.y-v.y)>.205||p.y<.042&&overWater(p.x,p.z))return false;
    p.pitch=atan2(u+w-a-b,4*h);
    p.roll=atan2(w+b-u-a,3.152);
    return true;
  }
  function movingObstacle(v,p){
    const near=point=>{
      const dx=point.x-p.x,dz=point.z-p.z;
      if(abs(dx)>4||abs(dz)>4||abs(point.y-p.y)>1.32)return false;
      const r=distanceToVehicle(p,point);
      return r<.315&&r<distanceToVehicle(v,point)-.0001;
    };
    if(peer.root.visible&&near(peer.root.position))return true;
    for(const a of population.visible)if(near(a.root.position))return true;
    for(const {bus:shuttle} of bus.fleet){
      const o=shuttle.position;
      if(abs(o.x-p.x)>9||abs(o.z-p.z)>9||abs(o.y-p.y)>2.5)continue;
      const yaw=shuttle.rotation.y;
      for(const t of [-2.4,-1.2,0,1.2,2.4]){
        const point={x:o.x+sin(yaw)*t,z:o.z+cos(yaw)*t};
        const next=distanceToVehicle(p,point);
        if(next<1.26&&next<distanceToVehicle(v,point))return true;
      }
    }
    return false;
  }
  function advance(v,dt,steer,throttle,braking,boost){
    const prev=v.speed,pace=abs(prev),reversing=throttle*prev<-.027;
    const aim=braking?0:throttle*(throttle<0?4.5:boost?19.6:13.6);
    const accel=braking?15.9:reversing?10.1:throttle<0?3.9:throttle>0?5.7-pace*.121:1.23+.068*pace;
    v.speed=approach(prev,aim,dt*accel);
    v.acceleration=clamp((v.speed-prev)/dt,-9,6);
    const lock=.618/(1+.0072*pace*pace);
    v.turn=damp(v.turn,-steer*lock,steer?7.3:10,dt);
    v.brake=!!(braking||reversing);
    const distance=(prev+v.speed)*.5*dt;
    if(abs(distance)<.000001)return false;
    const h=1.351*v.length;
    // Integrate from the rear axle. Moving backwards reverses the yaw rate.
    const yaw=distance*tan(v.turn)/(2*h),mid=v.angle+yaw*.5,a=v.angle+yaw;
    const p={kind:'car',length:v.length,angle:a,
      x:v.x-distance*sin(mid)+h*(sin(v.angle)-sin(a)),
      z:v.z-distance*cos(mid)+h*(cos(v.angle)-cos(a))};
    if(!surface(v,p)||block(v,p)||movingObstacle(v,p)){
      v.brake=true;v.acceleration=0;v.speed=0;return false;
    }
    v.x=p.x;v.z=p.z;v.y=p.y;v.angle=atan2(sin(a),cos(a));
    v.pitch=damp(v.pitch,p.pitch,12,dt);v.roll=damp(v.roll,p.roll,12,dt);
    v.travel+=distance;
    return true;
  }
  function traffic(v,dt,player){
    const r=v.route,d=hypot(player.x-v.x,player.z-v.z);
    if(d>211)return;
    const dx=player.x-v.x,dz=player.z-v.z,s=sin(v.angle),c=cos(v.angle);
    const front=-s*dx-c*dz,lateral=abs(c*dx-s*dz);
    const yieldToPlayer=abs(player.y-v.y)<2&&front>-2.8&&front<6.8+v.speed*.73&&lateral<2.56;
    r.wait=max(0,r.wait-dt);
    const slow=r.pose(r.distance+3).bend||r.pose(r.distance).bend;
    const target=r.wait||yieldToPlayer?0:slow?2.76:r.cruise;
    const step=approach(v.speed,target,(target>v.speed?2.03:7.3)*dt);
    v.brake=!target||step<v.speed;
    if(!step){v.speed=0;return}
    const distance=r.distance+step*dt;
    const next=r.pose(distance);
    const top=v.y+.31;
    const surfaceHit=world.castRay(new R.Ray(probe.set(next.x,top,next.z),{x:0,y:-1,z:0}),top+.15,true,
      undefined,undefined,v.collider,undefined,col=>col.handle!==shape.handle);
    const y=surfaceHit?top-surfaceHit.timeOfImpact:null;
    next.y=y==null?v.y:y+.006;
    next.length=v.length;next.kind='car';
    if(y==null||abs(y-v.y)>.225||block(v,next)||movingObstacle(v,next)){
      r.wait=.52;v.brake=true;v.speed=0;return;
    }
    if(distance>=r.lap)r.wait=4.4;
    r.distance=distance%r.lap;
    v.speed=step;v.travel+=step*dt;v.turn=next.bend?.62:0;
    Object.assign(v,{x:next.x,z:next.z,y:next.y,angle:next.angle});
    position(v);
  }
  return {create,position,beside,block,advance,traffic};
}
