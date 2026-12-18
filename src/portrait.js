import * as T from 'three';
import * as heroine from './heroine-colors.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

// All positions are evaluated after the morphs. In particular the iris stays
// at a fixed scale while the physical eyelid aperture changes around it.
const vertex=`
  varying vec3 localMM,headRight,headFront;
`;
const coords=`
  localMM=transformed*1000.;
  headRight=normalize(normalMatrix[0]);
  headFront=-normalize(normalMatrix[2]);
`;
const eyes=`
  uniform vec3 iris;
  uniform vec2 look;
`;
const eyeMap=`
  vec2 uvEye=vMapUv;
  float d=sign(localMM.x);
  vec2 p=(localMM.xy-vec2(d*iris.x,iris.y+.42)-look)/iris.z;
  float edge=length(p);
  float aa=max(.013,min(.74,fwidth(edge)*.67));
  float lid=smoothstep(.47,.92,uvEye.y);
  float corner=smoothstep(.29,.5,abs(uvEye.x-.5));
  vec3 white=mix(vec3(1.,.949,.91),vec3(.63,.423,.441),.8*lid+.17*corner);
  white*=vec3(1.,.98,.985)-vec3(.12,.11,.1)*smoothstep(.65,.695,uvEye.y);
  vec3 lake=texture2D(map,.5-p/2.32).rgb;
  lake*=1.-.23*lid;
  diffuseColor.rgb=mix(lake,white,smoothstep(.94-aa,.94+aa,edge));
`;
const tint=`
  vec3 keyDir=normalize(vec3(.37,.72,.58));
  #if NUM_DIR_LIGHTS > 0
    keyDir=directionalLights[0].direction;
  #endif
  vec3 viewDir=normalize(vViewPosition);
  float azimuth=dot(keyDir,headRight),front=dot(keyDir,headFront);
  float x=localMM.x,y=localMM.y,z=localMM.z;
  float cheek=smoothstep(37.,79.,abs(x))*(1.-smoothstep(56.,114.,y));
  float light=x*.012*azimuth+front*.64+.24+.073*cos(.077*y);
  float edge=smoothstep(-.099,.048,light);
  vec3 tone=mix(vec3(.91,.673,.701),vec3(1.01,1.,.997),edge);
  tone*=mix(vec3(1.),vec3(.98,.79,.78),cheek);
  float under=1.-smoothstep(.31,.53,-normal.y);
  float turn=1.-abs(dot(normal,viewDir));
  float side=dot(headRight,viewDir);
  float nose=exp(-pow(abs(x+3.*sign(side))*.128,2.)-pow(abs(y-22.)*.064,2.));
  tone*=mix(vec3(1.),vec3(.95,.686,.62),nose*(.11+.77*abs(side)));
  tone*=mix(vec3(.987,.854,.86),vec3(1.),max(under,smoothstep(-39.,-28.,y)));
  float root=.35*smoothstep(88.,124.,y+5.*cos(.12*x));
  tone*=mix(vec3(1.),vec3(.779,.422,.46),root);
  tone=mix(tone,vec3(.66,.39,.38),smoothstep(-64.,31.,z)*.61);
  float gleam=smoothstep(.59,.92,turn)*(.56+.44*smoothstep(-.23,.29,dot(normal,keyDir)));
  outgoingLight=mix(diffuseColor.rgb,outgoingLight,.024)*tone+vec3(.083,.072,.057)*gleam;
`;
const studentTint=`
  vec3 keyDir=normalize(vec3(.37,.72,.58));
  #if NUM_DIR_LIGHTS > 0
    keyDir=directionalLights[0].direction;
  #endif
  vec3 eyeLine=normalize(vViewPosition);
  float k=dot(keyDir,headRight),front=dot(keyDir,headFront);
  float x=localMM.x,y=localMM.y,z=localMM.z;
  float shade=x*.010*k+front*.62+.24+.055*cos(.078*y);
  vec3 tone=mix(vec3(.948,.759,.783),vec3(1.),smoothstep(-.121,.057,shade));
  float turn=1.-abs(dot(normal,eyeLine));
  float side=dot(headRight,eyeLine);
  float nosePlane=exp(-pow(abs(x+2.6*sign(side))*.132,2.)-pow(abs(y-21.)*.063,2.));
  tone*=mix(vec3(1.),vec3(.98,.738,.688),nosePlane*.74*abs(side));
  tone*=mix(vec3(1.),vec3(.89,.51,.49),smoothstep(93.,142.,y)*.56);
  tone*=mix(vec3(1.),vec3(.8,.52,.51),smoothstep(-66.,3.,z)*.43);
  tone*=mix(vec3(1.),vec3(.95,.816,.744),smoothstep(58.,81.,abs(x)));
  float rim=smoothstep(.56,.94,turn)*(1.-smoothstep(19.,49.,y))*(.24+.76*smoothstep(-.16,.24,dot(normal,keyDir)));
  outgoingLight=mix(diffuseColor.rgb,outgoingLight,.012)*tone+vec3(.112,.146,.151)*rim;
  // A fine, tapered accent along the tip only appears in a turned view.
  float nearSide=smoothstep(.18,.51,abs(side))*(1.-smoothstep(.78,.97,abs(side)));
  float crest=20.8;
  float ridgeX=x*sign(side)-.036*(y-crest)-.17*max(0.,crest-y);
  float aa=max(.12,fwidth(ridgeX)*.72);
  float along=smoothstep(11.,15.,y)*(1.-smoothstep(24.,36.4,y));
  float trace=1.-smoothstep(.235-aa,.235+aa,abs(ridgeX+.82));
  float gleam=1.-smoothstep(.65-aa,.65+aa,abs(ridgeX-.62));
  outgoingLight=mix(outgoingLight,vec3(1.,.919,.831),nearSide*.82*gleam*along*smoothstep(17.,22.,y));
  outgoingLight=mix(outgoingLight,vec3(.34,.068,.046),nearSide*.79*trace*along);
  float hairRim=smoothstep(.76,.99,turn)*smoothstep(15.,57.,abs(x))*(1.-smoothstep(22.,52.,y));
  outgoingLight+=vec3(.09,.113,.114)*hairRim;
`;
const illustratedEye=`
  vec2 uvEye=vMapUv;
  float d=sign(localMM.x);
  float side=dot(normalize(vViewPosition),headRight);
  vec2 p=(localMM.xy-vec2(d*iris.x,iris.y)-look)/iris.z;
  p.x*=1.-.197*smoothstep(.16,.68,-side*d);
  p.x-=.098*side;
  float edge=length(p);
  float aa=max(.009,min(.73,fwidth(edge)*.66));
  float lid=smoothstep(.41,.96,uvEye.y);
  float corner=smoothstep(.227,.5,abs(uvEye.x-.5));
  vec3 white=mix(vec3(1.,.915,.88),vec3(.539,.289,.303),.75*lid+.19*corner);
  white*=vec3(.998,.959,.958)-vec3(.16,.14,.13)*smoothstep(.62,.693,uvEye.y);
  vec3 lake=texture2D(map,.5-p/2.32).rgb*(1.-.049*lid);
  float glint=length(p+vec2(-.39,-.156));
  lake=mix(lake,vec3(1.,.986,.911),1.-smoothstep(.112-aa*.67,.122+aa*.67,glint));
  diffuseColor.rgb=mix(lake,white,smoothstep(.964-aa,.964+aa,edge));
`;
// A separate material for the fixed portrait in the lecture hall. A broad
// window lights the actual facial planes. The fill keeps the far cheek legible
// at the back of the room without the students' hard two-tone transition.
const hallEyes=`
  float s=sign(localMM.x);
  vec2 p=(localMM.xy-vec2(s*(iris.x-.28),iris.y+.3+s*.35))/iris.z;
  float radius=length(p);
  float aa=clamp(fwidth(radius)*.71,.016,.72);
  float rim=smoothstep(.12,.5,abs(vMapUv.x-.5));
  vec3 white=mix(vec3(.553,.464,.387),vec3(.287,.153,.1),rim*.67);
  float lidShade=mix(1.,.49,smoothstep(.42,.97,vMapUv.y));
  vec3 lake=texture2D(map,.5-p/2.32).rgb;
  diffuseColor.rgb=mix(lake,white*lidShade,smoothstep(.965-aa,.965+aa,radius));
`;
const hallLit=`
  vec3 viewDir=normalize(vViewPosition);
  vec3 key=normalize(vec3(-.57,.71,.69));
  vec3 bounce=normalize(vec3(.78,.15,.46));
  float kd=clamp((dot(normal,key)+.26)/1.26,0.,1.);
  float bd=clamp((dot(normal,bounce)+.22)/1.22,0.,1.);
  float turn=1.-abs(dot(normal,viewDir));
  float g=pow(max(0.,dot(normal,normalize(viewDir+key))),28.);
  float y=localMM.y,x=abs(localMM.x);
  float underside=1.-smoothstep(-.81,-.16,normal.y);
  float occlusion=smoothstep(-68.,15.,localMM.z);
  vec3 tone=vec3(.427,.368,.341)+vec3(.685,.707,.737)*kd+vec3(.127,.146,.177)*bd;
  tone*=mix(vec3(1.),vec3(.82,.71,.67),underside);
  tone*=1.-.147*occlusion;
  float tzone=1.-smoothstep(7.,26.,x);
  vec3 sheen=vec3(.054,.048,.044)*g*(.56+.44*tzone);
  vec3 sky=vec3(.067,.082,.106)*smoothstep(.55,1.,turn)*smoothstep(-.38,.74,normal.x);
  outgoingLight=diffuseColor.rgb*tone+sheen+sky;
`;
const hallTrim=`
  vec3 l=normalize(vec3(-.34,.79,.51));
  float sheen=pow(max(0.,dot(normal,normalize(l+normalize(vViewPosition)))),14.);
  outgoingLight=diffuseColor.rgb*(.58+.74*max(dot(normal,l),0.))+vec3(.012,.013,.016)*sheen;
`;
function shade(o,look,fixed,refined){
  const art=o.userData.illustrated;
  const {name,map,side}=o.material;
  const m=new T.MeshToonMaterial({name,map,side,vertexColors:true});
  if(map)map.anisotropy=4;
  const iris=name==='eyes'?new T.Vector3().fromArray(o.userData.iris):null;
  m.customProgramCacheKey=()=>'portrait-ink-2-'+name+(fixed?'hall':refined?'heroine':art||'');
  m.onBeforeCompile=s=>{
    s.vertexShader=vertex+s.vertexShader.replace('#include <project_vertex>',coords+'\n#include <project_vertex>');
    s.fragmentShader=vertex+s.fragmentShader;
    if(iris){
      s.uniforms.iris={value:iris};s.uniforms.look={value:look};
      s.fragmentShader=eyes+s.fragmentShader.replace('#include <map_fragment>',fixed?hallEyes:refined?heroine.eye:art?illustratedEye:eyeMap);
    }
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',
      (name==='face'?(fixed?hallLit:refined?heroine.skin:art?studentTint:tint):fixed&&name==='trim'?hallTrim:'outgoingLight=diffuseColor.rgb;')+'\n#include <opaque_fragment>');
  };
  o.material=m;o.castShadow=name==='face';o.frustumCulled=false;
}
function contourLine(color,thickness){
  const line=new T.MeshBasicMaterial({color,side:T.BackSide});
  line.customProgramCacheKey=()=>'portrait-contour-'+thickness;
  line.onBeforeCompile=s=>{
    s.vertexShader=s.vertexShader.replace('#include <project_vertex>',`
      float w=1.-smoothstep(.016,.045,position.y);
      float outer=smoothstep(.053,.085,abs(position.x));
      transformed+=normal*(${thickness}*max(w,outer));
      #include <project_vertex>`);
  };
  return line;
}
const line=contourLine(0x833e41,.00051),heroineLine=contourLine(0x955154,.00044);
// Both actors can appear in the same frame. Decode each student GLB once.
// Clone the hierarchy before creating materials so the morph weights and
// look directions stay independent while sharing geometry and textures.
const studentMeshes=new WeakMap();
async function parseSource(bytes){
  const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return (await new GLTFLoader().parseAsync(await new Response(stream).arrayBuffer(),'')).scene;
}
export async function loadPortrait(bytes,fixed=false,shared=false,refined=false){
  if(shared&&!studentMeshes.has(bytes))studentMeshes.set(bytes,parseSource(bytes));
  const scene=shared?(await studentMeshes.get(bytes)).clone(true):await parseSource(bytes);
  const faces=[],look=new T.Vector2();
  scene.traverse(o=>{
    if(!o.isMesh)return;
    if(!fixed&&o.morphTargetDictionary?.EYE_Close===undefined)throw Error('Missing portrait morphs');
    shade(o,look,fixed,refined);faces.push(o);
  });
  if(fixed)return {scene,look,faces};
  const skin=faces.find(m=>m.material.name==='face');
  let contour=skin.geometry;
  if(skin.userData.illustrated){
    // Skip the interior, upper skull and central features in the inverted
    // hull pass. Share position and morph buffers with the visible shell.
    const g=skin.geometry,idx=g.index.array,p=g.attributes.position,out=[];
    const visible=i=>p.getY(i)<.049&&(p.getY(i)<-.022||Math.abs(p.getX(i))>.047||p.getZ(i)>-.056);
    for(let i=0;i<idx.length;i+=3){
      if(visible(idx[i])||visible(idx[i+1])||visible(idx[i+2]))out.push(idx[i],idx[i+1],idx[i+2]);
    }
    contour=new T.BufferGeometry();contour.setIndex(out);
    contour.setAttribute('position',p);contour.setAttribute('normal',g.attributes.normal);
    contour.morphAttributes=g.morphAttributes;contour.morphTargetsRelative=g.morphTargetsRelative;
  }
  const edge=new T.Mesh(contour,refined?heroineLine:line);
  edge.name='Contour';edge.morphTargetInfluences=skin.morphTargetInfluences;
  edge.morphTargetDictionary=skin.morphTargetDictionary;
  skin.parent.add(edge);
  return {scene,look,faces};
}
