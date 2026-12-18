import {stoneCourtMesh,courtCenter} from '../../src/stone-court-plan.js';
import {ShapeUtils} from 'three/src/extras/ShapeUtils.js';
import {Vector2} from 'three/src/math/Vector2.js';
import {wings,arcadePosts,arcadeU,arcadeV,treeWells,oval,officeTrees} from '../../src/office-plan.js';
import {sprays} from '../../src/fountain-plan.js';
import {inlay,signV,frameV,campusPoint,reshapeCourt,terraces,promenade,aisleTrees} from '../../src/library-plan.js';
import {replacementMask,keepOtherTrees,clearedTrunk} from '../../src/shore-planting.js';
import {gardenPath,promenadeRows,adjustPond,pondTrees} from '../../src/east-bank.js';
import {pavilionPaths,restorePavilion} from '../../src/pavilion-lawn.js';

// A handful of terrain groups have geometry changes. Decode only those and
// keep the original download, shader and 16-bit triangle index path.
export function adjustAxis(name,raw,ids,index,materials,origin,scale){
 const west=name.startsWith('林带 ')&&origin[0]<-58&&origin[2]<127&&
    origin[0]+scale[0]*65535>-370&&origin[2]+scale[2]*65535>-323;
 if(!west&&name!=='图书馆 · 南广场与横向绿篱'&&name!=='步道与自行车道'&&
    name!=='至善亭 · 林荫中轴'&&name!=='至善亭 · 花岗岩台基与踏步'&&
    name!=='楼前铺地'&&!name.endsWith(' | 水面')&&name!=='校园绿地 | 岸线'&&
    name!=='林带 05 · 05'&&name!=='林带 06 · 05'&&name!=='林带 04 · 02')return;
 const xyz=new Float32Array(raw.length);
 for(let i=0;i<xyz.length;i++)xyz[i]=origin[i%3]+scale[i%3]*raw[i];
 index=reshapeCourt(name,xyz,index);
 index=adjustPond(name,xyz,index);
 if(name==='林带 04 · 02')officeTrees(xyz,ids,materials);
 else if(name.startsWith('林带 '))pondTrees(xyz,ids,materials);
 if(west){
   // The quick renderer has no separate near tree meshes. Keep ginkgo
   // trunks, but release those now occupying an inlet or an open glade.
   const mask=replacementMask(xyz,ids,materials);
   if(mask)index=keepOtherTrees(index,mask.map(m=>m===clearedTrunk?1:0));
 }
 if(name==='步道与自行车道')index=pavilionPaths(xyz,index);
 index=restorePavilion(name,xyz,ids,materials,index);
 return {xyz,index};
}

// Compact WebGL 1 rendition. All static paving, landscape and the water arcs
// fit in a handful of 16-bit batches, with no new requests or texture loads.
export function axisScene(engine,faces){
 const court=stoneCourtMesh(),tints=new Uint8Array(court.kind.length*4);
 const stoneTones=[[204,199,186],[183,181,168],[139,137,127],[203,195,182],[185,161,143],[132,130,119],[185,177,169],[102,132,65]];
 for(let i=0;i<court.kind.length;i++)tints.set(stoneTones[court.kind[i]],i*4);
 engine.add(court.p,tints,court.indices,[0,0,0],[1,1,1],[courtCenter[0],1,courtCenter[1]],46,0);
 const stone=[202,201,194,0],gold=[189,146,93,0],green=[84,127,55,3],red=[195,16,43,0];
 const p=[],t=[],indices=[];
 function vertex(x,y,z,tone){
   p.push(...campusPoint(x,y,z));t.push(...tone);return p.length/3-1;
 }
 function quad(a,b,c,d){indices.push(a,b,c,a,c,d)}
 function rect(u,h,v,w,d,tone){
   quad(vertex(u-w/2,h,v-d/2,tone),vertex(u-w/2,h,v+d/2,tone),vertex(u+w/2,h,v+d/2,tone),vertex(u+w/2,h,v-d/2,tone));
 }
 function block(x,y,v,w,h,d,tone){
   const a=p.length/3;
   rect(x,y,v,w,d,tone);rect(x,y+h,v,w,d,tone);
   for(let i=0;i<4;i++){
     const j=a+(i+1)%4;
     quad(a+i,j,j+4,a+i+4);
   }
 }
 function circle(u,h,v,rad,tone){
   const top=vertex(u,h,v,tone);
   for(let j=0;j<=96;j++){
     const a=j*Math.PI/48;
     const x=vertex(u+rad*Math.cos(a),h,v+rad*Math.sin(a),tone);
     if(j)indices.push(top,x-1,x);
   }
 }
 function draw(v,r,detail,u=0){
   engine.add(new Float32Array(p),new Uint8Array(t),new Uint16Array(indices),[0,0,0],[1,1,1],campusPoint(u,2,v),r,detail);
   p.length=0;t.length=0;indices.length=0;
 }
 for(const side of [-1,1]){
   for(const [u,w] of terraces(side)){
     block(u*side,1.36,99.34,w,.97,3.12,green);
     block(u*side,.83,110.68,w,.95,3.18,green);
     for(let i=0;i<6;i++)rect(u*side,1.41,67.6+5.64*i,w,3.53,[156,148,138,0]);
     rect(u*side,.875,115.72,w+.54,1.95,[88,142,142,0]);
   }
   for(const [u,w] of terraces(side,true)){
     for(const z of [126.68,139.77])block(u*side,.39,z,w,.79,2.45,green);
     rect(u*side,.431,133.32,w-1.6,9.71,[137,130,124,0]);
   }
 }
 const v=inlay.v;
 circle(0,inlay.y,v,inlay.r,[168,165,161,0]);
 circle(0,.493,v,inlay.r-.32,stone);
 rect(0,.508,v,21.76,21.76,[145,140,136,0]);
 rect(0,.519,v,21.49,21.49,stone);
 circle(0,.65,v,9.56,[51,73,79,0]);circle(0,.679,v,9.34,gold);
 circle(0,.687,v,9.27,[73,87,92,0]);circle(0,.708,v,8.91,[107,161,180,1]);
 for(const r of sprays()){
   const n=r.kind===2?27:19;
   const k=Math.hypot(r.dx,r.dz),width=r.kind===2?.045:.032;
   const dx=width*r.dz/k,dz=-width*r.dx/k;
   const tone=[(r.phase*29)&255,r.kind*120,232,6];
   let a;
   for(let j=0;j<=n;j++){
     const f=j/n,h=.727+4*r.h*f*(1-f),x=r.x+f*r.dx,z=v+r.z+f*r.dz;
     const b=vertex(x+dx,h,z+dz,tone);
     vertex(x-dx,h,z-dz,tone);vertex(x+dz,h,z-dx,tone);vertex(x-dz,h,z+dx,tone);
     if(j){quad(a,a+1,b+1,b);quad(a+2,a+3,b+3,b+2)}
     a=b;
   }
 }
 draw(117,92,461);
 rect(promenade.u,promenade.h,promenade.v,promenade.w,promenade.d,[186,180,169,0]);
 for(let i=0;i<9;i++)rect(-135.13-i*10.27,.183,130.98,9.34,10.61,[117,106,98,0]);
 for(const [u,w] of [[-104.11,21.93],[-122.22,10.24]])rect(u,.183,131.46,w-.57,10.64,[128,119,114,0]);
 for(const [x,z,h,w] of aisleTrees){
   block(x,.14,z,.25,h*.52,.25,[89,67,52,0]);
   const points=[],leaf=[64,103+Math.round(14*Math.cos(6.7*x)),51,3];
   const low=vertex(x,h*.37,z,leaf),high=vertex(x,h,z,leaf);
   for(let i=0;i<8;i++){
     const a=i*Math.PI/4+.53*x;
     points.push(vertex(x+Math.sin(a)*w*.46,h*(.57+.027*(i%3)),z+Math.cos(a)*w*.46,leaf));
   }
   for(let i=0;i<8;i++){
     const a=points[i],b=points[(i+1)%8];
     indices.push(low,b,a,high,a,b);
   }
 }
 draw(132,76,453,-157.64);
 block(0,.13,signV,7.3,.67,.77,red);
 for(const [tone,contour] of faces){
   const points=contour.map(([x,y])=>new Vector2(x,y));
   const triangles=ShapeUtils.triangulateShape(points,[]);
   const n=points.length,base=p.length/3;
   for(const end of [-.16,.16]){
     const start=p.length/3;
     for(const q of points)vertex(q.x,q.y,signV+end,tone);
     for(const [a,b,c] of triangles)indices.push(start+a,start+b,start+c);
   }
   for(let j=0;j<n;j++)quad(base+j,base+(j+1)%n,base+n+(j+1)%n,base+n+j);
 }
 for(const side of [-1,1])block(side*2.93,.1,frameV,.368,2.86,.34,red);
 block(0,.1,frameV,5.89,.53,.36,red);block(0,2.52,frameV,6.22,.48,.36,red);
 draw(301,86,394);
 for(const v of [-166.16,-205.54,-245.86,-329.57])rect(-1.6,.252,v,65.62,3.53,stone);
 rect(-.57,.254,-287.72,10.26,13.12,stone);rect(-.57,.25,-326.08,10.23,4.64,stone);
 rect(-1.6,.171,-193.01,3.21,106.69,stone);
 for(const side of [-1,1]){
   const path=(u,z)=>vertex(-1.6+side*(8.35+.058*(z+246))+u,.162,z,stone);
   quad(path(-1.55,-246),path(1.55,-246),path(1.55,-166),path(-1.55,-166));
   for(const z of [-186.23,-225.83])block(-1.6+side*(z> -205?22.6:21.75),.125,z,4.07,.81,28.26,[110,49,59,0]);
   for(let i=0;i<4;i++)rect(-1.6+side*9.84,.189,-144.4-i*6.23,5.66,5.29,[108,111,109,0]);
 }
 draw(-234,116,433);
 rect(183.3,.189,132,124,21.72,stone);
 for(const x of promenadeRows){
   rect(x,.205,131.53,6.25,9.47,[141,131,113,0]);
   for(const v of [124.88,138.46]){
     block(x,.176,v,.225,3.34,.225,[104,88,61,0]);
     const ring=[];
     for(let j=0;j<7;j++){
       const a=j*2*Math.PI/7;
       ring.push(vertex(x+Math.cos(a)*2.92,4.14+.59*Math.cos(a*4+x),v+2.87*Math.sin(a),green));
     }
     const top=vertex(x,6.5+Math.cos(x),v,[128,156,69,3]),base=vertex(x,2.75,v,[68,114,58,3]);
     for(let i=0;i<7;i++)indices.push(top,ring[i],ring[(i+1)%7],base,ring[(i+1)%7],ring[i]);
   }
 }
 rect(195.3,.329,70.91,4.29,37.35,stone);
 rect(203.21,.338,53.28,26.29,5.06,stone);
 for(const u of [193.61,196.99])for(let i=0;i<9;i++)block(u,.285,51.22+i*4.454,.278,3.27,.271,stone);
 for(const u of [202.02,205.31])for(const v of [51.17,55.37,60.46,65.72])block(u,0,v,.279,3.59,.27,stone);
 for(const [x,z,w,d] of [[198.21,53.28,16.2,4.98],[203.66,61.07,4.1,10.62],[195.3,60.91,4.04,10.28]]){
   block(x,3.45,z,w,.427,d,stone);rect(x,3.89,z,w-.32,d-.32,[88,90,83,0]);
 }
 for(let j=0;j<30;j++)block(195.3,3.54,66.13+.77*j,4.28,.16,.218,[117,82,61,0]);
 let prev;
 for(let i=0;i<gardenPath.length;i++){
   const [x,z]=gardenPath[i],[a,b]=gardenPath[Math.max(0,i-1)],[c,d]=gardenPath[Math.min(gardenPath.length-1,i+1)];
   const scale=1.535/Math.hypot(c-a,d-b);
   const edge=k=>vertex(x+scale*k*(b-d),i===gardenPath.length-1?.367:.16,z+scale*k*(c-a),[176,103,86,0]);
   const next=[edge(-1),edge(1)];
   if(prev)quad(...prev,next[1],next[0]);
   prev=next;
 }
 draw(85,109,509,189);
 // Open colonnade and courtyard in the flight fallback. Reuse the same
 // building outline and low roof heights as the walkable version.
 const blue=[80,147,176,0],wall=[221,219,211,0],slate=[73,95,111,4];
 const o=vertex(oval.u,oval.y,oval.v,stone);
 for(let i=0;i<=64;i++){
   const a=i*Math.PI/32;
   const j=vertex(oval.u+oval.rx*Math.cos(a),oval.y,oval.v+oval.rz*Math.sin(a),stone);
   if(i)indices.push(o,j,j-1);
 }
 for(const [l,r,a,b,h] of wings){
   const u=(l+r)*.5,v=(a+b)*.5;
   block(u,0,v,r-l,h,b-a,wall);
   block(u,h,v,r-l+1.25,1.65,b-a+1.25,blue);
   rect(u,h+1.7,v,r-l-11,b-a-13,[163,165,165,0]);
   for(const sign of [-1,1])for(let k=0;k<(h>15?4:2);k++){
     for(let j=l+1.99;j<r-1.41;j+=3.68)
       block(j,1.53+4.14*k,v+sign*(b-a)*.5,1.86,2.03,.23,slate);
   }
 }
 for(const [u,v] of arcadePosts)block(u,0,v,.78,5.67,.78,wall);
 for(const k of [-1,1]){
   block(arcadeU+k*5.87,5.29,arcadeV,5.69,.99,17.85,blue);
   block(arcadeU,5.29,arcadeV+k*6.01,6.1,.99,5.78,blue);
   block(arcadeU+k*3.1,5.29,656.97,2.18,.63,19.46,blue);
 }
 for(const [u,v] of treeWells){
   block(u,.21,v,.23,3,.23,stone);
   block(u,2.17,v,2.93,2.35,2.95,green);
 }
 rect(-219.8,.185,668.58,29.6,106.77,[148,146,139,0]);
 draw(664,122,516,-146);
}
