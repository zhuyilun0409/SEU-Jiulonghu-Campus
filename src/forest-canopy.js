import {campusPoint,aisleTrees} from './library-plan.js';
import {leavesGLSL} from './season.js';
import * as T from 'three';
import {phone} from './web-bridge.js';
import atlas from '../assets/leaf-clusters.json';
import {goldenBank} from './shore-planting.js';

// The original trunks, their branches and close leaf meshes remain in 3D.
// At a distance, cover the coarse solid cores with a rounded outer shell.
// The baked channels describe small leaves, light transmission and depth.
// Illumination, height, fog and wind are evaluated in campus coordinates.
const vertex=`
  attribute vec4 anchor,shape;
  attribute vec3 tint;
  uniform float t,wet;
  ${leavesGLSL}
  varying vec2 coord;
  varying vec3 axis,ray,pigment;
  varying float mistRange,nearFade;
  void main(){
    vec3 centre=anchor.xyz;
    vec3 toward=cameraPosition-centre;
    float d=length(toward);
    vec3 n=toward/max(d,.001);
    // Transport the local tangent basis from the zenith to the view ray.
    // The top-down view stays stable as the player flies over the tree.
    float k=1./max(1e-5,1.+n.y);
    vec3 r=vec3(1.-n.x*n.x*k,-n.x,-n.x*n.z*k);
    vec3 v=cross(n,r);
    float a=shape.z;
    vec2 uv=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy;
    vec3 surf=r*uv.x+v*uv.y+n*position.z*.84;
    axis=surf;
    vec3 scale=vec3(anchor.w,shape.y,anchor.w*.965);
    float detail=smoothstep(16.,76.,d);
    nearFade=shape.w>0.?smoothstep(145.,223.,d):smoothstep(25.,62.,d);
    vec3 p=centre+surf*scale*mix(.68,1.,detail);
    p.x+=sin(.47*centre.x+.14*centre.z-1.63*t)*(.091+.051*wet)*(1.-detail);
    coord=position.xy*.246+.25+vec2(mod(shape.x,2.),floor(shape.x*.5))*.5;
    mistRange=d;ray=n;
    // Match the near ginkgo meshes through the spring/summer LOD transition.
    // The original mixed-season palette and the autumn view stay golden.
    float species=groves(centre.xz);
    pigment=seasonalLeaf(tint,species);
    if(shape.w>0.){
      float tone=clamp(tint.g*3.4,0.,1.);
      if(season==1.)pigment=mix(vec3(.058,.141,.023),vec3(.155,.281,.038),tone);
      if(season==2.)pigment=mix(vec3(.024,.079,.018),vec3(.059,.167,.033),tone);
      if(season==3.)pigment=tint;
      if(season==4.)nearFade*=.37;
    }
    if(snowPack>0.)pigment=mix(pigment,vec3(.507,.561,.647),snowPack*smoothstep(-.27,.67,axis.y)*.78);
    if(nearFade<.001)gl_Position=vec4(0.,0.,2.,1.);
    else gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }
`;
const fragment=`
  uniform sampler2D twigs;
  uniform float day,wet,golden,overcast,falloff;
  uniform vec3 solar,haze;
  varying vec2 coord;
  varying vec3 axis,ray,pigment;
  varying float mistRange,nearFade;
  void main(){
    vec4 canopy=texture2D(twigs,coord);
    float threshold=.436+.39*(1.-nearFade);
    if(canopy.a<threshold||nearFade<.99*(.4*canopy.r+.6*canopy.b))discard;
    vec3 normal=normalize(axis);
    float light=.33+.72*max(0.,dot(normal,solar));
    float openness=smoothstep(-.73,.86,normal.y);
    float brights=.036+1.68*canopy.r+.509*canopy.g;
    float translucency=max(.0,dot(-ray,solar));
    vec3 sunlight=mix(vec3(1.13,1.,.84),vec3(1.29,.72,.421),golden);
    vec3 lit=mix(vec3(.19,.236,.29),vec3(.42,.441,.485),openness);
    lit+=sunlight*light*(.46+.54*openness)*(1.-.77*overcast);
    lit+=vec3(.98,.733,.284)*pow(translucency,4.)*canopy.b*(1.-overcast);
    vec3 color=pigment*lit*brights*(1.-.18*wet);
    color*=.57+.43*openness;
    color*=mix(vec3(.094,.132,.235),vec3(1.),day);
    float fogDist=falloff*mistRange;
    color=mix(haze,color,exp(-.754*fogDist*fogDist));
    gl_FragColor=vec4(color,1.);
    #include <colorspace_fragment>
  }
`;

export async function outerCrowns(scene,light,planting){
  const loader=new T.TextureLoader();
  const map=await (phone?phone.texture(loader,atlas):loader.loadAsync(atlas));
  map.name='远林 · 叶团透光与枝叶深度';map.flipY=false;
  const cells=new Map(),tones=[0x4c713e,0x416441,0x425e36,0x638243,0x689143,0x698844,0x395d35,0x51743a,0x496834];
  const autumn=[0xb99739,0xe3ad36,0xd57721,0xdcc244,0xc59c21,0xeeb92f];
  const hill=new T.Color(),areas=[];
  let seed=970376,number=0;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  // Promenade trees have their own solid branches. Add distant crowns
  // after the survey meshes so other tree species keep their seeded layout.
  for(const [u,v,h,w] of aisleTrees)planting.trunks.push([...campusPoint(u,.101,v),h,w*.383]);
  for(const [x,y,z,h,r,,,cover=0] of planting.trunks){
    if(h<2||r<.78||!Number.isFinite(h+r))continue;
    const tileX=Math.floor(x/64)*64+32,tileZ=Math.floor(z/64)*64+32;
    const key=4096*tileX+tileZ;
    if(!cells.has(key))cells.set(key,{x:tileX,z:tileZ,data:[]});
    const data=cells.get(key).data;
    const gold=goldenBank(x,z),palette=gold?autumn:tones;
    hill.set(palette[Math.floor(palette.length*rand())]).multiplyScalar((gold?.534:.79)*(.816+.31*rand()));
    const height=T.MathUtils.clamp(h,3.82,17.44);
    const rad=T.MathUtils.clamp(r,1.63,6.87);
    // Mature alleys registered along Taoyuan's verges interlock above
    // the asphalt. The ground-level route follows the individual stems.
    const alley=x>572&&x<900&&z< -108&&z> -518;
    const reach=1+.315*cover+(alley?.135:0);
    if(!gold)hill.multiplyScalar((alley?.746:.935)*(1.-.239*cover));
    const extent=gold?1.32:(1.447+.466*rand())*reach;
    data.push(x,y+height*(.66+.048*rand()),z,rad*extent,
      Math.floor(rand()*4),height*(.382+.137*rand()),rand()*6.28,+gold,hill.r,hill.g,hill.b);
    number++;
  }
  planting.trunks.length=0;
  for(const {x,z,data} of cells.values())areas.push({x,z,buffer:new Float32Array(data)});
  const falloff={value:0},material=new T.ShaderMaterial({
    uniforms:{...light,twigs:{value:map},haze:{value:scene.fog.color},falloff},
    vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide
  });
  // Preserve the full relief close to the player. At street-block distances the
  // atlas supplies the silhouette, so the shell needs only eight triangles.
  // Use the same shader, tint and seeded anchors for both distance ranges.
  function batch(grid){
    const geometry=new T.InstancedBufferGeometry(),vertices=[],index=[];
    for(let y=0;y<=grid;y++)for(let x=0;x<=grid;x++){
      const i=vertices.length/3,u=x*2/grid-1,v=y*2/grid-1;
      vertices.push(u,v,Math.sqrt(Math.max(0,.88-u*u-v*v)));
      if(x&&y)index.push(i-grid-2,i-grid-1,i,i-grid-2,i,i-1);
    }
    geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geometry.setIndex(index);
    const stream=new T.InstancedInterleavedBuffer(new Float32Array(number*11),11,1).setUsage(T.DynamicDrawUsage);
    for(const [attr,n,k] of [['anchor',4,0],['shape',4,4],['tint',3,8]])
      geometry.setAttribute(attr,new T.InterleavedBufferAttribute(stream,n,k));
    const mesh=new T.Mesh(geometry,material);
    mesh.name=grid===4?'校园 · 远林冠层':'校园 · 远林冠层远景';mesh.frustumCulled=false;mesh.visible=false;scene.add(mesh);
    let end=0;
    return {
      add(buffer){stream.array.set(buffer,end);end+=buffer.length},
      flush(){
        mesh.visible=end>0;
        geometry.instanceCount=end/11;
        if(end){
          stream.clearUpdateRanges();stream.addUpdateRange(0,end);stream.needsUpdate=true;
          end=0;
        }
        return geometry.instanceCount;
      }
    };
  }
  const close=batch(4),far=batch(2);
  const last=new T.Vector3(Infinity,0,0);
  const stats=scene.userData.foliage={number,visible:0};
  let previous=-1;
  let lastScale=-1;
  return (pos,quality,scale=1)=>{
    falloff.value=scene.fog.density;
    if(previous===quality&&lastScale===scale&&last.distanceToSquared(pos)<16*16)return;
    lastScale=scale;
    previous=quality;last.copy(pos);
    const d=[208,451,640][quality]*scale+Math.min(161,Math.max(0,pos.y-17)*1.12);
    const radius=quality===2?262:quality?215:161;
    for(const {x,z,buffer} of areas){
      const dist=(x-pos.x)**2+(z-pos.z)**2;
      if(dist>d*d)continue;
      (dist<radius*radius?close:far).add(buffer);
    }
    stats.far=far.flush();stats.visible=stats.far+close.flush();
  };
}
