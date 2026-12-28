import * as T from 'three';
import {pieces,blob,panelTexture} from '../party/art.js';
import {lakeRide} from '../lake-ride.js';
import {direction} from './rider.js';

const {sin,cos,PI,abs,min,max}=Math,{clamp,smoothstep,lerp}=T.MathUtils;
export const teal=0x12d8c0,red=0xff7546,gold=0xffd260;
const trim=0xffdf90,ivory=0xfff4d8;
function mesh(parent,geometry,material,x=0,y=0,z=0){
 const o=new T.Mesh(geometry,material);o.position.set(x,y,z);parent.add(o);return o;
}
const lit=(color,props)=>new T.MeshBasicMaterial({color,...props,toneMapped:false});
const shadow=(parent,w,h)=>{const q=mesh(parent,new T.PlaneGeometry(w,h),blob(),0,.012,0);q.rotation.x=-PI/2;return q};
export function cycleShadow(parent,w,h,y){
 const spot=shadow(parent,w,h);spot.position.y=y;return spot;
}
export function letterbox(parent,color){
 const k=pieces(),body=color===red?0xcb4431:0x037469,dark=color===red?0x923225:0x155250;
 k.round(0,.043,0,.271,.322,.086,dark);
 k.round(0,.117,0,.203,.24,.082,trim);
 k.round(0,.41,0,.105,.126,.58,body);
 for(const v of [.217,.608])k.round(0,v,0,.125,.125,.04,trim);
 k.box(0,.907,0,.67,.526,.442,body);
 k.box(0,.69,0,.708,.093,.474,dark);
 k.add(new T.CylinderGeometry(.235,.235,.684,16,1,false,0,PI).rotateZ(-PI/2).translate(0,1.141,0),body);
 k.box(0,1.161,0,.712,.068,.502,trim);
 k.box(0,1.031,.233,.524,.116,.055,trim);
 k.box(0,1.023,.267,.45,.06,.02,0x19313a);
 k.box(0,.861,.232,.22,.119,.034,ivory);
 for(const sign of [-1,1])k.add(new T.BoxGeometry(.146,.019,.022).rotateZ(.51*sign).translate(.056*sign,.897,.255),body);
 k.solid(parent,'湖畔邮筒');
 shadow(parent,1.5,1.18);
}
function badge(color,seal){
 return panelTexture(256,256,c=>{
   c.translate(128,128);const ink='#'+color.toString(16).padStart(6,'0');
   const ring=(r,col,w=0)=>{
     c.beginPath();c.arc(0,0,r,0,2*PI);
     if(w){c.lineWidth=w;c.strokeStyle=col;c.stroke()}else{c.fillStyle=col;c.fill()}
   };
   const grad=c.createRadialGradient(0,0,20,0,0,126);
   grad.addColorStop(0,ink+'f0');grad.addColorStop(.72,ink+'bb');grad.addColorStop(1,ink+'00');
   ring(126,grad);ring(96,'#0a202efa');ring(94,ink,10);ring(87,'#fff8d4',4);
   c.fillStyle='#fff8d4';c.beginPath();c.roundRect(-51,-32,102,65,7);c.fill();
   c.strokeStyle='#183b41';c.lineWidth=6;c.beginPath();c.moveTo(-53,-28);c.lineTo(0,8);c.lineTo(53,-28);c.stroke();
   if(seal){c.translate(21,19);ring(24,'#814125');ring(20,'#ffc554');ring(14,'#ab5e39',2);ring(7,'#fff9d9')}
 });
}
export function mailbox(root,side){
 const stand=new T.Group(),tag=new T.Group();
 const color=side===1?teal:red,d=side===1?-1:1;
 root.add(stand,tag);letterbox(stand,color);
 const badges=[0,1].map(seal=>mesh(tag,new T.PlaneGeometry(1.74,1.74),
   lit(0xffffff,{map:badge(color,seal),transparent:true,depthWrite:false})));
 const glow=mesh(tag,new T.RingGeometry(.665,.729,56),lit(color,{transparent:true,depthWrite:false}),0,0,.02);
 const mark=mesh(tag,new T.RingGeometry(.88,.916,56),lit(ivory,{transparent:true,depthWrite:false}),0,0,.021);
 const pedal=mesh(stand,new T.RingGeometry(.395,.433,40),lit(color,{transparent:true,depthWrite:false}),0,.02,0);
 pedal.rotation.x=-PI/2;
 function show(e,h,delta,window,perfect,hit,age,cam){
   stand.visible=tag.visible=!!e;
   if(!e)return;
   const angle=direction(e.m),pos=lakeRide.at(e.m);
   const x=pos.x+cos(angle)*d*2.04,z=pos.z-sin(angle)*d*2.04;
   stand.position.set(x,h,z);stand.rotation.y=angle-.19*d;
   tag.position.set(x,h+2+.07*sin(delta*.079),z);tag.quaternion.copy(cam.quaternion);
   badges[0].visible=!e.seal;badges[1].visible=e.seal;
   const inTime=abs(delta)<=window,centre=abs(delta)<=perfect;
   const tone=hit||centre?gold:color;
   mark.material.color.setHex(inTime?tone:ivory);
   mark.material.opacity=.88;
   mark.scale.setScalar(.75+.69*clamp(delta/88,0,1));
   glow.material.opacity=centre?1:inTime?.93:.56;
   glow.material.color.setHex(tone);
   glow.scale.setScalar(hit?1+age*.035:1);
   glow.visible=!hit||age<19;
   if(hit)glow.material.opacity=clamp(1-age/19,0,1);
   mark.visible=!hit;
   if(hit)badges.forEach(b=>b.visible=false);
   if(age>20)tag.visible=false;
   pedal.material.color.setHex(tone);
   pedal.scale.setScalar(.99+.12*sin(delta*.14));
 }
 return {stand,tag,show};
}


const vec=()=>new T.Vector3();
function glider(root,accent){
 const pos=[],colors=[];
 const a=[0,0,-.41],b=[0,-.104,.25],c=[0,.019,.18];
 const col=new T.Color();
 function face(u,v,w,color){
   pos.push(...u,...v,...w);col.setHex(color);
   for(let j=0;j<3;j++)colors.push(col.r,col.g,col.b);
 }
 for(const d of [-1,1]){
   const z=[.365*d,-.036,.28],k=[.045*d,0,.19],edge=[.285*d,-.02,.168];
   face(a,b,k,0x617382);face(a,c,k,accent);face(a,k,edge,0xfff9da);face(a,edge,z,accent);face(k,edge,z,0xffd88c);
 }
 const geom=new T.BufferGeometry();
 geom.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 geom.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 return mesh(root,geom,lit(0xffffff,{vertexColors:true,side:T.DoubleSide}));
}
export function flightTime(e,r,course){
 const travel=course.ticks[e.m-course.from]-r.time;
 return clamp(Math.round(.79*travel),13,44);
}
// Position and orientation come from the server tick, so high-refresh screens,
// queued packets and the 30 FPS option see the same arc.
export function paper(root,index){
 const plane=glider(root,index?0xf47057:0x28b995);
 const flare=mesh(root,new T.RingGeometry(.232,.279,40),lit(gold,{transparent:true,depthWrite:false}));
 const n=21,points=new T.BufferGeometry(),xy=new T.BufferAttribute(new Float32Array((n+1)*6),3);
 const indices=[];
 for(let i=0;i<n;i++){const j=i*2;indices.push(j,j+1,j+2,j+2,j+1,j+3)}
 points.setIndex(indices);points.setAttribute('position',xy);
 const ribbon=mesh(root,points,lit(gold,{transparent:true,opacity:.84,depthWrite:false,side:T.DoubleSide}));
 ribbon.frustumCulled=false;
 const scraps=new T.InstancedMesh(new T.BoxGeometry(.079,.122,.01),lit(0xffffff),22);
 scraps.frustumCulled=false;root.add(scraps);
 const tint=new T.Color(),o=new T.Object3D();
 for(let i=0;i<scraps.count;i++)scraps.setColorAt(i,tint.setHex([gold,ivory,teal,0xff9e6f][i%4]));
 const from=vec(),to=vec(),temp=vec(),next=vec(),right=vec();
 function draw(t,p,course,mail,seat,terrain,cam){
   plane.visible=scraps.visible=flare.visible=ribbon.visible=false;
   const r=p.results.at(-1);
   if(!r||!r.side||t-r.time>82)return;
   const e=mail[p.index-1],d=r.side===1?-1:1,span=flightTime(e,r,course);
   const close=t-r.time-span,part=clamp((t-r.time)/span,0,1);
   const m=course.metre(r.time+3),q=lakeRide.at(m),a=direction(m),end=lakeRide.at(e.m),b=direction(e.m);
   const side=seat+.51*d;
   from.set(q.x+cos(a)*side-.34*sin(a),terrain(m)+1.49,q.z-sin(a)*side-.34*cos(a));
   to.set(end.x+cos(b)*d*2.04,terrain(e.m)+1.95,end.z-sin(b)*d*2.04);
   if(!r.hit)to.y+=1.9;
   const bend=r.perfect?1.35:.89;
   function along(f,v){
     const h=sin(PI*f);
     v.lerpVectors(from,to,f);v.y+=h*bend;
     v.x+=cos(a)*d*h*.69;v.z-=sin(a)*d*h*.69;
     return v;
   }
   if(part<1){
     plane.visible=true;
     along(part,plane.position);plane.lookAt(along(part+.012,next));plane.rotateY(PI);
     plane.rotateZ(-d*(.52+part*.7+sin(PI*part*2)*.36));
     plane.scale.setScalar((r.wind?1.52:1.16)*min(1,.1+7*part));
   }
   if(close<13){
     ribbon.visible=true;ribbon.material.color.setHex(r.perfect?gold:index?red:teal);
     ribbon.material.opacity=.85*(1-smoothstep(close,0,13));
     right.setFromMatrixColumn(cam.matrixWorld,0);
     for(let i=0;i<=n;i++){
       const f=i/n,u=max(0,part-(1-f)*.47);
       along(u,temp);const w=f*.054*(r.wind?2:1)*min(1,u*9);
       xy.setXYZ(i*2,temp.x-w*right.x,temp.y-w*right.y,temp.z-w*right.z);
       xy.setXYZ(i*2+1,temp.x+w*right.x,temp.y+w*right.y,temp.z+w*right.z);
     }
     xy.needsUpdate=true;
   }
   if(close>=0&&close<32&&r.hit){
     const f=close/32;
     scraps.visible=true;flare.visible=true;flare.position.copy(to);
     flare.quaternion.copy(cam.quaternion);flare.material.opacity=1-f;
     flare.scale.setScalar(1+f*5.9);flare.material.color.setHex(r.perfect?gold:teal);
     for(let i=0;i<scraps.count;i++){
       const angle=i*2.4,rad=(.18+1.7*f-f*f*.56)*(1-.16*(i%3))*(r.perfect?1.23:1);
       o.position.copy(to).addScaledVector(right,rad*cos(angle));o.position.y+=(sin(angle)+.4)*rad-f*f;
       o.position.z+=.47*sin(i*11)*f;
       o.rotation.set(i+f*6,angle+f*3,i*.3+f*8);o.scale.setScalar(1-f*f);
       o.updateMatrix();scraps.setMatrixAt(i,o.matrix);
     }
     scraps.instanceMatrix.needsUpdate=true;
   }
 }
 return draw;
}


// Three small, static walk-up points. Hide the group during a delivery
// so a permanent box can never be confused with a scoring target.
export function campusMail(ctx,stops){
 const root=new T.Group();root.name='湖畔邮筒';ctx.scene.add(root);
 for(const {x,z,yaw,area} of stops){
   const y=ctx.ground(x,z,1.4)??.145;
   const box=new T.Group();root.add(box);box.name=area+' · 邮筒';box.position.set(x,y+.011,z);box.rotation.y=yaw;
   letterbox(box,red);
   ctx.postObstacle(x,y,z);
 }
 return root;
}
