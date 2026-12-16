import * as T from 'three';
import R from '@dimforge/rapier3d-compat';
import {nursery} from './survey-gardens.js';

// The four exits of the roundabout in 1893 are fixed by the surveyed roads.
// Keep their bearings, bringing the inner kerb in to match the reference.
const X=439.13,Z=-425.17,turn=.254,tau=2*Math.PI;
export const onIsland=(x,z,r=27)=>(x-X)**2+(z-Z)**2<r*r;
export function relocateIsland(x,z){
  if(!onIsland(x,z,17)||onIsland(x,z,2))return;
  const a=Math.atan2(x-X,z-Z);
  // Plant in pairs at the corners, away from the four carriageways.
  const step=tau/4,sector=Math.floor((a-turn)/step);
  const lateral=turn+step*(sector+.5);
  const bend=onIsland(x,z,9)?.021:a>lateral?.143:-.143;
  const radius=onIsland(x,z,9)?39.4:33.3;
  return [X+radius*Math.sin(lateral+bend),Z+radius*Math.cos(lateral+bend)];
}

export function peachIsland(ctx,road){
  const {frame,world,scene,put,planting}=ctx;
  const {detail,rand,at}=nursery(ctx,97341);
  const f=frame(X,Z,0),p=[],rgb=[],idx=[],uv=[];
  const ring=(r1,h1,r2,h2,tint,start=0,end=tau,n=152)=>{
    const color=new T.Color(tint);
    for(let i=0;i<=n;i++){
      const a=start+(end-start)*i/n,c=Math.cos(a),s=Math.sin(a),m=p.length/3;
      p.push(s*r1,h1,c*r1,s*r2,h2,c*r2);
      rgb.push(...color.toArray(),...color.toArray());uv.push(s*r1,c*r1,s*r2,c*r2);
      if(i)idx.push(m-2,m,m-1,m,m+1,m-1);
    }
  };
  const flat=(a,b,h,c,...t)=>ring(a,h,b,h,c,...t);
  const side=(r,a,b,c)=>ring(r,a,r,b,c);
  const curb=0xe0dbcf,ash=0x97928b,tar=0x53545a;
  flat(15.19,26.36,.211,tar);
  flat(15.61,15.76,.223,0xe6bc70);
  flat(15.31,15.42,.223,curb);
  for(let i=0;i<24;i++){
    const a=i*tau/24;
    flat(21.033,21.206,.226,0xf1ecde,a,a+.092,4);
  }
  side(15.31,.203,.374,ash);flat(14.946,15.312,.375,curb);
  flat(12.36,14.95,.367,0x827a72);
  side(12.39,.331,.482,ash);flat(12.1,12.42,.483,curb);
  flat(.001,12.1,.438,0x493c34);
  for(let i=0;i<92;i++){
    const a=i*tau/92;
    flat(12.39,15.31,.389,0x544c47,a,a+.0024,1);
  }
  const plant=(lo,hi,height,tone,sections)=>{
    const count=Math.floor((hi+lo)*Math.PI/.86);
    for(let j=0;j<sections;j++){
      const a=turn+tau*j/sections,b=a+tau/sections;
      const gap=.576/lo;
      flat(lo,hi,height,tone,a+gap,b-gap,32);
      ring(hi,height,hi,.416,tone,a+gap,b-gap,32);
      ring(lo,.416,lo,height,tone,a+gap,b-gap,32);
    }
    for(let i=0;i<count;i++){
      const a=turn+tau*i/count;
      if(Math.abs(Math.sin((a-turn)*sections*.5))<Math.sin(.286*sections/lo))continue;
      const r=.5*(lo+hi),g=at(f,Math.sin(a)*r,Math.cos(a)*r,a);
      detail(g,0,(height+.44)*.5,0,1.01,height-.49,hi-lo,tone,'花境');
      for(let q=0;q<4;q++){
        const v=(rand()-.5)*(hi-lo-.3);
        const hue=new T.Color(tone).multiplyScalar(.73+rand()*.58);
        put('林荫',g.point(rand()-.5,height-.225,v),rand()*6.28,.62,.197+.156*rand(),.62,hue);
      }
      if(i%3===0)planting.shade(Math.sin(a)*r+X,Math.cos(a)*r+Z,2.18);
    }
  };
  plant(9.67,12.02,.914,0x7a3540,4);
  plant(6.48,9.49,1.092,0x94b835,4);
  plant(4.27,6.269,1.17,0x30523a,8);
  flat(3.91,4.24,.606,curb);side(4.231,.43,.606,ash);
  for(let i=0;i<8;i++){
    const a=turn+tau*i/8;
    flat(4.16,i%2?6.72:12.08,.547,curb,a-.032,a+.032,5);
  }
  for(const [radius,height] of [[19.98,.178],[15.32,.37],[12.17,.96]])
    world.createCollider(R.ColliderDesc.cylinder(height*.5,radius).setTranslation(X,height*.5,Z));
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  geo.setIndex(idx);geo.computeVertexNormals();
  const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.844});
  mat.onBeforeCompile=s=>{
    s.uniforms.wet=ctx.light.wet;
    s.vertexShader='varying vec2 apron;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\napron=position.xz;');
    s.fragmentShader='varying vec2 apron;uniform float wet;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 xyz=fract(floor(apron.xyx*72.)*vec3(.182,.131,.159));
      xyz+=dot(xyz,xyz.zyx+33.31);
      float grit=fract((xyz.y+xyz.x)*xyz.z);
      float roll=sin(23.38*length(apron)+.2*sin(apron.y))*.0122;
      diffuseColor.rgb*=(1.+roll+(grit-.5)*.23*(1.-smoothstep(13.,48.,length(vViewPosition))))*(1.-.3*wet);
    `);
  };
  const island=new T.Mesh(geo,mat);island.name='桃园 · 环岛花坛与环形标线';
  island.position.set(X,0,Z);island.receiveShadow=true;scene.add(island);
  // Low central planting strip. Leave the crosswalk ends and the full
  // travel lanes free, as well as a gap at both junctions.
  const median=frame(446.18,-399.11,.255);
  detail(median,0,.175,52.7,1.786,.28,91.3,0xa7a39c,'庭院石缘');
  ctx.solidBox(median,0,.173,52.7,1.76,.28,91.3);
  for(let i=0;i<12;i++){
    const v=10.984+7.581*i;
    detail(median,0,.365,v,1.403,.25,7.59,i%3===1?0x688632:0x81a638,'花境');
    for(let k=0;k<11;k++)
      put('林荫',median.point(rand()*.31-.155,.454,v+(k-5)*.682),rand()*6.28,.672,.215+rand()*.087,.583,0x89a741);
    for(const side of [-1,1])
      detail(median,side*.847,.317,v,.111,.111,7.573,0xebe6da,'庭院石缘');
  }
  const exits=[];
  let stripes=0;
  for(let j=0;j<4;j++){
    const a=j===1?1.872:turn+j*tau/4,g=frame(X,Z,a);
    const count=stripes;
    for(let i=-13;i<=13;i++){
      const u=i*.873;
      if(![28.264,30.46,32.633].every(v=>road(g.point(u,0,v))))continue;
      detail(g,u,.218,30.46,.471,.019,4.318,0xf1eee7,'庭院石缘');
      stripes++;
    }
    exits.push(stripes-count);
  }
  scene.userData.peachIsland={centre:[X,Z],radius:15.31,stripes,exits};
}
