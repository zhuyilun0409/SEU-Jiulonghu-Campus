// Geometry checks can run without a browser. Verify every new face and compare
// the reflection broad phase with the full terrain, including lake islands.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {PerspectiveCamera,Triangle,Vector3} from 'three';
import {lakeBounds} from '../src/water-visibility.js';
import {bankLine,cutCove,wetCuts} from '../src/cove-line.js';
import {aisleTrees,besideTree,campusPoint} from '../src/library-plan.js';
import {stoneCourtMesh,stoneSeats,onStoneCourt,rise,stoneY,courtCenter,rows} from '../src/stone-court-plan.js';

{
  const {p,indices,kind,uv}=stoneCourtMesh(),size=kind.length;
  assert.equal(p.length,size*3);
  assert.equal(uv.length,size*2);
  assert.equal(indices.length%3,0);
  assert(p.every(Number.isFinite)&&uv.every(Number.isFinite)&&indices.every(k=>k<size));
  const normal=new Vector3();
  for(let i=0;i<indices.length;i+=3){
    const tri=new Triangle(...Array.from(indices.subarray(i,i+3),k=>new Vector3().fromArray(p,k*3)));
    assert(tri.getArea()>1e-6,'collapsed court face '+i);
    assert(tri.getNormal(normal).y>=-1e-5,'inverted court face '+i);
  }
  const seats=stoneSeats(),[cx,cz]=courtCenter;
  assert.equal(seats.length,120);
  assert.equal(new Set(seats.map(s=>s.x+','+s.z)).size,seats.length);
  for(const side of [-1,1])for(let row=0;row<rows;row++){
    const tier=seats.filter(s=>s.row===row&&s.side===side);
    assert(tier.length>0);
    for(const {x,y,z,facing} of tier){
      assert(onStoneCourt(x,z)&&Math.abs(y-stoneY-row*rise)<.001);
      assert((x-cx)*Math.sin(facing)+(z-cz)*Math.cos(facing)>.999*Math.hypot(x-cx,z-cz));
    }
  }
  console.log('Stone court',indices.length/3,'faces',seats.length,'seats');
}

const meta=JSON.parse(readFileSync('assets/campus.json','utf8'));
const bytes=Uint8Array.from(gunzipSync(readFileSync('assets/campus.bin.gz'))).buffer;
const triangles=[];
for(const [name,,count,n,off,lo,scale] of meta.groups){
  const lake=name==='九龙湖 · 月牙湾 | 水面';
  if(!lake&&name!=='校园绿地 | 岸线')continue;
  const raw=new Uint16Array(bytes,off,count*3);
  const p=Float32Array.from(raw,(v,i)=>lo[i%3]+v*scale[i%3]);
  const ids=new Uint8Array(bytes,(off+6*count+3)&~3,count);
  const index=new Uint16Array(bytes,(ids.byteOffset+count+3)&~3,n);
  const survey=cutCove(lake,index,p,ids,new Uint8Array(count),new Uint8Array(p.length),new Uint8Array(count));
  const {p:q,indices:m,surface}=survey;
  const total=surface.length;
  assert.equal(total,count+bankLine.length*(lake?1:5)-2);
  assert.equal(m.length%3,0);
  assert.equal(q.length,total*3);
  assert.equal(survey.color.length,q.length);
  assert.equal(survey.sky.length,total);
  assert.equal(survey.ids.length,total);
  const normal=new Vector3();
  let added=0;
  for(let i=0;i<m.length;i+=3){
    const keys=[m[i],m[i+1],m[i+2]];
    for(const k of keys)assert(k<total);
    const tri=new Triangle(...keys.map(k=>new Vector3().fromArray(q,k*3)));
    if(lake)triangles.push(tri);
    if(keys.every(k=>k<count))continue;
    assert(tri.getArea()>1e-7,'degenerate '+i);
    assert(tri.getNormal(normal).y>=-1e-5,'winding '+i);
    added++;
  }
  assert(added>=bankLine.length-2);
  console.log(name,added,'new triangles');
}
assert(triangles.length>2000);
const bounds=lakeBounds(triangles),v=new Vector3();
const camera=new PerspectiveCamera(56,16/9,.12,1300);
let seed=1973;
const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
for(let i=0;i<256;i++){
  const p=camera.position.set(-380+770*r(),1+180*r(),-238+536*r());
  let d=Infinity;
  for(const t of triangles)d=Math.min(d,t.closestPointToPoint(p,v).distanceToSquared(p));
  assert(Math.abs(Math.sqrt(d)-bounds.distance(p))<.000001);
  const target=triangles[Math.floor(r()*triangles.length)].getMidpoint(v);
  camera.lookAt(target);camera.updateMatrixWorld();
  assert(bounds.visible(camera),'visible pond culled '+i);
}
camera.position.set(-168,5,84);camera.lookAt(-168,55,87);camera.updateMatrixWorld();
assert(!bounds.visible(camera));
for(let z=-50;z<126;z+=.25)assert.equal(wetCuts(z).length%2,0);
for(const [u,v] of aisleTrees){
  const [x,,z]=campusPoint(u,0,v);
  assert(besideTree(x,z));
}
const atlas=gunzipSync(readFileSync('assets/campus-details.gz'));
const length=atlas.readUInt32LE(0);
const entries=JSON.parse(atlas.subarray(4,length+4));
let cursor=length+4;
for(const [name,[count,n,origin,step]] of Object.entries(entries)){
  assert(count>0&&count<65536&&n%3===0&&n>0,name);
  assert(origin.every(Number.isFinite)&&step.every(v=>v>0),name);
  const indices=new Uint16Array(atlas.buffer,atlas.byteOffset+cursor+14*count,n);
  assert(indices.every(i=>i<count),name);
  cursor+=count*14+n*2;
}
assert.equal(cursor,atlas.length);
const survey=JSON.parse(readFileSync('assets/lawn-profile.json','utf8'));
for(const sample of [survey,survey.paving]){
  assert.equal(Buffer.from(sample.tones,'base64').length,sample.width*sample.height);
}
console.log('PASS 256 views and distances, dry sky, root mask,',Object.keys(entries).length,'model buffers, lawn and paving');
