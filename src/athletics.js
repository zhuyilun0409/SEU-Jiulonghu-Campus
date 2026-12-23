import {peachStand} from './track-details.js';
import {renewedField,peachFields} from './peach-sport.js';
import * as T from 'three';
import R from '@dimforge/rapier3d-compat';

// Colour families from #1817, #1821, #1843 and #2050. Keep the baked track lines.
const surfaces={Track:0xc76658,Court:0x8eae88,Paint:0xcf6955,Tennis:0x409c9c,Ball:0x64ac9a};
export function sportFinish(name,ids,materials,p,color,surface){
  const t=new T.Color();
  for(let i=0;i<ids.length;i++){
    const label=materials[ids[i]][0];
    const u=p[3*i]*.998016-p[3*i+2]*.062958;
    let col=surfaces[label];
    if(label==='Ball'&&name.includes('沙滩'))col=0xd0ae78;
    if(label==='Ball'&&name.includes('北侧'))col=0x74a5c0;
    if(label==='Tennis')col=0x4aafa8;
    if(label==='Track'&&name.includes('桃园'))col=0xb75142;
    if(label==='Track'||label==='Court'||label==='Tennis'||label==='Ball'||label==='Paint')surface[i]=19;
    if(label==='Green'||label==='Turf')surface[i]=20;
    if(name==='桃园田径场'&&label==='Pave'){col=0x67b897;surface[i]=19}
    if(name==='桃园田径场'&&label==='Blue'&&u<936)col=0xc89442;
    if(!col)continue;
    t.set(col);color.set([t.r*255,t.g*255,t.b*255],3*i);
  }
}

export const sportsGLSL=`
  else if(kind==19.||kind==20.){
    float weathering=.8+.22*noise2(p*.21)+.10*noise2(p*1.72);
    float speck=hash2(floor(p*86.0));
    float dry=.87+.25*speck;
    if(kind==20.){
      vec2 track=axis.x<0.?axis-vec2(-420.58,694.9):mat2(.99908,-.04297,.04297,.99908)*(axis-vec2(942.68,495.33));
      if(axis.y>0.){
        float band=.5+.5*tanh(16.*sin(track.y*3.14159/5.25));
        diffuseColor.rgb=mix(vec3(.094,.219,.072),vec3(.168,.321,.093),band);
      }else diffuseColor.rgb=vec3(.25,.31,.097);
      diffuseColor.rgb*=.71+.82*texture2D(peachLawn,p/vec2(6.,4.2)).rgb;
    }
    if(kind==19.&&axis.x< -283.&&axis.x> -366.&&axis.y>708.){
      if(axis.y>741.)diffuseColor.rgb=vec3(.225,.425,.597);
      else if(axis.x< -326.)diffuseColor.rgb*=vec3(.97,1.04,.86);
    }
    if(axis.x>923.&&axis.x<1048.&&axis.y< -115.&&axis.y> -310.){
      vec2 lap=mat2(.99908,-.04297,.04297,.99908)*(axis-vec2(985.45,-214.38));
      float bend=length(vec2(lap.x,max(0.,abs(lap.y)-42.)));
      float speckle=.49*noise2(lap*.109)+.36*noise2(lap*.32)+.15*noise2(lap*.991);
      if(kind==20.){
        // A rectangular grass infield. The two ends are paved with older,
        // darker red rubber than the running lanes.
        float ends=smoothstep(52.71,52.84,abs(lap.y));
        vec3 grass=mix(vec3(.204,.225,.086),vec3(.426,.457,.181),smoothstep(.157,.71,speckle));
        grass*=.781+.651*texture2D(peachLawn,p/vec2(9.,5.3)).rgb;
        grass=mix(grass,vec3(.22,.114,.053),.593*(1.-smoothstep(.187,.412,speckle)));
        vec3 rubber=mix(vec3(.243,.068,.071),vec3(.477,.125,.101),smoothstep(.34,.567,speckle));
        diffuseColor.rgb=mix(grass,rubber,ends);
      }else if(bend<42.32){
        diffuseColor.rgb*=mix(vec3(.818,.707,.66),vec3(1.184,1.143,1.126),smoothstep(.27,.687,speckle));
      }else{
        float edge=smoothstep(40.7,47.5,bend+3.97*(speckle-.5));
        float fade=smoothstep(.33,.57,speckle+.13*sin(lap.x+lap.y*.631));
        diffuseColor.rgb=mix(vec3(.143,.513,.354),vec3(.037,.252,.173),edge*(.17+.7*fade));
      }
    }
    float skid=noise2(p*vec2(.28,2.7));
    diffuseColor.rgb*=weathering*mix(1.,dry,nearAmount)*(.91+.155*skid)*(1.-.23*wet);
  }`;

const pi=Math.PI;
function net(){
  const c=document.createElement('canvas');c.width=c.height=128;
  const g=c.getContext('2d');g.strokeStyle='white';g.lineWidth=2.6;
  g.beginPath();for(let j=0;j<=128;j+=32){g.moveTo(j,0);g.lineTo(j,128);g.moveTo(0,j);g.lineTo(128,j)}g.stroke();
  const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;return t;
}
function mark(){
  const c=document.createElement('canvas');c.width=1024;c.height=192;
  const g=c.getContext('2d');g.font='italic bold 114px Arial';g.textAlign='center';g.fillStyle='#fff8e8';
  for(let i=0;i<8;i++)g.fillText(i+1,64+i*128,146);
  g.fillRect(0,4,1024,7);
  const t=new T.CanvasTexture(c);t.anisotropy=8;return t;
}

// The old mesh contains two clay baseball diamonds not seen in frame 1817.
export function fieldIndex(name,indices,ids,materials,p){
  const replace=renewedField(name);
  if(!replace&&name!=='桃园田径场')return indices;
  let end=0;
  for(let i=0;i<indices.length;i+=3){
    const a=indices[i],label=materials[ids[a]][0];
    if(replace&&label!=='Fence')continue;
    if(label==='Clay'||label==='Stripe'&&p[3*a+1]>.34)continue;
    if(name==='桃园田径场'&&(label==='Silver'||label==='Ivory'))continue;
    indices[end++]=a;indices[end++]=indices[i+1];indices[end++]=indices[i+2];
  }
  return indices.subarray(0,end);
}

// A tensioned roof with a series of curved spans, supported from the sidelines.
function membrane(ctx,f,w,d,bays,height,rise,label){
  const {scene,put,solidBox,world}=ctx;
  const verts=[],indices=[];
  function beam(a,b,r){
    const dir=b.clone().sub(a);
    const rotation=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.clone().normalize());
    put('体育钢架',a.clone().lerp(b,.5),rotation,r,dir.length()+.066,r,0xadb8be);
  }
  const span=w/bays,stand=label==='桃园 · 看台挑棚';
  for(let j=0;j<bays;j++){
    const points=[];
    for(let v=0;v<=12;v++){
      const row=[];
      for(let u=0;u<=8;u++){
        const tooth=stand?(1-Math.abs(u/4-1))*Math.pow(1-v/12,1.7):0;
        const p=f.point(-w*.5+(j+u/8)*span,height+rise*Math.sin(pi*v/12)*.74+rise*.29*Math.sin(pi*u/8)-tooth*.878,d*(v/12-.5)+tooth*2.938);
        const n=verts.length/3;verts.push(...p.toArray());row.push(p);
        if(u&&v)indices.push(n-10,n-1,n,n-10,n,n-9);
        if(v&&(u===0||u===8&&j===bays-1))beam(points[v-1][u],p,.23);
        if(u&&(v===0||v===12))beam(row[u-1],p,.18);
      }
      points.push(row);
    }
  }
  for(let j=0;j<=bays;j++)for(const sign of [-1,1]){
    if(stand&&sign>0)continue;
    const x=-w/2+j*span,z=sign*(d/2-.62);
    put('体育钢架',f.point(x,height*.51,z),f.yaw,.39,height*1.02,.39,0x82959d);
    solidBox(f,x,height*.51,z,.39,height*1.02,.39);
    if(stand)beam(f.point(x,height-4,z),f.point(x,height+rise*.655,-.45),.38);
    for(const dir of [-1,1]){
      if(!j&&dir<0||j===bays&&dir>0)continue;
      beam(f.point(x,height-3,z),f.point(x+dir*3.5,height+.64,z),.19);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setIndex(indices);
  geo.computeVertexNormals();
  const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({roughness:.63,side:T.DoubleSide,color:0xf3f1e8}));
  mesh.name=label;mesh.castShadow=mesh.receiveShadow=true;scene.add(mesh);
  world.createCollider(R.ColliderDesc.trimesh(geo.attributes.position.array,new Uint32Array(indices)));
}
export function athletics(ctx){
  const {frame,type,put,solidBox}=ctx;
  const campus=frame(0,0,.063);
  const at=(x,z,a=0)=>{const p=campus.point(x,0,z);return frame(p.x,p.z,.063+a)};
  type('运动场缓冲区',new T.BoxGeometry(),new T.MeshLambertMaterial({map:ctx.light.libraryPaving.value}),540,0,false,'turf');
  type('体育钢架',new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.57,metalness:.38}),380);
  type('场地围网',new T.PlaneGeometry(),new T.MeshLambertMaterial({side:T.DoubleSide,map:net(),alphaTest:.27}),88,0,false,'net');
  type('跑道起点',new T.PlaneGeometry().rotateX(-pi/2),new T.MeshLambertMaterial({map:mark(),alphaTest:.46}),124,0,false);
  const bar=(f,x,y,z,w,h,d,col=0xe1e6dd)=>put('体育钢架',f.point(x,y,z),f.yaw,w,h,d,col);
  for(const [x,z,a,len] of [[-420.58,694.9,0,38],[942.68,495.33,-.043,42],[985.45,-214.38,-.043,42]]){
    const f=at(x,z,a);
    const w=z<0?101:90,d=len*2+88;
    put('运动场缓冲区',f.point(0,.14,0),f.yaw,w,.131,d,z<0?0x57b49a:0x568062);
    solidBox(f,0,.104,0,w,.191,d,'rubber');
    for(const sign of [-1,1]){
      // Drainage run and service aprons in the four corners.
      bar(f,sign*(w/2-.47),.214,0,.16,.014,d-.42,0xaebcb4);
      if(z>0)for(const dir of [-1,1]){
        bar(f,sign*36.8,.216,dir*(d/2-4.53),10,.015,3.73,0xa55547);
      }
      put('跑道起点',f.point(sign*37.15,.293,sign*(len-1.3)),f.yaw+(sign<0?pi:0),9.68,1,1.92,0xffffff);
      for(let i=0;i<8;i++){
        bar(f,sign*(32.91+i*1.211),.281,sign*(len-1-3.72*i),1.12,.019,.109);
        bar(f,sign*(32.91+i*1.211),.281,sign*(len-1.4-3.72*i),.32,.019,.293,0xe1c052);
      }
      if(z<0)continue;
      const goal=sign*52.5;
      put('场地围网',f.point(0,1.51,goal+sign*1.62),f.yaw,7.4,2.44,1,0xffffff);
      bar(f,0,.35,goal+sign*1.62,7.42,.087,.093);
      for(const d of [-1,1]){
        bar(f,3.7*d,1.51,goal+sign*1.62,.087,2.44,.087);
        bar(f,3.7*d,2.73,goal+.81*sign,.084,.086,1.74);
        put('场地围网',f.point(3.7*d,1.51,goal+.81*sign),f.yaw+pi*.5,1.62,2.44,1,0xffffff);
      }
      // Penalty area, goal area and spot.
      for(const [w,dep] of [[18.34,5.5]]){
        bar(f,0,.335,goal-sign*dep,w,.016,.163);
        for(const d of [-1,1])bar(f,d*w*.5,.335,goal-sign*dep*.5,.155,.016,dep);
      }
      // Short arc outside the existing 16.5 m box.
      for(let j=0;j<24;j++){
        const a=(j-11.5)*.076;
        put('体育钢架',f.point(Math.sin(a)*9.15,.34,goal-sign*(11+9.15*Math.cos(a))),f.yaw-sign*a,.714,.014,.151,0xfff6de);
      }
    }
  }
  for(const [x,z,a,w,d] of [[-325.8,653.8,0,77.1,94],[-325.3,741,0,77.5,64.6],[958.46,-24.7,-.043,111.96,160.8],[949.7,320.4,-.043,105.3,144.5],[958.6,-360,-.043,96.6,63.6]]){
    for(let j=0;j<4;j++){
      const along=j%2?d:w,sign=j>1?-1:1;
      const base=at(x,z,a),p=base.point(j%2?sign*w/2:0,0,j%2?0:sign*d/2);
      const side=frame(p.x,p.z,base.yaw+j*pi/2),n=Math.ceil(along/7),steel=0x305c55;
      for(let i=0;i<=n;i++){
        const u=along*(i/n-.5);
        bar(side,u,1.97,0,.105,3.73,.105,steel);
        if(i===n||Math.abs(u+along/(2*n))<4.6)continue;
        const l=along/n;
        put('场地围网',side.point(u+l*.5,2,0),side.yaw,l,3.42,1,0x365853);
        for(const y of [.34,3.71])bar(side,u+l/2,y,0,l,.074,.084,steel);
        solidBox(side,u+l/2,1.92,0,l,3.64,.08);
      }
    }
  }
  peachFields(ctx);
  membrane(ctx,at(958.46,-73,-.043),112,63,6,11.4,3.86,'桃园 · 风雨球场');
  const stand=at(923.55,-217,pi/2-.043);
  membrane(ctx,stand,88.17,20.35,8,12.38,2.55,'桃园 · 看台挑棚');
  peachStand(ctx,stand,at(985.45,-214.38,-.043));
}
