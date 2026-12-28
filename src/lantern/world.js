import * as T from 'three';
import {disposeTree} from '../lawn/props.js';
import {ink} from './quill.js';
import {scenery} from './platform.js';
import {paper} from './paper.js';
import {beacons,dangers,couriers,flashes} from './effects.js';

const {sin,cos,PI,min,max,atan2}=Math;
function borrow(scene,actor){
 const model=actor.root,parent=model.parent,slot=parent.children.indexOf(model);
 const v=model.visible,pos=model.position.clone(),rot=model.quaternion.clone(),s=model.scale.clone();
 scene.add(model);model.visible=true;
 let yaw=0,last=-1;
 const arm=model.getObjectByName('J_Bip_R_UpperArm');
 const spine=model.getObjectByName('J_Bip_C_Spine');
 function draw(g,p,t,small){
   const dx=p.dash?p.ux:p.recoil?p.fx-p.x:p.faceX,dz=p.dash?p.uz:p.recoil?p.fz-p.z:p.faceZ;
   const dt=last<0?0:min(.085,max(0,t-last)),to=atan2(-dx,-dz);
   yaw=last<0?to:yaw+atan2(sin(to-yaw),cos(to-yaw))*(1-Math.exp(-dt*21));
   last=t;
   const walking=p.hp&&(p.dx||p.dz);
   const dash=p.hp&&p.dash?sin(Math.PI*p.dash/12):0;
   actor.animate(dt,walking?5.9:0,false,!!dash,0,0,false,false,false,p.hp?0:1,true);
   const tap=p.recoil/9;
   if(arm&&p.hp&&tap)arm.rotation.x+=.97*tap;
   if(spine&&p.hp)spine.rotation.y-=.18*tap;
   const jump=p.burst>47?sin((80-p.burst)*PI/33)*.4:0;
   model.rotation.set(0,yaw,0);
   model.rotateX(-.62*dash);
   model.position.set(p.x/1000,.022+dash*.32+jump,p.z/1000);
   model.scale.copy(s).multiplyScalar(small?1.71:1.38);
   model.visible=true;
 }
 function restore(){
   model.removeFromParent();parent.add(model);
   const arr=parent.children;
   arr.splice(arr.indexOf(model),1);arr.splice(slot,0,model);
   model.position.copy(pos);model.quaternion.copy(rot);model.scale.copy(s);model.visible=v;
 }
 return {draw,restore};
}
export function lakeStage(ctx,friend,side){
 const {renderer,state,actor}=ctx;
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.05,160);
 scene.background=new T.Color(0x061730);
 const lite=state.quality===0;
 const sky=new T.HemisphereLight(0xffeed6,0x87bcff,2.08);scene.add(sky);
 const key=new T.DirectionalLight(0xffe5bc,2.37),rim=new T.DirectionalLight(0x7fbeff,2.16);
 key.position.set(-8,14,5);rim.position.set(4,4,-10);scene.add(key,rim);
 const env=scenery(scene,lite);
 const body=ink(scene,3,13002,true),shadow=ink(scene,5,17502),shine=ink(scene,7,lite?27600:40800,false,true);
 const list=friend?(side?[friend,actor]:[actor,friend]):[actor],models=list.map(a=>borrow(scene,a));
 const tilt=.845;let unit=1,center=0;
 function layout(top=0,bot=innerHeight){
   const w=innerWidth,h=innerHeight,q=sin(tilt);
   center=(top+bot)/2;
   unit=min(w/24.05,max(190,bot-top)/(23.72*q));
   camera.left=-w*.5/unit;camera.right=w*.5/unit;
   camera.top=center/unit;camera.bottom=(center-h)/unit;
   camera.position.set(0,sin(tilt)*43,cos(tilt)*43);
   camera.lookAt(0,0,0);camera.updateProjectionMatrix();
 }
 function screen(p,h=0){
   return [innerWidth*.5+unit*p.x/1000,center+unit*(sin(tilt)*p.z/1000-cos(tilt)*h)];
 }
 layout();
 let prev=0;
 function draw(g,t,events){
   for(const p of g.seats)models[p.side].draw(g,p,t,unit<23);
   env(g,t,shine,body);
   beacons(g,side,t,body,shadow,shine,unit<23);
   dangers(g,shadow,shine);
   paper(g,t,body,shadow,shine);
   couriers(g,side,t,body,shadow,shine);
   flashes(g,shine,shadow,lite,state.motion===false||state.duelFlash);
   for(const e of g.fx)if(e.id>prev){
     events?.(e);prev=e.id;
   }
   body.flush();shadow.flush();shine.flush();
   renderer.info.reset();renderer.setRenderTarget(null);
   renderer.render(scene,camera);
 }
 return {layout,draw,screen,reset(){prev=0},get peaks(){return [body.peak,shadow.peak,shine.peak]},
   get unit(){return unit},scene,camera,dispose(){for(const o of models)o.restore();disposeTree(scene)}};
}
