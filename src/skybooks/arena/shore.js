import * as T from 'three';
import {batch,group,mesh,paint} from '../../range/geometry.js';
import {random} from '../../lantern/quill.js';
const {sin,cos,sqrt,PI}=Math;
// A second, much lower layer beneath the airborne books. All the static
// parts of the bridge, shoreline and reflections share one vertex-colour draw.
function bend(b,pts){
 const deck=0xe7bc87,rail=0x563243,red=0xb63c29;
 for(let i=1;i<pts.length;i++){
   const [a,z]=pts[i-1],[u,w]=pts[i];
   const yaw=-Math.atan2(w-z,u-a),span=Math.hypot(w-z,u-a),x=(a+u)/2,d=(z+w)/2;
   const box=(color,h,y,thick,side=0)=>b.box(color,x+sin(yaw)*side,y,d+cos(yaw)*side,span+.077,h,thick,0,[0,yaw,0]);
   box(rail,.24,.53,1.34);box(deck,.069,.677,1.325);
   for(const s of [-1,1]){
     box(rail,.105,.953,.054,s*.627);box(red,.117,.673,.111,s*.654);
     // The inlaid red paths share the deck's corners.
     box(red,.021,.728,.061,s*.382);
     const count=Math.ceil(span/.576);
     for(let j=0;j<count;j++){
       const t=j/count,h=j===0?1.13:.98;
       b.box(rail,a+t*(u-a)+sin(yaw)*.63*s,h-.2,z+t*(w-z)+cos(yaw)*.63*s,.073,.435,.073);
     }
   }
   for(const s of [-1,1])b.box(rail,a,.19,z+s*.38,.19,.72,.21);
   b.box(0xd79c76,a,.026,z+.78,.78,.032,.07);
 }
}
function water(scene,lite){
 const jets=lite?197:601;
 const geo=new T.BufferGeometry(),data=new Float32Array(jets*3);
 const attr=new T.BufferAttribute(data,3).setUsage(T.DynamicDrawUsage);
 geo.setAttribute('position',attr);
 const p=new T.Points(geo,new T.PointsMaterial({color:0xfff3cb,size:lite?.235:.167,
   transparent:true,opacity:.78,depthWrite:false}));
 p.frustumCulled=false;scene.add(p);
 return time=>{
   for(let i=0;i<jets;i++){
     const a=((i*13)%37)*PI*2/37,phase=(i*.3587992+time*(i%4?.664:.519))%1;
     const h=(i%4?2.62:.8+3.94*sin(time*.64)**2)*(i%5?.82:1.14);
     const r=(.1+phase*(i%4?2.24:.287));
     data[3*i]=cos(a)*r-.16*phase*phase;
     data[3*i+1]=h*(4*phase-4*phase*phase);
     data[3*i+2]=sin(a)*r;
   }
   attr.needsUpdate=true;
 };
}
function lamp(scene,lite){
 const host=group(scene),model=batch(),hot=0xffbc53,wood=0x9a4843;
 model.rod(wood,[0,-.261,0],[0,-.189,0],.143,.148,6);
 model.rod(hot,[0,-.19,0],[0,.241,0],.149,.178,6);
 model.rod(wood,[0,.242,0],[0,.283,0],.184,.173,6);
 const body=model.finish(host,0,1);body.material.dispose();
 body.material=new T.MeshBasicMaterial({vertexColors:true});
 const tex=paint(96,96,(c,w,h)=>{
   const g=c.createRadialGradient(48,48,0,48,48,48);
   g.addColorStop(0,'#fff9bd');g.addColorStop(.17,'#ffd172b8');g.addColorStop(.4,'#ff8c3749');g.addColorStop(1,'#ff8c3700');
   c.fillStyle=g;c.fillRect(0,0,w,h);
 });
 const halo=new T.Sprite(new T.SpriteMaterial({map:tex,color:0xffde86,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));
 halo.scale.setScalar(1.93);halo.position.z=.176;host.add(halo);
 const list=[host];for(let i=1;i<(lite?4:8);i++){const m=host.clone();scene.add(m);list.push(m)}
 return time=>{
   for(const [i,f] of list.entries()){
     f.position.set(-15+(i*8.46)%31+.55*sin(.29*time+i),-8+(i*2.51+.401*time)%16,-16-i%3*3);
     f.rotation.z=.179*sin(i+.71*time);f.scale.setScalar(.7+.4*sin(i*14)**2);
   }
 };
}
export function shore(scene,stage,lite){
 const host=group(scene),b=batch(),rng=random(898+stage);
 const night=stage===2;
 let fountain;
 if(stage===1){
   bend(b,[[-24,-8],[-16,-6],[-12,-2],[-7,-4],[-2,-1],[2,-1],[6,-3],[11,0],[14,-3],[17,-3],[23,-8]]);
 }else{
   const circle=group(host,stage===0?-10.79:7.4,.044,-.816);
   fountain=water(circle,lite);
   const stone=night?0x433a66:0x637981;
   for(let i=0;i<3;i++){
     const r=2.44+i*.185;
     b.add(new T.TorusGeometry(r,.024,5,46),i===0?stone:0xc6eeed,[circle.position.x,.051,circle.position.z],[PI/2,0,0]);
   }
 }
 for(let i=0;i<(lite?157:353);i++){
   const d=rng()**1.63;
   const c=night?[0x6c87c1,0x8ea4d3,0xef904e]:stage===1?[0xffce83,0xf3be84,0xffeed3]:[0x78cecc,0xb2ded3,0xfff4cc];
   const x=(rng()-.5)*42;
   const tone=Math.abs(x+9-stage*19)<1.12+d*3.81?2:(rng()>.42?0:1);
   b.box(c[tone],x,.025,-5+d*33,.044+rng()*(1.45-.7*d),.023,.058+rng()*.13);
 }
 const part=b.finish(host,0,.86);part.name='书梯 · 湖岸与九曲桥';
 part.material.dispose();part.material=new T.MeshLambertMaterial({vertexColors:true});
 const glints=night?lamp(scene,lite):null;
 return (x,y,t)=>{
   host.position.set(x*.31,y-11.25+(stage===1?1.37:0),-14);
   fountain?.(t);glints?.(t);
 };
}
