import {lakeRide} from '../lake-ride.js';

// Leave the full cycle lane and the building thresholds clear. The search
// pin lands a short walk in front of the slot, facing its envelope emblem.
const locations=[['桃园',18,-2.7],['教一',900,3.08],['图书馆',1253,-3.07]];
export const mailStops=locations.map(([area,m,d],leg)=>{
 const {x,z,yaw}=lakeRide.at(m),a=yaw-Math.sign(d)*1.04;
 const u=x+Math.cos(yaw)*d,v=z-Math.sin(yaw)*d;
 // Offset the landing point from the sight line. Arriving directly in
 // line puts the student's torso in front of the whole box.
 const lateral=1.51*Math.sign(d);
 return {area,leg,x:u,z:v,yaw:a,pin:[area+' · 湖畔邮筒',
   u+2.08*Math.sin(a)+lateral*Math.cos(a),v+2.08*Math.cos(a)-lateral*Math.sin(a),a]};
});
export function postAt(point){
 if(point.y>1.48||point.y<-.1)return null;
 for(const stop of mailStops)if((stop.x-point.x)**2+(stop.z-point.z)**2<3.24**2)return stop;
 return null;
}
