import assert from 'node:assert/strict';
import * as T from 'three';
import {items,W,D,initial,invalid,available,turn,size,nearest,piece,overlap,touching,box} from '../src/study-nook/catalog.js';
import {assess,tickets,daily} from '../src/study-nook/tasks.js';
import {openRecord,journal,total} from '../src/study-nook/model.js';
import {object,locate} from '../src/study-nook/props.js';
const dailySet=new Set(),all=available(items.map(i=>({id:i.prize,tier:1})));
assert.equal(all.size,24);assert.equal(available([]).size,16);
const around=new T.Group();
let tris=0;
for(const {id,w,d} of items){
 const prop=object(around,id,{small:true});
 prop.traverse(m=>{if(m.geometry)tris+=m.geometry.attributes.position.count/3});
 for(let i=0;i<4;i++){
   const p=piece(id,2,1,i);
   locate(prop,p);const [width,depth]=size(p);
   const a=new T.Box3().setFromObject(prop,true);
   const x=p.x-W/2,z=p.z-D/2;
   assert(a.min.x>=x-.001&&a.min.z>=z-.001&&a.max.x<=x+width+.001&&a.max.z<=z+depth+.001,id+' escaped footprint '+JSON.stringify(a));
   assert(a.min.y>=-.024&&a.min.y<.05,id+' floats');
 }
 const p=piece(id,3,2);assert.deepEqual(turn(turn(turn(turn(p)))),p);
}
const check=(o)=>{
 for(const p of o.sample)assert.equal(invalid(o.sample,p),'');
 assert.equal(assess(o,o.sample).stars,3);
 assert.equal(assess(o,o.sample.slice(1)).stars,0);
 assert(!o.sample.some(p=>overlap(box(p),o.zone)));
 assert.equal(new Set(o.ids).size,o.ids.length);
};
tickets.forEach(check);
for(let day=20261201;day<20264201;day++){
 const task=daily(day);check(task);assert.deepEqual(task,daily(day));
 dailySet.add(JSON.stringify(task.conditions));
}
assert(dailySet.size>2000);


const raw={day:2,layouts:[[{id:'__proto__',x:0,z:1,r:0},...initial(),...initial(),{id:'clock',r:0,x:9e19,z:-128}]],best:[3.3,4,-1,0,1,0],current:7};
const safe=openRecord(raw,3);
assert.deepEqual(safe.layouts[0],initial());assert.equal(safe.current,0);assert.equal(total(safe),1);
const g=journal(openRecord(null,20261229),available([]));
assert(!g.choose('cat'));assert(!g.choose('__proto__'));
const prior=structuredClone(g.book.layouts[0]);
assert(g.choose('mug'));g.aim(.5,.5);assert(g.error());assert(!g.drop());
g.cancel();assert.deepEqual(g.list,prior);
g.empty();assert(!g.list.length);g.undo();assert.deepEqual(g.list,prior);g.redo();assert(!g.list.length);
g.undo();
for(let i=1;i<=7;i++){
 g.swap(i);assert(!g.award());assert(!g.adopt());
 const o=g.stage;assert(!g.choose('cat'));
 for(const p of o.sample){
   assert(g.choose(p.id));for(let j=0;j<p.r;j++)g.rotate(1);
   const [w,d]=size(p);
   g.aim(p.x+w/2,p.z+d/2);assert.equal(g.error(),'');
   assert(g.drop());assert.deepEqual(g.placed(p.id),p);
 }
 assert.equal(g.award(),3);assert.equal(g.award(),3);
 assert(g.undo());assert(!g.award());assert(g.redo());assert.equal(g.award(),3);
 assert(g.adopt());assert.deepEqual(g.list,o.sample);assert(g.undo());assert.deepEqual(g.list,prior);
}
assert.equal(g.book.clears,1);assert.equal(total(g.book),18);
const copy=openRecord(JSON.parse(JSON.stringify(g.book)),20261229);
assert.deepEqual(copy,g.book);const fresh=openRecord(copy,20261230);
assert(!fresh.today&&!fresh.layouts[7].length);assert.equal(fresh.clears,1);
assert.deepEqual(fresh.layouts.slice(0,7),copy.layouts.slice(0,7));
console.log('PASS 24 props,',tris,'triangles,',dailySet.size,'unique constraint sets in 3000 days, all puzzles, undo, redo, souvenirs and saves');
