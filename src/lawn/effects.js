import * as T from 'three';
import {blob} from '../party/art.js';
import {flyingDisc,palettes} from './props.js';
import {limits,receiving,pointOf} from './model.js';

const {sin,cos,PI,min,max,abs}=Math;
const TAU=PI*2;
function bands(parent,parts,color,opacity=1){
  // Gaps and double ticks remain legible on bright grass and in silhouette.
  const p=[],idx=[];
  for(const [inner,outer,count,fraction,offset=0] of parts)for(let j=0;j<count;j++){
    const start=TAU*(j+offset)/count,span=TAU*fraction/count;
    const segments=Math.ceil(span*13);
    for(let i=0;i<=segments;i++){
      const u=start+span*i/segments,x=cos(u),y=sin(u),n=p.length/3;
      p.push(x*inner,y*inner,0,x*outer,y*outer,0);
      if(i>0)idx.push(n-2,n-1,n,n-1,n+1,n);
    }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(idx);
  const material=new T.MeshBasicMaterial({color,transparent:true,opacity,side:T.DoubleSide,depthWrite:false});
  material.forceSinglePass=true;
  const m=new T.Mesh(g,material);parent.add(m);return m;
}
function motes(parent,count){
  const geo=new T.OctahedronGeometry(1);
  const mat=new T.MeshBasicMaterial({transparent:true,opacity:.95,depthWrite:false});
  const mesh=new T.InstancedMesh(geo,mat,count);
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.frustumCulled=false;
  parent.add(mesh);return mesh;
}
function stream(parent,p){
  const strips=21,g=new T.BufferGeometry(),positions=new Float32Array((strips+1)*6);
  const colour=new T.Color(),colors=new Float32Array(positions.length),idx=[];
  for(let j=0;j<=strips;j++){
    const n=2*j;
    colour.set(p.trim).lerp(new T.Color(p.base),1-Math.exp(-6*j/strips));
    colour.toArray(colors,n*3);colour.toArray(colors,n*3+3);
    if(j<strips)idx.push(n,n+1,n+2,n+2,n+1,n+3);
  }
  g.setAttribute('position',new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage));
  g.setAttribute('color',new T.BufferAttribute(colors,3));g.setIndex(idx);
  const m=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,opacity:.77,depthWrite:false});
  m.forceSinglePass=true;
  const mesh=new T.Mesh(g,m);mesh.frustumCulled=false;parent.add(mesh);
  const point=new T.Vector3();
  return (shot,t,bank)=>{
    mesh.visible=!!shot;
    if(!shot)return;
    for(let j=0;j<=strips;j++){
      const u=j/strips;
      pointOf(shot,max(0,t-u*min(.34,.28*shot.travel)),point);
      const r=.12*(1-u)*(1-u*.48),k=j*6;
      const b=sin(bank+u*.75);
      positions[k]=point.x-r;positions[k+1]=point.y-r*b;positions[k+2]=point.z;
      positions[k+3]=point.x+r;positions[k+4]=point.y+r*b;positions[k+5]=point.z;
    }
    g.attributes.position.needsUpdate=true;
  };
}

export function lawnEffects(root,skin,lite){
  const palette=palettes[skin],plate=flyingDisc(root,skin);
  const discTrail=stream(root,palette);
  const mats=blob(),plane=new T.PlaneGeometry(1,1).rotateX(-PI/2);
  const shadow=[0,1,2].map(i=>{
    const m=new T.Mesh(plane,mats);root.add(m);
    m.scale.set(.88,1,1.2);m.position.y=.043;
    if(i===2)m.scale.set(.42,1,.44);
    return m;
  });
  const target=new T.Group(),landing=new T.Group(),guide=new T.Group();
  root.add(target,landing,guide);
  const rim=bands(target,[[.97,1,4,.87,.05],[1.01,1.14,4,.065,-.032]],0xffffe6);
  const inner=bands(target,[[.55,.61,12,.67]],0x8affd2,.97);
  const disk=bands(landing,[[.01,.88,1,1]],0xffb843,.20);
  const field=bands(landing,[[.88,.975,1,1],[.59,.647,1,1]],0xffcd48,.97);
  const turn=bands(landing,[[1.047,1.18,6,.53]],0xfffee2);
  const start=bands(root,[[.93,1,8,.57]],0xfffbde,.88);
  landing.rotation.x=start.rotation.x=-PI/2;
  start.scale.setScalar(.62);start.position.y=.052;
  const tip=bands(guide,[[.022,.095,1,1],[.142,.201,1,1]],0xffe49d);
  const count=lite?16:22,line=motes(guide,count),dot=new T.Object3D(),col=new T.Color();
  const sparks=motes(root,lite?13:26);
  const nSparks=sparks.count;
  for(let j=0;j<nSparks;j++)sparks.setColorAt(j,col.set(j%3===0?palette.base:j%3===1?0xffe067:0xfff7cf));
  const teal=0x57ffca,warm=0xffc060;
  let lastLock=null;

  return (g,held,time)=>{
    const flight=g.discAt==='flight',air=flight||g.discAt==='grass';
    const t=g.age,receive=receiving(g);
    const ready=g.phase==='ready';
    const bank=flight?(g.shot.back?-.13:.07)+.24*sin(t*4.2):.025;
    plate.position.copy(air?g.disc:held);
    plate.rotation.set(flight?.06+.14*sin(t*3.71):.067,flight?t*(g.shot.back?-28:31):time*.51,bank,'ZXY');
    const far=max(0,-plate.position.z);
    plate.scale.setScalar(1+min(.54,far*.032));
    shadow[0].position.x=g.x;
    shadow[1].position.set(g.runner,.043,-g.distance-2*limits.reach);
    shadow[2].position.set(plate.position.x,.041,plate.position.z);
    shadow[2].visible=air;
    start.visible=receive;
    start.position.x=g.x;
    discTrail(flight?g.shot:null,t,bank);
    target.visible=guide.visible=ready;
    landing.visible=receive;
    if(ready){
      const locked=abs(g.aim+g.bias-g.targetX)<g.radius*.73;
      const x=g.targetX,z=-g.dist-limits.reach;
      target.position.set(x,1.17,z);target.scale.set(g.radius,g.height,1);
      rim.rotation.z=.31*sin(time*1.83);
      inner.rotation.z=-time*.83;
      tip.position.set(g.aim+g.bias,1.17,z+.027);
      if(locked!==lastLock){
        inner.material.color.set(locked?teal:warm);
        tip.material.color.set(locked?teal:warm);
        for(let j=0;j<count;j++)line.setColorAt(j,col.set(j%3?0xffffef:locked?teal:warm));
        line.instanceColor.needsUpdate=true;lastLock=locked;
      }
      for(let j=0;j<count;j++){
        const u=(j+(time*3)%1)/count;
        const p=pointOf(g.trajectory,u*g.trajectory.time,dot.position);
        const size=.02+.032*u+.021*(1-u)*(.6+.4*cos(3*time-TAU*u));
        p.y+=.01;
        dot.rotation.set(0,time*.96,0);dot.scale.setScalar(size);
        dot.updateMatrix();line.setMatrixAt(j,dot.matrix);
      }
      line.instanceMatrix.needsUpdate=true;
    }
    if(receive){
      const ok=abs(g.receiveX-g.x)<(g.practice?1.12:max(.76,1.01-.029*g.difficulty));
      landing.position.set(g.receiveX,.055,-.21);
      landing.scale.setScalar(g.practice?1.12:max(.76,1.01-.029*g.difficulty));
      turn.rotation.z=time*1.88;
      field.material.color.set(ok?teal:warm);disk.material.color.copy(field.material.color);
      disk.material.opacity=.22+.084*sin(time*7);
    }
    const burst=g.phase==='catch'||(g.relay?g.mateCaught:g.phase==='turn');
    sparks.visible=burst&&t<.55;
    if(sparks.visible){
      for(let j=0;j<nSparks;j++){
        const a=2.39996*j,r=(.56+(j%7)*.088)*(1-Math.exp(-t*5));
        dot.position.set(g.saved.x+cos(a)*r,g.saved.y+sin(a)*r+.41*t-1.5*t*t,g.saved.z+.56*cos(3*a)*r);
        dot.scale.set(.03,.103,.023).multiplyScalar((1-t/.55)*(g.phase==='turn'?1.55:1));
        dot.rotation.set(.5*sin(a),a*.2,a-PI/2+t*.64);dot.updateMatrix();
        sparks.setMatrixAt(j,dot.matrix);
      }
      sparks.instanceMatrix.needsUpdate=true;sparks.material.opacity=1-t/.55;
    }
  };
}
