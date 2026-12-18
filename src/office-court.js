import * as T from 'three';
import R from '@dimforge/rapier3d-compat';
import {axis,campusPoint,cos,sin} from './library-plan.js';
import {oval,treeWells} from './office-plan.js';
import {addVehicle} from './vehicle-lots.js';

function flagstones(light){
  const mat=new T.MeshStandardMaterial({roughness:.79});
  mat.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{district:light.districtMap,paving:light.libraryPaving,
      seasonSnow:light.snowPack,daytime:light.day,wetStone:light.wet});
    shader.vertexShader='varying vec2 onGround;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      onGround=position.xz;
    `);
    shader.fragmentShader=`
      varying vec2 onGround;
      uniform sampler2D district,paving;
      uniform float seasonSnow,daytime,wetStone;
      float lattice(vec2 point,vec2 period,float width,float blur){
        vec2 s=abs(fract(point/period+.5)-.5)*period;
        return 1.-smoothstep(width-blur,width+blur,min(s.x,s.y));
      }
    `+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 delta=onGround-vec2(`+oval.u.toFixed(3)+','+oval.v.toFixed(3)+`);
      float pixel=max(.003,.55*max(fwidth(delta.x),fwidth(delta.y)));
      float arc=length(delta/vec2(40.33,25.94));
      float x=abs(delta.x),z=abs(delta.y);
      float openWay=smoothstep(3.8-pixel,3.88+pixel,x)*smoothstep(3.7-pixel,3.8+pixel,z);
      float grid=lattice(vec2(x-2.09,z-5.13),vec2(9.46,9.66),.516,pixel)*openWay;
      vec3 stone=mix(vec3(.644,.615,.583),vec3(.449,.445,.444),openWay);
      stone=mix(stone,vec3(.218,.237,.267),max(grid,1.-smoothstep(.007,.02,abs(arc-.982))));
      float gutter=lattice(delta,vec2(1.2,.6),.011,min(pixel,.31))*min(1.,.019/pixel);
      float variation=texture2D(paving,onGround/8.8).r;
      stone*=.917+variation*.158-.345*gutter;
      vec2 xz=mat2(.998016,-.062958,.062958,.998016)*onGround;
      vec2 atlas=(xz+vec2(870.,880.))/2048.;
      vec2 pattern=texture2D(district,vec2(atlas.x,1.-atlas.y)).rg;
      diffuseColor.rgb=stone*(1.-pattern.g*.52)*(1.-wetStone*.34);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.89,.928,.96),seasonSnow*.86);
      totalEmissiveRadiance+=pattern.r*vec3(.57,.321,.166)*(1.-daytime);
    `);
  };
  mat.customProgramCacheKey=()=>'office-oval';
  return mat;
}

function plaza(kit,world,light){
  const {u,v,rx,rz,y}=oval;
  const xyz=[],rgb=[],tri=[];
  const vertex=(a,r,h,col)=>{
    xyz.push(u+rx*r*Math.cos(a),h,v+rz*r*Math.sin(a));
    rgb.push(...new T.Color(col).toArray());
    return xyz.length/3-1;
  };
  function install(name,mat,solid){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    if(mat.vertexColors)g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    g.setIndex(tri);g.computeVertexNormals();
    const m=new T.Mesh(g,mat);m.name=name;m.receiveShadow=true;m.castShadow=solid;
    kit.group.add(m);
    const turn=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),axis);
    world.createCollider(R.ColliderDesc.trimesh(g.attributes.position.array,new Uint32Array(tri)).setRotation(turn));
    xyz.length=rgb.length=tri.length=0;
  }
  vertex(0,0,y,0xffffff);
  for(let j=0;j<=112;j++){
    const a=Math.PI*2*j/112;
    const i=vertex(a,1,y,0xffffff);
    if(j)tri.push(0,i,i-1);
  }
  install('行政办公楼 · 十字石径与树阵',flagstones(light),false);
  // Two arcs terminate before the crosswalk. The opening on the north
  // side lines up with the covered walk. Do not seal it with a collider.
  const stone=0x867566,wood=0x663c33,lip=0xac795c;
  for(const [a,b] of [[.157,Math.PI-.157],[Math.PI+.157,Math.PI*1.5-.127],[Math.PI*1.5+.127,Math.PI*2-.157]]){
    const n=Math.ceil(26*(b-a));
    for(let j=0;j<=n;j++){
      const t=a+(b-a)*j/n;
      const h=y+.25+.68*Math.pow(Math.sin(t),2);
      const k=xyz.length/3;
      for(const [r,top,tone] of [[.996,y-.015,stone],[1.029,y-.012,stone],[1.029,h,lip],
        [1.051,h,wood],[1.097,h+.028,wood],[1.097,.032,wood]])vertex(t,r,top,tone);
      if(j)for(let i=k;i<k+5;i++)tri.push(i-6,i,i+1,i-6,i+1,i-5);
      if(j===0||j===n)for(let i=1;i<5;i++)tri.push(k,k+i,k+i+1);
    }
  }
  install('行政办公楼 · 半月围合',new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.89}),true);
}

export function officeCourt(kit,scene,world,light,planting,grass){
  plaza(kit,world,light);
  const {box,solid}=kit;
  const {u,v,rx,rz,y}=oval;
  // The grass texture is a shared 0.5 m raster. Clear both the gardens and
  // the parking surface before the first meadow tile is populated.
  for(let i=-400;i<95;i++)for(let j=-120;j<=128;j++){
    const a=-118+i*.31,b=666+j*.47;
    const lot=a> -235.1&&a< -204.64&&b>614&&b<723;
    if(!lot&&((a-u)/(rx+3.4))**2+((b-v)/(rz+2.6))**2>1&&
       !(b<656&&b>614&&a< -77&&a> -178)&&!(Math.abs(a-u)<5.2&&b<668&&b>646))continue;
    const x=cos*a+sin*b,z=cos*b-sin*a;
    grass[Math.floor((x+900)*2)+4096*Math.floor((z+800)*2)]=0;
  }
  for(const [a,b] of [...treeWells,[u-6.88,v+9.93],[u+6.88,v+9.93]]){
    box(a,y+.054,b,2.33,.109,2.36,0x524739);
    for(const k of [-1,1]){
      box(a+1.24*k,y+.125,b,.265,.25,2.7,0xc3b8a3);
      box(a,y+.125,b+k*1.22,2.23,.25,.263,0xded8c9);
      box(a+.168*k,y+.118,b,1.892,.04,.084,0x81765f);
    }
    const [x,,z]=campusPoint(a,0,b);planting.shine(x,z,1.87);
  }
  // Cars use the same storage and driving system as the other bays.
  const parkY=.187;
  box(-219.8,parkY-.056,668.58,29.6,.112,106.77,0x908d89);
  solid(-219.8,parkY-.056,668.58,29.6,.112,106.77);
  for(const [a,c] of [[-231.68,1],[-219.3,1],[-207.93,-1]]){
    for(let j=0;j<=37;j++){
      const b=617.25+j*2.746;
      if(Math.abs(b-660.36)<4.9||Math.abs(b-641.33)<4.3||Math.abs(b-689.21)<4.9)continue;
      box(a,parkY+.008,b,5.1,.016,.122,0xf3efdc);
      box(a-2.54*c,parkY+.009,b+.68,.102,.018,1.46,0xe2dfce);
    }
  }
  const row=[[-207.93,669.42,0x8299a2],[-207.93,677.66,0xf4f2ee],[-207.93,680.4,0x58585f],
    [-207.93,699.63,0x923d29],[-219.3,666.68,0x354157],[-219.3,622.73,0xd5dbdb],
    [-231.68,694.15,0x9fadb5],[-231.68,631.01,0xe4e1dc]];
  for(const [i,[a,b,tone]] of row.entries()){
    const [x,,z]=campusPoint(a,0,b+1.37);
    addVehicle(scene,'car',{x,y:parkY,z},axis+(a>-216?1:-1)*Math.PI/2,tone,i%3);
  }
}
