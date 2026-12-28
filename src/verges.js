import {streetSurface} from './paving.js';
import {axis,campusPoint} from './library-plan.js';
// 1948 and 1987 show a pair of crossings at each garden mouth, with a
// separate crossing of the avenue outside each row. Clip them to the road.
function localCrossing(u,v,across=false){
  const [x,,z]=campusPoint(u,0,v);
  return [x,z,axis+(across?Math.PI/2:0)];
}
const gardenCrossings=[...[-40.76,37.04].flatMap(u=>[584.72,605.36].map(v=>localCrossing(u,v,true))),
  ...[-48.31,44.55,-237.74,-251.86].map(u=>localCrossing(u,594.84)),
  localCrossing(-40.74,663.21,true),localCrossing(-40.74,691.13,true)];
const crossings=[...gardenCrossings,[713,186,.063],[806,-20,.063],[666,-14,.063],[344,111,.035],
    [-323,152,.063],[65,450,-1.508],[77,650,-1.508],[73,571,-1.508],
    [553,95,-1.508],[-510,141,-1.63],[529,430,-1.49],[147,587,.062],[-109,606,.062],
    [869,-48,-1.57],[-53,-175,-1.508],[725,-348,.07],[866,172,.02]];
import {onIsland} from './peach-roundabout.js';
import * as T from 'three';
import {inApproach} from './gates.js';

// Use the triangulated road footprints. A boundary of the service road
// can lie inside a main road, so check both meshes before casting a curb.
export function roadworks(ctx){
  const {scene,type,put,stats,lawn,frame,random,bloom,planting}=ctx;
  const grid=new Map(),edges=[],paths=[];
  const tile=(x,z)=>Math.floor(x/22)+Math.floor(z/22)*512;
  for(const [name,height] of [['主干道',.18],['支路',.16]]){
    const geo=scene.getObjectByName(name).geometry;
    const ix=geo.userData.roadIndex??geo.index.array,p=geo.attributes.position,open=new Map();
    delete geo.userData.roadIndex;
    stats.roadFaces=(stats.roadFaces||0)+ix.length/3;
    for(let i=0;i<ix.length;i+=3){
      const tri=[ix[i],ix[i+1],ix[i+2]];
      const pts=tri.map(j=>[p.getX(j),p.getZ(j)]);
      const lines=pts.map(([x,z],k)=>{
        const [a,b]=pts[(k+1)%3],[u,v]=pts[(k+2)%3];
        const dx=a-x,dz=b-z,sign=Math.sign(dx*(v-z)-dz*(u-x));
        const j=tri[k],l=tri[(k+1)%3],id=Math.min(j,l)*p.count+Math.max(j,l);
        if(open.has(id))open.delete(id);
        else open.set(id,{x,z,dx,dz,sign,height});
        return [-dz*sign,dx*sign,(dz*x-dx*z)*sign];
      });
      const xx=pts.map(p=>p[0]),zz=pts.map(p=>p[1]);
      for(let x=Math.floor(Math.min(...xx)/22);x<=Math.floor(Math.max(...xx)/22);x++)
      for(let z=Math.floor(Math.min(...zz)/22);z<=Math.floor(Math.max(...zz)/22);z++){
        const id=x+z*512;
        if(!grid.has(id))grid.set(id,[]);
        grid.get(id).push(lines);
      }
    }
    edges.push(...open.values());
  }
  const road=p=>grid.get(tile(p.x,p.z))?.some(tri=>tri.every(([a,b,c])=>p.x*a+p.z*b+c>=-.0001))||false;
  const paving=streetSurface(ctx,road,crossings);
  const box=new T.BoxGeometry();
  const manhole=new T.CylinderGeometry(.5,.5,1,24);
  type('路缘',box,new T.MeshStandardMaterial({roughness:.84}),142,0,false,'curb');
  type('路面',box,new T.MeshStandardMaterial({roughness:.75}),150,0,false,'road');
  type('雨箅',box,new T.MeshStandardMaterial({metalness:.29,roughness:.64}),52,0,false);
  type('井盖',manhole,new T.MeshStandardMaterial({metalness:.37,roughness:.55}),92,0,false);
  const manholeCells=new Set();
  function addManhole(p,y){
    const key=Math.floor(p.x/47)+','+Math.floor(p.z/47);
    if(manholeCells.has(key))return;
    manholeCells.add(key);
    put('井盖',new T.Vector3(p.x,y+.018,p.z),0,.78,.024,.78,0x4b5352);
    put('井盖',new T.Vector3(p.x,y+.034,p.z),0,.56,.009,.56,0x30383a);
  }
  // The sign is painted on the lane, with a stretched wheelbase in perspective.
  const cv=document.createElement('canvas');cv.width=256;cv.height=512;
  const g=cv.getContext('2d');g.strokeStyle='#fffbed';g.lineWidth=14;g.lineJoin=g.lineCap='round';
  for(const x of [55,201]){g.beginPath();g.arc(x,376,43,0,6.284);g.stroke()}
  g.beginPath();g.moveTo(55,376);g.lineTo(123,376);g.lineTo(168,302);g.lineTo(96,302);g.closePath();
  g.moveTo(123,376);g.lineTo(87,274);g.moveTo(65,274);g.lineTo(104,274);
  g.moveTo(201,376);g.lineTo(157,248);g.lineTo(193,248);
  g.moveTo(128,179);g.lineTo(128,36);g.moveTo(82,95);g.lineTo(128,36);g.lineTo(174,95);g.stroke();
  const icon=new T.CanvasTexture(cv);icon.anisotropy=8;
  type('骑行',new T.PlaneGeometry().rotateX(-Math.PI/2),new T.MeshLambertMaterial({map:icon,alphaTest:.44}),76,0,false);
  for(const {x,z,dx,dz,sign,height} of edges){
    if(onIsland(x+dx*.5,z+dz*.5,21.7))continue;
    const len=Math.hypot(dx,dz);if(len<.36||!sign)continue;
    const main=height>.17,angle=Math.atan2(-dz*sign,dx*sign);
    // The local z axis points into the roadway, x follows the verge.
    const f=frame(x+dx*.5,z+dz*.5,angle);
    const n=Math.ceil(len/6),stride=len/n;
    let span=0;
    function strip(a,b){
      if(b-a<.32)return;
      const mid=(a+b)*.5,l=b-a;
      const piece=(key,u,y,v,w,h,d,col)=>put(key,f.point(u,y,v),angle,w,h,d,col);
      piece('路缘',mid,height-.046,-.086,l,.172,.19,0xbdb6a6);
      piece('路面',mid,height+.005,.084,l,.01,.158,0x454648);
      if(main&&l>4.5){
        const p=f.point(mid,0,0);
        if(road(p))addManhole(p,height+.005);
      }
      stats.roadMetres+=l;
      if(l>4.5){
        piece('路面',mid,height+.009,.237,l-.08,.012,.092,main?0xe1d7b5:0xd0c4a7);
        const median=[-1.15,-2.23,-3.21,-4.05].some(z=>road(f.point(mid,0,z)));
        paving.kerb(f,a,b,height,main,median);
        // Walk parallel to the kerb. Split around crossings, skip medians
        // and retain space for a pedestrian on either side of the centre.
        if(!median&&l>18){
          const z=main?-1.24:-.72;
          let start=null;
          for(let u=a+1.8;u<b;u+=1.65){
            const valid=u<b-1.8&&[-.41,0,.41].every(d=>!road(f.point(u,0,z+d)));
            if(valid&&start===null)start=u;
            if(!valid&&start!==null){
              if(u-start>=17){
                const p=f.point(start,0,z),q=f.point(u-1.65,0,z);
                paths.push([[p.x,p.z],[q.x,q.z]]);
              }
              start=null;
            }
          }
        }
        if(main&&l>12&&!median){
          for(let u=a+2.1;u<b-.77;u+=2.75)piece('路面',u,height+.009,1.92,1.34,.012,.092,0xeee8d9);
          for(let u=a+8;u<b-3;u+=34){
            if(!road(f.point(u,0,1.98))||road(f.point(u,0,-2.84)))continue;
            piece('路面',u,height+.009,1.066,3.37,.012,1.43,0x387675);
            put('骑行',f.point(u,height+.024,1.07),angle+Math.PI/2,1.02,1,2.5,0xfff7e8);
          }
        }
      }
      for(let u=a+4;u<b-1;u+=23){
        piece('雨箅',u,height+.018,.252,.73,.012,.43,0x262e32);
        for(let j=-6;j<=6;j++)piece('雨箅',u+j*.054,height+.026,.252,.023,.01,.38,0x687077);
      }
      // Two ribbons of perennials beyond the footpath, with openings every
      // few metres. The baked lawn mask excludes pavement and crossings.
      if(!main||l<7)return;
      for(let u=a+4;u<b-2;u+=10+random()*5){
        const p=f.point(u,0,-2.84);
        if(!lawn(p)||inApproach(p.x,p.z)||Math.abs(p.x)<100&&p.z<390&&p.z>-355)continue;
        const tone=[0xffcda4,0xb2c6ff,0xff94a8,0xfdf6cb][Math.floor(random()*4)];
        for(let i=-6;i<=6;i++){
          const q=f.point(u+i*.53,0,-2.89-random()*.34),h=lawn(q);
          if(!h||h>19)continue;
          // The paved approach to 纪忠楼 was added over the old lawn mask.
          // Move the few plants across its mouth to the flanking beds.
          if(Math.abs(q.z-143.4)<1.15&&Math.abs(q.x+323.8)<4.12)
            q.x+=q.x< -323.8?-4.4:4.4;
          q.y=(h-1)*.01-.04;
          bloom(q,.94,.38+random()*.39,i%3===0?tone:null);
          if(i%3===0)planting.shade(q.x,q.z,1.45);
        }
      }
    }
    for(let i=0;i<n;i++){
      const u=(i+.5)*stride-len*.5;
      const exposed=!road(f.point(u,0,-.13))&&road(f.point(u,0,.34));
      if(exposed)span++;
      if((!exposed||i===n-1)&&span){
        const b=(exposed?i+1:i)*stride-len*.5;
        strip(b-stride*span,b);span=0;
      }
    }
  }
  // Crossing axes pass through the forecourts. Clip each stripe separately
  // so it never overpaints the medians between split carriageways.
  for(const [x,z,yaw] of crossings){
    const f=frame(x,z,yaw);
    let count=0;
    for(let i=-11;i<=11;i++){
      const v=i*.82;
      if(![-1.76,0,1.76].every(u=>road(f.point(u,0,v-.33))&&road(f.point(u,0,v+.33))))continue;
      put('路面',f.point(0,.207,v),yaw,3.48,.009,.424,0xe6e1d1);count++;
    }
    if(count)stats.crossings++;
  }
  stats.roadMetres=Math.round(stats.roadMetres);
  return {road,paths,paving};
}
