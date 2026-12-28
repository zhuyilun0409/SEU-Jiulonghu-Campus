// Optional asset regeneration only. Supply the path to meshoptimizer 0.24.0
// meshopt_simplifier.module.js as argv[2]. No runtime WASM or new dependency.
import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {gunzipSync} from 'node:zlib';
const {MeshoptSimplifier:opt}=await import(process.argv[2]?pathToFileURL(resolve(process.argv[2])).href:'meshoptimizer');
await opt.ready;
const result={};
for(const role of ['male','female','heroine']){
 const data=gunzipSync(readFileSync('assets/portrait-'+role+'.glb.gz'));
 const end=20+data.readUInt32LE(12),doc=JSON.parse(data.subarray(20,end));
 const access=k=>{
   const a=doc.accessors[k],v=doc.bufferViews[a.bufferView];
   const off=data.byteOffset+end+8+(a.byteOffset||0)+(v.byteOffset||0);
   const ArrayType={5126:Float32Array,5125:Uint32Array,5123:Uint16Array}[a.componentType];
   const size={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type];
   const stride=v.byteStride/ArrayType.BYTES_PER_ELEMENT||size;
   const packed=new ArrayType(data.buffer,off,(a.count-1)*stride+size);
   if(stride===size)return packed;
   const copy=new ArrayType(a.count*size);
   for(let i=0;i<a.count;i++)copy.set(packed.subarray(i*stride,i*stride+size),i*size);
   return copy;
 };
 const summary={};result[role]=summary;
 for(const mesh of doc.meshes){
   const p=mesh.primitives[0],name=doc.materials[p.material].name;if(name==='eyes')continue;
   const indices=Uint32Array.from(access(p.indices)),pos=access(p.attributes.POSITION),skin=name==='face';
   const goal=skin?3250:1840;
   // Preserve brow and lid motion. Keep original positions, UVs, colours,
   // normals and expression deltas, only selecting a subset of the indices.
   const attrs=Float32Array.from(access(p.attributes.NORMAL)).map(val=>val*.018);
   const [ids,error]=opt.simplifyWithAttributes(indices,pos,3,attrs,3,[1,1,1],null,goal*3,.011,['ErrorAbsolute']);
   if(ids.some(i=>i>=pos.length/3)||error>.0111)throw Error('invalid simplified mesh');
   const raw=Uint16Array.from(ids);
   summary[name]={vertices:pos.length/3,triangles:indices.length/3,indices:Buffer.from(raw.buffer).toString('base64')};
   console.log(role,name,'tris',indices.length/3,ids.length/3,'error',error);
 }
}
for(const role of ['female','heroine'])for(const k of Object.keys(result[role])){
 for(const n of Object.keys(result)){
   if(n===role)break;
   if(result[n][k].indices===result[role][k].indices)result[role][k]=n;
 }
}
writeFileSync('assets/portrait-distance.json',JSON.stringify(result)+'\n');
