import * as T from 'three';
import {crowd,dress} from './crowd.js';
import {routines,where,rhythms} from './routines.js';
import {runPace} from './pose.js';

const {sin,cos,atan2,hypot,min,abs}=Math,{damp,clamp}=T.MathUtils;
const delta=(from,to)=>atan2(sin(to-from),cos(to-from));
const getPose=a=>({id:a.lane.id,role:a.lane.role,topic:a.lane.activity,look:a.lane.look,
  pos:a.root.position.toArray(),angle:a.root.rotation.y,speed:a.speed,stride:a.stride});

export function population(scene,ground,footpaths,rand,lightPeople,activities){
  const routes=routines(footpaths,rand),renderer=crowd(scene,lightPeople),pool=renderer.pool;
  const near=[],visible=[],selection=new Set();
  const stats=scene.userData.students={
    total:routes.length,visible:0,walk:0,run:0,bike:0,queue:0,
    people:0,passing:null,variants:0
  };
  // Only the development build exposes paths and rig state for walking tests.
  if(location.hash==='#qa'){
    stats.snapshot=()=>visible.map(getPose);
    stats.checkRoute=(type,count=64)=>{
      const sampled=new Set(),out=[];
      for(const r of routes){
        if(r.activity!==type||sampled.has(r.route)&&r.role!=='queue')continue;
        sampled.add(r.route);
        const sim={...r};
        for(let i=0;i<count;i++){
          where(sim,r.role==='queue'?i/count*13*4.85:r.route?i/count*r.route.len/r.cruise:i*.53);
          if(sim.outOfSight)continue;
          const h=ground(sim.px,sim.pz,2.3);
          out.push([sim.id,sim.px,sim.pz,h,sim.yaw,!!sim.terrace]);
        }
      }
      return out;
    };
  }
  function select(foot,time,hour,partner){
    const allowed=rhythms(hour);
    near.length=0;selection.clear();
    for(const r of routes){
      if(r.day>=(allowed[r.activity]??1))continue;
      where(r,time-(r.gumDelay||0));
      const x=foot.x-r.px,z=foot.z-r.pz,ds=x*x+z*z;
      if(ds>7330||r.role==='queue'&&ds>3800)continue;
      r.distance=ds-(r.taken?42:0);near.push(r);
    }
    if(partner?.lane)selection.add(partner.lane);
    near.sort((a,b)=>a.distance-b.distance);
    for(const r of near){
      if(selection.size===pool.length)break;
      selection.add(r);
    }
    for(const a of pool)if(a.lane){
      if(selection.has(a.lane))selection.delete(a.lane);
      else{a.lane.taken=false;a.lane=null;a.root.visible=false}
    }
    let idx=0;
    for(const r of selection){
      while(pool[idx]?.lane)idx++;
      const a=pool[idx++];
      r.taken=true;
      Object.assign(a,{lane:r,size:r.size,odometer:0,stride:r.phase%1,speed:r.speed,
        fresh:true,gumTime:0,lean:0,gaze:0,avoid:0,motion:0,stepX:0,stepZ:0,hold:0,passSide:0});
    }
  }
  let nextScan=-1,lastX=0,lastZ=0,lastHour=-1,elapsed=0;
  function update(foot,time,hour,deltaTime,partner,rider=null){
    const ux=rider?-sin(rider.angle):0,uz=rider?-cos(rider.angle):0;
    const passingSpeed=rider?rider.speed:0;
    stats.yielding=0;
    const dt=clamp(deltaTime,0,.11);
    elapsed+=dt;
    const now=elapsed;
    if(now>=nextScan||abs(hour-lastHour)>.23||hypot(foot.x-lastX,foot.z-lastZ)>13){
      select(foot,now,hour,partner);
      nextScan=now+.295;lastX=foot.x;lastZ=foot.z;lastHour=hour;
    }
    let nearest=null,best=3.65,passing=null,closest=21;
    visible.length=0;
    stats.walk=stats.queue=stats.run=stats.bike=stats.people=0;
    renderer.begin();
    for(const a of pool){
      const r=a.lane;
      if(!r)continue;
      const p=a.root.position,rot=a.root.rotation,bike=r.role==='bike',moving=bike||r.role==='run';
      const surprised=a.gumTime>0;
      if(surprised){
        r.gumDelay=(r.gumDelay||0)+Math.min(dt,a.gumTime);
        a.gumTime=Math.max(0,a.gumTime-dt);
      }
      if(a!==partner)where(r,now-(r.gumDelay||0));
      if(surprised)r.speed=0;
      if(r.outOfSight){a.root.visible=false;a.fresh=true;continue}
      const dx=foot.x-r.px,dz=foot.z-r.pz;
      const headingX=-sin(r.yaw),headingZ=-cos(r.yaw);
      const to=headingX*dx+headingZ*dz,side=headingX*dz-headingZ*dx;
      let give=0;
      // Find closest approach over the next second. Use a fixed side for
      // each encounter, including fast overtakes from behind on narrow paths.
      const passingBy=rider&&abs(dx)+abs(dz)<21&&foot.y<2.1&&a!==partner&&r.role!=='queue';
      const along=-dx*ux-dz*uz,across=dx*uz-dz*ux;
      const width=(bike?1.19:.98)+(rider?.car?.79:0);
      if(passingBy){
        const vx=ux*passingSpeed-headingX*r.speed,vz=uz*passingSpeed-headingZ*r.speed;
        const t=-(dx*vx+dz*vz)/Math.max(.17,vx*vx+vz*vz);
        const sideAtPass=(dx+vx*t)*uz-(dz+vz*t)*ux;
        const direct=abs(along)<(rider.car?4.5:2.7)&&abs(across)<width+.15;
        if(direct||t>-.14&&t<1.19&&abs(sideAtPass)<width&&hypot(dx+vx*t,dz+vz*t)<width+.62){
          const offset=direct?across:sideAtPass;
          if(a.hold<=0)a.passSide=abs(offset)<.08?(r.id%2?1:-1):Math.sign(offset);
          const dist=clamp(a.passSide*width-offset,-1.26,1.26);
          a.passX=-uz*dist;a.passZ=ux*dist;
          a.hold=.33;
        }
      }
      a.hold=Math.max(0,a.hold-dt);
      if(a.hold>0)stats.yielding++;
      const gain=a.hold>0?6.72:3.88;
      const slew=(n,target)=>n+clamp(damp(n,target,gain,dt)-n,-dt*1.74,dt*1.74);
      a.stepX=slew(a.stepX,a.hold?a.passX:0);
      a.stepZ=slew(a.stepZ,a.hold?a.passZ:0);
      if(!r.a&&r.role!=='queue'&&a!==partner){
        if(!passingBy&&!a.hold&&to>-.9&&to<(bike?5.67:2.86)&&abs(side)<1.076&&foot.y<2.1){
          give=(side>0?-1:1)*Math.max(0,.822-abs(side))*(bike?1:.74);
        }
        for(const other of visible){
          const x=other.root.position.x-r.px,z=other.root.position.z-r.pz;
          if(abs(x)+abs(z)>1.542)continue;
          const v=headingX*z-headingZ*x;
          if(abs(v)<.6&&x*headingX+z*headingZ>-.407)give+=(v>0?-1:1)*(.619-abs(v));
        }
      }
      a.avoid=damp(a.avoid,clamp(give,-.858,.858)*(a.hold?.23:1),6.64,dt);
      let x=r.px-headingZ*a.avoid+a.stepX,z=r.pz+headingX*a.avoid+a.stepZ;
      const ceiling=r.activity==='core'||r.activity==='library'||r.terrace?1.67:.538;
      let h=ground(x,z,2.15);
      if(h==null||h>ceiling){
        // A clear sidestep around bins, seats or lighting columns.
        for(const d of [0,-.57,.57,-.96,.96]){
          x=r.px-headingZ*d;z=r.pz+headingX*d;
          h=ground(x,z,2.15);
          if(h!=null&&h<=ceiling)break;
        }
      }
      if(h==null||h>ceiling||h<-.08){a.root.visible=false;a.fresh=true;continue}
      const face=a===partner||r.activity==='core'?atan2(-dx,-dz):r.yaw;
      const prevX=p.x,prevZ=p.z,keepStep=passingBy&&!a.fresh&&hypot(x-p.x,z-p.z)<4.4;
      const snap=a.fresh||!keepStep&&hypot(x-p.x,z-p.z)>1.81;
      if(snap){
        p.set(x,h+.004,z);rot.y=face;a.fresh=false;a.motion=r.speed>.2?1:0;
      }else if(a!==partner){
        const rate=bike?24:20;
        p.set(damp(p.x,x,rate,dt),damp(p.y,h+.004,23,dt),damp(p.z,z,rate,dt));
      }
      // Keep a swept corridor after damping as well. On a tight bend the
      // tangent may have changed since the initial sidestep was planned.
      if(passingBy&&abs(along)<(rider.car?4.9:3.2)&&abs(across)<(rider.car?3.1:2.3)&&abs(p.y-foot.y)<.59){
        const u=p.x-foot.x,v=p.z-foot.z;
        const span=abs(u*ux+v*uz),lateral=v*ux-u*uz;
        const clearance=width*(1-(rider.car?T.MathUtils.smoothstep(span,2.69,4.88):T.MathUtils.smoothstep(span,1.02,3.16)));
        if(abs(lateral)<clearance){
          const prevSide=(prevZ-foot.z)*ux-(prevX-foot.x)*uz;
          const sign=keepStep&&abs(prevSide)>.47?Math.sign(prevSide):abs(lateral)>.23?Math.sign(lateral):a.passSide||1;
          for(const side of [sign,-sign]){
            const off=side*clearance-lateral,px=p.x-uz*off,pz=p.z+ux*off;
            const floor=ground(px,pz,2.15);
            if(floor==null||floor>ceiling||floor<-.08||abs(floor-h)>.26)continue;
            p.x=px;p.z=pz;p.y=floor+.004;
            break;
          }
        }
      }
      // A bollard on the preferred side can make the free side change for
      // only one frame. Don't snap across the rider and immediately back.
      if(keepStep){
        const vx=p.x-prevX,vz=p.z-prevZ,step=hypot(vx,vz);
        const maxStep=dt*(bike?6.86:r.role==='run'?5.33:3.65);
        if(step>maxStep){
          p.x=prevX+vx*maxStep/step;p.z=prevZ+vz*maxStep/step;
        }
      }
      const turn=delta(rot.y,face);
      if(!snap)rot.y+=turn*min(1,dt*(bike?9.6:8.67));
      a.lean=damp(a.lean,clamp(turn*(bike?.894:.147),-.176,.176),7.6,dt);
      a.gaze=damp(a.gaze,!moving&&dx*dx+dz*dz<9?
        clamp(delta(face,atan2(-dx,-dz)),-.52,.52):0,4.7,dt);
      a.speaking=partner===a;
      a.speed=a.speaking?0:r.speed;
      a.motion=damp(a.motion,Math.min(1,a.speed/.91),11.9,dt);
      a.odometer+=a.speed*dt;
      if(bike)a.stride+=a.speed*dt/(4.034*a.size);
      else if(a.speed>0)a.stride+=dt*runPace(r.role==='run',r.cruise/a.size)*Math.min(1,a.speed/r.cruise);
      else a.stride=damp(a.stride,Math.floor(a.stride)+.747,6,dt);
      a.root.visible=true;
      renderer.add(a,now);visible.push(a);stats[r.returning?'walk':r.role]++;
      const distance=p.distanceTo(foot);
      if(distance<best&&abs(foot.y-h)<1.25&&!moving){
        nearest=a;best=distance;
      }
      if(bike&&distance<closest){
        closest=distance;passing={id:r.id,x:p.x,z:p.z,d:distance,toward:to};
      }else if(!bike&&distance<18)stats.people+=1-distance/18;
    }
    stats.passing=passing;stats.visible=visible.length;
    activities?.(foot,now,hour,dt,renderer.guest);
    renderer.finish();
    stats.variants=renderer.group.children.reduce((n,m)=>n+Number(m.visible),0);
    return nearest;
  }

  // Traffic interacts with people in the visible pool, not an independent
  // copy of their routes. A dismounted cyclist keeps their face and stride.
  update.visible=visible;
  update.onFoot=(id,aside)=>{
    const r=routes[id];
    if(r?.role!=='bike')return false;
    const a=visible.find(p=>p.lane===r);
    r.phase+=(r.cruise-1.32)*elapsed;
    r.cruise=1.32;r.speed=1.32;r.role='walk';r.look-=6;
    if(a&&aside){
      a.stepX=aside.x-r.px;a.stepZ=aside.z-r.pz;
      a.root.position.copy(aside);a.motion=0;a.lean=0;
    }
    return true;
  };
  update.driver=(p,angle)=>{
    const r={id:routes.length,look:2,day:0,phase:0,offset:0,role:'walk',activity:'driver',
      cruise:0,a:[p.x,p.z],yaw:angle};
    dress(r);routes.push(r);nextScan=0;
  };
  return update;
}
