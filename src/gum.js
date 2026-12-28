import * as T from 'three';
import R from '@dimforge/rapier3d-compat';
import {gumArt} from './gum-art.js';
import {gumStreak} from './gum-streak.js';
import {vehiclePicker} from './road-models.js';

const {min,max,abs}=Math;
const {clamp,damp,smoothstep}=T.MathUtils;
const V=()=>new T.Vector3();
const up=new T.Vector3(0,1,0);

// Local right-arm layer. It runs after gait and before the final skeleton
// update, so both playable outfits and the actual hand share an emitter.
function gesture(actor){
  const bone=k=>actor.root.getObjectByName('J_Bip_R_'+k);
  const arm=bone('UpperArm'),forearm=bone('LowerArm'),palm=bone('Hand');
  const fingers=['Index','Middle','Ring','Little'].flatMap(name=>[1,2,3].map(j=>bone(name+j))).filter(Boolean);
  const target=new T.Quaternion(),pose=new T.Euler();
  return (blend,elevation,extension,position)=>{
    if(blend>.002){
      const reach=(joint,x,y,z)=>joint.quaternion.slerp(target.setFromEuler(pose.set(x,y,z)),blend);
      reach(arm,elevation+.29,.56+.48*extension,-.53+.36*extension);
      reach(forearm,-.09,1.02-.54*extension,.23);
      reach(palm,-.41,.21+.19*extension,.046);
      for(const finger of fingers)reach(finger,0,0,-.115*(1-extension));
    }
    palm.getWorldPosition(position);
  };
}

// First intersection of a unit ray and the upright capsule used by walkers.
// The same check runs for the camera ray and every segment of a moving shot.
function studentDistance(p,d,limit,a){
  const base=a.root.position,size=a.size;
  const x=p.x-base.x,z=p.z-base.z,y=p.y-base.y;
  const low=.36*size,high=1.45*size,r=(a.lane.role==='bike'?.445:.306)*size;
  if(abs(x)>limit+r||abs(z)>limit+r||y>high+limit+r||y<low-limit-r)return limit;
  const l=d.x*d.x+d.z*d.z,b=d.x*x+d.z*z,c=x*x+z*z-r*r;
  let t=limit;
  if(c<=0&&y>=low&&y<=high)return 0;
  if(l>.000001&&b*b>=l*c){
    const k=(-b-Math.sqrt(b*b-l*c))/l;
    if(k>=0&&k<t&&y+k*d.y>=low&&y+k*d.y<=high)t=k;
  }
  for(const h of [low,high]){
    const m=b+(y-h)*d.y,s=c+(y-h)**2;
    if(s<=0)return 0;
    if(m*m<s||m>0)continue;
    t=min(t,-m-Math.sqrt(m*m-s));
  }
  return t;
}

export function bubbleGum({scene,world,shape,population,actor,foot,camera,sounds,overWater,garage,available,ui}){
  const art=gumArt(scene),pose=gesture(actor),balls=[],splats=[];
  const streak=gumStreak();
  const vehicles=vehiclePicker(garage.vehicles);
  const origin=V(),direction=V(),view=V(),target=V(),temp=V(),block=V(),chest=V();
  const range=96,velocity=36,interval=.34;
  const color=()=>art.colors[number%art.colors.length];
  let held=false,sighted=false,pending=false,age=0,charge=0,cooldown=0,poseWeight=0,focus=0,clock=0,number=0;
  let lastLanding=null,preview=null,lastBounce=0,lastShot=null,blocked=false,aligned=false;
  const aiming=()=>held||sighted,holding=()=>aiming()||pending;
  function start(mouse=false){
    if(!available()||pending||held||sighted||(!mouse&&cooldown>0))return;
    age=charge=0;aligned=blocked=false;preview=null;
    if(mouse)sighted=true;else held=true;
  }
  function release(){
    if(!held)return;
    held=false;
    if(available())trigger();
    else cancel();
  }
  function trigger(){
    if(!available()||cooldown>0||pending)return;
    // A deliberate shot uses the exact last displayed sight picture. A quick
    // tap first lifts the palm, without entering the zoomed-in view.
    if(aligned&&age>=.108)fire();
    else pending=true;
  }
  function stopSight(){
    sighted=false;
    if(!held)ui.hide();
  }
  function cancel(clear=false){
    pending=held=sighted=aligned=blocked=false;age=charge=poseWeight=0;
    ui.hide();
    if(clear){
      streak.clear();ui.streak(null);
      balls.length=splats.length=0;art.clear();focus=cooldown=0;
      lastLanding=lastShot=preview=null;lastBounce=0;
    }
  }

  // A soft gum ball sticks at its centre line. Sweep the entire straight
  // segment so that even thin obstacles are detected at low frame rates.
  function trace(p,d,limit){
    const hit=world.castRayAndGetNormal(new R.Ray(p,d),limit,true,undefined,undefined,shape,undefined,vehicles.solid);
    let distance=hit?.timeOfImpact??limit,person=null,water=false;
    for(const a of population.visible){
      if(!a.root.visible||!a.lane?.route||a.lane.role==='queue')continue;
      const t=studentDistance(p,d,distance,a);
      if(t<distance){distance=t;person=a}
    }
    if(p.y>0&&d.y<0&&p.y+distance*d.y<=0){
      const t=-p.y/d.y;
      if(overWater(p.x+d.x*t,p.z+d.z*t)){water=true;distance=t;person=null}
    }
    const vehicle=vehicles.nearest(p,d,distance);
    if(vehicle)return vehicle;
    if(!hit&&!person&&!water)return null;
    const n=V();
    if(water)n.copy(up);
    else if(person)n.copy(d).negate();
    else{
      n.copy(hit.normal).normalize();
      if(n.dot(d)>0)n.negate();
      if(n.lengthSq()<.7)n.copy(d).negate();
    }
    const surface=p.clone().addScaledVector(d,distance);
    return {p:surface,n,actor:person,water,distance};
  }
  function aim(){
    // Use the *rendered* camera (including stairs, flight, and camera clipping).
    // First choose the point under the reticle, then check the different line
    // from the hand. No aim assistance, bending in flight, or shooting through cover.
    const eye=camera.position;
    const pick=trace(eye,view,range+eye.distanceTo(origin));
    if(pick)target.copy(pick.p);
    else target.copy(eye).addScaledVector(view,range+eye.distanceTo(origin));
    origin.y+=.055;
    // A palm may visually extend through a thin rail when standing flush
    // against it. Retract the launch point to the near side in this case.
    chest.copy(foot);chest.y+=1.23;
    const extension=temp.subVectors(origin,chest).length();
    if(extension>.01){
      const barrier=trace(chest,temp.normalize(),extension);
      if(barrier)origin.copy(chest).addScaledVector(temp,max(0,barrier.distance-.043));
    }
    const behind=temp.subVectors(target,origin).dot(view)<.06;
    if(behind)target.copy(origin).addScaledVector(view,range);
    direction.subVectors(target,origin).normalize();
    const hit=trace(origin,direction,range);
    const length=hit?.distance??range;
    blocked=behind||!!hit&&length+.065<origin.distanceTo(target)&&hit.p.distanceToSquared(target)>.06**2;
    preview=hit?.p??null;
    aligned=true;
    if(aiming()&&(sighted||age>.102)){
      if(blocked&&preview)block.copy(preview).project(camera);
      ui.aim(charge,preview?length:null,blocked,blocked&&preview?block:null,cooldown);
    }
  }
  function fire(){
    const radius=.115+.069*charge;
    if(balls.length>=7)balls.shift();
    const shot={p:origin.clone(),direction:direction.clone(),radius,color:color(),power:charge,travel:0,trail:[]};
    lastShot={from:origin.clone(),dir:direction.clone(),power:charge};
    balls.push(shot);
    art.burst(origin,direction,color(),.21);
    sounds.gum('shoot',charge);
    number++;cooldown=interval;pending=aligned=false;age=0;
    if(!aiming())ui.hide();
  }
  function stick(shot,hit){
    const {actor:a,vehicle,water,n,p}=hit,{power,color}=shot;
    const pad=!a&&!vehicle&&!water&&n.y>.76;
    const r=a?.279+.092*power:pad?.51+.33*power:.34+.26*power;
    const b={...hit,power,color,pad,r,age:0,life:a?1.26:pad?7.5:water?2.35:3.44};
    if(a){
      b.lane=a.lane;
      b.offset=V().copy(p).sub(a.root.position);
      b.offset.y=clamp(b.offset.y,.79,1.24);
      b.offset.x+=n.x*.094;b.offset.z+=n.z*.094;
      if(a.lane.role!=='bike')a.gumTime=1.13;
    }
    if(vehicle){
      b.offset=p.clone().sub(vehicle).applyAxisAngle(up,-vehicle.angle);
      b.normal=n.clone().applyAxisAngle(up,-vehicle.angle);
    }
    if(water)p.y=.036;
    lastLanding={kind:a?'student':vehicle?'vehicle':pad?'pad':water?'lake':'wall',point:p.clone(),n:n.clone()};
    // A second shot on the same spot replaces the previous bubble.
    // It must not leave overlapping coplanar rings or stack jump impulses.
    for(let i=splats.length-1;i>=0;i--){
      const other=splats[i];
      if(a?a===other.actor:!other.actor&&vehicle===other.vehicle&&other.p.distanceToSquared(p)<(.52*(r+other.r))**2)
        splats.splice(i,1);
    }
    if(splats.length>=8)pop(0,false);
    splats.push(b);
    art.burst(p,n,color,power);sounds.gum('stick',power);
  }
  function pop(i,sound=true){
    const b=splats[i];
    art.burst(temp.copy(b.p).addScaledVector(b.n,b.r*.39),b.n,b.color,b.power,true);
    if(sound&&b.p.distanceToSquared(foot)<51**2)sounds.gum('pop',b.power);
    splats.splice(i,1);
  }
  function bounce(){
    for(let i=splats.length-1;i>=0;i--){
      const b=splats[i];
      if(!b.pad||b.age<.18||abs(foot.y-b.p.y)>.44)continue;
      if((foot.x-b.p.x)**2+(foot.z-b.p.z)**2>(b.r+.286)**2)continue;
      lastBounce=clock;pop(i,false);sounds.gum('jump',b.power);
      return 8.96+2.25*b.power;
    }
    return 0;
  }
  function tick(dt){
    clock+=dt;cooldown=max(0,cooldown-dt);
    const zoom=sighted||held&&age>.072;
    focus=damp(focus,zoom?1:0,zoom?14:10,dt);
    if(focus<.001)focus=0;
    if(holding()){
      if(!available()){cancel();return}
      age+=dt;
      if(aiming())charge=smoothstep(age,.08,.94);
    }
    for(let i=balls.length-1;i>=0;i--){
      const shot=balls[i];
      const length=min(velocity*dt,range-shot.travel);
      shot.trail.push(shot.p.clone());
      if(shot.trail.length>6)shot.trail.shift();
      const hit=trace(shot.p,shot.direction,length);
      if(hit)stick(shot,hit);
      else{shot.p.addScaledVector(shot.direction,length);shot.travel+=length}
      if(hit||shot.travel>=range)balls.splice(i,1);
    }
    for(let i=splats.length-1;i>=0;i--){
      const b=splats[i];b.age+=dt;
      if(b.actor){
        if(b.actor.lane!==b.lane||!b.actor.root.visible)b.age=b.life;
        else b.p.copy(b.actor.root.position).add(b.offset);
      }
      if(b.vehicle){
        const v=b.vehicle;
        b.p.copy(b.offset).applyAxisAngle(up,v.angle).add(v);
        b.n.copy(b.normal).applyAxisAngle(up,v.angle);
      }
      if(b.age>=b.life)pop(i);
    }
  }
  function frame(dt,day){
    const possible=available();
    ui.setPossible(possible);
    if(!possible&&(holding()||poseWeight>.002))cancel();
    art.begin(day);
    if(possible&&(holding()||poseWeight>.002||cooldown>0)){
      camera.getWorldDirection(view);
      const pitch=Math.asin(clamp(view.y,-1,1));
      const extending=.22+.75*smoothstep(interval-cooldown,0,.072)*smoothstep(cooldown,.11,.225);
      poseWeight=damp(poseWeight,holding()||cooldown>.226?1:0,holding()?32:14,dt);
      if(dt>0)pose(poseWeight,pitch,extending,origin);
      if(holding()){
        aim();
        if(pending&&age>=.108)fire();
        else if(cooldown<.075){
          temp.copy(origin).addScaledVector(direction,.125);
          art.ready(temp,color(),charge,clock,direction);
        }
      }
    }
    for(const b of balls)art.projectile(b);
    for(const b of splats)art.puddle(b);
    art.finish(dt);
  }
  ui.bind(start,release,cancel);
  function jumpUpdate(dt,onFoot,grounded,display){
    const hop=onFoot&&grounded?bounce():0;
    streak.update(dt,foot.y,onFoot,grounded,hop>0);
    ui.streak(display?streak.current:null);
    return hop;
  }
  return {start,release,cancel,tick,frame,bounce,jumpUpdate,stopSight,
    shoot(){if(sighted)trigger()},
    get sighted(){return sighted},get aiming(){return holding()},
    get active(){return !!(holding()||cooldown||balls.length||splats.length||focus>.002||art.busy)},
    get blend(){return focus},
    read:()=>({held,sighted,pending,charge,number,lastLanding,preview,blocked,lastShot,lastBounce,streak:streak.current,
      points:balls.map(b=>b.p.clone()),balls:balls.length,pads:splats.filter(s=>s.pad).length,splats:splats.length})};
}
