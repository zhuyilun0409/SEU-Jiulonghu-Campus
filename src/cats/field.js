import * as T from 'three';
import {kitten} from './rig.js';
import {cats,sitePoint} from './guide.js';
import {grade} from './model.js';
import {disposeTree} from '../lawn/props.js';

const {sin,cos,PI,abs,tan,min,max,atan}=Math;
function butterfly(){
 const root=new T.Group();
 const wing=new T.Shape();
 wing.moveTo(0,0);wing.bezierCurveTo(.043,.096,.144,.074,.062,.003);
 wing.bezierCurveTo(.081,-.047,.013,-.064,0,0);
 const shape=new T.ShapeGeometry(wing,7);
 const material=new T.MeshBasicMaterial({color:0xffb736,side:T.DoubleSide});
 const wings=[-1,1].map(side=>{
   const m=new T.Mesh(shape,material);
   m.scale.x=side;root.add(m);return m;
 });
 return {root,move(g){
    const t=g.elapsed;root.visible=g.flap>0;
    if(!root.visible)return;
    root.scale.setScalar(g.flap);
    root.position.set(g.u-.067+.267*sin(4.54*t),.61+.13*sin(4.22*t)+.081*g.p.leap,.3+.13*cos(t*3.5));
    root.rotation.z=.57*sin(4*t);
    wings[0].rotation.y=.19+sin(t*31)*.97;
    wings[1].rotation.y=-wings[0].rotation.y;
 }};
}
export function visit(ctx,index){
 const {scene,camera,actor,peer,cast,ground,state,render,update,sky,daylight}=ctx;
 const cat=cats[index],root=new T.Group(),[x,z,a]=cat.pin,y=ground(x,z,1.96)??ctx.foot.y;
 const c=cos(a),s=sin(a);
 const local=(v,u,h,w)=>v.set(x+c*u+s*w,y+h,z-s*u+c*w);
 const others=scene.getObjectByName('同学 · 日常'),saved=[actor.root.visible,peer.root.visible,others?.visible];
 const cam=camera.clone();cam.near=.062;
 const pet=kitten(cat),insect=butterfly();
 const spot=new T.Vector3(x,y,z),aim=new T.Vector3(),project=new T.Vector3(),eye=new T.Vector3(),dir=new T.Vector3();
 let t=ctx.time();
 root.name='寻猫手账 · '+cat.place;root.userData.mirrorSkip=true;
 root.add(pet.root,insect.root);scene.add(root);root.position.copy(spot);root.rotation.y=a;
 actor.root.visible=peer.root.visible=false;if(others)others.visible=false;
 function frame(g,dt){
   t+=dt;
   const [u,v]=sitePoint(index,g.u,g.v);
   const h=(ground(u,v,1.84)??y)-y;
   pet.root.position.set(g.u,h+.004,g.v);pet.root.rotation.y=g.angle;
   pet.pose(g.t,g.p);insect.move(g);
   cam.aspect=camera.aspect;
   const factor=Math.min(1,cam.aspect*1.395);
   const fov=2*atan(tan(PI*23/360)/(g.zoom*factor));
   cam.fov=fov*180/PI;cam.updateProjectionMatrix();
   local(cam.position,g.offset,g.lift,4.35);
   cam.lookAt(local(aim,g.x,g.y,.055));
   cam.updateMatrixWorld(true);
   pet.head.getWorldPosition(eye);project.copy(eye).project(cam);
   const distance=dir.copy(eye).sub(cam.position).length();
   dir.normalize();
   const blocked=cast(cam.position,dir,distance-.124)!=null;
   // The cat's head moves forward as it stretches. Project that point
   // back onto the actual focus plane for the recenter button.
   const ex=eye.x-x,ez=eye.z-z,k=(4.35-.055)/(4.35-s*ex-c*ez);
   const pointX=g.offset+(c*ex-s*ez-g.offset)*k;
   const pointY=g.lift+(eye.y-y-g.lift)*k-.055;
   const focus=g.focus={x:project.x*.5+.5,y:.5-project.y*.5,
     pointX,pointY,h:.525/(2*tan(.5*fov)*distance),aspect:cam.aspect,blocked};
   g.report=grade(g,focus);
   const {hour}=cat;
   sky(cam,spot,hour,0,t,state.quality,state.frameLimit,state.season,.062);
   update(spot,t,hour,[280,510,815][state.quality],state.quality);
   render(scene,cam,state.quality,daylight(hour),false);
 }
 return {frame,pet,cam,dispose(){
   disposeTree(root);
   actor.root.visible=saved[0];peer.root.visible=saved[1];if(others)others.visible=saved[2];
 }};
}
