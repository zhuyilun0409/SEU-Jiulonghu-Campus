import {campusPoint,inlay} from '../library-plan.js';

// Follow the outer stone ring around the fountain. Keep the wet coping
// and the two rows of raised planters outside even the innermost lane.
const square=Array.from({length:111},(_,i)=>{
  const u=110-i*2,abs=Math.abs(u);
  const ramp=Math.min(1,Math.max(0,(110-abs)/28));
  const arc=abs<25.5?.5+.5*Math.cos(Math.PI*u/25.5):0;
  const [x,,z]=campusPoint(u,0,132.91+1.12*ramp+15.29*arc);
  return [x,z,1];
});

// Campus metres. Follow the carriageway from Taoyuan, turn at the
// teaching block, pass the library and turn into Jizhong's south forecourt.
// Align the final axis with lectureDoor.
const route=[
  [505.49,-157],[523.61,-89],[540.62,-24.1,12],[544.3,3.7],[549.9,97.1,19],
  [402.4,107.2],[326.4,111.54,15],[261,116.9],...square,
  [-250.5,147.9],[-323.52,152.4,8.6],[-325.39,122.8]
];
const samples=[];
let length=0;
function append(x,z){
  const last=samples.at(-1);
  if(last)length+=Math.hypot(x-last.x,z-last.z);
  samples.push({x,z,d:length});
}
for(const [i,[x,z,r=4]] of route.entries()){
  if(i===0||i===route.length-1){append(x,z);continue}
  const trim=([a,b])=>{
    const n=Math.min(.44,r/Math.hypot(a-x,b-z));
    return [x+(a-x)*n,z+(b-z)*n];
  };
  const [a,b]=trim(route[i-1]),[c,e]=trim(route[i+1]);
  for(let j=0;j<=24;j++){
    const t=j/24,u=1-t;
    append(a*u*u+2*x*t*u+c*t*t,b*u*u+2*z*t*u+e*t*t);
  }
}
export const rushLength=length;
const east=samples.find(p=>p.x<81).d,west=samples.find(p=>p.x< -64).d;
export const fountainD=samples.find(p=>p.x<9.5).d;
export const plazaBlend=d=>Math.max(0,Math.min(1,(d-east+4)/4,(west+4-d)/4));
export function roadHeight(d){
  const pool=Math.max(0,Math.min(1,(27-Math.abs(d-fountainD))/4));
  return .273+plazaBlend(d)*.172+pool*(inlay.y-.43);
}
export const laneWidth=2.24;
export const stages=[
  {d:0,label:'桃园',note:'教学区方向'},
  {d:238,label:'教学区',note:'转向图书馆'},
  {d:618,label:'图书馆南广场',note:'沿湖向西'},
  {d:958,label:'纪忠楼',note:'南门打卡'}
];
export const stageAt=d=>stages.findLastIndex(s=>s.d<=d);
function at(d){
  let lo=0,hi=samples.length-1;
  while(lo+1<hi){
    const j=(hi+lo)>>1;
    if(samples[j].d>d)hi=j;else lo=j;
  }
  const a=samples[lo],b=samples[hi],t=(d-a.d)/(b.d-a.d);
  return {x:a.x+t*(b.x-a.x),z:a.z+t*(b.z-a.z)};
}
export function rushPoint(d,lane=0){
  const p=at(d),a=at(d-.72),b=at(d+.72);
  const yaw=Math.atan2(a.x-b.x,a.z-b.z);
  const width=laneWidth-.16*plazaBlend(d)-.35*Math.max(0,Math.min(1,(d-length+39)/20));
  return {x:p.x+Math.cos(yaw)*lane*width,y:roadHeight(d),z:p.z-Math.sin(yaw)*lane*width,yaw};
}
