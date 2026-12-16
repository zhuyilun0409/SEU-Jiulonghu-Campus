// Ship smaller derived textures to phones. All inputs remain the public
// repository's assets. Pixel data, UVs and alpha channels stay together.
import sharp from 'sharp';
import {gunzipSync,gzipSync} from 'node:zlib';
import {strict as assert} from 'node:assert';

const caps = {
  'district.json':512,'surfaces.json':512,'campus-photos.json':320,
  'cloud-field.json':1536,'clouds.json':2048,'leaf-clusters.json':512,
  'student-jacket.json':768,'duet.json':720,
  'hair-female.json':512,'hair-male.json':512
};
export async function textureSet(name,value){
 const side=caps[name];
 async function resize(item){
   if(typeof item==='string' && item.startsWith('data:image/')){
     const bytes=Buffer.from(item.slice(item.indexOf(',')+1),'base64');
     const data=await sharp(bytes).resize({width:side,height:side,fit:'inside',withoutEnlargement:true})
         .webp({quality:name==='duet.json'?82:86,alphaQuality:92,effort:4}).toBuffer();
     if(data.length>=bytes.length&&(await sharp(bytes).metadata()).width<=side)return item;
     return 'data:image/webp;base64,'+data.toString('base64');
   }
   if(item&&typeof item==='object'){
     for(const k of Object.keys(item))item[k]=await resize(item[k]);
   }
   return item;
 }
 return side?resize(value):value;
}
const pad=n=>(n+3)&~3;
const u32=value=>{const b=Buffer.alloc(4);b.writeUInt32LE(value);return b};
const faces=new Set(['BRW_Fun','BRW_Angry','EYE_Close','EYE_Joy','MTH_Up','MTH_A']);
export async function portrait(file,bytes){
 const raw=gunzipSync(bytes),jsonLength=raw.readUInt32LE(12);
 assert.equal(raw.toString('ascii',0,4),'glTF');
 assert.equal(raw.readUInt32LE(4),2);
 const doc=JSON.parse(raw.toString('utf8',20,20+jsonLength));
 const bin=raw.subarray(28+jsonLength);
 // The original student template has 39 facial targets. Only these six
 // are evaluated by rig() on classmates. Keep all eight on the principals.
 const old=file==='songfeng.glb.gz';
 const images=new Map();
 for(const [i,img] of doc.images.entries()){
   const view=doc.bufferViews[img.bufferView];
   const off=view.byteOffset||0;
   let side=old?([4,9,7,10].includes(i)?512:256):(i===0?800:384);
   // paint() uses only base colour. The generator's extra normal maps
   // are replaced with neutral pixels, without touching the texture IDs.
   const unused=old&&[5,8,13,14].includes(i);
   let image=unused?sharp({create:{width:2,height:2,channels:3,background:'#8080ff'}})
     :sharp(bin.subarray(off,off+view.byteLength)).resize({width:side,height:side,fit:'inside',withoutEnlargement:true});
   const opaque=!old||unused||[1,3,4].includes(i);
   const output=opaque?await image.removeAlpha().jpeg({quality:89,chromaSubsampling:'4:4:4'}).toBuffer():
      await image.png({compressionLevel:9,adaptiveFiltering:true}).toBuffer();
   img.mimeType=opaque?'image/jpeg':'image/png';
   images.set(img.bufferView,output);
 }
 if(old){
   const used=new Set();
   for(const mesh of doc.meshes){
     const names=mesh.extras?.targetNames;
     if(names){
       const keep=(_,i)=>faces.has(names[i]);
       mesh.extras.targetNames=names.filter(keep);assert.equal(mesh.extras.targetNames.length,faces.size);
       if(mesh.weights)mesh.weights=mesh.weights.filter(keep);
       for(const primitive of mesh.primitives)primitive.targets=primitive.targets.filter(keep);
     }
     for(const primitive of mesh.primitives){
       for(const i of [primitive.indices,...Object.values(primitive.attributes),...(primitive.targets||[]).flatMap(t=>Object.values(t))])used.add(i);
     }
   }
   for(const skin of doc.skins)used.add(skin.inverseBindMatrices);
   const next=[],indices=new Map();
   for(const [i,a] of doc.accessors.entries())if(used.has(i)){indices.set(i,next.length);next.push(a)}
   doc.accessors=next;
   for(const m of doc.meshes)for(const p of m.primitives){
      p.indices=indices.get(p.indices);
      for(const group of [p.attributes,...p.targets||[]])for(const name of Object.keys(group))group[name]=indices.get(group[name]);
   }
   for(const s of doc.skins)s.inverseBindMatrices=indices.get(s.inverseBindMatrices);
 }
 const live=new Set(doc.accessors.map(a=>a.bufferView).concat([...images.keys()]));
 const chunks=[],views=[],ids=new Map();let size=0;
 for(const [i,view] of doc.bufferViews.entries()){
    if(!live.has(i))continue;
    const v=view.byteOffset||0;
    const data=images.get(i)||bin.subarray(v,v+view.byteLength);
    ids.set(i,views.length);
    views.push({...view,byteOffset:size,byteLength:data.length});
    chunks.push(data,Buffer.alloc(pad(data.length)-data.length));size+=pad(data.length);
 }
 for(const a of [...doc.accessors,...doc.images]){
   assert(!a.sparse&&ids.has(a.bufferView));a.bufferView=ids.get(a.bufferView);
 }
 doc.bufferViews=views;doc.buffers[0].byteLength=size;
 const j=Buffer.from(JSON.stringify(doc)),n=pad(j.length);
 return gzipSync(Buffer.concat([Buffer.from('glTF'),u32(2),u32(28+n+size),u32(n),Buffer.from('JSON'),
   j,Buffer.alloc(n-j.length,32),u32(size),Buffer.from('BIN\0'),...chunks]),{level:9});
}
