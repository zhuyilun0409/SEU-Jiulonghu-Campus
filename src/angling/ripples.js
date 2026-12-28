import * as T from 'three';
import {pieces} from '../party/art.js';
import {nearest,targetIndex} from './model.js';
const {sin,cos,PI}=Math;
const {smoothstep}=T.MathUtils;
function shoalShape(){
 const p=pieces();
 p.add(new T.SphereGeometry(.11,9,6).scale(2.67,.043,.826),0xffffff);
 p.add(new T.ConeGeometry(.094,.205,4).rotateZ(Math.PI/2).scale(1,.04,1).translate(.271,0,0),0xffffff);
 p.add(new T.SphereGeometry(.107,8,4).scale(.53,.05,1.1).rotateY(-.12).translate(-.046,0,0),0xffffff);
 return p.geometry();
}
export function rippleField(root,level,motion,lite){
 const world=new T.Vector3(),dummy=new T.Object3D(),color=new T.Color();
 const impact=motion.impact.value;
 let at=0,delay=0,seed=74833;
 const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const batch=(geo,count,opacity=1,tint=0xffffff)=>{
   const mat=new T.MeshBasicMaterial({color:tint,transparent:true,opacity,depthWrite:false,side:T.DoubleSide});
   mat.forceSinglePass=true;
   const m=new T.InstancedMesh(geo,mat,count);
   m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(m);m.count=0;
   return m;
 };
 const circles=batch(new T.RingGeometry(.972,1,lite?38:64).rotateX(-PI/2),32,.62);
 const shadows=batch(shoalShape(),12,.56,0x113f43);
 const drops=batch(new T.OctahedronGeometry(1,0),lite?36:84,.86,0xefffff);
 const spray=Array.from({length:drops.instanceMatrix.count},()=>({life:0}));
 const put=(m,x,y,z,rx,ry,rz,yaw,col)=>{
   dummy.position.set(x,y,z);dummy.scale.set(rx,ry,rz);dummy.rotation.y=yaw;dummy.updateMatrix();
   m.setMatrixAt(m.count,dummy.matrix);if(col)m.setColorAt(m.count,color.set(col));m.count++;
 };
 const ring=(x,z,r,c,flat=1)=>put(circles,x,level+.026,z,r,1,r*flat,0,c);
 const wave=(x,z,r)=>{
   world.set(x,level,z).applyMatrix4(root.matrixWorld);
   const i=motion.tracks.value[at++%6];i.set(world.x,world.z,0,r);
   motion.wakeOrigin.value.set(world.x,world.z,1);
 };
 const splash=(x,z,mass)=>{
   wave(x,z,mass);motion.impulse.value.set(0,0);
   impact.set(world.x,world.z,0,mass);
   const max=Math.min(spray.length,Math.ceil((lite?31:68)*mass));
   for(let j=0;j<max;j++){
     const a=rng()*PI*2,r=rng()*mass*1.4,s=1.1+3.6*mass*rng(),d=spray[j];
     d.x=x;d.z=z;d.vx=cos(a)*r;d.vz=sin(a)*r;d.vy=s;
     d.t=0;d.life=.205*s;d.size=.014+.026*rng()*mass;
   }
 };
 function frame(g,dt,p,burst){
   const {phase,elapsed:t}=g;
   if(impact.w&&(impact.z+=dt)>3.43)impact.w=0;
   for(const q of motion.tracks.value)if(q.w&&(q.z+=dt)>2.04)q.w=0;
   delay-=dt;
   if(burst)splash(p.x,p.z,burst);
   circles.count=shadows.count=drops.count=0;
   const bright=0xfffddc,sea=0xabfff6,gold=0xffc149;
   circles.material.opacity=phase==='wait'?.38:phase==='bite'?.62:.76;
   if(phase==='ready'||phase==='load'){
     const aim=nearest(g);
     for(let i=0;i<2;i++){
       const s=g.shoals[i],x=sin(s.a)*s.r,z=-cos(s.a)*s.r,hit=targetIndex(g,g.aim,s.r)===i;
       const r=s.size*(g.assist?1.4:1);
       ring(x,z,r,hit?0x137c73:0x427780);
       ring(x,z,r-.071,hit?gold:sea);
       for(let j=0;j<4;j++){
         const a=t*(.61+j*.04)+j*1.84+sin(t*1.2+j)*.21;
         const u=x+cos(a)*(.82+j*.11),v=z-sin(a)*(.75+.16*j);
         put(shadows,u,level+.019,v,1.15+.3*i,1,1.15,-PI/2+a+.23*sin(7.4*t+j));
         const k=(.5*t+j*.21)%1;
         if(k<.65)ring(u,v,.18+k*.83,bright,.7);
       }
       if(hit&&aim===i)ring(x,z,1.59+.12*sin(t*4.2),gold);
     }
     const d=phase==='load'?g.distance:g.shoals[aim].r;
     const x=sin(g.aim)*d,z=-cos(g.aim)*d;
     ring(x,z,.47,bright);ring(x,z,.375,0x114750);
     for(let j=0;j<4;j++)ring(x+sin(g.aim)*(j+1)*.92,z+cos(g.aim)*(j+1)*.92,.047,bright);
   }else if(phase==='wait'||phase==='bite'||phase==='fight'){
     const battle=phase==='fight',bite=phase==='bite',swim=.95+.28*g.fish.power;
     const heading=battle?g.direct>0?3.27:-.18:.53+.86*sin(t*.74);
     put(shadows,p.x+(battle?0:.28*cos(t*2.1)),level+.012,p.z-(battle?0:.25*sin(t*2)),swim,1,swim,heading+.19*sin(15*t));
     if(delay<=0){wave(p.x,p.z,battle?.69:bite?.48:.25+.51*g.nibble);delay=battle?.18:.55}
     for(let i=0;i<3;i++){
       const k=(t*(battle?1.22:.66)+i/3)%1;
       ring(p.x,p.z,.089+k*(battle?1.22:.63),bite?gold:i===2?sea:bright);
     }
   }
   for(const d of spray){
     if(d.life<=0||(d.life-=dt)<=0)continue;
     const e=d.t+=dt,h=(d.vy-e*4.88)*e,s=d.size*smoothstep(d.life,0,.11);
     put(drops,d.x+d.vx*e,level+.048+h,d.z+d.vz*e,s,s*(1+3.2*d.life),s,0);
   }
   for(const mesh of [circles,shadows,drops]){
     mesh.visible=mesh.count>0;mesh.instanceMatrix.needsUpdate=true;
     if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
   }
 }
 function clear(){
   for(const q of motion.tracks.value)q.w=0;
   impact.w=0;motion.wakeOrigin.value.z=-1;
 }
 clear();return {frame,clear};
}
