import assert from 'node:assert/strict';
import {sites,ray,score,delta,distance,inside,game,plan,commit,replay,pack,restore,record,sector} from '../src/orienteering/course.js';
import {focus} from '../src/orienteering/map.js';
let previous;
for(let d=0;d<3650;d++){
 const date=new Date(Date.UTC(2026,0,1+d));
 const route=plan(date.getUTCFullYear()*10000+(date.getUTCMonth()+1)*100+date.getUTCDate());
 const ids=route.map(t=>t.start.id);
 if(previous)assert(!ids.some(id=>previous.includes(id)));
 previous=ids;
}
assert.equal(sites.length,25);assert(sites.every(inside));
const hits=new Set(),targets=new Set(),intro=new Set();
for(let i=0;i<5200;i++){
 const g=game(i<4200?100000+i:20260101+i,i>=4200);
 assert.deepEqual(g.route,plan(g.seed));
 assert.equal(new Set(g.route.map(r=>r.start.id/5|0)).size,5);
 assert.equal(new Set(g.route.flatMap(t=>[t.start.id,t.goal.id])).size,10);
 for(const t of g.route){
   const {start,goal}=t;hits.add(start.id);targets.add(goal.id);
   const a=ray(start,goal);assert(distance(start,goal)>=230);
   assert(Math.abs(delta(t.bearing,start.bearing))<=10);
   const at=score(t,start,a+360),opp=score(t,start,a+180);
   assert.equal(at.total,1000);assert.equal(opp.total,700);
   assert.equal(score(t,{...start,x:start.x+25},a+8).total,1000);
   assert(commit(g,start,a));
 }
 assert.equal(g.total,5000);assert.equal(commit(g,sites[0],0),false);
}
for(let i=1;i<=28;i++){
 const gate=plan(20260200+i).find(t=>t.start.id<5).start.id;
 intro.add(gate);
}
assert.deepEqual([hits.size,targets.size,intro.size],[25,25,5]);
for(const [i,vec] of [[0,-1],[1,0],[0,1],[-1,0]].entries()){
 const a=ray({x:0,z:0},{x:vec[0],z:vec[1]});
 assert.equal(a,i*90);assert.equal(sector(a),['北','东','南','西'][i]);
}
assert.equal(delta(359,1),-2);
for(const [w,h] of [[312,120],[614,834],[720,290],[282,211]]){
 for(const k of [1,1.5,2,3,5]){
   for(const p of sites){
     const v=focus(w,h,k,p.x,p.z),[x,y]=v.pixel(p);
     assert(x>=0&&x<=w&&y>=0&&y<=h);
     assert(distance(p,v.world(x,y))<1e-9);
   }
 }
}
const ledger=restore(),g=game(100006);
assert.equal(commit(g,{x:1e7,z:0},100),false);
assert.equal(commit(g,sites[3],Infinity),false);
for(const t of g.route){
 commit(g,t.start,ray(t.start,t.goal));record(ledger,g);
 const restored=restore(JSON.parse(JSON.stringify(ledger)));
 assert.deepEqual(ledger,restored);
 assert.deepEqual(replay(restored.pending||restored.last),g);
}
assert.equal(ledger.best,5000);assert.equal(ledger.rounds,1);assert(!ledger.pending);
for(const v of [null,{},'a',{picks:null},{seed:1234,picks:[]},{seed:100006,picks:[[1,2,NaN]]},{seed:100006,picks:[[0,0,0],{}]}]){
 assert(!replay(v));assert(!restore({pending:v}).pending);
}
assert.deepEqual(restore({...ledger,pending:pack(g)}),ledger);
console.log('PASS 5200 routes, 25 stations, compass, bounds, zoom, scoring, replay and saves');
