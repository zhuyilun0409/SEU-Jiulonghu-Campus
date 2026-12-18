import {taobei,diningPoint as food} from '../taobei-plan.js';
// Times below are the game's timetable, shared with the passing bell.
import {campus} from '../taoyuan-plan.js';
import {shoreWalks} from '../lake-trails.js';
import {dress} from './crowd.js';
const {cos,sin,hypot,PI,atan2}=Math;
export const passingBells=[575,700,925,1055,1250];
const within=(h,a,b)=>h>=a&&h<b;
export function rhythms(hour){
  const night=hour<5.7||hour>=22.45,breakTime=passingBells.some(m=>Math.abs(hour*60-m)<15);
  const meal=within(hour,6.75,8.21)||within(hour,11.2,13.14)||within(hour,16.96,18.85);
  const classes=breakTime||within(hour,7.38,8.15)||within(hour,13.39,14.2)||within(hour,18.3,19.06);
  const sport=within(hour,5.8,8.1)||within(hour,15.87,21.3);
  return {
    core:1,walk:night?.065:classes||meal?1:.667,run:night?0:sport?1:.28,
    bike:night?.039:classes||meal?1:.61,queue:meal?1:0,
    class:classes?1:night?0:within(hour,7,21.5)?.38:.12,
    garden:night?.09:within(hour,16,21)?1:.61,residence:night?.12:meal?1:.665,
    hall:night?0:meal?1:.32,library:night?.082:.84
  };
}
const orient=(x,z,a)=>(u,v)=>[x+cos(a)*u+sin(a)*v,z-sin(a)*u+cos(a)*v];
const school=orient(345.56,75.95,-.047);
function path(points,loop=false){
  if(loop)points=[...points,points[0]];
  const edges=[];
  let len=0;
  for(let i=1;i<points.length;i++){
    const [x,z]=points[i-1],[x1,z1]=points[i],dx=x1-x,dz=z1-z,d=hypot(dx,dz);
    if(d<.001)continue;
    edges.push({x,z,dx:dx/d,dz:dz/d,start:len,end:len+d});len+=d;
  }
  return {len,edges,loop};
}
function sample(r,distance,side,reverse=false){
  const route=r.route;
  let k=r.edge;
  if(!k||k.start>distance||k.end<distance){
    let lo=0,hi=route.edges.length-1;
    while(lo<hi){
      const m=(lo+hi)>>1;
      if(route.edges[m].end<distance)lo=m+1;
      else hi=m;
    }
    k=r.edge=route.edges[lo];
  }
  r.px=k.x+k.dx*(distance-k.start)-k.dz*side;
  r.pz=k.z+k.dz*(distance-k.start)+k.dx*side;
  r.yaw=atan2(-k.dx,-k.dz)+(reverse?PI:0);
}
// Parallel cycle lanes joined by half turns, avoiding an instant 180° flip.
function cycling(points,width){
  const contour=[];
  for(const line of [points,[...points].reverse()]){
    for(let i=0;i<line.length;i++){
      const [x,z]=line[i],a=line[Math.max(i-1,0)],b=line[Math.min(i+1,line.length-1)];
      const t=atan2(b[1]-a[1],b[0]-a[0]);
      contour.push([x-width*sin(t),z+width*cos(t)]);
      if(i===line.length-1)for(let j=1;j<22;j++){
        const angle=t+PI*.5-PI*j/22;
        contour.push([x+width*cos(angle),z+width*sin(angle)]);
      }
    }
  }
  return path(contour,true);
}
export const tracks=[
  ['桃园田径场',970,-276,.02,42],['梅园田径场',972,435,.02,42],['橘园田径场',-376,720,.063,38]
];
function track([,x,z,a,len],lane){
  const at=orient(x,z,a),p=[],radius=32.91+1.211*lane;
  for(const d of [1,-1])for(let i=0;i<=72;i++){
    const t=-PI*i/72;
    p.push(at(d*radius*cos(t),d*(-len+radius*sin(t))));
  }
  return path(p,true);
}
export function routines(footpaths,random){
  const people=[];
  const next=(data)=>{
    const r={id:people.length,day:random(),phase:0,offset:0,cruise:0,look:Math.floor(random()*4),
      role:'walk',activity:'walk',...data};
    dress(r);people.push(r);
  };
  function walking(route,count,width=.73,activity='walk'){
    const {len}=route;
    if(len<6)return;
    for(let j=0;j<count;j++){
      const forward=j%2===0,speed=activity==='garden'?1+.23*random():1.17+.41*random();
      const at=len*(.28+j+.398*random())/count;
      next({route,cruise:speed,offset:(random()*.66+.28)*width,phase:forward?at:2*len-at,activity,
        day:(j+.287)/count,taoyuan:activity==='residence',
        look:activity==='class'||activity==='library'?(j%3===0?8+(j%2):(j+1)%4):Math.floor(random()*4)});
    }
  }
  function still(a,yaw,activity,look=3,day=.11){
    next({a,yaw,activity,look,day,phase:people.length});
  }
  // Always available for directions, including immediately after a teleport.
  still([8.15,116.85],0,'core',2,0);
  for(const [a,b] of footpaths){
    walking(path([a,b]),Math.ceil(hypot(a[0]-b[0],a[1]-b[1])/57),.284);
  }
  for(const u of [-7.4,8.1]){
    walking(path([[u+4,83],[u+6.5,127]]),4,.84,'library');
    walking(path([[u-17,-298],[u-11,-164]]),4,.82,'garden');
  }
  walking(path([[-26,95],[33,91]]),5,.82,'library');
  walking(path([[-18,87],[38,83]]),4,.61,'library');
  still([-8.47,94.6],-1.45,'library',8);
  still([-7.26,94.45],1.67,'library',3);
  walking(path([campus(0,56.3),campus(0,4)]),6,1.17,'residence');
  walking(path([campus(-55,.685),campus(55,.685)]),7,.502,'residence');
  walking(path([campus(-16,1),campus(-16,-19)]),2,.628,'residence');
  walking(path([campus(5,1.818),campus(54,1.818)]),3,.32,'residence');
  // Two approach aisles leave the centre of the crossing available to ride.
  walking(path([school(0,-1.02),school(0,22.4),school(.11,27.27)]),9,1.37,'class');
  walking(path([school(-23.4,-.471),school(22.2,-.471)]),6,.464,'class');
  still(school(3.33,.69),-1.776,'class',1);
  still(school(4.44,.984),1.162,'class',8);
  walking(path([[400.3,52.6],[402.25,95.82]]),5,.614,'class');
  // Lunch queue under the sheltered western section, clear of the stairs.
  for(let i=0;i<13;i++){
    next({role:'queue',activity:'queue',phase:i,offset:(random()-.5)*.284,cruise:1.16,day:0,
      look:[0,3,1,2,9,1,3,0,8,0,3,1,2][i]});
  }
  walking(path([food(-21,6.98),food(-7.25,7.4),food(5,7.05),food(13.67,7.82)]),5,.686,'hall');
  walking(path([food(-16.93,-2.32),food(-16.634,7.96)]),2,.48,'hall');
  walking(path([food(-14.71,-1.86),food(-14.3,10.44)]),2,.411,'hall');
  for(const points of shoreWalks){
    const lane=path(points);
    walking(lane,Math.ceil(lane.len/19),.728,'garden');
  }
  // Groups train in separate lanes on the measured oval of each field.
  for(const trackData of tracks){
    for(let k=0;k<4;k++){
      const lane=track(trackData,[1,2,4,6][k]),n=[5,6,4,3][k],v=[3.37,3.56,2.87,2.655][k];
      for(let j=0;j<n;j++){
        const phase=((j+.08+.27*k)/n%1)*lane.len;
        next({activity:'run',role:'run',venue:trackData[0],look:4+(j+k)%2,phase,day:(j+.295)/n,
          route:lane,cruise:v,offset:0});
      }
    }
  }
  for(const [line,width,n] of [
    [[[271.4,116.1],[353.72,110.37],[401.75,107.06],[487.4,101.19],[543.21,97.43]],2.62,14],
    [[[473.5,-277.19],[489.22,-217],[498.23,-185],[501.49,-176],[503.06,-169],[504.11,-161],[513.92,-123],[541.94,-15],[544.1,1.21],[549.9,92.7]],1.495,17],
    [[[-237.7,-96.13],[-180.9,-99.78],[-132.42,-102.61]],2.1,7],
    [[[491.7,-290.27],[557.31,-309.14],[589.5,-318.38],[644.12,-332.86],[678.5,-340.73]],2.81,10]
  ]){
    const route=cycling(line,width);
    for(let j=0;j<n;j++)next({role:'bike',activity:'bike',route,look:6+j%2,
      phase:route.len*(j+.33+.311*random())/n,cruise:4.31,day:((j*3+Math.floor(j/4))%n+.377)/n});
  }
  const forecourt=orient(0,0,.063);
  const trackEast=cycling([forecourt(-67,115.72),forecourt(66,115.72)],1.69);
  for(let j=0;j<6;j++)next({role:'bike',activity:'bike',route:trackEast,look:6+j%2,
    phase:trackEast.len*(j+.282)/6,cruise:3.244,day:(j+.1)/6,terrace:true});
  return people;
}
// At the head of the line a student crosses the door threshold and
// re-emerges through the other door. Nobody warps from front to back.
const leaving=path([food(-5.89,-3.264),food(-5.89,-4.08),food(-3.83,-4.08),
  food(-3.55,.65),food(-3.23,6.91),food(-3.56,8.54),food(-4.31,9.07),
  food(-5.3,8.75),food(-5.229,5.448)]);
export function where(r,time){
  r.speed=r.cruise;
  if(r.a){[r.px,r.pz]=r.a;return}
  if(r.activity==='queue'){
    // A wave of small steps progresses along the line every few seconds.
    const step=(time/4.85+13-r.phase)%13,u=Math.min(1,(step%1)*4.43),smooth=u*u*(3-2*u);
    r.returning=step>=9;
    if(r.returning){
      const route=leaving,d=route.len*(step-9)/4;
      r.route=route;r.speed=route.len/(4*4.85);
      sample(r,d,0);
      r.outOfSight=d>.741&&d<3.119;
      return;
    }
    r.outOfSight=false;
    const p=8-Math.floor(step)+1-smooth;
    const v=-3.264+p*.968,x=-5.89+.128*Math.max(v-.36,0)+r.offset;
    [r.px,r.pz]=food(x,v);r.yaw=taobei[2]+(v>.36?.125:0);
    r.speed=u>=1?0:6*u*(1-u)*.884;
    return;
  }
  const {len,loop}=r.route,run=time*r.cruise+r.phase;
  if(loop){sample(r,run%len,r.offset);return}
  const u=run%(2*len),d=len-Math.abs(len-u),end=Math.min(d,len-d),reverse=u>len;
  const enter=Math.min(1,end/1.066);
  let side=r.offset*(reverse?-1:1);
  if(enter<1){
    const k=enter*PI/2;
    side*=sin(k);
    r.speed*=.58+.42*sin(k);
  }
  sample(r,d,side,reverse);
}
