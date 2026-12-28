import assert from 'node:assert/strict';
import {Scene,Mesh,BufferGeometry,BufferAttribute,DynamicDrawUsage,SkinnedMesh} from 'three';
import {packScenery} from '../src/static-normals.js';
for(const compact of [false,true]){
 const scene=new Scene(),array=Float32Array.from({length:8193},(_,k)=>Math.sin(k*15.14));
 function mesh(attr=new BufferAttribute(array.slice(),3),Type=Mesh){
   const g=new BufferGeometry().setAttribute('normal',attr);
   const o=new Type(g);scene.add(o);return g;
 }
 const n=new BufferAttribute(array,3),a=mesh(n),b=mesh(n);
 const dyn=mesh(new BufferAttribute(array,3).setUsage(DynamicDrawUsage));
 const skinned=mesh(n,SkinnedMesh),morph=mesh(),invalid=mesh();
 morph.morphAttributes.normal=[n];invalid.attributes.normal.array[0]=40;
 const refs=[dyn,skinned,morph,invalid].map(g=>g.attributes.normal);
 const saved=packScenery(scene,compact);
 assert.equal(saved,(compact?3:2)*array.length);
 assert.equal(packScenery(scene,compact),0);
 assert.equal(a.attributes.normal,b.attributes.normal);
 for(const [i,g] of [dyn,skinned,morph,invalid].entries())assert.equal(g.attributes.normal,refs[i]);
 const normal=a.attributes.normal;
 let err=0;
 for(let i=0;i<array.length;i++)err=Math.max(err,Math.abs(array[i]-normal.getComponent(Math.floor(i/3),i%3)));
 assert(err<=.5/(compact?127:32767));
 console.log('PASS shared static geometry, preserved animation, component error',err);
}
