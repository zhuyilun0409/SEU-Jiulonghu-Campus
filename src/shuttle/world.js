import * as T from 'three';
import {disposeTree} from '../lawn/props.js';
import {cameraRig} from './camera.js';
import {player} from './pose.js';
import {plume} from './plume.js';
import {hall} from './hall.js';

export function courtWorld(ctx,friend,side){
 const {renderer,state}=ctx,lite=state.quality===0;
 const scene=new T.Scene();scene.name='三号馆 · 羽毛球';
 const rig=cameraRig(),{camera}=rig;
 const roof=hall(scene,lite);
 const people=(side?[friend,ctx.actor]:[ctx.actor,friend]).map((model,i)=>player(scene,model,i));
 const shuttle=plume(scene,lite);scene.add(camera);
 function draw(g,dt,pov=-1){
   rig.draw(g,dt,pov<0?0:pov);roof.visible=camera.position.y<7.76;
   for(const model of people)model.draw(g,dt);
   shuttle.draw(g,camera,pov);
   renderer.info.reset();renderer.setRenderTarget(null);renderer.render(scene,camera);
 }
 function dispose(){
   for(let i=people.length-1;i>=0;i--)people[i].dispose();
   disposeTree(scene);
 }
 return {scene,rig,draw,camera,people,shuttle,dispose};
}
