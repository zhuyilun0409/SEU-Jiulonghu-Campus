import * as T from 'three';
import {pieces,blob} from '../party/art.js';
import {sample,velocity,limit} from './flight.js';
import {hues} from './pose.js';
import {toward} from './model.js';

const {sin,cos,PI,min,max}=Math;
const up=new T.Vector3(0,1,0);
function hoop(scene,r,tint,arc=2*PI){
 const mesh=new T.Mesh(new T.RingGeometry(r-.033,r,64,1,0,arc).rotateX(-PI*.5),
   new T.MeshBasicMaterial({transparent:true,color:tint,depthWrite:false,opacity:.87}));
 scene.add(mesh);return mesh;
}
function feather(parent){
 const batch=pieces();
 batch.add(new T.SphereGeometry(.033,10,8).scale(1,.92,1).translate(0,-.019,0),0xffd885);
 batch.round(0,.001,0,.032,.035,.017,0xd45028,12);
 for(let i=0;i<12;i++){
   const yaw=2*PI*i/12;
   const part=new T.SphereGeometry(1,5,5).scale(.015,.058,.0032);
   part.rotateX(.367).translate(0,.056,.039).rotateY(yaw);
   batch.add(part,i%2?0xf9fcff:0xdce8ed);
 }
 batch.round(0,.078,0,.042,.041,.006,0xeffffe,12);
 const bird=new T.Mesh(batch.geometry(),new T.MeshBasicMaterial({vertexColors:true}));
 parent.add(bird);bird.name='羽毛球';
 return bird;
}
export function plume(scene,lite){
 const bird=feather(scene),velocityAxis=new T.Vector3();
 const shadow=new T.Mesh(new T.PlaneGeometry(1,1).rotateX(-PI*.5),blob());
 scene.add(shadow);
 const mark=hoop(scene,.25,0xfaf0b5),sweet=hoop(scene,.41,0xffdc88,PI*1.88);
 const pulse=hoop(scene,.44,0xffe3ab);
 const point=hoop(scene,.24,0xf9e4be);
 const dest=hoop(scene,.33,0xffffff,PI*1.59);
 const count=lite?7:13;
 const tail=new T.InstancedMesh(new T.SphereGeometry(1,7,5),
   new T.MeshBasicMaterial({color:0xffecaf,transparent:true,opacity:.45,depthWrite:false,blending:T.AdditiveBlending}),count);
 tail.frustumCulled=false;tail.instanceMatrix.setUsage(T.DynamicDrawUsage);
 const mat=new T.Matrix4(),v=new T.Vector3();scene.add(tail);
 const rays=lite?8:18;
 const burst=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({
   color:0xfff3ac,transparent:true,opacity:.94,depthWrite:false,blending:T.AdditiveBlending}),rays);
 scene.add(burst);burst.frustumCulled=false;
 const rotor=new T.Quaternion(),axis=new T.Vector3(),scale=new T.Vector3(),origin=new T.Vector3();
 let path,lastBall;
 function trace(b,visible){
   if(!visible){if(path)path.visible=false;return}
   const samples=96;
   if(!path){
     const geo=new T.BufferGeometry();
     geo.setAttribute('position',new T.Float32BufferAttribute(new Float32Array((samples+1)*3),3));
     path=new T.Line(geo,new T.LineBasicMaterial({transparent:true,opacity:.86,depthWrite:false}));
     path.userData.hideForPhoto=true;path.frustumCulled=false;scene.add(path);
   }
   path.visible=true;
   if(lastBall!==b){
     lastBall=b;
     const attribute=path.geometry.attributes.position;
     for(let i=0;i<=samples;i++){
       sample(b,i*b.frames/samples,v);
       attribute.setXYZ(i,v.x,v.y+.04,v.z);
     }
     attribute.needsUpdate=true;
     path.material.color.set(b.sharp?0xffed96:hues[b.hit]);
   }
   path.geometry.setDrawRange(0,Math.min(samples+1,Math.round(b.age/b.frames*samples)+1));
 }
 function draw(g,camera,pov=-1){
   const s=g.shuttle,b=g.ball,p=g.seats[g.receiver],live=g.stage==='play',t=g.t;
   const size=limit(camera.position.length()/innerHeight*53,1.34,2.82);
   bird.position.set(s.x,s.y+.037*size,s.z);
   if(live){
     velocity(b,b.age,velocityAxis);
     bird.quaternion.setFromUnitVectors(up,velocityAxis.normalize().negate());
     bird.rotateY(.171*t);
   }else bird.rotation.set(g.stage==='point'?1.33:.22,.9,.23);
   bird.scale.setScalar(size);
   shadow.position.set(s.x,.018,s.z);
   const shadowSize=.42+min(s.y,3)*.094;
   shadow.scale.set(shadowSize,1,shadowSize);
   shadow.material.opacity=1-.085*s.y;
   mark.visible=sweet.visible=live;
   pulse.visible=g.stage==='point'&&g.age<49;
   point.visible=live&&p.plan!==null;
   dest.visible=g.stage==='serve'||g.stage==='toss';
   if(live){
     const remaining=b.contact-b.age,ratio=limit((remaining-6)/54,0,1);
     mark.position.set(b.tx,.021,b.tz);sweet.position.set(b.cx,.023,b.cz);
     mark.material.color.set(b.sharp?0xffda74:hues[g.receiver]);
     sweet.rotation.y=-t*.036;
     sweet.scale.setScalar(.52+ratio*1.08);
     sweet.material.color.set(remaining<20?0xffe876:0xffffff);
     sweet.material.opacity=.92-ratio*.36;
     if(point.visible){
       const target=toward(g,p);
       point.position.set(target.x,.022,target.z);
       point.material.color.set(hues[p.i]);point.scale.setScalar(1.12+.20*sin(t*.155));
     }
   }else if(pulse.visible){
     pulse.position.set(s.x,.024,s.z);pulse.scale.setScalar(.45+g.age*.067);
     pulse.material.opacity=(1-g.age/49)**2;
   }else if(dest.visible){
     const target=toward(g,p);dest.position.set(target.x,.022,target.z);
     dest.rotation.y=-t*.032;
   }
   trace(b,pov>=0&&b&&(live||g.stage==='point'));
   if(pov>=0){
     sweet.visible=mark.visible=point.visible=dest.visible=false;
     if(pov===1)bird.scale.setScalar(1.16);
   }
   tail.visible=live;
   if(live){
     const delta=b.shot===2?.26:.44;
     tail.material.color.set(b.shot===2?0xffaf56:b.sharp?0xffe7a1:0xc7eef0);
     tail.material.opacity=b.sharp?.58:.41;
     tail.count=min(count,Math.floor(b.age/delta));
     for(let i=0;i<tail.count;i++){
       sample(b,b.age-(i+1)*delta,v);
       const r=.031*size*(1-i/count);
       mat.makeScale(r,r,r);mat.setPosition(v);
       tail.setMatrixAt(i,mat);
     }
     tail.instanceMatrix.needsUpdate=true;
   }
   const impact=g.events.findLast(e=>e.kind==='hit'||e.kind==='point');
   const age=impact?t-impact.t:999;
   burst.visible=age<19;
   if(burst.visible){
     burst.material.color.set(impact.clean?0xffd16e:hues[impact.i]);
     const k=1-age/19;
     burst.material.opacity=k;
     burst.count=impact.clean?rays:Math.floor(rays*.61);
     for(let i=0;i<burst.count;i++){
       const a=i*2.398;
       axis.set(cos(a),sin(a),sin(a*.641)).normalize();
       origin.set(impact.x,impact.y+.088,impact.z).addScaledVector(axis,(1-k*k+.09)*(impact.clean?.71:.44));
       rotor.setFromUnitVectors(up,axis);
       scale.set(.017*k,.112*k,.018*k);
       burst.setMatrixAt(i,mat.compose(origin,rotor,scale));
     }
     burst.instanceMatrix.needsUpdate=true;
   }
 }
 return {draw,bird};
}
