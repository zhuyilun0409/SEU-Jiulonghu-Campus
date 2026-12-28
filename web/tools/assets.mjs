import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {basename} from 'node:path';
import {gzipSync,gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {meshOrder} from '../client/mesh-order.mjs';
import {portrait,textureSet} from './textures.mjs';
import assert from 'node:assert/strict';
export const hash=data=>createHash('sha256').update(data).digest('hex');
const files=['campus.bin.gz','aerial-forest.gz','campus-details.gz','lawns.gz','skylight.gz','songfeng.glb.gz',
 'portrait-male.glb.gz','portrait-female.glb.gz','portrait-heroine.glb.gz','campus-brush.ttf'];
export const groups={
 materials:['district','surfaces','campus-photos'],
 seasons:['leaf-clusters','clouds','cloud-field','peach-verges','hair-female','hair-male','student-jacket','portrait-distance'],
 letters:['duet','field-pulse','field-hall','field-birds','campus','lawn-profile','inscriptions','vis','seal','axis-letters']
};
const signature=hash(['assets.mjs','textures.mjs','../client/mesh-order.mjs'].map(s=>readFileSync(new URL(s,import.meta.url),'utf8')).join(''));
const cache='.tmp/web-inputs';
const gzip=b=>gzipSync(b,{level:9});
async function cached(bytes,fn){
 const path=cache+'/'+hash(signature+'-'+hash(bytes));
 if(existsSync(path))return readFileSync(path);
 const b=await fn();writeFileSync(path,b);return b;
}
export async function prepare(){
 mkdirSync(cache,{recursive:true});
 const blobs=[],known=new Set();
 const put=(key,data,type)=>{
   known.add(key);blobs.push({key,data,type});
   console.log(key,type,data.length);
 };
 for(const key of files){
   const raw=readFileSync('assets/'+key);
   if(key==='campus.bin.gz'){
     const groups=JSON.parse(readFileSync('assets/campus.json')).groups;
     const original=new Uint8Array(gunzipSync(raw));
     const b=await cached(raw,()=>gzip(meshOrder(original,groups)));
     assert(Buffer.from(meshOrder(new Uint8Array(gunzipSync(b)),groups,true)).equals(original));
     put(key,b,'terrain');
   }else if(key.endsWith('.glb.gz')){
     put(key,await cached(raw,()=>portrait(key,raw)),'binary');
   }else if(key.endsWith('.ttf'))put(key,gzip(raw),'font');
   else put(key,raw,'binary');
 }
 for(const [key,names] of Object.entries(groups)){
   const dict={};
   for(const name of names){
     const k=name+'.json',raw=readFileSync('assets/'+k);
     known.add(k);
     dict[k]=JSON.parse(await cached(raw,async()=>Buffer.from(JSON.stringify(await textureSet(k,JSON.parse(raw))))));
   }
   put(key,gzip(JSON.stringify(dict)),'dictionary');
 }
 // Large encoded assets stay out of the JavaScript parser. The entry module
 // consumes them once when every chunk has passed its integrity check.
 const plugin={name:'external-campus',setup(build){
    build.onLoad({filter:/[\\/]assets[\\/][^/\\]+$/},args=>{
      const id=basename(args.path);
      assert(known.has(id),'Add the new runtime asset: '+id);
      return {contents:'export default globalThis.__lettersAsset('+JSON.stringify(id)+')',loader:'js'};
    });
 }};
 return {blobs,plugin};
}
