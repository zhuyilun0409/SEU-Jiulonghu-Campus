import assert from 'node:assert/strict';
import {landlord,cardAction,cardBot,cardView,combination,plays,pattern,beats} from '../src/dorm-games/landlord.js';
import {mahjong,tileAction,tileBot,tileView,claims,tileChoices} from '../src/dorm-games/mahjong.js';
import {shanten,handType,waiting,discardOptions} from '../src/dorm-games/tile-shapes.js';
import {rank,ordered} from '../src/dorm-games/deal.js';

const names=['松风','阿禾','小程','南枝'];
let seed=117;
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
function ids(...ranks){
  const taken=new Uint8Array(34);
  return ranks.map(r=>4*r+taken[r]++);
}
const deck=s=>{
  const seen={};
  return [...s].map(c=>{
    const r='3456789TJQKA2xy'.indexOf(c);
    assert(r>=0);return r>12?52+(r-13):r*4+((seen[c]=(seen[c]??-1)+1));
  });
};
const shapes={single:'y',pair:'88',triple:'999',one:'JJJx',two:'999KK',run:'89TJQKA',pairs:'44556677',
  plane:'JJJQQQ',wings:'33344455',bundles:'6667778899',quads:'44449x',quadPairs:'AAAA3344',bomb:'5555',rocket:'xy'};
assert.deepEqual(Object.keys(shapes),Object.keys(combination));
for(const [type,s] of Object.entries(shapes)){
  const cards=deck(s),p=pattern(cards);
  assert.equal(p.type,type);
  assert(plays(cards).some(a=>a.type===type&&a.size===cards.length));
  assert(!beats(p,p));
}
for(const s of ['','TJQKA2','AA22','AA2233','AAAKKK222','333444xy','333344','4444xy','333KKK45','6666777'])assert(!pattern(deck(s)),s);
assert(!pattern([4,4]));assert(!pattern([0,1,57]));
assert(beats(pattern(deck('6666')),pattern(deck('77'))));
assert(!beats(pattern(deck('8888')),pattern(deck('9999'))));
assert(beats(pattern(deck('xy')),pattern(deck('2222'))));
assert(!beats(pattern(deck('56789T')),pattern(deck('34567'))));
assert(beats(pattern(deck('55566633')),pattern(deck('444555KK'))));
{
 const g=landlord(names.slice(0,3),0,rand);
 assert.equal(cardView(g,2).kitty.length,0);
 assert(!cardAction(g,2,{type:'bid',n:1}));
 for(let i=0;i<3;i++)assert(cardAction(g,i,{type:'bid',n:0},rand));
 assert.equal(g.deals,2);assert.equal(g.turn,1);
 assert(cardAction(g,1,{type:'bid',n:2}));
 assert(!cardAction(g,2,{type:'bid',n:2}));
 assert(cardAction(g,2,{type:'bid',n:3}));
 assert.equal(g.players[2].hand.length,20);
 assert(!cardAction(g,2,{type:'pass'}));
 assert(!cardAction(g,2,{type:'play',cards:[g.players[0].hand[0]]}));
 assert(cardAction(g,2,{type:'play',cards:[g.players[2].hand[0]]}));
 assert(cardAction(g,0,{type:'pass'}));assert(cardAction(g,1,{type:'pass'}));
 assert.equal(g.turn,2);assert(!g.prior);
}
const runs=Number(process.env.DEALS??320);
const tally={};
for(let k=0;k<runs;k++){
  const g=landlord(names.slice(0,3),k%3,rand);
  for(const p of g.players)for(const a of plays(p.hand)){
    const m=pattern(a.cards);assert.equal(m?.type,a.type);assert.equal(m?.high,a.high);
  }
  while(g.phase!=='over'){
    assert(g.seq<260);
    const v=cardView(g,g.turn);
    assert(!('spent' in v));
    assert(v.players.every((p,i)=>p.hand.length===(i===g.turn?p.count:0)));
    const a=cardBot(g,g.turn);
    assert(cardAction(g,g.turn,a,rand));
    const all=g.spent.concat(...g.players.map(p=>p.hand),g.landlord===-1?g.kitty:[]);
    assert.equal(all.length,54);assert.equal(new Set(all).size,54);
  }
  assert.equal(g.players[g.winner].hand.length,0);
  assert.equal(g.delta.reduce((a,b)=>a+b,0),0);
  tally[g.reason]=(tally[g.reason]||0)+1;
}
console.log('PASS landlord',runs,'games, all 14 shapes, raises, pass reset, conservation and private hands',tally);

const base=ids(0,1,2,3,4,5,9,10,11,18,18,18,33);
assert.equal(handType(base.concat(133)),'平胡');
assert.equal(handType(ids(0,0,0,0,2,2,3,3,4,4,5,5,6,6)),'七对');
const orphans=[0,8,9,17,18,26,27,28,29,30,31,32,33];
assert.equal(handType(ids(...orphans,32)),'十三幺');
assert.deepEqual(waiting(ids(...orphans)),orphans);
assert.deepEqual(waiting(base),[33]);assert.equal(shanten(base),0);
assert.equal(handType(ids(7,8,9,11,12,13,14,15,16,20,21,22,33,33)),'');
assert.equal(handType(ids(27,28,29,11,12,13,14,15,16,20,21,22,33,33)),'');
assert.equal(handType(ids(0,0),4),'平胡');
assert.equal(handType([1,1],4),'');
assert.equal(discardOptions(base.concat(60),0)[0].steps,0);
{
  const g=mahjong(names,0,rand);
  g.players[1].hand=ids(1,2,4,5,8,10,14,17,18,21,23,25,26);
  g.players[2].hand=ids(3,3,8,11,13,15,16,18,18,22,26,27,30);
  g.players[3].hand=ids(0,1,2,4,5,6,9,10,11,18,19,20,3);
  const queue=claims(g,0,15);
  assert.deepEqual(queue.map(q=>q.seat),[3,2,1]);
  assert.deepEqual(queue.map(q=>q.choices[0].type),['win','peng','eat']);
  assert.equal(queue[2].choices.length,3);
}
{
  const g=mahjong(names,0,rand);
  // A chow wait can legally rob the fourth copy of an exposed pung.
  g.players[0].hand=ids(6,7,8,12,14,15,16,22,23,24).concat(11);
  g.players[0].melds=[{type:'peng',cards:[8,9,10],from:2}];
  g.players[1].hand=ids(0,1,3,4,5,9,10,11,18,18,18,33,33);
  g.drawn=11;ordered(g.players[0].hand);
  assert(tileAction(g,0,{type:'add',cards:[11]}));
  assert.equal(g.phase,'claim');assert.equal(g.turn,1);
  assert(tileAction(g,1,{type:'win'}));assert.match(g.reason,/抢杠和/);
  assert.equal(g.players[0].melds[0].type,'peng');assert.equal(g.delta[0]+g.delta[1],16);
}
{
  const g=mahjong(names,0,rand);
  g.players[0].hand=ids(31,31,31,31,0,1,2,4,5,6,7,8,9,10);
  const previous=g.stock.length;g.stock[0]=110;
  assert(!tileAction(g,0,{type:'hidden',cards:[5,7,8,9]}));
  assert(tileAction(g,0,tileChoices(g,0).find(a=>a.type==='hidden')));
  assert.equal(g.stock.length,previous-1);
  const redacted=tileView(g,1);
  assert.equal(redacted.players[0].melds[0].cards.length,0);assert(!redacted.last.cards.length);
  assert.equal(redacted.drawn,null);
  g.stock=[];
  const nonWin=g.players[0].hand[0];
  assert(tileAction(g,0,{type:'discard',id:nonWin}));
  while(g.phase==='claim')assert(tileAction(g,g.turn,{type:'pass'}));
  assert.equal(g.winner,-1);
}
const moves={};
for(let k=0;k<runs;k++){
  const g=mahjong(names,k%4,rand);
  while(g.phase!=='over'){
    assert(g.seq<350);
    const v=tileView(g,(g.turn+1)%4);
    assert(!v.choices.length&&!v.stock&&!v.queue&&v.drawn==null);
    assert(!v.players[g.turn].hand.length);
    const a=tileBot(g,g.turn);
    moves[a.type]=(moves[a.type]||0)+1;
    assert(tileAction(g,g.turn,a));
    const all=g.stock.concat(...g.players.flatMap(p=>[p.hand,p.river,p.flowers,...p.melds.map(m=>m.cards)]),g.pending?.rob?[g.pending.id]:[]);
    assert.equal(all.length,144);assert.equal(new Set(all).size,144);
    for(const p of g.players){
      const n=p.hand.length+3*p.melds.length;
      assert(n===13||n===14);
      if(n===13&&k<16&&waiting(p.hand,p.melds.length).length)assert.equal(shanten(p.hand,p.melds.length),0);
    }
  }
  if(g.winner>=0){
    const p=g.players[g.winner];assert(handType(p.hand,p.melds.length));
  }
  assert.equal(g.delta.reduce((a,b)=>a+b,0),0);
}
console.log('PASS mahjong',runs,'games, claims, concealed kong, robbing a kong, dead wall, orphans, pairs and 144 unique tiles',moves);
