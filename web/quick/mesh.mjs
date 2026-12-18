import {ShapeUtils} from 'three/src/extras/ShapeUtils.js';
import {Vector2} from 'three/src/math/Vector2.js';
import {gunzipSync} from 'three/addons/libs/fflate.module.js';
import {meshOrder} from '../client/mesh-order.mjs';
import {groups,materials} from '../../assets/campus.json';
import {office} from '../../src/office-plan.js';
import {galleryFootprint} from '../../src/east-bank.js';
import {axisScene,adjustAxis} from './court.mjs';
import {cutCove} from '../../src/cove-line.js';
import {marks} from '../../src/calligraphy.js';

const {bridgeWalk,inlayWidth,faces}=__QUICK__;
const palette=materials.map(([name,r,g,b])=>{
 const kind=/水面/.test(name)?1:/Grass|草坪|草甸|中轴新草/.test(name)?2:
    /青叶|嫩叶|黄杨|深叶|^(Fir|Sage|Leaf|Mint|Lime|Moss|Amber|Grove|Hedge)$/.test(name)?3:
    /Glass|玻璃|幕墙|门窗|透光|暖窗|背光窗|高窗/.test(name)?4:0;
 if(kind===3){
   const variants={Fir:[44,86,61],Sage:[76,109,59],Leaf:[68,108,48],Lime:[131,157,69],Moss:[97,134,58],Mint:[58,106,73],Amber:[196,156,52]};
   return [...(variants[name]||[95,136,64]),3];
 }
 return [...[r,g,b].map(x=>Math.round(Math.pow(x,1/2.2)*253)),kind];
});
function clean(index,ids,raw,origin,scale,bridge){
 let n=0;
 const inside=i=>{
   const x=origin[0]+scale[0]*raw[3*i],z=origin[2]+scale[2]*raw[3*i+2];
   return x> -242&&x< -174&&z> -57&&z<47;
 };
 for(let i=0;i<index.length;i+=3){
   if(bridge?inside(index[i])&&inside(index[i+1])&&inside(index[i+2]):materials[ids[index[i]]][0]==='精修 · 铜字')continue;
   index[n++]=index[i];index[n++]=index[i+1];index[n++]=index[i+2];
 }
 return index.subarray(0,n);
}
export async function buildMap(engine,terrain,exposure,progress){
 const bytes=meshOrder(gunzipSync(terrain),groups,true).buffer;
 const light=gunzipSync(exposure);
 let vertex=0,last=performance.now(),k=0;
 for(const [name,category,count,n,offset,origin,scale] of groups){
   const sky=vertex;vertex+=count;k++;
   if(name.endsWith(' | 金属字')||name===galleryFootprint||name===office)continue;
   const raw=new Uint16Array(bytes,offset,count*3),ids=new Uint8Array(bytes,(offset+6*count+3)&~3,count);
   const Index=count<65536?Uint16Array:Uint32Array;
   let index=new Index(bytes,(ids.byteOffset+count+3)&~3,n);
   const bridge=name==='桥面'||name.includes('跨水桥梁');
   if(bridge||name.includes('正门金匾'))index=clean(index,ids,raw,origin,scale,bridge);
   const altered=adjustAxis(name,raw,ids,index,materials,origin,scale);
   let tint=new Uint8Array(count*4);
   const lake=name.includes(' | 水面');
   for(let i=0;i<count;i++){
     const p=palette[ids[i]],access=light[sky+i]/255,q=.58+.42*Math.sqrt(access);
     tint[4*i]=p[0]*q;tint[4*i+1]=p[1]*q;tint[4*i+2]=p[2]*q;
     tint[4*i+3]=lake?1:category===1&&p[3]===3?2:p[3];
   }
   if(name==='校园绿地 | 岸线'||name==='九龙湖 · 月牙湾 | 水面'){
     // Reuse the same edge as the full game without a second download.
     const next=cutCove(lake,altered.index,altered.xyz,ids,
       new Uint8Array(light.subarray(sky,sky+count)),new Uint8Array(count*3),new Uint8Array(count));
     const colors=new Uint8Array(next.ids.length*4);
     colors.set(tint);
     for(let i=count;i<next.ids.length;i++){
       const slope=next.surface[i]===23,h=next.p[i*3+1];
       const rgb=slope?(h<-.33?[80,69,55]:[78,104,49]):palette[next.ids[i]];
       const q=.58+.42*Math.sqrt(next.sky[i]/255);
       colors.set([q*rgb[0],q*rgb[1],q*rgb[2],lake?1:slope?0:rgb[3]],i*4);
     }
     altered.xyz=next.p;altered.index=next.indices;tint=colors;
   }
   const center=origin.map((v,i)=>v+32768*scale[i]);
   engine.add(altered?.xyz||raw,tint,altered?.index||index,altered?[0,0,0]:origin,altered?[1,1,1]:scale,center,32768*Math.hypot(...scale)+(altered?92:0),
      category===9?450:category===12?425:category===16?260:0);
   if(performance.now()-last>18){
     await progress(.52+.45*k/groups.length);last=performance.now();
   }
 }
 if(vertex!==light.length)throw Error('Lighting data mismatch');
 crossing(engine);
 axisScene(engine,faces);
 lettering(engine,'seu',41.5,1.878,735.3,.69,1.543);
 lettering(engine,'en',41.5,.774,735.3,.664,.276);
 lettering(engine,'lib',0,11.969,0,51.889,1.107);
}

// Flatten only the extrusion depth. Retain the exact front contours,
// character spacing and holes of the school and library inscriptions.
function lettering(engine,key,x,y,z,d,height){
 const angles=.063,c=Math.cos(angles),s=Math.sin(angles),m=marks[key],scale=height/m.h;
 const pos=[],colors=[],tri=[];
 for(const glyph of m.marks)for(const shape of glyph){
   const loops=shape.map(loop=>{
     const points=[];
     for(let i=0;i<loop.length;i+=2)points.push(new Vector2((loop[i]-m.w*.5)*scale,(m.h*.5-loop[i+1])*scale));
     return points;
   });
   const a=pos.length/3;
   for(const face of ShapeUtils.triangulateShape(loops[0],loops.slice(1)))tri.push(a+face[0],a+face[1],a+face[2]);
   for(const ring of loops)for(const p of ring){
     pos.push(x+c*p.x+s*d,y+p.y,z-s*p.x+c*d);
     colors.push(255,195,88,5);
   }
 }
 engine.add(new Float32Array(pos),new Uint8Array(colors),new Uint16Array(tri),[0,0,0],[1,1,1],[x+s*d,y,z+c*d],10,135);
}

function crossing(engine){
 const p=[],colors=[],ids=[],stone=[221,212,191,0],red=[170,63,48,0];
 const a=.0495,c=Math.cos(a),s=Math.sin(a);
 const walk=[[bridgeWalk[0][0]-6.8*s,bridgeWalk[0][1]-6.8*c],...bridgeWalk];
 const point=(i,off,h)=>{
   const [x,z]=walk[i],w=i>1&&i<walk.length-1?off:0;
   return [x+c*off+s*w,h,z-s*off+c*w];
 };
 const quad=(a,b,c,d,k)=>{
   const j=p.length/3;p.push(...a,...b,...c,...d);ids.push(j,j+1,j+2,j,j+2,j+3);
   for(let i=0;i<4;i++)colors.push(...k);
 };
 for(let i=1;i<walk.length;i++){
   const r=inlayWidth*.5;
   for(const [x,y,ink] of [[-3.62,-r,stone],[-r,r,red],[r,3.62,stone]]){
     quad(point(i-1,x,.34),point(i-1,y,.34),point(i,y,.34),point(i,x,.34),ink);
   }
   for(const side of [-1,1]){
     const off=side*3.55;
     const [x,y,z]=point(i-1,off,0),[u,v,w]=point(i,off,0);
     for(const [bottom,top] of [[-.54,.54],[1.22,1.36]])quad([x,bottom,z],[x,top,z],[u,top,w],[u,bottom,w],stone);
     quad(point(i-1,off-.11,1.36),point(i-1,off+.11,1.36),point(i,off+.11,1.36),point(i,off-.11,1.36),stone);
     const steps=Math.ceil(Math.hypot(u-x,w-z)/1.47);
     for(let j=0;j<steps;j++){
       const X=x+(u-x)*j/steps,Z=z+(w-z)*j/steps;
       quad([X,.48,Z],[X,1.45,Z],[X+.21,1.45,Z+.21],[X+.21,.48,Z+.21],stone);
     }
   }
 }
 engine.add(new Float32Array(p),new Uint8Array(colors),new Uint16Array(ids),[0,0,0],[1,1,1],[-208,1,-6],72);
}
