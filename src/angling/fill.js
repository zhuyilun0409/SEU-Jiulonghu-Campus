import {Color,Vector4} from 'three';

// One four-metre lamp for the catch close-up. A PointLight in the main scene
// changes the shader key even on roads and trees far outside its range.
// Share the same falloff and direct-light equations on the foreground only.
const lamp={value:new Vector4(0,0,0,0)},tint={value:new Color(0xffecd2)};
const prepared=new WeakSet();
function prepare(m){
 if(!m||prepared.has(m)||!(m.isMeshToonMaterial||m.isMeshPhongMaterial||m.isMeshStandardMaterial))return;
 prepared.add(m);
 const before=m.onBeforeCompile,key=m.customProgramCacheKey();
 m.customProgramCacheKey=()=>key+'-bank-fill';
 m.onBeforeCompile=function(s,r){
   before.call(this,s,r);
   s.uniforms.bankFill=lamp;s.uniforms.bankTone=tint;
   s.fragmentShader='uniform vec4 bankFill; uniform vec3 bankTone;\n'+s.fragmentShader.replace('#include <lights_fragment_begin>',`
     #include <lights_fragment_begin>
     #ifdef RE_Direct
       if(bankFill.w>0.){
         vec3 toLamp=(viewMatrix*vec4(bankFill.xyz,1.)).xyz-geometryPosition;
         directLight.direction=normalize(toLamp);
         directLight.color=bankTone*bankFill.w*getDistanceAttenuation(length(toLamp),4.,1.4);
         directLight.visible=any(notEqual(directLight.color,vec3(0.)));
         RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
       }
     #endif`);
 };
 m.needsUpdate=true;
}
export function lightAngler(root){
 root.traverse(({material:m})=>{if(Array.isArray(m))m.forEach(prepare);else prepare(m)});
}
export function keyLight(root,hour){
 lightAngler(root);
 const v=new Vector4(.66,1.75,-1.08,1).applyMatrix4(root.matrixWorld);
 v.w=hour<6.45||hour>17?1.79:.43;
 return (render,...args)=>{
   lamp.value.copy(v);
   try{render(...args)}finally{lamp.value.w=0}
 };
}
