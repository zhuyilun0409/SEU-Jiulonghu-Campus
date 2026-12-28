import {routes} from '../routes.js';

// One independent coordinate along the actual shuttle loop, one across it.
// Rounded corners share a tangent at both ends. The same metre table drives
// physics, gate validation, opponent interpolation, road paint and mini-map.
const {hypot,min,max,sin,cos,atan2,abs}=Math;
const clamp=(v,a,b)=>max(a,min(v,b));
const path=routes[0].path,origin=path.findIndex(p=>p[2]==='田家炳楼西');
const points=[...path.slice(origin),...path.slice(0,origin)];
const corners=points.map(([x,z,label],i)=>{
  function trim([u,v]){
    const d=hypot(x-u,z-v),f=min(.45,16/d);
    return [x+(u-x)*f,z+(v-z)*f];
  }
  return [trim(points.at(i-1)),[x,z,label],trim(points[(i+1)%points.length])];
});
const samples=[],landmarks=new Map();
let length=0;
function segment(x,z){
  const last=samples.at(-1);
  if(last)length+=hypot(x-last.x,z-last.z);
  samples.push({x,z,d:length});
}
for(const [[x,z],[u,v,label],[a,b]] of corners){
  for(let j=0;j<=18;j++){
    const t=j/18,k=1-t;
    segment(x*k*k+2*u*t*k+a*t*t,z*k*k+2*v*t*k+b*t*t);
    if(j===9&&label)landmarks.set(label,length);
  }
}
segment(samples[0].x,samples[0].z);
export const lap=length;
const wrap=d=>((d%lap)+lap)%lap;
const gap=(a,b)=>wrap(b-a+lap/2)-lap/2;
function at(d){
  d=wrap(d);
  let i=0,j=samples.length-1;
  while(i+1<j){
    const k=(i+j)>>1;
    if(samples[k].d<=d)i=k;
    else j=k;
  }
  const a=samples[i],b=samples[j],t=(d-a.d)/(b.d-a.d);
  return {x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t};
}
export function roadPoint(d,lane=0){
  const p=at(d),a=at(d-2.1),b=at(d+2.1);
  const yaw=atan2(a.x-b.x,a.z-b.z);
  return {x:p.x+cos(yaw)*lane,z:p.z-sin(yaw)*lane,yaw};
}
const count=Math.ceil(lap);
const headings=Array.from({length:count},(_,i)=>roadPoint(i*lap/count).yaw);
const heading=d=>headings[Math.floor(wrap(d)*count/lap)%count];
const diff=(x,y)=>atan2(sin(y-x),cos(y-x));
// Positive bends turn towards the driver's left.
export const bendAt=d=>diff(heading(d-6),heading(d+6))/12;
export function advice(d,speed){
  const near=heading(d),ahead=heading(d+clamp(speed*1.35,18,42));
  const bend=diff(near,ahead);
  return abs(bend)<.35?0:Math.sign(bend);
}
export const gates=['电子电工实验楼','中央大道北','计算机楼','两江南路','南门'].map(name=>({
  d:landmarks.get(name),label:name==='南门'?'南门圆庭':name
})).concat({d:lap,label:'终点'});
// Half-width strips. Drivers have to choose a line to collect energy.
export const strips=[[.071,-1.8],[.411,1.8],[.58,-1.8],[.926,1.8]].map(([f,lane])=>({d:f*lap,lane}));
export const paints=[0x138986,0xf29434,0xdb495e,0x5571d5,0x9170c3,0x99ba47];
export function grid(i){
  return {d:-Math.floor(i/2)*5.6-1,lane:i%2?1.44:-1.44,steer:0,slip:0,speed:0,
    energy:64,boost:false,brake:false,bump:0,flash:0,gate:0,strip:0,finish:0,accel:0};
}
export function rankRace(a,b){
  return Number(a.out)-Number(b.out)||(a.finish||Infinity)-(b.finish||Infinity)||b.d-a.d||a.index-b.index;
}

function driver(p,all){
  const ahead=advice(p.d,p.speed);
  const bend=max(abs(bendAt(p.d+6)),abs(bendAt(p.d+14)));
  const target=bend>.04?12.6:bend>.014?16.4:19.7+.73*(p.index%3);
  const pad=strips[p.strip%strips.length],until=pad.d+lap*Math.floor(p.strip/strips.length)-p.d;
  let lane=until<36?pad.lane:1.46*sin(p.index*4.7+p.d/54);
  if(ahead)lane=-1.9*ahead;
  for(const other of all){
    if(other===p||other.out||other.finish||abs(other.lane-lane)>2)continue;
    const ahead=gap(p.d,other.d);
    if(ahead<=0||ahead>12)continue;
    lane=other.lane<0?1.92:-1.92;
  }
  return {x:clamp((lane-p.lane)*.49-p.slip*.12,-1,1),y:p.speed>target?.32:1,
    brake:p.speed>target+2.4,fast:!ahead&&p.speed>16&&p.energy>20&&sin(p.d/28+p.index)>.2};
}
function drive(p,input,dt,laps,time){
  const {x,y,fast,brake}=input;
  const before=p.speed,curve=bendAt(p.d+1.5);
  p.boost=!!(fast&&p.energy>0&&y>.4&&!brake&&before>3);
  p.energy=max(0,p.energy-(p.boost?29:0)*dt);
  p.brake=brake||y<0;
  const limit=brake?0:y*(y<0?5:p.boost?31.5:22);
  const force=brake?19:before*y<0?15:!y?3.6:p.boost?12.8:8.4;
  p.speed+=clamp(limit-before,-dt*force,dt*force);
  // Steering assists hold the road's tangent. Lateral inertia carries a
  // fast car outward in the bends, so braking and taking the apex matter.
  p.steer+=(x-p.steer)*(1-Math.exp(-dt*9));
  const outward=curve*p.speed*p.speed*.66;
  // Let a stationary driver pull out of a queue even when the car in front
  // still blocks forward motion. No steering drift with the throttle up.
  const laneSpeed=before>=0&&y>0?max(3.6*y,p.speed):p.speed;
  const lateral=clamp(p.steer*laneSpeed*.42,-8,8);
  p.slip+=(lateral-p.slip)*(1-Math.exp(-dt*(brake?3.2:5.8)))+outward*dt;
  p.lane+=p.slip*dt;
  p.bump=max(0,p.bump-dt);p.flash=max(0,p.flash-dt);
  if(abs(p.lane)>3.08){
    p.lane=3.08*Math.sign(p.lane);
    if(!p.bump)p.speed*=.64;
    p.speed*=1-dt*.72;p.slip*=-.33;p.bump=.44;
  }
  p.accel=clamp((p.speed-before)/dt,-9,6);
  const distance=(p.speed+before)*.5*dt/(1+clamp(curve*p.lane,-.23,.23));
  p.d=max(-19,p.d+distance);
  if(p.d<=-19&&p.speed<0)p.speed=p.accel=p.slip=0;
  const pad=strips[p.strip%strips.length],line=pad.d+lap*Math.floor(p.strip/strips.length);
  if(p.d>=line){
    const hit=abs(p.lane-pad.lane)<1.52;
    if(p.sectors)p.sectors.pads[p.strip]=hit;
    if(hit){p.energy=min(100,p.energy+38);p.flash=.92}
    p.strip++;
  }
  const next=gates[p.gate%gates.length].d+lap*Math.floor(p.gate/gates.length);
  if(p.d>=next){
    const crossing=max(.001,time-dt*(p.d-next)/max(.0001,distance));
    if(p.sectors)p.sectors.times[p.gate]=Math.round(crossing*1000);
    p.gate++;
    if(p.gate===laps*gates.length){
      p.finish=crossing;
      p.d=next;p.speed=p.slip=0;p.boost=false;
    }
  }
}
export function raceStep(g,inputs,dt){
  const all=g.players;
  for(const p of all){
    if(p.out||p.finish)continue;
    drive(p,p.bot?driver(p,all):inputs[p.index],dt,g.laps,g.elapsed);
  }
  // Soft side contact, no elimination or permanent block at the guardrail.
  for(const a of all)for(const b of all){
    if(a.index>=b.index||a.out||b.out||a.finish||b.finish)continue;
    // Track position wraps when lapping another driver. Overall progress
    // stays unwrapped so contact can never move either car a lap ahead.
    const offset=gap(a.d,b.d),dd=abs(offset),dx=abs(a.lane-b.lane);
    if(dd>=4.46||dx>=1.91)continue;
    if(dd>3.36&&dx<1.66){
      const front=offset<0?a:b,rear=front===a?b:a;
      rear.d=max(-19,rear.d+dd-4.47);
      rear.speed=min(rear.speed,front.speed);
      front.speed=max(front.speed,0);
      if(!rear.steer)rear.slip+=Math.sign(rear.lane||1)*dt*2;
    }else{
      const push=(1.92-dx)*.51*Math.sign(a.lane-b.lane||1);
      a.lane=clamp(a.lane+push,-3.08,3.08);b.lane=clamp(b.lane-push,-3.08,3.08);
    }
  }
  if(!g.finishGrace&&all.some(p=>p.finish)){
    g.finishGrace=true;g.left=min(g.left,20);
  }
  return all.every(p=>p.finish||p.out);
}
