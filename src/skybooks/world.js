import * as T from 'three';
import {disposeTree} from '../lawn/props.js';
import {cameraRig} from './camera.js';
import {atmosphere} from './sky.js';
import {library} from './binding.js';
import {paperEffects} from './paper.js';
import {volumes} from './course.js';
const {min,sin,cos,atan2,abs,PI}=Math,{damp,clamp}=T.MathUtils;
function borrow(scene,actor,i){
 const root=actor.root,parent=root.parent,slot=parent.children.indexOf(root);
 const before={p:root.position.clone(),q:root.quaternion.clone(),s:root.scale.clone(),visible:root.visible};
 scene.add(root);root.visible=true;
 const neck=root.getObjectByName('J_Bip_C_Neck'),spine=root.getObjectByName('J_Bip_C_Spine');
 let last=-1,yaw=0,spread=0;
 function draw(g,dt,unit){
   const p=g.seats[i],on=p.on>=0;
   const fly=p.flying||!!p.haul;
   const low=unit<36;
   const away=!!p.return&&p.return<26;
   root.visible=!away;
   const angle=-p.face*(on&&abs(p.dx)<8?2.61:fly?2.18:1.83);
   if(last<0||last>g.t){yaw=angle;spread=+fly}
   last=g.t;
   const rate=min(.07,dt);
   yaw+=atan2(sin(angle-yaw),cos(angle-yaw))*(1-Math.exp(-rate*17));
   spread=damp(spread,+fly,fly?23:16,rate);
   const velocity=abs(p.dx)*.06;
   const landing=p.landing&&on&&g.t-p.landing<13?sin((g.t-p.landing)*PI/13):0;
   const wind=p.flying?p.dx*.0008:0;
   actor.animate(rate,on?velocity:velocity*.58,false,!on,wind,spread,false,false,false,0,true);
   if(spine)spine.rotation.x-=.161*landing;
   if(neck)neck.rotation.x+=on?.056:p.dy>0?.139:-.071;
   actor.finishHair?.();
   const depth=g.team?(i?.415:-.281):.1;
   const f=p.return?clamp((p.return-25)/13,.01,1):1;
   root.rotation.set(0,yaw,0);root.rotateX(-.081*spread);
   root.position.set(p.x*.001,p.y*.001+.049,depth);
   root.scale.copy(before.s).multiplyScalar((low?1.167:1.04)*f);
   root.scale.y*=1-.055*landing;
 }
 function dispose(){
   root.removeFromParent();parent.add(root);
   const children=parent.children;children.splice(children.indexOf(root),1);children.splice(slot,0,root);
   root.position.copy(before.p);root.quaternion.copy(before.q);root.scale.copy(before.s);root.visible=before.visible;
   actor.animate(0,0,false,false);
 }
 return {i,root,draw,dispose,get spread(){return spread}};
}
export function bookWorld(ctx,g,friend,side){
 const {renderer,state}=ctx;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(27,innerWidth/innerHeight,.17,172);
 scene.name='云上书梯';scene.add(camera);
 const lite=state.quality===0,theme=g.mode===3?g.seed%3:volumes[g.mode].theme;
 const rig=cameraRig(camera),sky=atmosphere(scene,camera,theme,lite);
 const bindings=library(scene,g,lite),effects=paperEffects(scene,lite);
 const actors=friend?side?[friend,ctx.actor]:[ctx.actor,friend]:[ctx.actor];
 const models=actors.map((actor,i)=>borrow(scene,actor,i));
 let time=0,event=0;
 function layout(){
   const wide=innerWidth>=670&&innerHeight<520;
   rig.resize(wide?49:innerHeight>770?99:82,wide?51:innerHeight>770?140:102);
 }
 layout();
 function draw(g,dt,ghost,sound){
   time+=dt;
   rig.track(g,dt);
   sky(rig.x,rig.y,clamp((rig.y-2)*1000/g.pages[g.last].y,0,1),time);
   bindings.update(g,rig.bottom,rig.height);
   for(const model of models)model.draw(g,dt,rig.unit);
   effects.draw(g,models,rig,bindings.shelves,time,ghost);
   for(const e of g.fx)if(e.id>event){
     if(g.t-e.t<13)sound?.(e);
     event=e.id;
   }
   renderer.info.reset();renderer.setRenderTarget(null);renderer.render(scene,camera);
 }
 function dispose(){
   for(let i=models.length-1;i>=0;i--)models[i].dispose();
   disposeTree(scene);
 }
 return {draw,layout,dispose,rig,scene,camera,get peaks(){return effects.peaks}};
}
