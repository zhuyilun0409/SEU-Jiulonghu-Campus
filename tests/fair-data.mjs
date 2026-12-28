import assert from 'node:assert/strict';
import {cards,clubs,ticket,validDeck,starter,roster,keyword} from '../src/fair/cards.js';
import {act,deal,clean,view,face,legal,targets,exchange,protectedBy,has,spot,attack} from '../src/fair/model.js';
import {progress,tape,restore,saveMatch,tournament,deckCode,parseCode} from '../src/fair/record.js';
import {problem,solution,drills} from '../src/fair/drills.js';
import {choose} from '../src/fair/bot.js';

assert.equal(ticket,54);assert.equal(cards.length,55);assert.equal(clubs.length,4);
assert.equal(new Set(cards.map(c=>c.name)).size,cards.length);
for(const c of cards){
 assert.equal(c.id,cards.indexOf(c));
 assert(c.cost>=0&&c.cost<=10);
 assert(c.text||c.flags.length);
 assert(c.flags.every(k=>keyword[k]));
}
for(let i=0;i<4;i++){
 const r=roster(i);
 assert(validDeck(r.deck,i));assert.deepEqual(parseCode(deckCode(r)),r);
 assert(!validDeck(starter((i+1)%4),i));assert.equal(validDeck(r.deck.slice(1),i),false);
 for(const value of [-1,99,54,1.4,'4',{},null,r.deck[0]]){
   const d=r.deck.slice();d[d.length-1]=value;assert(!validDeck(d,i));
 }
}
for(const s of ['',true,'BT1-4-'+('0'.repeat(30)),{},'BT1-0-'+('0'.repeat(30)),null])assert.equal(parseCode(s),null);
const read=v=>JSON.parse(JSON.stringify(v));
const scenario=(a=0,b=2)=>{
 const g=deal(roster(a),roster(b),57,0);
 assert(!act(g,0,{type:'swap',mask:8}));
 assert(act(g,1,{type:'swap',mask:5}));assert(!act(g,1,{type:'swap',mask:0}));
 assert(act(g,0,{type:'swap',mask:0}));assert.equal(g.p[1].hand.at(-1),54);
 return g;
};
function play(g,s,id,to){
 g.turn=s;g.p[s].hand=[id];g.p[s].ap=10;
 assert(act(g,s,{type:'play',i:0,to}),id+' → '+to);
 return g.board[to];
}
function unit(g,s,id,to){
 const base=s?10:0,j=[0,1,3,4].map(i=>i+base).find(i=>!g.board[i]);
 const u=play(g,s,id,j);
 if(j!==to){g.board[to]=u;g.board[j]=null}
 u.moved=u.used=false;g.turn=0;
 return u;
}
const cast=(g,m)=>assert(act(g,g.turn,m),JSON.stringify(m));
const hit=(from,to)=>({type:'hit',from,to});
const move=(from,to)=>({type:'move',from,to});
{
 const g=scenario(),before=structuredClone(g);
 for(const m of [null,{},'x',[],{type:'play',i:999,to:4},{type:'play',i:1,to:2},{type:'end',to:-1,method:'attack'},move(1,4),hit(2,12),{type:'skill',to:9}]){
   if(m?.type==='end')assert.deepEqual(clean(m),{type:'end'});
   else assert(!act(g,0,m));
   assert(!act(g,1,m));assert.deepEqual(g,before);
 }
 const u=unit(g,0,4,0),e=unit(g,1,11,11),d=unit(g,1,2,6);
 assert.equal(protectedBy(g,12),11);
 assert.deepEqual(targets(g,0,hit(0)),[6,11]);
 assert.equal(exchange(g,0,11).take,0);cast(g,hit(0,11));assert.equal(e.hp,1);assert.equal(u.hp,4);
 play(g,0,16,11);assert.equal(g.board[11],null);
 const a=unit(g,0,3,7);
 cast(g,hit(7,12));assert.equal(g.board[12].hp,16);assert.equal(a.hp,4);
 assert.equal(d.hp,5);
}
{
 const g=scenario(1);
 const a=unit(g,0,3,7),e=unit(g,1,37,11);
 play(g,0,16,11);assert.equal(e.hp,1);assert(e.lock);play(g,0,7,11);assert(!g.board[11]);
 unit(g,1,43,11);play(g,0,16,11);
 assert.equal(protectedBy(g,12),-1);
 assert.equal(exchange(g,7,11).take,0);
 cast(g,hit(7,12));assert.equal(g.board[12].hp,16);
 cast(g,{type:'end'});assert(!targets(g,1,hit(11)).length);
 cast(g,{type:'end'});assert.equal(protectedBy(g,12),11);
 assert.equal(exchange(g,7,11).take,3);
 cast(g,hit(7,11));assert.equal(g.board[12].hp,14);assert.equal(a.hp,1);
}
{
 const g=scenario();
 const u=play(g,0,41,1);assert(!targets(g,0,move(1)).length);
 play(g,0,46,1);assert.equal(g.board[7],u);
 assert.equal(attack(u),4);cast(g,hit(7,12));
 assert.equal(g.board[12].hp,16);
 cast(g,{type:'end'});assert.equal(attack(u),3);assert.equal(g.p[0].charge,3);
 assert.equal(g.p[0].caught,1);
 cast(g,{type:'end'});assert.equal(spot(g),5);assert.equal(g.p[0].ap,2);
}
{
 const g=scenario(2);
 const coder=unit(g,0,21,3),enemy=unit(g,1,23,5);
 const cap=play(g,0,26,2);
 assert.equal(coder.atk,4);assert.equal(cap.dur,3);
 play(g,0,19,4);assert.equal(cap.dur,4);
 cast(g,hit(2,5));assert.equal(cap.dur,3);assert.equal(cap.hp,14);assert.equal(enemy.hp,6);assert(!enemy.shield);
 play(g,0,52,2);assert.equal(cap.atk,1);assert.equal(cap.dur,3);assert(cap.shield);assert.equal(coder.atk,6);
 play(g,0,24,2);assert.equal(cap.hp,17);
 play(g,0,48,2);assert.equal(cap.hp,20);assert.equal(g.p[0].hand.length,1);
 play(g,0,47,7);assert.equal(enemy.hp,3);
}
{
 const g=scenario(3),a=unit(g,0,29,6),b=unit(g,1,20,7);
 a.hp=b.hp=1;g.board[2].hp=16;
 const u=unit(g,0,36,5);u.hp=1;
 play(g,0,7,7);
 assert(!g.board[6]);assert(!g.board[7]);assert(!g.board[5]);
 assert.equal(g.board[2].hp,19);assert.equal(g.p[0].charge,1);
 assert.equal(g.fx.filter(x=>x.type==='out').length,3);
}
for(const c of [0,1,2,3]){
 const g=scenario(c),p=g.p[0];p.charge=4;
 const mine=unit(g,0,0,6),foe=unit(g,1,20,8);mine.used=true;mine.hp=1;g.board[2].hp=17;
 const m={type:'skill',to:[6,2,7,2][c]};
 const left=p.ap;cast(g,m);assert.equal(p.charge,0);assert.equal(p.ap,left-1);assert(p.usedSkill);
 if(c===0)assert(!mine.used&&attack(mine)===3&&has(mine,'swift'));
 if(c===1)assert(g.board[2].hp===19&&p.hand.length===2);
 if(c===2)assert(g.board[7].card===20&&g.board[7].used);
 if(c===3)assert(g.board[8]===null&&mine.hp===1);
 p.charge=4;assert(!act(g,0,m));
}
{
 const g=scenario();
 g.round=9;g.p[1].deck=[];g.board[12].hp=1;
 cast(g,{type:'end'});assert.equal(g.phase,'done');assert.equal(g.winner,0);
 assert.equal(g.p[1].fatigue,1);assert(!act(g,1,{type:'end'}));
}
for(let i=0;i<drills.length;i++){
 const g=problem(i),plan=solution(g);assert(plan&&plan.length<=5);
 const h=read(g);
 for(const m of plan){assert.deepEqual(solution(h)?.[0],m);cast(h,m)}
 assert.equal(h.winner,0);assert.equal(h.phase,'done');assert.equal(g.phase,'live');
}


const used=new Set(),plays=[],seenFx=new Set(),winTotals=[0,0,0,0];
for(let k=0;k<6;k++)for(let a=0;a<4;a++)for(let b=0;b<4;b++){
 const level=k%3,rec=tape(roster(a,starter(a,k>=3)),roster(b,starter(b,k%2)),(k*57487+441*a+993*b+1224)>>>0,level);
 const g=deal(rec.a,rec.b,rec.seed);
 function execute(s,m){
   if(m.type==='play')used.add(g.p[s].hand[m.i]);
   assert(act(g,s,m));rec.moves.push({s,m});
   g.fx.forEach(e=>seenFx.add(e.type));
   assert.equal(g.rev,rec.moves.length);assert(g.board[2]?.cap&&g.board[12]?.cap);
   assert.equal(g.board.length,15);
   const all=g.board.filter(Boolean);
   assert.equal(new Set(all.map(u=>u.id)).size,all.length);
   for(const p of g.p){
     assert(p.charge>=0&&p.charge<=4&&p.ap>=0&&p.hand.length<=8);
     assert(p.deck.every(id=>cards[id]));
   }
   for(const u of all)assert(u.hp>=0&&u.hp<=u.max);
 }
 for(const s of [0,1])execute(s,choose(g,s,level));
 while(g.phase==='live'){
   assert(g.rev<800);
   const s=g.turn,m=choose(g,s,level);
   if(g.rev%13===0){
     const prior=structuredClone(g);
     const mask=view(g,s);
     assert(mask.p.every(p=>!('rng' in p)&&p.deck.every(n=>n===-1)));
     assert(mask.p[1-s].hand.every(n=>n===-1));
     assert.deepEqual(choose(mask,s,level),m);
     assert.deepEqual(g,prior);
     assert.deepEqual(restore(read(rec))?.g,g);
   }
   execute(s,m);
 }
 const r=restore(read(rec));
 assert.deepEqual(r.g,g);assert.deepEqual(r.record,rec);
 assert(!restore({...rec,moves:rec.moves.concat({s:0,m:{type:'end'}})}));
 const profile=progress();
 saveMatch(profile,g,rec);
 assert.equal(profile.played[a],1);assert.equal(profile.won[a],g.winner===0?1:0);
 assert.deepEqual(progress(read(profile)).last,rec);
 assert.equal(progress({held:rec}).held,null);
 plays.push(g.round);if(g.winner!==-1)winTotals[g.p[g.winner].club]++;
}
assert.equal(used.size,55);
assert(winTotals.every(n=>n>6));
for(const k of ['lock','out','again','break','star','boost','heal','hurt','skill','equip','hit','move','block'])assert(seenFx.has(k),k);
{
 const c=progress();c.cup=tournament(roster(3),1000);
 assert.deepEqual(c.cup,progress(read(c)).cup);
 assert.equal(c.cup.order[3],3);assert.equal(new Set(c.cup.order).size,4);
 const step=winner=>saveMatch(c,{phase:'done',winner},{cup:true,a:roster(3)});
 assert.equal(step(1),'retry');assert.equal(c.cup.lost,1);
 for(let i=0;i<3;i++)assert.equal(step(0),'advance');
 assert.equal(step(0),'champion');assert.equal(c.cups[3],1);assert.equal(c.cup,null);
 c.cup=tournament(roster(3),150);step(1);assert.equal(step(1),'out');assert.equal(c.cup,null);
}
for(const v of [null,{},false,'bad',{held:{version:1,moves:[{}]},cup:{order:'!'},last:[[]],club:12,solved:99,won:[999],decks:[[10]]}]){
 const b=progress(v);assert.equal(b.cup,null);assert.equal(b.held,null);assert.equal(b.last,null);assert.deepEqual(b.won,[0,0,0,0]);assert(validDeck(b.decks[0],0));
}
console.log('PASS fair data',plays.length,'games,',used.size,'different cards, all seat projections and replay',winTotals,'rounds',Math.min(...plays),Math.max(...plays));
