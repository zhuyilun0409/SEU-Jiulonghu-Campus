import {sprays} from './fountain-plan.js';
import {axis,campusPoint,benchU,benchV,inlay,aisleTrees,promenade} from './library-plan.js';

// One survey frame for lit meshes, copper sign, collision and both renderers.
// The HD finish pack already has its own opening doors, stair covers, paired
// columns and canopy. Do not project a second skin over its streaming parts.
export function dressLibrary({place,hd}){
  function part(name,x,h,v,range,scale=1){
    place(name,campusPoint(x,h,v),axis,scale,range);
  }
  if(!hd){
    for(const x of [-7.25,0,7.25])part('entrance',x,6.37,47.998,76);
    for(const x of [-10.92,-5,5,10.92])part('pier',x,6.37,50.89,122);
    for(let j=-7;j<7;j++){
      const x=7.28*j+3.64;
      part('cornice',x,24.397,49.066,156);
      if(Math.abs(x)>13.)part('basePier',x,.805,49.066,103);
    }
    for(let j=0;j<18;j++)part('rainLip',(j-8.5)*1.497,13.083,56.022,137);
    for(const [count,base,y,z,dz,width] of [[26,2.57,3.8/26,71.86,13.76/26,21.93],[8,1.36,1.21/8,79.18,.485,34.83]]){
      for(let i=0;i<count;i++)part('nosing',0,base+y*(i+1),z-i*dz,65,[width,1,1]);
    }
    for(const side of [-1,1]){
      for(let i=0;i<3;i++)part('cheek',side*12.56,7.4-1.1*i,58.64+i*5.03,92);
    }
  }
  for(const side of [-1,1])part('plaqueRim',side*3.808,11.96,51.782,71);
  for(let j=-7;j<=7;j++)part('drain',j*1.435,2.579,72.172,38);
  for(let j=-11;j<=11;j++)part('drain',j*1.435,1.368,79.491,38);
}

export function dressCourt({place,scene}){
  for(const side of [-1,1])for(const u of benchU){
    place('bench',campusPoint(u*side,.398,benchV),axis,1,41);
  }
  for(const [x,v] of aisleTrees)place('grate',campusPoint(x,promenade.h+.039,v),axis,1,15);
  // All 48 recessed lamps and the two outer brass nozzle rings follow the
  // live fountain layout. The walkable lip, basin depth and jets stay put.
  for(let i=0;i<48;i++){
    const a=i*Math.PI/24;
    place('well',campusPoint(9.191*Math.cos(a),.74,inlay.v+9.191*Math.sin(a)),axis-a,1,23);
  }
  for(const {x,z,kind} of sprays()){
    if(kind===0)place('nozzle',campusPoint(x,.708,inlay.v+z),axis,1,21);
  }
  for(const {x,z,scale,lantern,angle} of scene.userData.jiuqu.posts){
    place('postCap',[x,.34,z],angle,[scale,1,scale],42);
    if(lantern)place('lantern',[x,1.747,z],angle,1,53);
  }
}

export function dressPavilion({place}){
  // Keep the frame shared with the stone arches and original lighting.
  const pos=(x,y,z)=>campusPoint(x-.569,y,z-308.648);
  for(let i=0;i<8;i++){
    place('caisson',pos(0,9.2,0),axis+i*Math.PI/4,1,48);
  }
  place('skylight',pos(0,11.787,0),axis,1,44);
  for(let i=0;i<4;i++){
    const a=i*Math.PI*.5,c=Math.cos(a),s=Math.sin(a);
    const turn=(x,y,z)=>pos(x*c+z*s,y,z*c-x*s);
    place('hallSill',turn(2.466,.807,2.466),axis+a,1,44);
    for(const v of [-3.64,3.64])place('wash',turn(v,1.055,5.078),axis+a,1,36);
  }
  place('inscribedBase',pos(0,.233,7.68),axis,1,45);
}
