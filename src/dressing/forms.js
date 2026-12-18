import * as T from 'three';
import {loft} from '../student-geometry.js';

// The patterns are specified in millimetres in the student's T pose.
// Assemble each article as one indexed draw. u selects fabric or trim tint,
// v is a local value for seams, bevels, gathered fabric and embroidery.
export const cloth=(gain=1)=>[1,gain],trim=(gain=1)=>[3,gain];
export const gold=0xf3bf69,brass=0x9a5f36,porcelain=0xfff9eb,ink=0x192238;
export const vector=p=>new T.Vector3(...p);
export const sides=[-1,1],tau=Math.PI*2;
const {smoothstep:s}=T.MathUtils;
const V=(...a)=>new T.Vector3(...a);
const bead=new T.SphereGeometry(1,8,5),sphere=new T.SphereGeometry(1,14,10),cube=new T.BoxGeometry(1,1,1);
const rotation=(rx,ry,rz)=>new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz));
const tints=new Map();
function rgb(color){
  if(!tints.has(color))tints.set(color,new T.Color(color));
  return tints.get(color);
}

function skinBinder(skeleton,joints,weights){
  const ids=Object.fromEntries(skeleton.bones.map((b,i)=>[b.name.slice(6),i]));
  const {C_Hips:h,C_Spine:p,C_Chest:c,C_UpperChest:u,C_Neck:n}=ids;
  const bones=sides.map(d=>{
    const joint=name=>ids[(d===1?'R_':'L_')+name];
    return ['Shoulder','UpperArm','LowerArm','Hand','Foot','ToeBase'].map(joint);
  });
  const assign=(a,b,x,y,r=0,z=0)=>{joints.push(a,b,r,0);weights.push(x,y,z,0)};
  const between=(a,b,t)=>assign(a,b,1-t,t);
  return (part,x,y,z)=>{
    const ax=Math.abs(x);
    const [sh,arm,fore,hand,foot,toe]=bones[x>0?1:0];
    if(part==='arm'){
      if(ax<229){
        const m=s(ax,82,217),q=.33*(1-m)*s(ax,48,155);
        assign(u,arm,1-m-q,m,sh,q);
      }else if(ax<500)between(arm,fore,s(ax,314,427));
      else between(fore,hand,s(ax,590,652)*.9);
}else if(part==='shoe'){
      between(foot,toe,1-s(z,-156,-77));
    }else if(y<1060){
      const spine=s(y,986,1188)*.84;
      between(h,p,spine);
    }else if(y<1165){
      const spine=s(y,986,1188)*.84;
      const chest=.16*s(y,1060,1165);
      assign(h,p,1-spine-chest,spine,c,chest);
    }else if(y<1235){
      const a=s(y,1165,1235),q=.84*(1-a),b=a*.25;
      assign(p,c,q,1-q-b,u,b);
    }else if(y<1350)between(c,u,.25+.75*s(y,1235,1350));
    else{
      const shoulder=.33*s(ax,72,162)*s(y,1350,1428),neck=.54*(1-s(ax,53,85))*s(y,1420,1488);
      assign(u,sh,1-shoulder-neck,shoulder,n,neck);
    }
  };
}

export function pattern(skeleton){
  const points=[],normals=[],indices=[],colors=[],signals=[],joints=[],weights=[];
  const bind=skeleton?skinBinder(skeleton,joints,weights):null;
  let part='torso';
  const p=V(),normal=V();
  function append(geometry,pigment,options={}){
    const {position,normal:N}=geometry.attributes;
    const {scale,quaternion,translate,move,weight}=options;
    const offset=points.length/3;
    const fixed=typeof pigment!=='function';
    const base=fixed?rgb(Array.isArray(pigment)?0xffffff:pigment):null;
    for(let j=0;j<position.count;j++){
      p.fromBufferAttribute(position,j);normal.fromBufferAttribute(N,j);
      if(scale){p.multiply(scale);normal.divide(scale).normalize()}
      if(quaternion){p.applyQuaternion(quaternion);normal.applyQuaternion(quaternion)}
      if(translate)p.add(translate);
      if(move)move(p,normal,j);
      const {x,y,z}=p;
      points.push(x*.001,y*.001,z*.001);
      normals.push(normal.x,normal.y,normal.z);
      const q=fixed?pigment:pigment(x,y,z,j);
      const tone=base||rgb(Array.isArray(q)?0xffffff:q);
      colors.push(tone.r,tone.g,tone.b);
      if(Array.isArray(q))signals.push(q[0],q[1]);else signals.push(0,1);
      if(weight)weight(j,joints,weights);else bind?.(part,x,y,z);
    }
    if(geometry.index)for(const i of geometry.index.array)indices.push(i+offset);
    else for(let i=0;i<position.count;i++)indices.push(i+offset);
  }
  function ball(col,xyz,size,angles){
    append(typeof size==='number'&&size<=6?bead:sphere,col,{translate:vector(xyz),scale:vector(typeof size==='number'?[size,size,size]:size),
      quaternion:angles&&rotation(...angles)});
  }
  function box(col,xyz,size,angles){
    append(cube,col,{translate:vector(xyz),scale:vector(size),quaternion:angles&&rotation(...angles)});
  }
  function line(col,radius,points,round=false,count=6){
    const path=points.length===2?new T.LineCurve3(...points.map(vector)):new T.CatmullRomCurve3(points.map(vector));
    const segments=points.length===2?1:points.length>16?points.length:points.length*3;
    append(new T.TubeGeometry(path,segments,radius,count,round),col);
  }
  function ring(col,rows,{n=28,round=1,steps=2,shape,quaternion,position,open=false}={}){
    const mesh=loft(rows,n,round,steps,shape);
    if(open){
      // A sewn band has no disk spanning the body. It would cut across a
      // raised leg when the bottom row bends over the advancing thigh.
      mesh.setIndex(Array.from(mesh.index.array.subarray(0,6*n*steps*(rows.length-1))));
      mesh.computeVertexNormals();
    }
    append(mesh,col,{quaternion,translate:position&&vector(position)});
  }
  // Parametric panels: row zero is the lower edge, u runs left to right.
  // Duplicate boundaries so a pressed crease never smooths across a lapel.
  function panel(col,n,m,vertex,flip=false){
    const v=[],idx=[];
    for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
      v.push(...vertex(i/n,j/m));
      if(!i||!j)continue;
      const b=j*(n+1)+i,a=b-n-2;
      if(flip)idx.push(a,a+1,b,b,b-1,a);
      else idx.push(a,b-1,b,b,a+1,a);
    }
    const g=new T.BufferGeometry();g.setIndex(idx);
    g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.computeVertexNormals();
    append(g,col);
  }
  function finish(){
    const g=new T.BufferGeometry();g.setIndex(indices);
    for(const [k,data,size] of [['position',points,3],['normal',normals,3],['color',colors,3],['uv',signals,2]])
      g.setAttribute(k,new T.Float32BufferAttribute(data,size));
    if(bind){
      g.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4));
      g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
    }
    return g;
  }
  return {ball,box,line,ring,append,panel,finish,part:key=>{part=key},get count(){return points.length/3}};
}

export function enamel(coat){
  const m=new T.MeshToonMaterial({vertexColors:true,side:T.DoubleSide});
  m.customProgramCacheKey=()=>'jl-tailored-twill-2';
  m.onBeforeCompile=s=>{
    s.uniforms.fittingCoat=coat;
    const common='varying vec2 swatch; varying vec3 cutAt;\n';
    s.vertexShader=common+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nswatch=uv;cutAt=position;');
    s.fragmentShader=common+'uniform vec3 fittingCoat;\n'+s.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 fabric=swatch.x<1.5?fittingCoat:
          vec3(.013,.021,.042)+fittingCoat*.125;
        if(swatch.x>.5)diffuseColor.rgb*=fabric*swatch.y;`)
      .replace('#include <opaque_fragment>',`
        vec3 viewDir=normalize(vViewPosition);
        float edge=1.-abs(dot(normal,viewDir));
        vec3 fillDir=normalize(vec3(-.64,.64,.39));
        #if NUM_DIR_LIGHTS > 0
          fillDir=normalize(.66*fillDir+.34*directionalLights[0].direction);
        #endif
        float light=dot(normal,fillDir);
        vec3 shade=vec3(.435,.51,.675);
        vec3 band=mix(shade,vec3(1.11,1.063,1.03),.35*smoothstep(-.12,.23,light)+.65*smoothstep(-.44,.95,light));
        float x=abs(cutAt.x),y=cutAt.y,z=abs(cutAt.z);
        // Occlusion at the collar and armholes under a midday sun.
        float upper=smoothstep(.67,1.13,y);
        float crease=exp(-abs(x-.146)*43.)*(1.-smoothstep(1.317,1.443,y));
        float collar=exp(-abs(y-1.46)*20.)*(1.-smoothstep(.053,.144,x));
        float occlusion=(.26*crease+.37*collar)*upper;
        if(y>.8){
          // A few broad ridges taper towards the pressed centre front.
          float side=smoothstep(.041,.138,x)*(1.-smoothstep(.145,.201,x));
          float tension=sin(109.*y+38.*x+2.*sin(37.*y+22.*x));
          float seam=sin(61.*y-53.*x+5.*sin(12.*y-3.*x));
          float fold=side*(1.-smoothstep(1.13,1.31,y))*(.5+.5*smoothstep(.98,1.09,y));
          band+=fold*(.105*tension+.084*seam);
          float elbow=1.-smoothstep(.023,.159,abs(.384-x));
          band+=elbow*.034*sin((x+z*.4)*94.+sin(y*28.)*3.);
        }
        band*=1.-occlusion;
        float gloss=pow(max(dot(normal,normalize(viewDir+fillDir)),0.),23.);
        outgoingLight=mix(diffuseColor.rgb,outgoingLight,.18)*band;
        outgoingLight*=1.-.17*smoothstep(.42,.92,edge);
        outgoingLight+=vec3(.046,.052,.070)*smoothstep(.67,.985,edge)+(swatch.x<.5?.048:.014)*gloss;
        if(!gl_FrontFacing)outgoingLight*=.43;
        #include <opaque_fragment>`);
  };
  return m;
}
