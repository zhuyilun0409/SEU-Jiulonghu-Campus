// One instanced draw per silhouette, including bags, wheels and faces. Poses
// and the nine swatches share one tiny float texture across ALL silhouettes.
import * as T from 'three';
import {studentMesh} from './mesh.js';
import {studentPose} from './pose.js';

// Four reserved activity seats share the shader, draw calls and depth
// pass of daily walkers. The lawn and the two courts are far apart.
const walkers=38,rows=walkers+4,columns=104,stride=columns*4;
const header=/* glsl */`
  attribute vec4 seuJoint;
  attribute float seuRow;
  uniform highp sampler2D peoplePose;
  mat4 personJoint(float index){
    int col=int(index)*4,row=int(seuRow);
    return mat4(texelFetch(peoplePose,ivec2(col,row),0),
     texelFetch(peoplePose,ivec2(col+1,row),0),
     texelFetch(peoplePose,ivec2(col+2,row),0),
     texelFetch(peoplePose,ivec2(col+3,row),0));
  }
`;
function poseShader(m,texture){
  m.customProgramCacheKey=()=>'student-skin.2';
  m.onBeforeCompile=s=>{
    s.uniforms.peoplePose={value:texture};
    s.vertexShader=header+s.vertexShader
      .replace('void main() {',`void main() {
        mat4 bodyMatrix=personJoint(seuJoint.x);
        if(seuJoint.z>.001)bodyMatrix=bodyMatrix*(1.-seuJoint.z)+personJoint(seuJoint.y)*seuJoint.z;`)
      .replace('#include <color_vertex>',`#include <color_vertex>
        vColor.rgb*=texelFetch(peoplePose,ivec2(92+int(seuJoint.w),int(seuRow)),0).rgb;`)
      .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
        objectNormal=mat3(bodyMatrix)*objectNormal;`)
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        transformed=(bodyMatrix*vec4(transformed,1.)).xyz;`);
  };
}
const styles=[
  [0x21534a,0x263343,0xe6bb72,0x273747],[0xe5bc5c,0x334a61,0x493344,0x85402a],
  [0x7b3244,0x222033,0xe4d4b5,0x44465d],[0xd0dbe1,0x496079,0xb25739,0x716252],
  [0x5a799a,0x312b35,0xc7bf96,0x6a4734],[0xeddacc,0x426568,0x943846,0x425764],
  [0x43445e,0x152737,0xb0bf9f,0xb67b48],[0xd99d91,0x5c4a49,0x465275,0xece2be],
  [0x207e82,0x253242,0xf7eadc,0x805439],[0xa9beb0,0x414157,0x374451,0x835639],
  [0xe66937,0x3e4a5e,0xfadfa4,0x242334],[0xede6cf,0x365471,0x355168,0x286663]
];
const tone=new T.Color();
export function dress(r){
  const j=r.id,swatches=styles[r.swatch??(j*7+Math.floor(j/5))%styles.length];
  const skin=[0xf2bd98,0xeeb18f,0xffd6bc,0xc58963,0xffccb0][(j*3)%5];
  const hair=[0x342830,0x28242b,0x5e3f36,0x1b2130,0x432e28][(j*7+1)%5];
  const shoe=j%3?0xdcd8c9:swatches[1],bike=[0x068dbc,0xe7a428,0x128d7e,0xe6902d][j%4];
  r.colors=new Float32Array(36);
  [0xffffff,skin,hair,...swatches,shoe,bike].forEach((color,i)=>tone.set(color).toArray(r.colors,i*4));
  r.size=(r.look%2?.883:.956)+((j*37)%23)*.0044;
}
export function guestStudent(id,look,swatch,activity){
  const lane={id,look,swatch,role:'walk',activity,cruise:1.5};
  dress(lane);
  return {root:new T.Group(),lane,stride:0,speed:0,lean:0,motion:0,gaze:0,size:lane.size};
}
function contact(){
  const pixels=new Uint8Array(32*32*4);
  for(let i=0;i<1024;i++){
    const n=Math.hypot((i%32)-15.5,Math.floor(i/32)-15.5)/16;
    pixels.set([18,23,32,Math.max(0,1-n*n)**2*130],i*4);
  }
  const tex=new T.DataTexture(pixels,32,32);
  tex.magFilter=T.LinearFilter;tex.needsUpdate=true;
  const surface=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,
    polygonOffset:true,polygonOffsetFactor:-1});
  const mesh=new T.InstancedMesh(new T.PlaneGeometry(.84,1.072).rotateX(-Math.PI/2),surface,rows);
  mesh.name='同学 · 接触阴影';mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  return mesh;
}
export function crowd(scene,lightPeople){
  const group=new T.Group();group.name='同学 · 日常';scene.add(group);
  const data=new Float32Array(rows*stride),poses=new T.DataTexture(data,columns,rows,T.RGBAFormat,T.FloatType);
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.806,metalness:0});
  const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});
  poseShader(m,poses);poseShader(depth,poses);
  const layers=Array.from({length:10},(_,i)=>{
    const g=studentMesh(i),row=new T.InstancedBufferAttribute(new Float32Array(rows),1);
    g.setAttribute('seuRow',row.setUsage(T.DynamicDrawUsage));
    const mesh=new T.InstancedMesh(g,m,rows);
    mesh.name='同学 · '+['棒球帽','帆布包','圆框眼镜','马尾','短跑','田径','单车','骑行','课本','自习'][i];
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.customDepthMaterial=depth;mesh.receiveShadow=true;mesh.castShadow=true;
    mesh.count=0;mesh.visible=false;group.add(mesh);
    return mesh;
  });
  lightPeople(group,scene);
  const shade=contact(),dummy=new T.Object3D();
  group.add(shade);
  const pool=Array.from({length:walkers},(_,i)=>({
    root:new T.Group(),lane:null,slot:i,stride:0,speed:0,odometer:0,lean:0,gaze:0,motion:0,speaking:false
  }));
  function begin(){
    for(const layer of group.children)layer.count=0;
  }
  function add(a,now){
    const {root,lane:r,slot}=a,i=r.look,layer=layers[i];
    const base=slot*stride;
    studentPose(a,now,data,base);
    data.set(r.colors,base+92*4);
    root.scale.setScalar(a.size);root.updateMatrix();
    layer.geometry.attributes.seuRow.setX(layer.count,slot);
    layer.setMatrixAt(layer.count++,root.matrix);
    dummy.position.copy(root.position);dummy.position.y+=.017;
    dummy.rotation.y=root.rotation.y;dummy.scale.z=r.role==='bike'?1.73:1;
    dummy.updateMatrix();shade.setMatrixAt(shade.count++,dummy.matrix);
  }
  function finish(){
    if(shade.count)poses.needsUpdate=true;
    for(const m of group.children){
      m.visible=m.count>0;
      if(!m.visible)continue;
      if(m!==shade)m.geometry.attributes.seuRow.needsUpdate=true;
      m.instanceMatrix.needsUpdate=true;m.computeBoundingSphere();
    }
  }
  function guest(a,i,t){a.slot=walkers+i;add(a,t)}
  return {pool,begin,add,finish,group,guest};
}
