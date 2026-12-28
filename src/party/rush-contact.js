import {rushPoint} from './rush-route.js';

const {sin,cos,min,max,abs}=Math;
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=t=>{t=min(1,max(0,t));return t*t*(3-2*t)};
export const slideTime=.79;
export const slideAmount=p=>smooth((slideTime-p.slide)/.115)*smooth(p.slide/.157);
export const onBike=p=>p.boost>0&&!p.glide;
export const turnBank=p=>max(-.244,min(.244,p.side*.061));
export const magnetRange=2.65;

// The meshes and the simulation use the same road frame, bob and lean. The
// stem runs from lower legs to shoulders. Tucking a leg lifts its lower cap.
export function rushBody(p){
  const q=rushPoint(p.d,p.lane),duck=slideAmount(p),bike=onBike(p);
  const y=q.y+.014+p.y,lean=bike?0:.317*turnBank(p)*(1-.55*duck);
  const back=bike?-.035-.117*duck:-.02+.124*duck;
  const lo=bike?.54:mix(.43+.14*smooth(p.y/.58),.34,duck);
  const hi=bike?mix(1.31,.96,duck):mix(1.31,.64,duck);
  return {
    x:q.x+lean*cos(q.yaw)+back*sin(q.yaw),z:q.z-lean*sin(q.yaw)+back*cos(q.yaw),
    y:y+(lo+hi)*.5,lo:y+lo,hi:y+hi,yaw:q.yaw
  };
}
export function collectPose(o,t,body){
  const q=rushPoint(o.d,o.lane),badge=o.kind==='badge';
  const phase=1.87*t+o.d*.107;
  q.bob=badge?.075*sin(phase):.099*sin(t*3.46);
  q.y+=.014+(badge?o.y:.88)+q.bob;
  q.turn=badge?.633*sin(3.3*t+.171*o.d):0;
  q.roll=badge?.095*cos(phase):0;
  if(o.pull){
    const u=smooth((t-o.pull.start)/o.pull.duration);
    q.x=mix(q.x,body.x,u);q.z=mix(q.z,body.z,u);
    q.y=mix(q.y,body.y,u)+.18*sin(Math.PI*u);
  }
  return q;
}
// Sweep the actual relative movement over a simulation step. A spinning
// medal shows up to 28 cm of rim sideways, but much less along the road.
// The endcaps round off the feet and head, even while switching lanes.
function relative(body,token,power){
  const dx=token.x-body.x,dz=token.z-body.z,c=cos(body.yaw),s=sin(body.yaw);
  const a=token.turn+token.yaw-body.yaw;
  const rx=power?.55:.192+.267*abs(cos(a));
  const rz=power?.405:.247+.19*abs(sin(a)),ry=power?.48:.375;
  return [(dx*c-dz*s)/rx,(dx*s+dz*c)/rz,(body.lo-token.y)/ry,(token.y-body.hi)/ry];
}
export function touchesPickup(prev,body,from,to,power=false){
  const a=relative(prev,from,power),b=relative(body,to,power);
  const at=t=>mix(a[0],b[0],t)**2+mix(a[1],b[1],t)**2+
    max(0,mix(a[2],b[2],t),mix(a[3],b[3],t))**2<=1;
  if(at(0)||at(1))return true;
  const dx=b[0]-a[0],dz=b[1]-a[1],dot=a[0]*dx+a[1]*dz,length=dx*dx+dz*dz;
  // Each portion (stem, lower cap, upper cap) has a quadratic minimum.
  for(let i=1;i<4;i++){
    const dy=i===1?0:b[i]-a[i],den=length+dy*dy;
    if(den<1e-12)continue;
    const t=-(dot+a[i]*dy)/den;
    if(t>0&&t<1&&at(t))return true;
  }
  return false;
}
