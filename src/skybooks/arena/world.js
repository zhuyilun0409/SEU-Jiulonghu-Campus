import * as T from 'three';
import {disposeTree} from '../../lawn/props.js';
import {atmosphere} from '../sky.js';
import {library} from '../binding.js';
import {shore} from './shore.js';
import {lens} from './lens.js';
import {crew} from './players.js';
import {props} from './props.js';
import {effectsLayer} from './effects.js';
const {min,max,sin,PI}=Math;
export function arenaWorld(ctx,g,friend,side){
 const {renderer,$,state}=ctx,lite=state.quality===0;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(25,innerWidth/innerHeight,.16,180);
 scene.name='云上书梯 · 文具枪战';scene.add(camera);
 const players=new T.Scene();
 const rig=lens(camera),sky=atmosphere(scene,camera,g.stage,lite,true),water=shore(scene,g.stage,lite);
 // Books are one-way surfaces. Draw the action after the scenery so a
 // jumper crossing a thick spine never loses sight of their arms or head.
 for(const o of scene.children)if(o.isLight)players.add(o.clone());
 scene.fog.near=30;scene.fog.far=g.stage===2?78:76;
 const {shelves}=library(scene,g,lite),prop=props(players),models=crew(players,ctx,g,friend,side,prop);
 const effects=effectsLayer($('baFx'),lite);
 let event=0,time=0;
 function draw(g,dt,close,sound){
   time+=dt;
   rig.track(g,dt,close);sky(rig.x,rig.y,0,time);water(rig.x,rig.y,time);
   for(const a of g.pages){
     const o=shelves[a.i];
     const bat=a.away?min(1,min(a.away,106-a.away)/12):0;
     o.visible=bat<1;
     o.position.set(a.x*.001,a.y*.001,-.04);
     o.scale.x=1-bat*.965;
     o.rotation.z=bat*1.38+(a.warn?sin(g.t*.33)*(.004+.029*(1-a.warn/96)):0);
   }
   prop.step(g,time);
   for(const m of models)m.draw(g,dt,rig.unit);
   for(const e of g.fx)if(e.id>event){
     if(g.t-e.t<12)sound?.(e);
     event=e.id;
   }
   renderer.info.reset();renderer.setRenderTarget(null);renderer.render(scene,camera);
   const clear=renderer.autoClear;
   renderer.autoClear=false;
   try{renderer.clearDepth();renderer.render(players,camera)}
   finally{renderer.autoClear=clear}
   effects.draw(g,rig,side);
 }
 function dispose(){
   for(let i=models.length-1;i>=0;i--)models[i].dispose();
   effects.dispose();disposeTree(players);disposeTree(scene);
 }
 return {draw,layout:rig.layout,dispose,rig,scene,camera,models};
}
