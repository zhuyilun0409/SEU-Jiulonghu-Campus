import * as T from 'three';
import {Reflector} from 'three/addons/objects/Reflector.js';

// One shared planar pass for the most prominent nearby window wall. Project
// the cached texture in world coordinates so the frame can be reused on turns.
export function glazing(scene,mainCamera,light){
  const mirror=new Reflector(new T.PlaneGeometry(),{textureWidth:768,textureHeight:480,multisample:0});
  const plane=new T.Vector4(),projection=new T.Matrix4(),inverse=new T.Matrix4();
  const amount={value:0},map={value:null};
  Object.assign(light,{glassPlane:{value:plane},glassProjection:{value:projection},glassAmount:amount,glassMap:map});
  const groups=[],front=new T.Vector3(0,0,1),view=new T.Vector3(),hit=new T.Vector3();
  const lastPos=new T.Vector3(),lastRot=new T.Quaternion();
  let previous=null,quality=0,next=0,water,skyState='';
  function register(sphere,strips){if(strips.length)groups.push({sphere,strips})}
  function update(level){quality=level}
  function choose(eye,limit){
    let best=null,score=Infinity;
    for(const {sphere,strips} of groups){
      if(sphere.distanceToPoint(eye)>limit)continue;
      for(const row of strips){
        const facing=-view.dot(row.normal);
        if(facing<.16)continue;
        const depth=hit.subVectors(eye,row.origin).dot(row.normal);
        if(depth<.32||depth>limit)continue;
        hit.addScaledVector(view,depth/facing);
        const u=hit.dot(row.axis),v=hit.y;
        const dx=Math.max(0,-u,u-row.w),dy=Math.max(0,-v,v-row.h);
        const off=Math.hypot(dx,dy);
        if(off>depth*.83+1)continue;
        const cost=(depth+off*2.2)/facing*(row===previous?.96:1);
        if(cost<score){score=cost;best=row}
      }
    }
    return best;
  }
  scene.onBeforeRender=(renderer,world,camera)=>{
    if(camera!==mainCamera)return;
    amount.value=0;
    if(!quality||!renderer.extensions.has('EXT_color_buffer_float')){previous=null;return}
    const limit=quality===2?56:33;
    camera.getWorldDirection(view);
    const row=choose(camera.position,limit);
    if(!row){previous=null;return}
    const eye=camera.position;
    const depth=hit.subVectors(eye,row.origin).dot(row.normal);
    const sky=[Math.round(light.solar.value.x*100),light.wet.value,light.overcast.value,camera.aspect].join(':');
    if(row!==previous||sky!==skyState||light.t.value>=next||eye.distanceToSquared(lastPos)>.15||Math.abs(camera.quaternion.dot(lastRot))<.998){
      // Clip just ahead of the outer pane, including quantization error.
      mirror.position.copy(row.origin).addScaledVector(row.normal,.022);
      const size=quality===2?896:576;
      const aspect=T.MathUtils.clamp(camera.aspect,.5,2.2);
      mirror.getRenderTarget().setSize(Math.round(size*Math.min(1,aspect)),Math.round(size/Math.max(1,aspect)));
      mirror.quaternion.setFromUnitVectors(front,row.normal);
      mirror.updateMatrixWorld();
      // Neither the façade nor the lake should recursively render a reflection.
      water??=scene.children.find(obj=>obj.isReflector);
      const visible=water?.visible;
      if(water)water.visible=false;
      map.value=null;
      try{mirror.onBeforeRender(renderer,world,camera)}finally{if(water)water.visible=visible}
      map.value=mirror.getRenderTarget().texture;
      projection.copy(mirror.material.uniforms.textureMatrix.value).multiply(inverse.copy(mirror.matrixWorld).invert());
      plane.set(row.normal.x,0,row.normal.z,-row.normal.dot(row.origin));
      lastPos.copy(eye);lastRot.copy(camera.quaternion);previous=row;skyState=sky;
      next=light.t.value+Math.max(1/(quality===2?24:12),scene.userData.reflectionInterval);
    }
    amount.value=1-T.MathUtils.smoothstep(depth,.63*limit,limit);
  };
  return {register,update};
}

export const glassGLSL=`
  uniform sampler2D glassMap;
  uniform mat4 glassProjection;
  uniform vec4 glassPlane;
  uniform float glassAmount;
  vec3 nearbyReflection(vec3 sky,vec3 wp,vec3 face,float pane){
    if(glassAmount<.001||dot(face,glassPlane.xyz)<.995)return sky;
    float delta=abs(dot(glassPlane,vec4(wp,1.)));
    if(delta>1.1)return sky;
    vec4 q=glassProjection*vec4(wp,1.);
    if(q.w<=.01)return sky;
    vec2 st=q.xy/q.w+vec2(.0015,.0028)*(pane-.5);
    vec2 margin=smoothstep(vec2(0.),vec2(.06),min(st,1.-st));
    float strength=glassAmount*margin.x*margin.y*(1.-smoothstep(.1,1.1,delta));
    return mix(sky,texture2D(glassMap,st).rgb,.84*strength);
  }
`;
