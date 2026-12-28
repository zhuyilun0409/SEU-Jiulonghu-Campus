import {BufferGeometry,BufferAttribute,Matrix4} from 'three';
import {mappedRanges} from './static-ranges.js';
import {cos,sin} from './library-plan.js';

// The packed campus contains a number of closed rectangular prisms.
// Only exact topology and opaque vertices qualify as a screen. A hole,
// staircase, leafy roof or a modified wing must never become a screen.
const prism=[3,2,1,3,1,0,4,5,6,4,6,7,0,1,5,0,5,4,1,2,6,1,6,5,2,3,7,2,7,6,3,0,4,3,4,7];
const identity=new Matrix4();
function panel(indices,start,vertices,kinds,bounds){
 const u=indices[start]-3;
 if(u<0||bounds[1]-bounds[0]<5||bounds[3]-bounds[2]<6||bounds[5]-bounds[4]<5||
   (bounds[1]-bounds[0])*(bounds[3]-bounds[2])*(bounds[5]-bounds[4])<2150)return false;
 for(let i=0;i<36;i++)if(indices[start+i]!==prism[i]+u)return false;
 // Check every corner in library coordinates; an AABB alone is not proof.
 for(let i=0;i<8;i++){
   if(kinds[u+i]===6)return false;
   const j=3*(u+i),x=vertices[j],z=vertices[j+2];
   if(Math.abs(cos*x-sin*z-bounds[+(i%4===1||i%4===2)])>.024||
      Math.abs(vertices[j+1]-bounds[2+(i>>2)])>.024||
      Math.abs(sin*x+cos*z-bounds[4+ +(i%4<2)])>.024)return false;
 }
 return true;
}
function collect(mesh,panels){
 const geo=mesh.geometry,source=geo.index,indices=source.array;
 const attr=geo.attributes.position,vertices=attr.array,kinds=geo.attributes.surface.array;
 const n=Math.ceil(source.count/36),cells=new Float32Array(n*6);
 const bounds=[Infinity,-Infinity,Infinity,-Infinity,Infinity,-Infinity],big=new Float64Array(6);
 for(let i=0;i<n;i++){
   const start=i*36,end=Math.min(start+36,source.count);
   let l=Infinity,r=-Infinity,a=Infinity,b=-Infinity,z0=Infinity,z1=-Infinity,wind=false;
   for(let j=start;j<end;j++){
     const k=indices[j],at=k*3;
     if(kinds[k]===6)wind=true;
     const x=vertices[at],y=vertices[at+1],z=vertices[at+2];
     const u=cos*x-sin*z,v=sin*x+cos*z;
     if(u<l)l=u;if(u>r)r=u;if(y<a)a=y;if(y>b)b=y;if(v<z0)z0=v;if(v>z1)z1=v;
   }
   const pad=wind?1.1:.005;
   big[0]=l;big[1]=r;big[2]=a;big[3]=b;big[4]=z0;big[5]=z1;
   if(!wind&&end===start+36&&panel(indices,start,vertices,kinds,big))panels.push({box:big.slice()});
   for(let j=0;j<6;j+=2){
     const min=big[j]-pad,max=big[j+1]+pad;
     cells[6*i+j]=min;cells[6*i+j+1]=max;
     bounds[j]=Math.min(bounds[j],min);bounds[j+1]=Math.max(bounds[j+1],max);
   }
 }
 return {mesh,geo,source,attr,indexVersion:source.version,posVersion:attr.version,n,cells,bounds,hidden:new Uint8Array(n),
   copy:null,removed:0,dirty:false,mask:-1,u:Infinity,y:0,v:0};
}

// A group needs to be entirely inside the shadow of one rectangle for
// every eye position in a small cell. Work with distance past the face,
// so the four boundaries are straight lines and need no per-box divides.
const margin=[10,0,2.3,0,10];
function slopes(lo,hi,eye,range,d,err,pad){
 const a=lo+pad-eye+range,b=hi-pad-eye-range;
 return [a/(d+(a<0?err:-err)),b/(d+(b>0?err:-err))];
}
function screen(planes,eye,box,k){
 const side=eye[k]>box[k+1]?1:eye[k]<box[k]?-1:0;
 if(!side)return;
 const face=box[k+ +(side>0)],d=(eye[k]-face)*side;
 if(d<margin[k]+1.8)return;
 const x=k===0?4:0,y=k===2?4:2;
 const pad=.135+d*.000052;
 const [l,r]=slopes(box[x],box[x+1],eye[x],margin[x],d,margin[k],pad);
 const [b,t]=slopes(box[y],box[y+1],eye[y],margin[y],d,margin[k],pad);
 planes.push({k,x,y,side,face,near:Math.max(.43,d*d*.000003),
   left:box[x]+pad,right:box[x+1]-pad,bottom:box[y]+pad,top:box[y+1]-pad,l,r,b,t});
}
function overlap(p,box){
 const {k,x,y,side,face,left,right,top,bottom,l,r,b,t}=p;
 const d0=Math.max(p.near,side*(face-box[k+ +(side>0)])),d1=side*(face-box[k+ +(side<0)]);
 return d1>=d0&&box[x+1]>=left+l*(l<0?d1:d0)&&box[x]<=right+r*(r<0?d0:d1)&&
   box[y+1]>=bottom+b*(b<0?d1:d0)&&box[y]<=top+t*(t<0?d0:d1);
}
function hide(p,cells,hidden){
 const {k,x,y,side,face,near,left,right,bottom,top,l,r,b,t}=p;
 const a=k+ +(side>0),z=k+ +(side<0);
 for(let i=0,j=0;i<hidden.length;i++,j+=6){
   if(hidden[i])continue;
   const d0=side*(face-cells[j+a]);
   if(d0<near)continue;
   const d1=side*(face-cells[j+z]);
   if(cells[j+x]<left+l*(l<0?d0:d1)||cells[j+x+1]>right+r*(r<0?d1:d0))continue;
   if(cells[j+y]<bottom+b*(b<0?d0:d1)||cells[j+y+1]>top+t*(t<0?d1:d0))continue;
   hidden[i]=1;
 }
}


// Refer to the same vertex buffers. Only the alternate element list is
// uploaded, and only if a new cell actually hides different primitives.
function compact(row,planes){
 const {source,hidden,cells,geo,bounds}=row;
 const prev=row.previous??=new Uint8Array(hidden.length);
 hidden.fill(0);
 let hit=false;
 for(const p of planes)if(overlap(p,bounds)){
   hide(p,cells,hidden);hit=true;
 }
 if(!hit){row.removed=0;return}
 let n=0,changed=false;
 for(let i=0;i<hidden.length;i++){
   if(prev[i]!==hidden[i])changed=true;
   n+=hidden[i];
 }
 if(n<Math.max(48,hidden.length*.049)){row.removed=0;return}
 row.removed=n*12;
 if(!changed&&row.copy)return;
 prev.set(hidden);
 const data=source.array;
 if(!row.copy){
   const view=row.copy=new BufferGeometry();
   for(const key in geo.attributes)view.setAttribute(key,geo.attributes[key]);
   view.name=geo.name;view.boundingBox=geo.boundingBox;view.boundingSphere=geo.boundingSphere;
   view.setIndex(new BufferAttribute(new data.constructor(data.length),1));
   const prefix=row.prefix=new Uint32Array(hidden.length+1);
   mappedRanges(geo,view,k=>{
     const cell=Math.floor(k/36);
     return prefix[cell]+(prev[cell]?0:k-36*cell);
   });
   geo.addEventListener('dispose',()=>view.dispose());
 }
 const view=row.copy,index=view.index,arr=index.array;
 let dst=0;
 for(let i=0;i<hidden.length;){
   row.prefix[i]=dst;
   if(hidden[i]){i++;continue}
   const first=i;
   while(i<hidden.length&&!hidden[i]){
     row.prefix[i]=dst+36*(i-first);i++;
   }
   const start=36*first,end=Math.min(i*36,data.length);
   arr.set(data.subarray(start,end),dst);dst+=end-start;
 }
 row.prefix[hidden.length]=dst;
 view.setDrawRange(0,dst);index.clearUpdateRanges();
 if(dst)index.addUpdateRange(0,dst);
 index.needsUpdate=true;
 row.removed=(data.length-dst)/3;
}

export function blockView(scene,chunks){
 const panels=[],rows=[],active=[],planes=[];
 const stats=scene.userData.blockView={enabled:true,meshes:0,triangles:0,updates:0,panels:0,bytes:0};
 for(const {mesh,category} of chunks){
   const geo=mesh.geometry;
   if(rows.length>=30||![3,4,12].includes(category)||mesh.parent!==scene||!mesh.matrix.equals(identity)||!geo.attributes.surface||
     !geo.index||geo.index.count<30400||geo.drawRange.start||geo.drawRange.count<geo.index.count||
     mesh.material.transparent||mesh.material.wireframe)continue;
   const first=panels.length,row=collect(mesh,panels);
   for(let j=first;j<panels.length;j++)panels[j].slot=rows.length;
   rows.push(row);
   stats.bytes+=row.cells.byteLength+row.hidden.byteLength*2;
 }
 stats.panels=panels.length;
 const eye=new Float64Array(6);
 let mask=0;
 // Capture distance visibility before view-frustum masking. Turning the
 // camera should not invalidate the walls behind us: the same rays that
 // reach an occluded point necessarily intersect the covering rectangle.
 function select(){
   mask=0;
   if(!stats.enabled||!scene.userData.districtView?.enabled)return;
   for(let i=0;i<rows.length;i++){
     const {mesh,geo,source,indexVersion,attr,posVersion}=rows[i];
     if(mesh.visible&&mesh.geometry===geo&&mesh.matrixWorld.equals(identity)&&
       geo.index===source&&source.version===indexVersion&&attr.version===posVersion&&!mesh.material.transparent)mask|=1<<i;
   }
 }
 function apply(camera){
   stats.meshes=stats.triangles=stats.updates=0;
   if(!mask||!camera.isPerspectiveCamera||camera.near>.45||
       camera.projectionMatrix.elements[2]||camera.projectionMatrix.elements[6])return;
   const e=camera.matrixWorld.elements;
   eye[0]=cos*e[12]-sin*e[14];eye[2]=e[13];eye[4]=sin*e[12]+cos*e[14];
   let ready=false;
   for(let i=0;i<rows.length;i++){
     const row=rows[i],{mesh}=row;
     if(!(mask&1<<i)||!mesh.visible||mesh.castShadow)continue;
     if((row.mask&~mask)!==0||Math.abs(eye[0]-row.u)>margin[0]||Math.abs(eye[2]-row.y)>margin[2]||Math.abs(eye[4]-row.v)>margin[4]){
       if(!ready){
         planes.length=0;
         for(const {slot,box} of panels){
           if(!(mask&1<<slot))continue;
           screen(planes,eye,box,0);screen(planes,eye,box,2);screen(planes,eye,box,4);
         }
         ready=true;
       }
       row.u=eye[0];row.y=eye[2];row.v=eye[4];row.mask=mask;
       compact(row,planes);stats.updates++;
     }
     if(!row.removed)continue;
     active.push(row);mesh.geometry=row.copy;
     stats.triangles+=row.removed;stats.meshes++;
   }
 }
 function restore(){for(const row of active)row.mesh.geometry=row.geo}
 return {
   select,apply,restore,
   resume(){for(const row of active)row.mesh.geometry=row.copy},
   end(){restore();active.length=0}
 };
}
