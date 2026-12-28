import assert from 'node:assert/strict';
import {events,create,readCard,restore,arm,disarm,inMeet,tally,winner,nextLeg,award,validScore,nick,rotate,shuffle,official} from '../src/field-day/model.js';
import {restoreTogether,versusRecord} from '../src/together.js';
const orders=a=>a.length?a.flatMap(n=>orders(a.filter(x=>n!==x)).map(xs=>[n,...xs])):[[]];
const all=orders([0,1,2,3]);
let runs=0,extra=0,claims=0,book=restore();
function round(i,s){
 return {localPair:true,...(i===2?{players:s.map(points=>({points}))}:i===3?{wins:s}:{score:s})};
}
function play(which,score){
 const id=events[which],m=round(which,score),state={fieldDay:book,together:restoreTogether()};
 assert.equal(nextLeg(book.card),which);
 assert(!arm(book,events[(which+1)%4]));assert(arm(book,id));assert(inMeet(book,id));
 assert(!arm(book,id));
 assert(!award(book,id,{...m,localPair:false},winner(score)));
 assert(!award(book,id,m,winner(score)===0?1:0));
 assert(!award(book,id,round(which,[8888,0]),0));
 assert(!award(restore(book),id,m,winner(score)));
 versusRecord(state,id,m,winner(score));claims++;
 assert(official(m));
 versusRecord(state,id,m,winner(score));assert.equal(state.together[id].played,1);
 assert(!award(book,id,m,winner(score)));assert(!award(book,id,{...m},winner(score)));
 assert(disarm(book));const old=book;book=restore(JSON.parse(JSON.stringify(old)));
 assert.deepEqual(book,old);assert(!inMeet(book,id));
}
for(const order of all){
 assert.equal(rotate(order,3)[0],3);assert.notDeepEqual(shuffle(order,()=>.999),order);
 for(const goal of [[1,1],[2,1],[0,3]])for(const bird of [[5,0],[4,6],[7,6]])for(const hoop of [[0,0],[7,8],[9,4]])for(const duel of [[2,0],[1,2]]){
   const results=[goal,bird,hoop,duel],first=results.reduce((p,[a,b])=>p+1+Math.sign(a-b),0);
   for(const bonus of first===4?[[7,5],[2,5]]:[null]){
     book.card=create([' 球友','小伍'],order,'outdoor');runs++;
     assert(arm(book,events[order[0]]));assert(disarm(book));
     assert(!award(book,events[order[0]],round(order[0],results[order[0]]),winner(results[order[0]])));
     for(const i of order)play(i,results[i]);
     if(bonus){assert.equal(nextLeg(book.card),1);extra++;play(1,bonus)}
     assert.equal(book.card,null);
     const c=book.history[0];
     const side1=first+(bonus?.[0]===7?2:0);
     assert.deepEqual(tally(c),[side1,(bonus?10:8)-side1]);assert.notEqual(winner(tally(c)),-1);
     assert.equal(c.scores.length,bonus?5:4);
     assert.equal(book.history.length,Math.min(6,runs));
   }
 }
}
for(const s of [[5,4],[6,0],[7,0],[5,7.3],[5,-1],[8,6],[4,4],[6,7,1]])assert(!validScore(1,s));
assert(!readCard({...book.history[0],order:[0,0,1,2]}));
assert(!readCard({...create(),scores:[[3,3]]}));
assert(!readCard({...create(),scores:[[3,0],[5,0],[2,0],[2,0],[5,1]]}));
assert.equal(restore({card:book.history[0],history:[create(),null,{}]}).card,null);
assert.equal(nick('\u0000\n\u202e ',1),'赤橙');assert.equal(nick('一二三四五六七八九十',0),'一二三四五六七八');
console.log({orders:all.length,runs,extra,claims});
