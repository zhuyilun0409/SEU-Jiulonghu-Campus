import {leavesGLSL} from './season.js';
import * as T from 'three';

// One travelling front shared by stems, canopy silhouettes, leaf sprays and shadows.
export const windGLSL=`
  float gust(vec2 xz,float time){
    float u=dot(xz,vec2(.81,.59));
    return .46*sin(.38*u-time*1.75+.9*sin(xz.y*.31-time*.63))
          +.33*sin(.77*u-2.85*time+xz.x*.16)+.21*sin(.11*u-.63*time);
  }
  vec3 bendTree(vec3 p,float time,float wetness){
    float a=gust(p.xz,time);
    float h=smoothstep(.45,10.,p.y);
    float flutter=sin(p.y*1.93+p.x*1.32+time*3.1);
    float amt=(.24*a+.045*flutter+.073)*h*(1.+.62*wetness);
    return amt*vec3(.87,-.17*a,.53);
  }
`;

export function windShader(shader,light,instanced){
  const compute=instanced?`
    vec3 anchor=(instanceMatrix*vec4(position,1.)).xyz;
    transformed+=inverse(mat3(instanceMatrix))*bendTree(anchor,t,wet);
  `:`
    if(surface==6.)transformed+=bendTree(position,t,wet);
  `;
  Object.assign(shader.uniforms,{t:light.t,wet:light.wet});
  shader.vertexShader=(instanced?'':'attribute float surface;')+
    'uniform float t,wet;\n'+windGLSL+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+compute);
}

export function canopyDepth(light,instanced){
  const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});
  depth.onBeforeCompile=shader=>{
    windShader(shader,light,instanced);
    if(!instanced){
      // Recess just the shadow caster for shallow paving slabs. At sunset
      // the PCF footprint can straddle both sides of the same stone.
      shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nif(surface==1.&&position.y<1.6)transformed.y-=.11;');
    }
  };
  depth.customProgramCacheKey=()=>instanced?'crown':'forest';
  return depth;
}

export function meadow(scene,light,bytes,random){
  const size=4096;
  if(bytes.byteLength!==size*size)throw Error('草地数据与模型不匹配');
  const heights=new T.DataTexture(bytes,size,size,T.RedFormat,T.UnsignedByteType);
  heights.needsUpdate=true;
  const geom=new T.InstancedBufferGeometry();
  const positions=[],normals=[],colors=[],indices=[];
  for(let j=0;j<4;j++){
    const angle=j*2.4;
    const x=Math.cos(angle),z=Math.sin(angle);
    const base=positions.length/3;
    for(const [width,h] of [[-1,0],[1,0],[-.54,.57],[.54,.57],[0,1]]){
      const spread=.041+h*h*(.039+.012*j);
      positions.push(spread*x+width*.009*z,h*(.085+j*.018),spread*z-width*.009*x);
      normals.push(x*.31,.95,z*.31);
      colors.push(.051+.148*h,.108+.211*h,.021+.039*h);
    }
    indices.push(base,base+1,base+2,base+2,base+1,base+3,base+2,base+3,base+4);
  }
  for(const [name,list] of Object.entries({position:positions,normal:normals,color:colors})){
    geom.setAttribute(name,new T.Float32BufferAttribute(list,3));
  }
  geom.setIndex(indices);
  const count=24576;
  const seeds=new Float32Array(count*4);
  // Two overlapping scales: an even, jittered carpet nearby and sparser
  // tall tufts further away. Each scale wraps only beyond its fade distance.
  for(let i=0;i<count;i++){
    const j=Math.floor(i/2);
    seeds[i*4]=(j*.754877666+i%2*.36+random()*.004)%1;
    seeds[i*4+1]=(j*.569840291+i%2*.14+random()*.004)%1;
    seeds[i*4+2]=random();
    seeds[i*4+3]=random();
  }
  geom.setAttribute('seed',new T.InstancedBufferAttribute(seeds,4));
  const radius={value:16},origin={value:new T.Vector3()};
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  mat.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{t:light.t,wet:light.wet,heights:{value:heights},radius,origin,season:light.season,snowPack:light.snowPack});
    shader.vertexShader=`
      attribute vec4 seed;
      uniform sampler2D heights;
      uniform float radius,t,wet;
      ${leavesGLSL}
      uniform vec3 origin;
      ${windGLSL}
    `+shader.vertexShader.replace('#include <begin_vertex>',`
      // Wrap at the faded edge so roots stay fixed as the camera moves.
      float wider=float(gl_InstanceID%2);
      float span=radius*mix(.49,1.,wider);
      vec2 offset=mod(seed.xy*span*2.-origin.xz+span,span*2.)-span;
      vec2 base=origin.xz+offset;
      float h=texture2D(heights,(base+vec2(900.,800.))/2048.).r*255.;
      float fade=(1.-smoothstep(.63*span,span,length(offset)))*step(.5,h);
      vec2 courtyard=mat2(.998,.06266,-.06266,.998)*(base-vec2(345.25,70.97));
      vec2 forecourt=mat2(.99762,.06895,-.06895,.99762)*(base-vec2(-322.2,249.6));
      if(abs(abs(courtyard.x)-13.4)<9.36&&abs(courtyard.y-7.94)<3.02)fade=0.;
      if(abs(forecourt.x)<16.1&&abs(forecourt.y-6.34)<1.39)fade=0.;
      vec2 crossing=mat2(.998016,.062958,-.062958,.998016)*base;
      if(abs(crossing.x-342.35)<5.15&&abs(crossing.y-53.55)<1.43)fade=0.;
      vec2 tao=mat2(.978148,.207912,-.207912,.978148)*(base-vec2(656.,-408.));
      float u=abs(tao.x);
      bool mainWalk=u<3.06&&abs(tao.y-27.5)<38.1;
      bool tiledWalk=u<60.65&&abs(tao.y)<2.64;
      bool entries=tao.y<0.&&tao.y> -10.5&&(abs(u-16.)<3.42||abs(u-46.)<3.42);
      bool terraces=u>5.48&&u<59.9&&tao.y< -5.89&&tao.y> -25.1;
      bool stands=abs(tao.y-5.68)<1.24&&(abs(u-18.5)<3.63||abs(u-41.1)<3.63);
      if(mainWalk||tiledWalk||entries||terraces||stands)fade=0.;
      float a=seed.z*6.283;
      float wave=gust(base,t);
      float patchHeight=.83+.13*sin(base.x*2.4+sin(base.y*3.1))+.07*cos(base.y*.95);
      vec3 transformed=position*(.62+seed.w*.68+wider*.19)*fade*patchHeight;
      transformed.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*transformed.xz;
      float tip=position.y*6.8;
      float sway=wave*.72+.25+.18*sin(a+t*4.5);
      transformed.xz+=vec2(.082,.044)*tip*tip*sway*(1.+wet*.6)*fade;
      transformed.y*=(1.-.135*abs(sway))*(1.-snowPack*.55);
      transformed+=vec3(base.x,(h-1.)*.01-.009,base.y);
      vColor.rgb*=(.76+.38*seed.z+.13*wave)*(.91+.09*tip);
      vColor.rgb*=mix(vec3(1.39,1.05,.81),vec3(.74,.99,.93),smoothstep(.65,.96,patchHeight));
      vColor.rgb=seasonalGrass(vColor.rgb);
      vColor.rgb=mix(vColor.rgb,vec3(.59,.635,.672),snowPack*smoothstep(.04,.78,tip)*.92);
    `);
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\nnormal*=faceDirection;');
  };
  const grass=new T.Mesh(geom,mat);
  grass.frustumCulled=false;grass.receiveShadow=true;grass.name='草坪 · 风动草叶';
  scene.add(grass);
  return (pos,quality)=>{
    radius.value=[9,16,20][quality];
    origin.value.copy(pos);
    geom.instanceCount=[2540,13312,count][quality];
    grass.visible=pos.y<10;
  };
}
