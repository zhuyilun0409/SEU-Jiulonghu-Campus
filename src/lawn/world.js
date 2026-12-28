import * as T from 'three';
import {discPin} from '../library-plan.js';
import {limits,receiving} from './model.js';
import {disposeTree} from './props.js';
import {lawnEffects} from './effects.js';
import {discPose} from './pose.js';

const {PI,min,max,sin,cos}=Math,{clamp,damp,lerp,smoothstep}=T.MathUtils;
const ground=.079;
function savedTransform(object){
  const position=object.position.clone(),rotation=object.quaternion.clone(),visible=object.visible;
  return ()=>{object.position.copy(position);object.quaternion.copy(rotation);object.visible=visible};
}
export function lawnWorld(ctx,skin,farBaseline=0){
  const {scene,camera,state,actor,peer,population,sky,update,render,daylight}=ctx;
  const yaw=discPin[3]+(farBaseline?PI:0),s=sin(yaw),c=cos(yaw);
  const x0=discPin[1]+farBaseline*s,z0=discPin[2]+farBaseline*c;
  function court(p,x,y,z){
    return p.set(x0+x*c+z*s,ground+y,z0+z*c-x*s);
  }
  const restore=[actor,peer].map(p=>savedTransform(p.root));
  const root=new T.Group();
  root.name='中央大草坪 · 飞盘接力';
  court(root.position,0,0,0);root.rotation.y=yaw;scene.add(root);
  const others=scene.getObjectByName('同学 · 日常');
  if(others){restore.push(savedTransform(others));others.visible=false}
  const effects=lawnEffects(root,skin,state.quality===0);
  const thrower=discPose(actor,false),runner=discPose(peer,true);
  const look=new T.Vector3(),tmp=new T.Vector3(),held=new T.Vector3();
  actor.root.visible=peer.root.visible=true;
  actor.root.rotation.set(0,yaw,0);
  peer.root.rotation.set(0,yaw+PI,0);
  let time=ctx.time(),back=0,pan=0,track=0,action=0,aim=0;
  function frame(g,dt,reset){
    time+=dt;
    court(actor.root.position,g.x,0,0);
    court(peer.root.position,g.runner,0,-g.distance-2*limits.reach);
    thrower(g,dt,held);runner(g,dt,held);
    effects(g,held,time);population.lawn.field(time,farBaseline?-g.wind:g.wind,state.hour);
    const portrait=camera.aspect<.86;
    if(reset){back=action=track=aim=0;pan=g.x}
    const close=receiving(g)||g.phase==='catch'&&g.age<.32;
    const passing=g.phase==='out'?sin(PI*clamp(g.age/g.shot.travel,0,1)):0;
    back=damp(back,close?1:0,4.7,dt);
    action=damp(action,g.charge?1:0,5,dt);
    track=damp(track,passing,6.8,dt);
    const centre=close?lerp(g.x,g.receiveX,.46):g.x;
    pan=damp(pan,centre,8.3,dt);
    aim=damp(aim,g.runner*.32,4,dt);
    // Pull out as the return leaves the other player's hand. The landing
    // ring and both feet remain in frame at either edge of the lane.
    const fov=(portrait?62:44)+5.5*back-1.24*action+1.4*track;
    if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix()}
    const narrow=smoothstep(1.29-camera.aspect,0,.9);
    const small=smoothstep(620-innerHeight,0,260)*(portrait?0:1);
    const nearZ=5.14+.35*narrow+.27*small;
    const fit=max(5.66,3.53/(camera.aspect*Math.tan(fov*PI/360)));
    const eyeZ=lerp(nearZ,fit,back)-.25*action-.46*track;
    const eyeX=pan+(1.96-1.07*narrow)*(1-.91*back);
    const eyeY=lerp(1.96,3.09+1.25*narrow,back)+.21*track;
    const focusX=lerp(.47*pan+aim,.84*pan,back);
    court(camera.position,eyeX,eyeY,eyeZ);
    court(look,focusX,lerp(.562,.30,back)+.18*track+(portrait?.51:0)-.36*small,-5.86);
    camera.lookAt(look);
    sky(camera,root.position,state.hour,state.weather,time,state.quality,state.frameLimit,state.season);
    update(root.position,time,state.hour,[280,510,815][state.quality],state.quality);
    render(scene,camera,state.quality,daylight(state.hour),state.weather===2&&state.season!==4);
  }
  function screenX(x,y,z){
    court(tmp,x,y,z).project(camera);
    return innerWidth*(tmp.x+1)*.5;
  }
  function lane(g,x){
    const moving=receiving(g);
    const d=moving?limits.lane:limits.target;
    const y=moving?0:1.17,z=moving?-.21:-g.dist-limits.reach;
    const a=screenX(-d,y,z),b=screenX(d,y,z);
    return clamp((2*(x-a)/max(1,b-a)-1)*d,-d,d);
  }
  function dispose(){
    for(const reset of restore)reset();
    population.lawn.resume();disposeTree(root);
    ctx.resize();
  }
  return {dispose,frame,lane};
}
