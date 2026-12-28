// Compare the original single winding path and the spatial index, including
// submillimetre offsets from the edge, vertices and grid boundaries.
import {chromium} from 'playwright-core';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {shoreIndex} from '../src/shore-index.js';
const {groups}=JSON.parse(readFileSync('assets/campus.json'));
const [,,n,len,off,lo,q]=groups.find(g=>g[0].includes('水面'));
const data=gunzipSync(readFileSync('assets/campus.bin.gz'));
const p=new Uint16Array(data.buffer,data.byteOffset+off,n*3);
const face=new Uint16Array(data.buffer,data.byteOffset+(((off+n*6+3&~3)+n+3)&~3),len);
const points=Array.from({length:n},(_,i)=>({
 x:Math.fround(lo[0]+q[0]*p[i*3]),z:Math.fround(lo[2]+q[2]*p[i*3+2])
}));
const tris=Array.from({length:len/3},(_,i)=>({a:points[face[i*3]],b:points[face[i*3+1]],c:points[face[i*3+2]]}));
const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true});
try{
 const page=await browser.newPage({offline:true});await page.addScriptTag({content:shoreIndex.toString()});
 const result=await page.evaluate(tris=>{
   const s=performance.now(),fast=shoreIndex(tris),build=performance.now()-s;
   const path=new Path2D(),ctx=document.createElement('canvas').getContext('2d');
   const samples=[];
   for(const {a,b,c} of tris){
     path.moveTo(a.x,a.z);path.lineTo(b.x,b.z);path.lineTo(c.x,c.z);path.closePath();
     samples.push([a.x,a.z],[b.x,b.z],[c.x,c.z],[(a.x+b.x+c.x)/3,(a.z+b.z+c.z)/3]);
     for(const d of [-.001,0,.001])samples.push([(a.x+b.x)/2+d,(a.z+b.z)/2-d]);
   }
   let seed=1902;
   const r=()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296*2400-1200;
   for(let i=0;i<30000;i++)samples.push([i%5===0?Math.floor(r()/48)*48:r(),i%5===1?Math.floor(r()/48)*48:r()]);
   const t=performance.now(),old=samples.map(([x,z])=>ctx.isPointInPath(path,x,z)),m=performance.now();
   const hits=samples.map(([x,z])=>fast(x,z)),e=performance.now();
   return {build,full:m-t,indexed:e-m,samples:old.length,wet:old.filter(Boolean).length,delta:hits.filter((v,i)=>old[i]!==v).length};
 },tris);
 assert(result.wet>3000);assert.equal(result.delta,0);
 console.log('PASS identical winding at shore and grid edges',result);
}finally{await browser.close()}
