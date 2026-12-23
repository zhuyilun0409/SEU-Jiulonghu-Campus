// Centre lines read from the nadir strip (1975, 1978, 1980) and snapped to
// the playable shoreline. The shorter branches retain existing junctions.
import {tagFloor} from './step-ground.js';
import * as T from 'three';
import R from '@dimforge/rapier3d-compat';

const routes=[
  // The russet path under the trees on the west bank of the library.
  [[-87.8,-81.5],[-100.8,-69.1],[-112.5,-51.4],[-125.3,-37.8],[-137.9,-18.2],
   [-143.1,-5.7],[-144.9,5.3],[-143.4,17.1],[-139.2,26.3],[-132.3,38.4],
   [-127.2,50.1],[-125.7,66.8],[-127.1,85.6],[-132.2,102.7],[-144.7,113.1],[-157.6,117.6],[-160.9,130.9]],
  // The opposite shore bends behind the point and joins the southern footpath.
  [[-234.5,45.3],[-239.8,55.6],[-240.2,68.3],[-239.8,83.5],[-240.4,95.5],[-238.1,101.6],[-230.5,109.5],[-220.3,113.05]],
  // North shore under the trees and across the wide entrance apron.
  [[-88.7,-99.3],[-104.2,-94.7],[-125.5,-83.4],[-142.1,-79.6],
   [-163.8,-79.99],[-182.8,-76.7],[-196.5,-70.0],[-212.5,-62.2],
   [-220.9,-58.81],[-247.5,-65.59],[-273.3,-66.96],[-291.8,-66.43],[-305.5,-71.1],[-309.8,-77.3],[-311.3,-82.6],[-312.62,-88.51]],
];
const edges=routes.map(points=>{
  const curve=new T.CatmullRomCurve3(points.map(([x,z])=>new T.Vector3(x,0,z)));
  return curve.getSpacedPoints(Math.ceil(curve.getLength()/.63));
});
// NPCs follow the same sampled centreline as the actual rendered pavement.
export const shoreWalks=edges.map(line=>line.map(({x,z})=>[x,z]));
const cells=new Map(),cell=(x,z)=>Math.floor(x/5)*1000+Math.floor(z/5);
edges.forEach((points,k)=>points.forEach((p,i)=>{
  p.line=k;
  p.tangent=points[Math.min(points.length-1,i+1)].clone().sub(points[Math.max(0,i-1)]).normalize();
  for(const u of [-5,0,5])for(const v of [-5,0,5]){
    const key=cell(p.x+u,p.z+v);
    if(!cells.has(key))cells.set(key,[]);
    cells.get(key).push(p);
  }
}));
function closest(x,z,limit){
  if(x< -325||x> -80||z< -105||z>137)return;
  let best=limit*limit,r;
  const list=cells.get(cell(x,z));
  if(list)for(const q of list){
    const d=(x-q.x)**2+(z-q.z)**2;
    if(d<best){best=d;r=q}
  }
  return r;
}
export const onTrail=(x,z,pad=1.65)=>!!closest(x,z,pad);
// Survey meshes and procedural trunks must use the same side of the path.
export function trailTreeOffset(x,z,pad=1.65){
  const q=closest(x,z,pad);
  if(!q)return null;
  const nx=q.tangent.z,nz=-q.tangent.x;
  const side=(x-q.x)*nx+(z-q.z)*nz;
  const shift=(side<0?-2.33:2.33)-side;
  return {x:nx*shift,z:nz*shift};
}
export function fitTrailTrees(p,ids,materials){
  if(ids.length%39)return;
  for(let i=0;i<ids.length;i+=39){
    if(materials[ids[i]][0]!=='Wood'||materials[ids[i+9]][0]!=='Wood')continue;
    let x=0,z=0;
    for(let j=i;j<i+5;j++){x+=p[3*j]*.2;z+=p[3*j+2]*.2}
    const offset=trailTreeOffset(x,z,1.92);
    if(!offset)continue;
    for(let j=i;j<i+39;j++){p[3*j]+=offset.x;p[3*j+2]+=offset.z}
  }
}

// Replace only the old northern ribbon. The original walking surface
// continues beneath the bridge, including the two road crossings.
export function keepPaths(p,index){
  let n=0;
  for(let i=0;i<index.length;i+=3){
    const a=3*index[i],b=3*index[i+1],c=3*index[i+2];
    const x=(p[a]+p[b]+p[c])/3,z=(p[a+2]+p[b+2]+p[c+2])/3;
    if(x> -316&&x< -90&&z< -55.9&&z> -100&&
       (Math.abs(x+182)<3.2||closest(x,z,4.98)?.line===2))continue;
    index[n++]=index[i];index[n++]=index[i+1];index[n++]=index[i+2];
  }
  return index.subarray(0,n);
}

export function buildTrails(scene,world,light){
  const positions=[],indices=[],uv=[];
  const meshData=[];
  for(const [k,points] of edges.entries()){
    const w=k===2?1.16:.982;
    meshData.push(points.filter((_,i)=>i%4===0).map(({x,z})=>[x,z]));
    for(let i=0;i<points.length;i++){
      const q=points[i],n=positions.length/3;
      for(const side of [-1,1]){
        const x=q.x+side*q.tangent.z*w,z=q.z-side*q.tangent.x*w;
        positions.push(x,.128+.008*k,z);uv.push(side,i*.63);
      }
      if(i>0)indices.push(n-2,n,n-1,n-1,n,n+1);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(indices);g.computeVertexNormals();
  const mat=new T.MeshStandardMaterial({color:0xb5776b,roughness:.918,side:T.DoubleSide});
  mat.onBeforeCompile=shader=>{
    shader.uniforms.trees=light.districtMap;shader.uniforms.day=light.day;shader.uniforms.wet=light.wet;
    const vars='varying vec4 pathData;\n';
    shader.vertexShader=vars+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\npathData=vec4(position.xz,uv);');
    shader.fragmentShader=vars+`
      uniform sampler2D trees;
      uniform float day,wet;
      float pebble(vec2 p){
        vec3 h=fract(vec3(p.xyx)*vec3(.1097,.117,.133));h+=dot(h,h.yzx+15.42);
        return fract((h.x+h.y)*h.z);
      }
    `+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 xy=pathData.xy;
      vec2 atlas=(xy+vec2(870.,880.))/2048.;
      vec3 district=texture2D(trees,vec2(atlas.x,1.-atlas.y)).rgb;
      float width=abs(pathData.z);
      float lip=smoothstep(.904,.922,width);
      float shade=1.-.48*district.g;
      float eye=length(vViewPosition);
      float grit=pebble(floor(xy*108.))-.5;
      float fleck=pebble(floor(xy*231.))-.5;
      float field=pebble(floor(vec2(pathData.z*1.76,pathData.w*.63)));
      float stripe=1.-smoothstep(.935,.97,width);
      float grain=1.+(.36*grit+.23*fleck)*(1.-smoothstep(3.,16.,eye));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.57,.531,.448)*(.78+field*.25),lip);
      diffuseColor.rgb*=shade*grain*(1.-width*width*.16)*(1.-.24*wet);
      totalEmissiveRadiance+=vec3(.32,.22,.114)*district.r*(1.-day);
    `);
  };
  const m=new T.Mesh(g,mat);m.receiveShadow=true;m.name='月牙湾 · 临湖红色步道';scene.add(m);
  scene.userData.lakeTrails=meshData;
  const path=world.createCollider(R.ColliderDesc.trimesh(g.attributes.position.array,new Uint32Array(indices)));
  tagFloor(path,'rubber');
}
