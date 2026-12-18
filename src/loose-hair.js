import * as T from 'three';
import {lightMode} from './web-bridge.js';
import {V} from './student-geometry.js';
import {hairShape} from './hair-shape.js';

import {cut} from './hair-cut.js';
import {hairPalette,silk} from './hair-silk.js';
const {sin,cos}=Math,{clamp,smoothstep,lerp}=T.MathUtils;
const spring=()=>({x:0,z:0,dx:0,dz:0});

// Each guide is an independent three-link damped chain. Only the small set
// of guide displacements is integrated; the layered ribbons share a draw call.
export function comb(head,style,role,pigment=null){
  const palette=hairPalette[role];
  const vertices=[],normals=[],tints=[],tex=[],indices=[],locks=[],phases=[];
  // The preview and the game share the exact same locks. At walking-camera
  // distances reuse alternate rows and columns, retaining both edges and
  // the exact tip, even on odd-sized grids. No extra mesh or draw call.
  const distant=[];
  function farGrid(start,steps,n){
    if(!pigment||lightMode)return;
    for(let i=0;i<steps;i+=2)for(let j=0;j<n;j+=2){
      const a=start+i*(n+1)+j,b=a+Math.min(2,n-j);
      const stride=Math.min(2,steps-i)*(n+1);
      distant.push(a,b,a+stride,b,b+stride,a+stride);
    }
  }
  let seed=137;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const colors=palette.map(v=>new T.Color(v));
  function surface(steps,N,point){
    const start=vertices.length/3;
    farGrid(start,steps,N);
    for(let i=0;i<=steps;i++)for(let k=0;k<=N;k++){
      const [v,n,u,t,tint,phase=0]=point(i,k);
      vertices.push(v.x,v.y,v.z);normals.push(n.x,n.y,n.z);tex.push(u,t);phases.push(phase);
      tints.push(...colors[tint].toArray());
      if(i&&k){const a=start+i*(N+1)+k;indices.push(a-N-2,a-N-1,a-1,a-N-1,a,a-1)}
    }
  }
  function lock(points,widths,normal,tint,kind='fixed',depth=.41){
    const path=new T.CatmullRomCurve3(points.map(p=>V(...p)));
    const widthCurve=new T.CatmullRomCurve3(widths.map((w,i)=>V(w,i,0)));
    const phase=rand()*6.28,shade=new T.Color(palette[tint]);
    const fine=kind==='fly'||Math.max(...widths)<.009;
    // A lower tessellation of the same curves preserves every guide and tip.
    const rows=[],steps=lightMode?(kind==='fixed'?Math.min(14,2*points.length):12):
      kind==='fixed'?Math.min(32,4*points.length):kind==='wisp'?22:28;
    const N=lightMode?(fine?2:4):(fine?4:8);
    farGrid(vertices.length/3,steps,N);
    const previous=V();
    for(let j=0;j<=steps;j++){
      const t=j/steps,q=path.getPoint(t),tangent=path.getTangent(t);
      const facing=typeof normal==='function'?normal(t,q):V(...normal);
      const side=V().crossVectors(tangent,facing).normalize();
      if(j&&side.dot(previous)<0)side.negate();
      if(j)side.lerp(previous,.235).normalize();
      previous.copy(side);
      const n=V().crossVectors(side,tangent).normalize();
      const width=Math.max(.00011,widthCurve.getPoint(t).x);
      const tipLength=Math.max(.083,-points.at(-1)[1]);
      const weight=kind==='wisp'?smoothstep(t,.46,1)*(.15+.65*(1-smoothstep(q.y,-.04,.049))):
        smoothstep(-q.y,-.012,tipLength*.84+(kind==='front'?.024:.048));
      rows.push({start:vertices.length,end:vertices.length+(N+1)*3,mid:vertices.length+3*Math.floor(N/2),q,weight,move:V(),soft:V(),follow:V()});
      for(let k=0;k<=N;k++){
        const u=2*k/N-1,b=Math.sqrt(1-u*u);
        const v=q.clone().addScaledVector(side,width*u).addScaledVector(n,width*depth*b);
        vertices.push(v.x,v.y,v.z);
        normals.push(...n.clone().multiplyScalar(.31+b).addScaledVector(side,u*.74).normalize().toArray());
        tex.push(u,t);phases.push(phase);tints.push(...shade.toArray());
        if(j&&k){const a=vertices.length/3-1;indices.push(a-N-2,a-N-1,a-1,a-N-1,a,a-1)}
      }
    }
    if(kind==='fixed'||kind==='styled')return;
    const front=kind==='front',wisp=kind==='wisp',under=kind==='inner';
    locks.push({kind,rows,phase,side:Math.sign(points.at(-1)[0]),links:[spring(),spring(),spring()],
      strength:(under?.5:front?.54:wisp?.32:kind==='fly'?1.21:.94)*(.79+.39*rand()),
      frequency:(under?23.8:front?21:wisp?29:15.1)*(.86+.4*rand()),drag:.61+.17*rand()});
  }
  style(head,surface,lock,rand);
  const rest=pigment?vertices.slice():null;
  cut(role,vertices,locks);
  const g=new T.BufferGeometry();
  for(const [name,a,size] of [['position',vertices,3],['normal',normals,3],['color',tints,3],['uv',tex,2]])g.setAttribute(name,new T.Float32BufferAttribute(a,size));
  g.setAttribute('lockPhase',new T.Float32BufferAttribute(phases,1));
  g.setIndex(pigment?indices.concat(distant):indices);
  const position=g.attributes.position;
  if(locks.length)position.setUsage(T.DynamicDrawUsage);
  g.userData.tips=locks.map(l=>l.rows.at(-1).mid);
  g.userData.roots=locks.map(l=>l.rows[0].mid);
  if(pigment){
    const coords=[];
    for(let j=0;j<vertices.length;j+=3){
      const x=rest[j],y=rest[j+1],z=rest[j+2];
      const v=((role==='male'?654:660)-(y+.042)*2430)/888;
      const fall=role==='male'?1-smoothstep(v,.445,.535):1-smoothstep(v,.78,.989);
      const w=(1-smoothstep(z,-.077,-.003))*(1-smoothstep(Math.abs(x),.104,.138));
      coords.push(.5-x*2430/800,v,fall*w);
    }
    g.setAttribute('pigmentUV',new T.Float32BufferAttribute(coords,3));
  }
  const hair=new T.Mesh(g,silk(role,pigment));
  hair.name=role==='female'?'披肩发 · 分层发束':role==='male'?'湖蓝 · 层次短发':'暖棕 · 波浪长发';
  if(distant.length){
    const fullCount=indices.length,farCount=distant.length,origin=V();
    g.setDrawRange(0,fullCount);
    // Camera-space head height divided by the viewport height. The dead
    // band prevents refitting at each step while running or riding.
    const detail=(_renderer,_scene,camera)=>{
      origin.setFromMatrixPosition(hair.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
      const depth=camera.isPerspectiveCamera?Math.max(.01,-origin.z):1;
      const height=.132*camera.projectionMatrix.elements[5]/depth;
      const far=height<(g.drawRange.start===0?.108:.126);
      g.setDrawRange(far?fullCount:0,far?farCount:fullCount);
    };
    hair.onBeforeRender=detail;
    hair.onBeforeShadow=detail;
  }
  hair.castShadow=true;hair.frustumCulled=false;head.add(hair);
  return {hair,position,locks};
}
export function looseHair(head,root,pigment){
  const {hair,position,locks}=comb(head,hairShape,'female',pigment);
  const start=locks[0].rows[0].start,rest=position.array.slice(),p=position.array;
  const headQ=new T.Quaternion(),rootQ=new T.Quaternion(),delta=V();
  const chest=head.parent.parent.parent,torso=new T.Matrix4(),toHead=new T.Matrix4(),qTorso=V();
  let lastYaw,previousSpeed=0,turn=0,accel=0,elapsed=0,flow=0;
  const correction=V();
  function update(dt,pace,run,speed,phase,air,sit){
    if(!dt)return;
    dt=Math.min(.085,dt);elapsed+=dt;
    const first=lastYaw===undefined;
    const angle=root.rotation.y-(lastYaw??root.rotation.y);lastYaw=root.rotation.y;
    flow=T.MathUtils.damp(flow,Math.min(1,speed*.18),16,dt);
    const deltaYaw=Math.atan2(sin(angle),cos(angle));
    turn=T.MathUtils.damp(turn,clamp(deltaYaw/dt,-5,5),15,dt);
    accel=T.MathUtils.damp(accel,clamp((speed-previousSpeed)/dt,-8,8),10,dt);previousSpeed=speed;
    root.getWorldQuaternion(rootQ);head.getWorldQuaternion(headQ).invert().multiply(rootQ);
    torso.copy(chest.matrixWorld).invert().multiply(head.matrixWorld);toHead.copy(torso).invert();
    const steps=Math.ceil(dt*105),h=dt/steps,moving=pace*(1-sit);
    for(const guide of locks){
      const {links,phase:a,side,kind,strength,frequency,drag,rows}=guide;
      const front=kind==='front',wisp=kind==='wisp';
      const wind=.0025*sin(elapsed*1.62+a)+.0016*sin(elapsed*2.39+a*.72);
      const step=moving*(.012+.007*run)*sin(phase+.88*sin(a)+side*.39);
      const lateral=strength*(wind*.63+step+.0049*turn+.0037*moving*sin(phase*2+a));
      const trail=strength*((front?-.009:.034)*flow+.0011*accel+.0056*moving*cos(2*phase+a)+.008*air+.37*wind);
      for(let sub=0;sub<steps;sub++)for(let j=0;j<3;j++){
        const prev=links[j-1],s=links[j],w=frequency*(1.23-.146*j),damp=Math.exp(-2*drag*w*h);
        const x=(prev?.x||0)+lateral*(.19+.196*j),z=(prev?.z||0)+trail*(.17+.17*j);
        s.dx=(s.dx+(x-s.x)*w*w*h)*damp;s.dz=(s.dz+(z-s.z)*w*w*h)*damp;
        s.x+=s.dx*h;s.z+=s.dz*h;
      }
      for(const row of rows){
        const {q,weight:f}=row;if(f===0)continue;
        const u=f*3,j=Math.min(2,Math.floor(u)),k=u-j;
        const x=lerp(links[j-1]?.x||0,links[j].x,k),z=lerp(links[j-1]?.z||0,links[j].z,k);
        delta.copy(q).applyQuaternion(headQ).sub(q).multiplyScalar(wisp?0:f*.78);
        delta.x+=x;delta.z+=z;
        if(!wisp){
          delta.z+=front?-.009*sit*f:.012*flow*f;
          delta.y+=f*(.004*moving*cos(phase*2+a)+Math.min(.028,(x*x+z*z)*2.9));
          // Shoulder clearance is measured against the sweatshirt, not the tilted skull.
          qTorso.copy(q).add(delta).applyMatrix4(torso);
          const outer=smoothstep(Math.abs(qTorso.x),.08,.177);
          const fall=smoothstep(.226-qTorso.y,0,front?.134:.096);
          const surface=front?-.061-.059*smoothstep(.205-qTorso.y,0,.168)+.023*outer:.157-.061*outer;
          const gap=(qTorso.z-surface)*(front?-1:1);
          // A rounded contact over the shoulder avoids a crease in the strand.
          if(gap<.012){
            const offset=gap<-.012?-gap:(.012-gap)**2/.048;
            qTorso.z+=(front?-1:1)*offset*fall;
            delta.copy(qTorso.applyMatrix4(toHead)).sub(q);
          }
        }
        row.move.copy(delta);
      }
      // Smooth the displacement across the first contact with the hood,
      // keeping the root and the free end pinned to their physical guide.
      for(let j=1;j<rows.length;j++){
        const row=rows[j],a=rows[j-1].move,c=rows[j+1]?.move;
        row.soft.copy(row.move);
        if(c)row.soft.multiplyScalar(.5).addScaledVector(a,.25).addScaledVector(c,.25);
      }
      for(let j=1;j<rows.length;j++){
        const row=rows[j];if(!row.weight)continue;
        const a=rows[j-1].soft,b=row.soft,c=rows[j+1]?.soft;
        delta.copy(b);
        if(c)delta.multiplyScalar(.5).addScaledVector(a,.25).addScaledVector(c,.25);
        // A stop can change the head-to-torso transform in one simulation
        // tick. Limit only the final displacement correction. Slew rate is in
        // metres per second so recovery time is independent of frame rate.
        const follow=row.follow;
        if(first)follow.copy(delta);
        else {
          const blend=1-Math.exp(-dt*(40-22*row.weight));
          correction.copy(delta).sub(follow).multiplyScalar(blend);
          const maxDelta=dt*(.34+.175*row.weight);
          if(correction.lengthSq()>maxDelta*maxDelta)correction.setLength(maxDelta);
          follow.add(correction);
        }
        for(let l=row.start;l<row.end;l+=3){p[l]=rest[l]+follow.x;p[l+1]=rest[l+1]+follow.y;p[l+2]=rest[l+2]+follow.z}
      }
    }
    position.clearUpdateRanges();position.addUpdateRange(start,p.length-start);position.needsUpdate=true;
  }
  return {update,breeze:hair.material.userData.breeze,reset(){lastYaw=undefined;previousSpeed=turn=accel=flow=0;for(const l of locks)for(const s of l.links)Object.assign(s,spring())},count:locks.length};
}
