import * as T from 'three';

// The shoulder camera may back into foliage when the rider looks to the side.
// Fade just the foliage inside the corridor between the camera and the avatar.
// Screen-space coverage keeps the visible leaves opaque and depth-writing.
function clearSight(scene,base){
 const eye={value:new T.Vector3(1,1,0)},seen=new Set();
 function tune(m,packed=false){
   if(!m||seen.has(m))return;
   seen.add(m);
   const old=m.onBeforeCompile,key=m.customProgramCacheKey();
   m.customProgramCacheKey=()=>key+'-sight-'+Number(packed);
   m.onBeforeCompile=function(shader,renderer){
     old.call(this,shader,renderer);
     shader.uniforms.clearEye=eye;
     shader.fragmentShader='uniform vec3 clearEye;\n'+shader.fragmentShader.replace(/void\s+main\s*\(\s*\)\s*\{/,main=>main+`
       if(${packed?'kind==6.&&':''}gl_FragCoord.w*clearEye.z>1.){
         float z=1./gl_FragCoord.w;
         vec2 uv=gl_FragCoord.xy*clearEye.xy-vec2(.5,.375);
         float r=length(uv*vec2(1.31,1.));
         float outside=smoothstep(.247,.628,r)*smoothstep(1.04,3.44,z);
         float alpha=max(outside,smoothstep(.59*clearEye.z,clearEye.z,z));
         float noise=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
         if(alpha<=noise)discard;
       }`);
   };
 }
 tune(base,true);
 scene.traverse(o=>{
   if(!o.isMesh||!/^(街景 · (林荫|冠|树梢)|近景 · 枝叶|银杏 · (新梢|树冠)|树冠 · |校园 · 远林冠层|樱庭 · 花冠)/.test(o.name))return;
   for(const m of [o.material].flat())tune(m);
 });
 return eye.value;
}

export function travelDetail(scene,material,renderer){
 const eye=clearSight(scene,material),last=new T.Vector3();
 const stats=scene.userData.travel={factor:1,speed:0,range:0,curtain:0};
 let before=null,blend=0;
 return (pos,time,quality,range,motion)=>{
   const dt=before===null?0:time-before;
   const d=pos.distanceTo(last);
   before=time;last.copy(pos);
   const jump=d>10||!motion||dt<0;
   const v=dt>0&&!jump?d/dt:0;
   const input=motion?T.MathUtils.smoothstep(v,3.6,10.25):0;
   const target=input*(.69+.31*T.MathUtils.smoothstep(v,11,24));
   // Fast attack and a longer release avoid pulsing detail while braking.
   if(jump)blend=0;
   else if(dt>0)blend=T.MathUtils.damp(blend,target,blend<target?3.24:2.04,Math.min(.1,dt));
   const strength=quality===2?.164:quality===1?.269:.308;
   const factor=1-strength*(Math.round(blend*20)/20);
   const canvas=renderer.domElement;
   eye.set(1/canvas.width,1/canvas.height,motion?.distance>2.24?Math.min(7.75,motion.distance-.28):0);
   stats.speed=v;stats.factor=factor;stats.range=range*factor;stats.curtain=eye.z;
   return factor;
 };
}
