import * as T from 'three';
import {disposeTree} from '../lawn/props.js';
import {group} from '../range/geometry.js';
import {workshop} from './workshop.js';
import {rover} from './rover.js';
import {equipment} from './equipment.js';
import {vertical} from './rules.js';
import {podium} from './podium.js';
import {overlay} from './overlay.js';
const {PI,min,max,cos,sin}=Math;
// The model is a mechanical diorama. The camera looks down the same axis in
// all six events, so movement keys always agree with the side of the table.
export function world({renderer,state,$},g,side=0){
 const lite=state.quality===0;
 const camera=new T.PerspectiveCamera(25,1,.25,110),scene=new T.Scene();
 scene.name='九龙湖 · 机巧派对';scene.background=new T.Color(0x0b1931);
 const sky=new T.HemisphereLight(0xfff6e0,0x94bdf7,1.89);scene.add(sky);
 const sun=new T.DirectionalLight(0xffe6b8,2.276);sun.position.set(-7,14,6);scene.add(sun);
 const rim=new T.DirectionalLight(0x80dcff,1.903);rim.position.set(5,4,-7);scene.add(rim);
 const bench=workshop(scene,lite),drivers=g.seats.map(p=>rover(scene,p.id));
 let stage=null,onStage=false,root,setup,last=-1,event=0,time=0;
 let w,h,yShift,span,tilt,unit,portrait;
 const v=new T.Vector3();
 function point(x,y,z){
   v.set(x*.001,y*.001,z*.001).project(camera);
   return [w*.5*(1+v.x),h*.5*(1-v.y)];
 }
 const ink=overlay($('gaFX'),point,lite);
 const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
 function layout(){
   w=innerWidth;h=innerHeight;
   const short=h<=515;
   const newAxis=vertical(w,h);
   if(newAxis!==portrait)last=-1;
   portrait=newAxis;
   const top=short?52:portrait?min(135,h*.168):90,bottom=short?17:portrait?min(199,h*.243):66;
   const avail=max(h*.51,h-top-bottom);
   tilt=portrait?1.092:short?.928:1.004;
   span=portrait?max(12.86,16.28*w/avail):max(19.11,11.35*w/avail);
   yShift=(top-bottom)/h-(portrait?.051:0);
   camera.aspect=w/h;ink.layout();
 }
 function draw(s,dt,feedback){
   if(w!==innerWidth||h!==innerHeight)layout();
   if(!root||last!==s.index){
     if(root)disposeTree(root);
     last=s.index;root=group(scene);setup=equipment(root,s,lite);
   }
   renderer.info.reset();
   time+=min(.068,dt);
   let shake=0;
   for(const e of s.fx){
     if(e.n>event){if(s.t-e.t<9)feedback?.(e);event=e.n}
     if(!calm&&s.t-e.t<13)shake=max(shake,(e.type==='blast'?.117:e.type==='bump'?.057:e.type==='pulse'?.04:0)*(1-(s.t-e.t)/13));
   }
   if(s.phase==='round'||s.over){
     if(!stage)stage=podium(drivers,lite);
     stage.draw(s,renderer,ink,calm);onStage=true;return;
   }
   if(onStage){
     for(const d of drivers)scene.add(d.root);
     onStage=false;
   }
   bench(time);setup(s,time);
   for(const r of drivers)r.draw(s,dt,time);
   const distance=33,opening=s.phase==='brief'&&!calm?max(0,(s.left-168)/67)**2:0;
   const a=tilt-opening*.096;
   camera.position.set((portrait?distance*cos(a):0)+shake*sin(s.t*2.25),distance*sin(a),
     (portrait?0:distance*cos(a))+shake*cos(s.t*2));
   camera.rotation.set(-a,portrait?PI*.5:0,0,'YXZ');
   camera.fov=360/PI*Math.atan((span+1.153*opening)/(2*distance*camera.aspect));
   camera.updateProjectionMatrix();camera.projectionMatrix.elements[9]=yShift;
   camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();camera.updateMatrixWorld();
   unit=w/(span+1.153*opening);
   renderer.setRenderTarget(null);renderer.render(scene,camera);
   ink.draw(s,unit,side,time);
 }
 layout();
 return {layout,draw,scene,camera,point,get unit(){return unit},drivers,dispose(){ink.dispose();if(stage)disposeTree(stage.scene);disposeTree(scene)}};
}
