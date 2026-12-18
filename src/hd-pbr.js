import {taobeiRoof} from './taobei-plan.js';
import {leavesGLSL,coatGLSL} from './season.js';
import * as T from 'three';
import {landingGLSL} from './landing.js';
import {noiseGLSL} from './lake.js';
import {nightGLSL} from './night.js';
// Texture period in metres, normal gain, tint detail and relief (metres).
// Use the measured material scale when the repeat is not art directed.
const paint={
 flags:[2.95,.8,.68,.006],wall:[3.1,.66,.48,.01],lime:[4,.44,.43,.005],
 block:[3.6,.53,.39,.008],steps:[3.15,.72,.67,.009],bricks:[2,.78,.68,.014],
 paint:[2.4,.45,.26,.004],tiles:[2.44,.32,.24,.005],roof:[3,.75,.75,.024],
 paving:[2.6,.82,.76,.014],deck:[2.7,.83,.79,.009],slate:[2.4,.8,.61,.008],
 earth:[2.6,1.13,.82,.013],bark:[2.15,1.37,.88,.021],shore:[2.4,1.25,.87,.034],
 granite:[4.0,1.14,.81,.019],moss:[3.5,1.04,.95,.024],berm:[3.8,1.04,.79,.016],
 wood:[2.55,.56,.51,.006],road:[4.9,.89,.64,.009],cotta:[3.7,.37,.42,.004],
 plaster:[3.2,.36,.28,.003],plaza:[4.4,.74,.62,.011],rust:[1.23,.77,.64,.004]
};
// Polished, upward-facing material only. The reflection mask rides along in
// unused alpha of the linear scene target. No screen pass for grass or rock.
const gloss={plaza:.68,flags:.75,paving:.52,slate:.55,deck:.351,steps:.387,road:.135,bricks:.22};
const shaderMain=`
  vec3 face=normalize(hdN);
  if(!gl_FrontFacing)face=-face;
  float eye=distance(cameraPosition,hdP);
  float fade=1.-smoothstep(8.,41.,eye);
  vec2 at=hdUV/hdParams.x;
  vec2 dx=dFdx(at),dy=dFdy(at);
  vec3 dp=dFdx(hdP),dq=dFdy(hdP);
  vec3 ta=cross(dq,face),tb=cross(face,dp);
  vec3 tng=ta*dx.x+tb*dy.x;
  vec3 bit=ta*dx.y+tb*dy.y;
  float rec=inversesqrt(max(1.e-16,max(dot(tng,tng),dot(bit,bit))));
  mat3 basis=mat3(tng*rec,bit*rec,face);
  vec3 vDir=normalize(cameraPosition-hdP);
  vec3 tangentEye=vDir*basis;
  vec4 relief=textureGrad(reliefMap,at,dx,dy);
  if(fade>0.&&tangentEye.z>.09){
    vec2 stepUV=tangentEye.xy/(.21+tangentEye.z)*hdParams.w*fade/hdParams.x;
    vec2 off=stepUV*(relief.w-.49);
    vec4 r2=textureGrad(reliefMap,at+off,dx,dy);
    at+=mix(off,stepUV*(r2.w-.49),.56);
    relief=textureGrad(reliefMap,at,dx,dy);
  }
  vec4 base=textureGrad(albedoMap,at,dx,dy);
  vec3 grain=pow(max(base.rgb,vec3(.002)),vec3(2.2))*hdBalance;
  grain=mix(grain,vec3(dot(grain,vec3(.26,.68,.06))),.29);
  float art=hdParams.z;
  float occl=mix(.62,1.02,base.a)*(.93+.105*relief.w);
  vec2 wp=hdP.xz;
  float zoneNoise=noise2(wp*.21+hdP.y*.094);
  float lower=1.-smoothstep(.04,1.6,hdP.y);
  float soft=1.-smoothstep(.49,.68,abs(face.y));
  float aging=mix(.94,1.035,zoneNoise)-soft*lower*.18;
  if(hdKind==7.&&soft>.35&&eye<83.){
    float across=dot(hdP.xz,vec2(face.z,-face.x));
    float drip=noise2(vec2(across*5.81,hdP.y*.38));
    float stain=smoothstep(.65,.93,drip)*smoothstep(.35,.78,zoneNoise);
    float splash=smoothstep(.27,.78,drip)*lower;
    aging*=1.-soft*(.103*stain+.124*splash)*(1.-smoothstep(42.,83.,eye));
    diffuseColor.rgb*=mix(vec3(1.),vec3(.88,.904,.853),splash*.51);
  }
  float localWet=wet*smoothstep(.47,.61,face.y);
  diffuseColor.rgb*=mix(vec3(1.),clamp(grain,vec3(.15),vec3(2.15)),art)*aging*occl;
  float poolsOfWater=0.;
  if(localWet>.01&&(hdKind==8.||hdKind==1.)){
    float frost=zoneNoise+.15*(noise2(wp*2.4)-.45)+.082*(noise2(wp*6.8)-.5);
    poolsOfWater=smoothstep(.343,.643,frost)*clamp(relief.w*1.55+.27,0.,1.);
    localWet*=.43+.57*poolsOfWater;
    vec3 lightAir=mix(vec3(.006,.011,.023),vec3(.058,.084,.129),day);
    float horiz=pow(1.-clamp(vDir.y,0.,1.),3.);
    totalEmissiveRadiance+=lightAir*poolsOfWater*(.35+.78*horiz);
  }
  diffuseColor.rgb*=mix(1.,.57,localWet);
  vec2 ns=(relief.rg*2.-1.)*hdParams.y*(.56+.44*fade);
  vec3 top=normalize(basis*vec3(ns,sqrt(max(.085,1.-dot(ns,ns)))));
  float openSky=smoothstep(.015,.74,hdAO);
  if(snowPack>0.)diffuseColor.rgb=powder(diffuseColor.rgb,hdP,face.y,hdKind,openSky);
  if(hdP.y<3.2){
    vec2 mapAt=(wp+vec2(870.,880.))/2048.;
    vec3 a=texture2D(districtMap,vec2(mapAt.x,1.-mapAt.y)).rgb;
    float k=1.-smoothstep(.28,3.2,hdP.y);
    diffuseColor.rgb*=(1.-.6*a.b*k)*(1.-.74*a.g*k);
    totalEmissiveRadiance+=vec3(.254,.144,.067)*a.r*k*(1.-day);
  }
  if(day<.999){
    vec2 axis=mat2(.998,.063,-.063,.998)*wp;
    totalEmissiveRadiance+=(1.-day)*masonry(axis,hdP,face,hdKind,diffuseColor.rgb);
    if(hdP.y<10.&&eye<189.)totalEmissiveRadiance+=pools(hdP,top,diffuseColor.rgb,hdKind,eye)*(1.-day)*(1.-smoothstep(134.,189.,eye));
  }
`;
export function physical(light,stream){
 const materials=new Map();
 function get(id){
  if(materials.has(id))return materials.get(id);
  const m=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.75});
  if(id==='rust')m.metalness=.35;
  m.name='矿物与纤维 · '+id;
  const s=stream.slot(id),desc=s.desc;
  const kd=id==='road'?8:['plaza','paving','steps','flags','slate','bricks','deck'].includes(id)?1:['bark','berm','shore','moss','earth'].includes(id)?3:7;
  m.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,light,{
     albedoMap:s.pair[0],reliefMap:s.pair[1],hdKind:{value:kd},finishGloss:{value:gloss[id]||0},
     hdBalance:{value:new T.Vector3(...desc.linear.map(v=>1/Math.max(.009,v)))},
     hdParams:{value:new T.Vector4(...paint[id])}
    });
    const vars=`varying vec3 hdP,hdN; varying vec2 hdUV; varying float hdAO;
`;
    shader.vertexShader=vars+'attribute float skylight;\n'+shader.vertexShader
      .replace('#include <begin_vertex>',`#include <begin_vertex>
       vec4 pt=vec4(position,1.);
       #ifdef USE_INSTANCING
        pt=instanceMatrix*pt;
       #endif
       hdP=(modelMatrix*pt).xyz;
       hdN=inverseTransformDirection(transformedNormal,viewMatrix);
       hdUV=uv;hdAO=skylight;`);
    shader.fragmentShader=vars+`uniform sampler2D albedoMap,reliefMap,districtMap;
      uniform float day,wet,hdKind,finishGloss;uniform vec4 hdParams;uniform vec3 hdBalance;
    `+noiseGLSL+leavesGLSL+coatGLSL+nightGLSL+landingGLSL+shader.fragmentShader
       .replace('#include <color_fragment>','#include <color_fragment>\n'+shaderMain)
       .replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
          normal=normalize(mat3(viewMatrix)*top);`)
       .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
          roughnessFactor=mix(clamp(relief.z*.86+.085,.28,.94),.212+.064*(1.-poolsOfWater),localWet);`)
       .replace('#include <aomap_fragment>',`#include <aomap_fragment>
          reflectedLight.indirectDiffuse+=(.048+.063*lower)*vec3(1.,.71,.46)*diffuseColor.rgb*day*soft;
          reflectedLight.indirectDiffuse*=(.28+.72*openSky)*occl;
          reflectedLight.directDiffuse*=.79+.21*openSky;
          reflectedLight.indirectSpecular*=.58+.42*openSky;`)
       .replace('#include <opaque_fragment>',`
         if(eye<64.&&face.y>.91&&abs(hdP.y-.151)<.012&&abs(wp.x+209.)<19.&&abs(wp.y+43.)<13.)
            outgoingLight=onBoards(outgoingLight,wp,vDir,top,clamp(base.a*relief.w,0.,1.));
         #include <opaque_fragment>
         if(finishGloss>.0&&face.y>.958&&hdP.y<8.1&&eye<65.){
           float worn=.63+.34*zoneNoise+.24*(.69-relief.z);
           float joints=clamp(.65*relief.w+.64*base.a,.28,1.);
           float damp=(1.-day)*worn*joints*finishGloss;
           float puddle=(.312+.659*poolsOfWater)*joints;
           gl_FragColor.a=1.-min(.96,mix(damp,puddle,localWet));
         }`);
  };
  m.customProgramCacheKey=()=>'seu/pbr.7';
  materials.set(id,m);return m;
 }
 return get;
}
const lib={107:'slate',109:'granite',113:'plaza',114:'block',115:'lime',120:'steps',140:'lime',153:'flags'};
const peach={61:'plaster',63:'slate',65:'tiles',66:'tiles',67:'tiles',68:'paint',84:'plaster'};
const cafe={61:'block',63:'slate',64:'cotta',73:'plaster',76:'paint'};
const commons={3:'slate',12:'wall',21:'paint',38:'block',61:'block',63:'slate',73:'plaster',76:'paint'};
const around={主干道:{33:'road'},支路:{39:'road'},人行道:{31:'paving'},桥面:{30:'flags',38:'block'},
 '九曲桥与跨水桥梁 | 栏杆':{21:'lime',38:'block'},'校园绿地 | 岸线':{2:'shore'}};
const solids={2:0x917e65,21:0xddd6c6,30:0xc0b7a3,31:0xada999,33:0x68676a,38:0xbab5a5,39:0x888880,61:0xc3c7c6,63:0x5f6869,64:0xbf5738,65:0xe0e2dd,68:0xc8cbc7,73:0xbec1bb,76:0xd8dcd8,107:0x77746e,109:0x757778,113:0xc4bcae,114:0xb9b6aa,115:0xdddcd4,120:0xb7b2a9,140:0xe5e2da,153:0xbcb8ae};
const color=new T.Color();
export function faces(scene,stream,get){
 const buckets=new Map(),staticBatches=[],ranges=[];
 let detailed=false;
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),normal=new T.Vector3();
 // Reuse the original triangle topology, collision and baked sky access.
 // Split shared vertices at silhouette edges to keep the correct normal and
 // a continuous UV projection on each planar elevation.
 function take(name,geo,ids,dorm){
   const library=name.includes('图书馆'),dining=name==='桃园北食堂',house=dorm?.district;
   const hall=/^(桃|梅|橘)园食堂$/.test(name);
   const table=library?lib:dining?cafe:house?peach:hall?commons:around[name];
   if(!table)return;
   const p=geo.attributes.position.array,ind=geo.index.array,sky=geo.attributes.skylight.array;
   const surface=geo.attributes.surface.array;
   const axis=house?dorm.a:dining?taobeiRoof[2]:.063,cos=Math.cos(axis),sin=Math.sin(axis);
   // The roof survey runs after the HD faces have moved into material batches.
   if(house)geo.userData.roofIndex=ind;
   // The road shoulder and crossing builders must see every lane, including
   // the lake and Taoyuan sections moved into the HD material batches.
   if(name==='主干道'||name==='支路')geo.userData.roadIndex=ind;
   const keep=[],replace=[];
   for(let j=0;j<ind.length;j+=3){
     const i=ind[j],k=ids[i],id=surface[i]===22?null:house&&surface[i]===17?'roof':table[k];
     if(!id){keep.push(i,ind[j+1],ind[j+2]);continue}
     a.fromArray(p,3*i);b.fromArray(p,ind[j+1]*3);c.fromArray(p,ind[j+2]*3);
     const x=(a.x+b.x+c.x)/3,z=(a.z+b.z+c.z)/3;
     const area=library?'library':house?dorm.district+'园'+dorm.number:dining?'food':hall?name:
      x>-431&&x<117&&z>-327&&z<237?'lake':
      x>462&&x<930&&z<43&&z> -500?'east':null;
     if(!area){keep.push(i,ind[j+1],ind[j+2]);continue}
     replace.push(i,ind[j+1],ind[j+2]);
     normal.crossVectors(b.sub(a),c.sub(a)).normalize();
     const nx=normal.x*cos-normal.z*sin,nz=normal.z*cos+normal.x*sin;
     const horizontal=Math.abs(normal.y)>.57;
     const key=area+':'+id;
     let bucket=buckets.get(key);
     if(!bucket){
       bucket={id,area,p:[],uv:[],color:[],sky:[],anchor:[x,z]};buckets.set(key,bucket);
     }
     color.set(solids[k]??0xcdc9bf);
     if(house&&(k===66||k===67||k===84))color.set(k===66?0xddd8c9:k===67?0xdeddd6:0xbac1bf);
     if(hall&&k===3)color.set(0x767776);
     if(id==='roof')color.set(0x477983);
     if(id==='steps')color.set(0xb3afa7);
     if(id==='block'&&library&&name.includes('台阶'))color.set(0xaaa79e);
     for(let h=j;h<j+3;h++){
      const ix=ind[h],X=p[3*ix],Y=p[3*ix+1],Z=p[3*ix+2],u=X*cos-Z*sin,v=Z*cos+X*sin;
      bucket.p.push(X,Y,Z);
      if(horizontal)bucket.uv.push(u,-v);
      else bucket.uv.push(Math.abs(nx)>Math.abs(nz)?-v:u,Y);
      bucket.color.push(color.r,color.g,color.b);
      bucket.sky.push(sky[ix]);
     }
   }
   if(replace.length){
     // Keep both regions in one immutable index buffer. One draw-range
     // change hides just the triangles replaced by the streamed material.
     geo.setIndex(keep.concat(replace));
     ranges.push([geo,keep.length,ind.length]);
   }
 }
 function finish(){
  for(const [key,b] of buckets){
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(b.p,3));
   geo.setAttribute('color',new T.Float32BufferAttribute(b.color,3));
   geo.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));
   geo.setAttribute('skylight',new T.Uint8BufferAttribute(b.sky,1,true));
   geo.computeVertexNormals();geo.computeBoundingSphere();
   const mesh=new T.Mesh(geo,get(b.id));
   mesh.name='4K · '+key;mesh.receiveShadow=true;mesh.castShadow=true;
   const s=geo.boundingSphere;
   if(b.area==='east'){if(b.id==='shore')stream.register(b.id,518,-55,43);else stream.register(b.id,699,-229,228)}
   else if(b.area==='lake'){
     if(b.id==='shore')stream.register(b.id,-250,-41,136);
     else if(key.endsWith('road')||key.endsWith('paving'))stream.register(b.id,-127,4,219);
     else stream.register(b.id,-234,-54,95);
   }else stream.register(b.id,s.center.x,s.center.z,Math.min(118,s.radius+43));
   mesh.visible=false;scene.add(mesh);staticBatches.push([mesh,s,b.id]);
  }
  buckets.clear();
 }
 function update(pos,range){
  if(detailed!==stream.active){
    detailed=stream.active;
    for(const [geo,keep,full] of ranges)geo.setDrawRange(0,detailed?keep:full);
    if(!detailed)for(const [m] of staticBatches)m.visible=false;
  }
  if(!detailed)return;
  for(const [m,s,id] of staticBatches){
   const d=pos.distanceTo(s.center)-s.radius;
   m.visible=d<range;
   m.castShadow=d<105&&!['road','paving','plaza','shore','bricks'].includes(id);
  }
 }
 return {take,finish,update};
}
