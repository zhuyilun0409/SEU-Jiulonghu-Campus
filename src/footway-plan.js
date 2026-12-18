import {axis,promenade,campusPoint} from './library-plan.js';
import {diningView} from './taobei-plan.js';
// The crossing opposite classroom building 1 is skewed relative to the façade.
export const schoolAxis=[345.56,75.95,-.047];
export const bikeSheds=[
  [...diningView(25.51,10.8),5,'桃园北食堂'],
  [388.16,69.38,.063,4,'教一东侧'],
];
// A continuous forecourt connects both the school pavement and the cycle path.
export const shedApron=[2.02,3.116,19.196,2.64];
export function footwayOffset(x,z){
  if(x<334||x>357||z<76.7||z>104.7)return 0;
  const u=x-345.56+.047*(z-75.95);
  return Math.abs(u)<7.76?(u>0?8.32:-8.32)-u:0;
}
export function clearPaving(bytes){
  const [x,z,a]=bikeSheds[1],[u,v,w,d]=shedApron;
  const front=[x+Math.cos(a)*u+Math.sin(a)*v,z-Math.sin(a)*u+Math.cos(a)*v,a,w+.38,d+.42];
  const [px,,pz]=campusPoint(promenade.u,0,promenade.v);
  const boxes=[[px,pz,axis,promenade.w+.4,promenade.d+.4],front,[345,89,-.047,4.75,28.93],...bikeSheds.map(([x,z,a,n])=>[x,z,a,n*2.25+1,4.1])];
  for(const [x,z,a,w,d] of boxes){
    const c=Math.cos(a),s=Math.sin(a),r=Math.max(w,d)*.55+1;
    for(let j=Math.floor((z+800-r)*2);j<(z+800+r)*2;j++)for(let i=Math.floor((x+900-r)*2);i<(x+900+r)*2;i++){
      const dx=(i+.5)/2-900-x,dz=(j+.5)/2-800-z;
      if(Math.abs(dx*c-dz*s)<w*.5&&Math.abs(dx*s+dz*c)<d*.5)bytes[j*4096+i]=0;
    }
  }
}
