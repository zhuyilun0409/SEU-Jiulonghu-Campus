import * as T from 'three';
import R from '@dimforge/rapier3d-compat';
import {lightMode} from './web-bridge.js';
import {roofKit} from './roof-kit.js';
import {axis,campusPoint} from './library-plan.js';
import {office,arcadeU,arcadeV,arcadePosts,wings} from './office-plan.js';
import {envelope,roofMetal} from './office-finishes.js';
import {officeCourt} from './office-court.js';

// Follow the exterior eaves and inner edges independently. Both equipment
// courts, the gap between the side walks and the square oculus stay open.
function foldedRoofs(kit,world,light){
  const pos=[],rgb=[],idx=[],col=new T.Color();
  function quad(a,b,c,d,hex){
    const j=pos.length/3;
    col.set(hex);
    for(const p of [a,b,c,d]){pos.push(...p);rgb.push(col.r,col.g,col.b)}
    idx.push(j,j+1,j+2,j,j+2,j+3);
  }
  function pitch(low,high,table,blue=0x468aa9){
    for(let i=0;i<table.length;i++){
      const [x,z,u,v]=table[i],[X,Z,U,V]=table[(i+1)%table.length];
      const a=[x,low,z],b=[X,low,Z],c=[U,high,V],d=[u,high,v];
      quad(a,b,c,d,blue);
      quad([x,low-.26,z],[X,low-.26,Z],b,a,0x455967);
      quad(c,d,[u,high-.27,v],[U,high-.27,V],0x6d7677);
      // Fascia and folded hip, both with positive depth in a grazing view.
      const w=Math.hypot(X-x,Z-z),angle=-Math.atan2(Z-z,X-x);
      kit.box((X+x)*.5,low-.23,(Z+z)*.5,w+.04,.162,.156,0xe3dfd2,angle);
      const len=Math.hypot(u-x,v-z);
      if(len>.2){
        const yaw=-Math.atan2(v-z,u-x);
        const dx=.039*Math.sin(yaw),dz=.039*Math.cos(yaw);
        quad([x+dx,low+.04,z+dz],[u+dx,high+.04,v+dz],[u-dx,high+.04,v-dz],[x-dx,low+.04,z-dz],0x3b7189);
      }
    }
  }
  pitch(18.68,20.29,[
    [-177.82,626.84,-169.41,634.89],[-151,626.84,-151.92,634.89],
    [-151,619.26,-149.52,627.78],[-94.86,619.26,-103.06,627.78],
    [-94.86,648.24,-103.06,639.26],[-145.74,648.24,-154.69,639.26],
    [-145.74,653.58,-154.69,645.27],[-177.82,653.58,-169.41,645.27]
  ]);
  pitch(11.66,13.21,[[-97.02,614.28,-92.4,618.81],[-77.68,614.28,-84.03,618.81],
    [-77.68,652.22,-84.03,647.18],[-97.02,652.22,-92.4,647.18]]);
  function hood(a,b,x,z,w,d,iw,id){
    pitch(a,b,[[-1,-1],[1,-1],[1,1],[-1,1]].map(([p,q])=>[x+p*w,z+q*d,x+p*iw,z+q*id]),0x478ba6);
  }
  hood(5.74,7.04,arcadeU,arcadeV,8.73,8.92,3.04,3.12);
  hood(4.64,5.33,-128.33,618.24,4.5,2.13,1.83,.97);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setIndex(idx);g.computeVertexNormals();
  const mat=new T.MeshStandardMaterial({roughness:.59,metalness:.084,vertexColors:true,side:T.DoubleSide});
  roofMetal(mat,light);
  const roof=new T.Mesh(g,mat);roof.name=office+' · 蓝色坡屋面';roof.castShadow=roof.receiveShadow=true;
  kit.group.add(roof);
  world.createCollider(R.ColliderDesc.trimesh(g.attributes.position.array,new Uint32Array(idx))
    .setRotation(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),axis)));
}

function masonry(base,trim,lights){
  const {box,solid}=base;
  const alabaster=0xdedbd2,cill=0xb5b0a8,basalt=0x726e66,pearl=0xf1ead9;
  for(const [i,[l,r,a,b,h]] of wings.entries()){
    const x=(l+r)/2,z=(a+b)/2,w=r-l,d=b-a;
    box(x,.575,z,w+.28,1.15,d+.26,basalt);
    box(x,(h+1)*.5,z,w,h-1,d,[alabaster,0xe3dfd6,0xd4cec1][i]);
    solid(x,h*.5,z,w,h,d);
    // White solid exterior cornice. The colonnade is on the court side.
    for(const side of [-1,1]){
      box(x,h+.407,z+side*(d/2-.32),w-.16,.856,.59,0xdddcd3);
      box(x+side*(w/2-.32),h+.407,z,.594,.856,d-.16,0xdddcd3);
      box(x,h+.833,z+side*(d/2-.14),w+.078,.263,.43,0xe1dfd4);
      box(x+side*(w/2-.14),h+.833,z,.43,.268,d+.09,0xe1dfd4);
    }
    for(const y of [1.23,4.82,h-.49,h+.07]){
      box(x,y,z,w+.399,.192,d+.406,y===4.82?cill:pearl);
    }
    const columns=(a,b,n,fn)=>{for(let i=0;i<n;i++)fn(a+(b-a)*(i+.5)/n)};
    for(const sign of [-1,1]){
      columns(l+.36,r-.36,Math.ceil(w/5.68),u=>box(u,h+.57,z+sign*(d/2-.46),.47,1.2,.5,alabaster));
      columns(a,b,Math.ceil(d/5.12),v=>box(x+sign*(w/2-.46),h+.58,v,.51,1.23,.447,alabaster));
    }
  }
  let seed=0;
  // A row is specified along either the u or v axis. Use separate recess,
  // frame and glass depths, so the mullions remain visible from the arcade.
  function face(side,normal,at,from,to,count,levels,entry=Infinity,wide=false){
    const step=(to-from)/count;
    const part=(fn,s,y,out,w,h,d,tone)=>side?
      fn(at+out*normal,y,s,d,h,w,tone):fn(s,y,at+out*normal,w,h,d,tone);
    for(let floor=0;floor<levels;floor++){
      const y=levels===2?2.68+floor*4.65:2.77+floor*4.083;
      const height=floor?2.022:2.41;
      for(let j=0;j<count;j++){
        const s=from+step*(j+.5);
        if(Math.abs(s-entry)<4.08)continue;
        const module=wide?step*.902:Math.min(2.11,step*.55);
        const i=seed++,shade=[0x394e58,0x344655,0x43575e,0x495c66,0x334b5f,0x47586b][(i*7+floor)%6];
        const lit=(i*19+floor*3)%13<4;
        part(box,s,y,.036,module+.142,height+.134,.104,0x585b5a);
        part(lit?lights.glass:base.glass,s,y,.106,module,height,.057,shade);
        if(lightMode)continue;
        part(trim.box,s,y,.15,.097,height,.081,0x9d9d99);
        part(trim.box,s,y+.272*height,.15,module,.075,.081,0x9d9e95);
        part(trim.box,s,y-.5*height-.1,.188,module+.291,.144,.38,0xbab7ae);
        for(const d of [-1,1])part(trim.box,s+d*(module/2+.103),y,.115,.112,height+.22,.225,0xebe7df);
        if(i%5===2)part(trim.box,s,y+.293*height,.15,module-.07,height*.374,.063,0x84817b);
      }
    }
  }
  face(0,-1,620,-149.24,-96.36,14,4,-128.33);
  face(0,1,647.48,-146.17,-96.08,13,4,arcadeU);
  for(const [a,b] of [[627.42,-1],[652.87,1]])face(0,b,a,-176.64,b<0?-151.1:-146.68,7,4);
  face(1,-1,-176.97,627.89,652.6,6,4);
  face(0,1,651.55,-96,-78.96,5,2);
  face(0,-1,614.86,-95.9,-78.94,5,2);
  face(1,1,-78.6,615.48,651.24,10,2,Infinity,true);
  for(const [x,z,dir] of [[arcadeU,647.48,1],[-128.33,620,-1]]){
    box(x,8.91,z+dir*.096,7.86,17.71,.47,pearl);
    box(x,9.36,z+dir*.361,6.16,15.49,.2,0x2c434f);
    for(let i=-2;i<=2;i++){
      for(let j=0;j<4;j++){
        const ink=j===0||j===1&&dir<0?lights.glass:base.glass;
        ink(x+1.161*i,2.37+j*4.09,z+dir*.504,1.085,3.81,.094,j?0x54707a:0x3b555c);
      }
      box(x+1.161*i+.56,8.6,z+dir*.566,.064,16.32,.105,0x92928c);
    }
    for(let j=0;j<4;j++){
      box(x,3.49+4.09*j,z+dir*.588,5.93,.082,.082,0x797e7e);
      box(x,4.311+4.09*j,z+dir*.583,5.96,.12,.073,0x696961);
    }
    for(const k of [-1,1]){
      box(x+k*.31,1.42,z+dir*.635,.047,.923,.062,0xe5ddbe);
      box(x+k*3.47,2.26,z+dir*.506,.56,4.6,.465,0xc8bfac);
    }
    box(x,4.66,z+dir*.616,7.477,.234,.57,0xbeb8ac);
    box(x,.207,z+dir*.634,7.73,.414,1.28,0xaba49b);
    box(x,.119,z+dir*1.73,7.73,.238,.917,0xb6afa2);
    solid(x,.201,z+dir*.634,7.73,.402,1.28);
  }
  for(const s of [-1,1]){
    box(-128.33+s*3.68,2.4,616.83,.39,4.77,.4,pearl);
    solid(-128.33+s*3.68,2.39,616.83,.42,4.78,.42);
  }
}

function services(kit,detail){
  const {box}=kit;
  // Two inset banks of translucent strips at different offsets, with narrow
  // maintenance walks along the machine-room side (aerial 1240).
  for(const [x,z,w,d,n] of [[-114.1,633.62,17.35,8.1,8],[-161.29,640.17,11.73,8.21,5]]){
    box(x,17.78,z,w+.57,.56,d+.72,0x777973);
    for(const side of [-1,1]){
      box(x+side*(w/2+.36),18.18,z,.29,1.31,d+.85,0xe5dfd3);
      box(x,18.18,z+side*(d/2+.38),w+.88,1.31,.31,0xe8e1d6);
    }
    kit.solid(x,17.75,z,w+.57,.56,d+.72);
    for(let i=0;i<n;i++){
      const u=x-w/2+w/n*(i+.5);
      kit.glass(u,18.136,z,w/n-.063,.24,d,0x82969e);
      box(u+w/(2*n),18.26,z,.103,.213,d,0xd3d6d1);
    }
    for(let i=0;i<5;i++)detail.box(x,18.31,z+d*(i/4-.5),w+.13,.064,.077,0xc2c7c5);
  }
  for(const [u,v,w,d] of [[-87.96,633.33,9.6,28.48],[-127.43,633.54,48.12,12.36],[-161.67,640.14,15.72,11.86]]){
    const h=u>-95?10.92:17.56;
    box(u,h,v,w,.061,d,0x96938a);
    for(const sign of [-1,1]){
      box(u,h+.91,v+sign*d/2,w,.279,.32,0xd7d5cc);
      for(let i=0;i<Math.ceil(w/4.19);i++)box(u-w/2+.2+i*4.19,h+.93,v+sign*d/2,.28,1.87,.28,0xe5ded5);
    }
  }
  for(const [x,z,w,h,d] of [[-140.29,631.44,12.86,1.66,5.12],[-128.65,636.58,6.91,1.36,3.83]]){
    box(x,17.52+h/2,z,w,h,d,0x9a9287);
    box(x,17.52+h,z,w+.28,.2,d+.28,0xb4afa5);
    kit.solid(x,17.52+h/2,z,w,h,d);
  }
  for(const [x,y,z,n] of [[-88.2,10.94,621.4,4],[-88.2,10.94,644.93,4],
    [-133.39,17.65,635.88,2],[-137.79,17.65,637.82,3],[-151.57,17.65,642.15,2]]){
    for(let j=0;j<n;j++){
      const u=x+(j-(n-1)/2)*1.59;
      box(u,y+.47,z,1.41,.895,1.49,0xc4c5bd);
      detail.round(u,y+.94,z,.98,.081,.98,0x535b5a);
      detail.round(u,y+1.015,z,.37,.081,.37,0x999993);
    }
  }
}

function arcade(kit,detail,lights,planting){
  const {box,solid}=kit;
  const x=arcadeU,v=arcadeV;
  const lintel=(x,z,w,d,h=5.56)=>{
    box(x,h,z,w,.347,d,0xe0dccf);
    solid(x,h,z,w,.347,d);
    box(x,h-.238,z,w-.04,.16,d-.028,0xb9b29d);
  };
  for(const [u,z] of arcadePosts){
    box(u,2.81,z,.67,5.51,.694,0xe4dfd1);
    box(u,.483,z,.834,.64,.844,0x948a7b);
    box(u,5.11,z,.923,.418,.933,0xcac5b9);
    solid(u,2.76,z,.717,5.52,.725);
    for(const sign of [-1,1])detail.box(u+.237*sign,2.82,z+.351,.037,4.04,.028,0xafa795);
    const [px,,pz]=campusPoint(u,0,z);
    planting.shine(px,pz,2.72);
    lights.glass(u,4.56,z+.392,.16,.457,.127,0xffeecb);
  }
  for(const k of [-1,1]){
    lintel(x+k*5.87,v,5.64,17.67);
    lintel(x,v+k*6.01,6.1,5.78);
    lintel(x+k*3.1,656.97,2.18,19.46);
    box(x+k*3.1,5.864,656.97,2.19,.304,19.63,0x477f99);
    box(x+k*3.1,5.22,656.91,.83,.172,19.32,0xbfbbaf);
    for(const z of [651.55,656.92,662.13,v-6.21,v+6.21]){
      lights.glass(x+k*3.1,5.108,z,1.22,.08,.202,0xffeed6);
    }
    for(const a of [-1,1]){
      box(x+k*5.88,5.148,v+a*2.9,.88,.461,5.83,0xddd8cc);
      box(x+a*2.94,5.148,v+k*5.8,5.87,.461,.88,0xddd8cc);
    }
  }
  for(const side of [-1,1]){
    for(const k of [-1,1]){
      if(side<0)for(let j=0;j<10;j++){
        const a=(j-4.5)*.46;
        detail.box(x+k*5.85+a,5.287,v, .05,.082,17.353,0xaf9c80);
        detail.box(x+.11,5.282,v+k*5.96+a,6.55,.079,.047,0xb7a58e);
      }
      box(x+side*5.87,5.196,v+k*1.33,.52,.198,9.22,0xe9e1d1);
      box(x+side*4.29,5.204,v+k*4.73,2.25,.206,.39,0xe8ded1);
      lights.glass(x+side*4.29,5.092,v+k*4.73,1.81,.046,.214,0xfff2d4);
    }
    for(let i=0;i<4;i++){
      const z=649.82+i*5.16;
      detail.box(x+side*3.11,5.223,z,2.139,.09,.077,0xcebfaa);
    }
  }
  box(x,.137,656.84,9.24,.107,19.48,0xb2a99b);solid(x,.137,656.84,9.24,.107,19.48);
  for(const k of [-1,1])box(x+k*4.382,.202,656.84,.18,.066,19.48,0x736f66);
}

export function administration(scene,world,light,planting,grass){
  const kit=roofKit(scene,world,light,office);
  const trim=roofKit(scene,world,light,office+' · 窗台与收边');
  const lights=roofKit(scene,world,light,office+' · 夜间窗灯');
  masonry(kit,trim,lights);foldedRoofs(kit,world,light);services(kit,trim);
  arcade(kit,trim,lights,planting);
  officeCourt(kit,scene,world,light,planting,grass);
  kit.finish();trim.finish();lights.finish();
  // The solid and glass batches share their finish across all wings.
  envelope(kit.group.children.find(o=>o.isInstancedMesh).material,light);
  envelope(kit.group.children.at(-1).material,light,true);
  const glow=lights.group.children[0];
  envelope(glow.material,light,true);
  glow.material.emissive.setHex(0xffd698);
  glow.castShadow=false;
  const center=new T.Vector3(...campusPoint(-144,9,657));
  const blocks=[...kit.group.children,...trim.group.children];
  let shadows;
  return function update(p,quality,range){
    const d=center.distanceTo(p);
    lights.group.visible=kit.group.visible=d<range+74;
    trim.group.visible=d<[121,208,312][quality];
    if(!kit.group.visible)return;
    glow.material.emissiveIntensity=(1-light.day.value)*(.95-.58*light.afterHours.value);
    if(shadows!==(d<194)){
      shadows=d<194;
      for(const part of blocks)part.castShadow=shadows&&part.name!=='行政办公楼 · 十字石径与树阵';
    }
  };
}
