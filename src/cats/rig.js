import * as T from 'three';
import {paintCoat} from './coat.js';
import {mittens,ivory} from './guide.js';
import {group,sculpt} from './shape.js';
import {face} from './face.js';
import {disposeTree} from '../lawn/props.js';

const {sin,cos,sqrt,PI,abs,min,max,pow}=Math;
const white=0xffffff;
function torso(body,cat,{fur,skin}){
 const part=sculpt(),chest=sculpt();
 part.net(26,16,(u,v)=>{
   const a=(u-.5)*2*PI,w=(v-.5)*PI;
   const width=pow(max(0,cos(w)),.62)*(1+.085*cos(v*PI*2));
   return [width*10*sin(a),width*11.87*cos(a)+sin(w),24.55*sin(w),white,u,v*.499];
 },true);
 part.mesh(body,fur,true);
 const bib=cat.pattern==='mottle'?cat.colors[0]:ivory(cat);
 chest.oval(bib,[0,4.12,16.56],[8.71,10.63,7.65],[-.33,0,0],20,15);
 const tag=sculpt();
 tag.oval(cat.colors[4],[0,2.06,-7.32],[9.64,1.75,8.41],[.206,0,0],22,11);
 tag.oval(0xffc150,[0,0,0],[2.19,2.26,1.85]);
 tag.oval(0x95612c,[0,-.59,1.68],[.41,.67,.32]);
 chest.mesh(body,skin,true);
 return tag.mesh(body,skin);
}
function paw(parent,cat,mats,s,front){
 const bone=group(parent,front?'前腿':'后腿'),toe=group(parent,'爪垫'),paw=sculpt();
 const leg=sculpt(),sock=mittens(cat),id=cat.pattern;
 const color=id==='tri'?(front?s===1?cat.colors[2]:cat.colors[0]:cat.colors[1]):cat.colors[0];
 leg.oval(color,[0,front?12.4:12.3,-.55],front?[4.33,8.85,4.68]:[5.68,11.57,7.72],[-.13,0,0]);
 leg.oval(color,[0,7.36,0],[3.22,6.86,3.31],[.062,0,0],12,9);
 leg.oval(sock,[0,3.32,.12],[3.06,4.65,3.18]);
 paw.oval(sock,[0,.33,1.51],[3.72,2.53,4.42]);
 for(let i=-1;i<=1;i++)paw.oval(sock,[i*1.94,-.55,4.26-.38*abs(i)],[1.46,1.55,1.76],null,8,5);
 paw.oval(0xdb9193,[0,-2.08,1.85],[2.05,.15,1.38],null,9,5);
 leg.mesh(bone,mats.skin,true);paw.mesh(toe,mats.skin);
 const up=new T.Vector3(0,1,0),d=new T.Vector3();
 return (joint,step,lift,rest,raise)=>{
   bone.position.set(s*(front?5.57:6.56+1.71*rest),lift+2.23,(front?13.82:-15.29)+step+rest*(front?1.33:10.47));
   toe.position.copy(bone.position);toe.rotation.set(-raise*1.47-.047*min(4,lift),s*.1,raise*.22);
   d.copy(joint).sub(bone.position);
   const length=d.length();
   bone.scale.y=max(.46,length/18.11);
   bone.quaternion.setFromUnitVectors(up,d.normalize());
   if(raise)bone.rotateX(-raise*.11);
 };
}
function tail(parent,cat,skin){
 const {colors:[base,stripe],pattern:id}=cat;
 const part=sculpt(),sides=10,steps=22;
 part.net(sides,steps,(s,t)=>{
   let col=base;
   if(t>.87)col=id==='black'||id==='mocha'?stripe:ivory(cat);
   else if(id==='tri'||id==='mottle')col=t<.5?cat.colors[2]:stripe;
   else if(id!=='snow'&&id!=='tux'&&(t*6%1>.55||id==='mocha'))col=stripe;
   return [sin(s*2*PI),cos(s*2*PI),-t,col];
 });
 const mesh=part.mesh(parent,skin,true),g=mesh.geometry,p=g.attributes.position;
 mesh.frustumCulled=false;
 p.setUsage(T.DynamicDrawUsage);
 const v=new T.Vector3(),b=new T.Vector3(),d=new T.Vector3(),x=new T.Vector3(),z=new T.Vector3();
 const up=new T.Vector3(1,0,0);
 return (t,rest,alert,start)=>{
   v.copy(start);
   for(let j=0,k=0;j<=steps;j++){
     const s=j/steps,a=-.44+1.98*sin(s*2.66)+.21*alert-.18*cos(t*2+s*5);
     const cx=.38*sin(t*2.42-3*s)+.18*cos(s*8+t);
     const bend=-2.81+4.21*s;
     d.set(cx*(1-rest)+sin(bend)*rest,sin(a)*(1-rest)-.49*rest,-cos(a)*(1-rest)+cos(bend)*rest).normalize();
     if(j)v.addScaledVector(d,39/steps);
     v.y=max(v.y,3.05);
     x.crossVectors(up,d).normalize();z.crossVectors(d,x).normalize();
     const r=(3.02-.55*s)*sqrt(min(1,11*(1-s)));
     for(let i=0;i<=sides;i++){
       const angle=i*PI*2/sides;
       b.copy(v).addScaledVector(x,r*cos(angle)).addScaledVector(z,r*sin(angle));
       p.setXYZ(k++,b.x,b.y,b.z);
     }
   }
   p.needsUpdate=true;g.computeVertexNormals();
 };
}

function contact(parent){
 const c=document.createElement('canvas');c.width=c.height=96;
 const g=c.getContext('2d'),rad=g.createRadialGradient(48,48,0,48,48,48);
 rad.addColorStop(0,'#191226ce');rad.addColorStop(.56,'#231c247a');rad.addColorStop(1,'#31251b00');
 g.fillStyle=rad;g.fillRect(0,0,96,96);
 const plane=new T.Mesh(new T.PlaneGeometry(47,79),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false}));
 plane.rotation.x=-PI/2;plane.position.y=.66;parent.add(plane);return plane;
}
export function kitten(cat){
 const root=new T.Group(),base=group(root,'脊柱'),spine=group(base,'肩背');
 root.name='寻猫手账 · '+cat.name;root.scale.setScalar(.01);
 root.userData.mirrorSkip=true;
 const mats={
   fur:new T.MeshStandardMaterial({map:paintCoat(cat),vertexColors:true,roughness:.88,emissive:0x201916}),
   skin:new T.MeshStandardMaterial({vertexColors:true,roughness:.79,emissive:0x201916}),
   trim:new T.MeshBasicMaterial({vertexColors:true})
 };
 const tag=torso(spine,cat,mats);
 const head=face(base,cat,mats),wag=tail(base,cat,mats.skin),shade=contact(root);
 const feet=[];
 for(const s of [-1,1])for(const front of [true,false])
   feet.push({s,front,update:paw(base,cat,mats,s,front)});
 const joint=new T.Vector3();

 function pose(t,p={}){
   const {sleep=0,rest=0,wash=0,stretch=0,leap=0,press=0,alert=0,run=0,phase=0,yaw=0,tilt=0,pitch=0}=p;
   const sit=max(rest,wash),bob=sin(phase*2)*run;
   const crouch=8.12*sleep+4.18*press;
   base.position.y=leap*31.5;
   shade.material.opacity=.63-.41*leap;
   shade.scale.y=1-sit*.31;shade.position.z=sit*4;
   spine.position.y=21.95-2.6*sit-crouch+bob*.8+sin(t*3.1)*.39+stretch*.87;

   spine.rotation.x=-.63*sit+.455*stretch-.26*leap-.037*bob;
   tag.position.set(0,1.06-5.71*sit-1.61*stretch-2.3*sleep-1.48*wash,25.1-2.17*sit-1.11*wash);
   const loc=(x,y,z)=>joint.set(x,y,z).applyQuaternion(spine.quaternion).add(spine.position);
   head.root.position.copy(loc(0,12.21+1.62*alert-6.8*sleep-2*stretch-3*wash,18.83+3*sleep+2.44*stretch));
   head.root.rotation.set(pitch+sleep*.29+wash*.229+.054*sin(t*2.21),yaw,-.08*sleep+wash*.26+tilt+.028*sin(t*2.2),'YXZ');
   const blink=max(sleep,min(1,(sin(t*1.254+1.27)-.991)*148),wash*.84);
   head.animate(t,blink,alert);
   for(const foot of feet){
     const {s,front}=foot;
     const a=phase+(s>0?PI:0)+(front?0:PI*1.13),fore=front?1:-1;
     const lift=front&&s===-1?wash:0;
     const joint=loc(s*(front?6.03:6.45),-1.14,front?13:-14.33);
     const step=run*10.1*cos(a)+fore*(17.7*leap+10.7*stretch)+(front?6.56*sleep:-.18)+7.4*lift;
     foot.update(joint,step,run*5.43*max(0,-sin(a))+4*leap+29.74*lift,rest,lift);
   }
   wag(t,sit,alert,loc(0,3,-18));
 }
 pose(0);
 return {root,pose,head:head.root,dispose:()=>disposeTree(root)};
}
