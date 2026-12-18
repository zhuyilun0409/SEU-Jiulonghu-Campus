// The flight view needs no physics, character models, WebGL 2 or native
// decompression. Reuse the two immutable blobs from the full game.
import {readFileSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {gunzipSync} from 'node:zlib';
import {build} from 'esbuild';
import sharp from 'sharp';
import {hash} from './assets.mjs';
import {galleryFootprint} from '../../src/east-bank.js';
import {adjustAxis} from '../quick/court.mjs';
import {lawnMark} from '../../src/lawn-mark.js';
import {Shape,Vector2} from 'three';
import {bridgeWalk,inlayWidth} from '../../src/lake-bridge.js';

const read=name=>readFileSync(name,'utf8');
const source='web/quick/';
const data=JSON.parse(read('assets/campus.json'));

// Bake just one fixed sun view. A single-channel height texture lets slow
// GPUs draw long shadows under trees, towers and overhangs in one pass.
function sunshine(){
 const size=2048,map=Buffer.alloc(size*size),ox=880,oz=937;
 const raw=gunzipSync(readFileSync('assets/campus.bin.gz'));
 for(const [name,category,count,n,offset,lo,scale] of data.groups){
   if(category<3||name.endsWith(' | 金属字')||name===galleryFootprint)continue;
   const pos=new Uint16Array(raw.buffer,raw.byteOffset+offset,count*3);
   const Index=count<65536?Uint16Array:Uint32Array;
   const ids=new Uint8Array(raw.buffer,raw.byteOffset+((offset+6*count+3)&~3),count);
   let index=new Index(raw.buffer,(ids.byteOffset+count+3)&~3,n);
   const adjusted=adjustAxis(name,pos,ids,index,data.materials,lo,scale);
   if(adjusted)index=adjusted.index;
   const px=new Float32Array(count),py=new Float32Array(count),pz=new Float32Array(count);
   for(let i=0;i<count;i++){
     const y=py[i]=adjusted?adjusted.xyz[i*3+1]:lo[1]+scale[1]*pos[i*3+1];
     px[i]=ox+(adjusted?adjusted.xyz[i*3]:lo[0]+scale[0]*pos[i*3])-.84*y;
     pz[i]=oz+(adjusted?adjusted.xyz[i*3+2]:lo[2]+scale[2]*pos[i*3+2])-.56*y;
   }
   for(let i=0;i<index.length;i+=3){
     const a=index[i],b=index[i+1],c=index[i+2];
     const x=px[a],z=pz[a],dx=px[b]-x,dz=pz[b]-z,ex=px[c]-x,ez=pz[c]-z;
     const det=dx*ez-dz*ex;
     if(Math.abs(det)<.02)continue;
     const left=Math.ceil(Math.min(x,px[b],px[c])),right=Math.floor(Math.max(x,px[b],px[c]));
     const top=Math.ceil(Math.min(z,pz[b],pz[c])),bottom=Math.floor(Math.max(z,pz[b],pz[c]));
     for(let j=top;j<=bottom;j++)for(let k=left;k<=right;k++){
       const u=((k-x)*ez-(j-z)*ex)/det,v=(dx*(j-z)-dz*(k-x))/det;
       if(u<0||v<0||u+v>1)continue;
       const h=py[a]+(py[b]-py[a])*u+(py[c]-py[a])*v,m=j*size+k;
       map[m]=Math.max(map[m],Math.min(255,Math.round(2*h)));
     }
   }
 }
 return sharp(map,{raw:{width:size,height:size,channels:1}}).png({compressionLevel:9,palette:true,colours:128}).toBuffer();
}
export async function quick({stage,write,files,cacheName,icon,wordmark}){
 const extra=await sunshine();
 const shadow='files/light-'+hash(extra).slice(0,16)+'.png';
 write(shadow,extra);
 const resources=['campus.bin.gz','skylight.gz'].map(key=>files.find(f=>f.key===key));
 const faces=[];
 // Tessellate the mark from the same curves as the game, outside WebGL 1.
 lawnMark({Shape,Vector2},(x,w,h,shape,color)=>{
   faces.push([color,shape.getPoints(8).map(p=>[+(x+(p.x-.5)*w).toFixed(3),+(.815+p.y*h).toFixed(3)])]);
 },[249,250,244,0],[232,22,52,0]);
 const spec={cacheName,resources,bridgeWalk,inlayWidth,shadow,faces};
 const result=await build({
   entryPoints:[source+'start.mjs'],bundle:true,write:false,minify:true,legalComments:'inline',
   plugins:[{name:'quick-geometry',setup(b){
     b.onResolve({filter:/^three$/},()=>({path:resolve(source+'geometry.mjs')}));
   }}],
   format:'iife',target:'es2018',loader:{'.glsl':'text'},define:{__QUICK__:JSON.stringify(spec)}
 });
 const js=result.outputFiles[0].text.replaceAll(/<\/script/gi,'<\\/script');
 const html=read(source+'index.html').replace('__ICON__','../'+icon).replace('__TITLE__','../'+wordmark)
   .replace('/*style*/',()=>read(source+'screen.css'))
   .replace('/*game*/',()=>js);
 mkdirSync(stage+'/quick',{recursive:true});
 write('quick/index.html',html);
 const bytes=resources.reduce((n,f)=>n+f.bytes,extra.length+Buffer.byteLength(html));
 console.log('Flight view',bytes,'bytes, including reused mesh and lighting');
 return ['quick/index.html',shadow];
}
