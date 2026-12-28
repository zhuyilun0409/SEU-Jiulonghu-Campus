import * as T from 'three';
import indices from '../assets/portrait-distance.json';

// The close-up always uses the complete artist mesh. Mid- and far-distance
// draws reference the original vertex arrays and every expression, with an
// additional range of precomputed indices. Never rewrite the source GLB's
// shared geometry, which is also used by family, teacher and profile scenes.
const tables=new Map(),fitted=new WeakMap(),origin=new T.Vector3();
function reduced(role,name,source){
 const ref=indices[role][name],record=typeof ref==='string'?indices[ref][name]:ref;
 if(!record||source.attributes.position.count!==record.vertices||source.index.count!==record.triangles*3)return null;
 if(!tables.has(record)){
   const raw=atob(record.indices),arr=new Uint16Array(raw.length/2);
   for(let i=0;i<arr.length;i++)arr[i]=raw.charCodeAt(2*i)|(raw.charCodeAt(2*i+1)<<8);
   tables.set(record,arr);
 }
 return tables.get(record);
}
function detail(source,ids){
 let info=fitted.get(source);
 if(!info){
   const geo=new T.BufferGeometry(),full=source.index.count;
   for(const [name,attr] of Object.entries(source.attributes))geo.setAttribute(name,attr);
   geo.morphAttributes=source.morphAttributes;geo.morphTargetsRelative=source.morphTargetsRelative;
   const all=new Uint16Array(full+ids.length);all.set(source.index.array);all.set(ids,full);
   geo.setIndex(new T.BufferAttribute(all,1));geo.setDrawRange(0,full);
   geo.boundingBox=source.boundingBox;geo.boundingSphere=source.boundingSphere;
   fitted.set(source,info={geo,full,far:ids.length});
 }
 return info;
}
function install(mesh,ids){
 const {geo,full,far}=detail(mesh.geometry,ids);
 mesh.geometry=geo;
 let low=false;
 const before=(_renderer,_scene,camera)=>{
   origin.setFromMatrixPosition(mesh.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
   const distance=camera.isPerspectiveCamera?Math.max(.01,-origin.z):1;
   const height=.134*Math.abs(camera.projectionMatrix.elements[5])/distance;
   low=height<(low?.096:.084);
   geo.setDrawRange(low?full:0,low?far:full);
 };
 mesh.onBeforeRender=mesh.onBeforeShadow=before;
}
export function fitPortrait(scene,role){
 const parts={};
 scene.traverse(o=>{
   if(!o.isMesh)return;
   if(o.name==='Contour')parts.edge=o;
   else if(['ink','face'].includes(o.material.name))parts[o.material.name]=o;
 });
 if(!parts.face||!parts.ink||!parts.face.geometry.index)return;
 const skin=reduced(role,'face',parts.face.geometry),ink=reduced(role,'ink',parts.ink.geometry);
 if(!skin||!ink)return;
 install(parts.face,skin);install(parts.ink,ink);
 if(parts.edge){
   const p=parts.edge.geometry.attributes.position,short=[];
   const visible=i=>p.getY(i)<.049&&(p.getY(i)<-.022||Math.abs(p.getX(i))>.047||p.getZ(i)>-.056);
   for(let i=0;i<skin.length;i+=3)if(visible(skin[i])||visible(skin[i+1])||visible(skin[i+2]))short.push(skin[i],skin[i+1],skin[i+2]);
   install(parts.edge,short);
 }
}
