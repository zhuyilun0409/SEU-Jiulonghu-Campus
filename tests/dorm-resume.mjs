import assert from 'node:assert/strict';
import {seatLocal,playLocal,restoreHolds} from '../src/dorm-games/checkpoint.js';
import {decide,tableKinds} from '../src/dorm-games/match.js';
import {standings,validHistory,balance} from '../src/dorm-games/series.js';
assert.deepEqual(standings([30,-15,0,-15]).map(x=>[x.place,x.points]),[[1,4],[2,2],[3,.5],[3,.5]]);
assert.deepEqual(standings([0,0,0,0]).map(x=>x.points),[1.75,1.75,1.75,1.75]);
assert.deepEqual(standings([9,9,-8,-10]).map(x=>x.points),[3,3,1,0]);
assert.deepEqual(validHistory([[0,3,3,7,7,0,'']],1,[0,0,0,0]),[]);
let seed=12123;
Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
// On this wall the dealer jumps to flower 136; West also has 140, 138.
// Replacements from the tail start with 63, 79, 84 in that order.
for(const v of [1,2]){
  const hold=restoreHolds({mahjong:{v,num:1,seed:6,total:[0,0,0,0],moves:[]}});
  const local=seatLocal(hold,'mahjong','松风');
  const g=local.game;
  assert.deepEqual(g.players.map(p=>p.flowers),[[136],[],[140,138],[]]);
  assert.equal(g.drawn,v===1?84:63);
  assert.deepEqual(g.players.map(p=>p.hand.length),[14,13,13,13]);
  assert(g.players[2].hand.includes(v===1?63:84));
  assert(playLocal(hold,local,{type:'discard',id:g.drawn}));
  assert.deepEqual(seatLocal(restoreHolds(hold),'mahjong','松风').game,g);
}
let loads=0,size=0;
for(const kind of tableKinds){
  for(let j=0;j<12;j++){
    let current=null,held={};
    for(let k=0;k<17;k++){
      current=seatLocal(held,kind,'松风',current);
      assert.equal(current.num,k+1);
      if(k===16&&kind==='mahjong')assert.deepEqual(current.total,[0,0,0,0]);
      if(k===0&&kind==='landlord'){
        for(let i=0;i<3;i++)assert(playLocal(held,current,{type:'bid',n:0}));
        assert.equal(current.game.deals,2);
      }
      while(current.game.phase!=='over'){
        const g=current.game;
        assert(g.seq<320);
        if(g.seq%14===0||g.seq<=6){
          const text=JSON.stringify(held);
          assert(!/players|flow|claim|wall|stock|hand|score|name/.test(text));
          const restored=restoreHolds(JSON.parse(text));
          const next=seatLocal(restored,kind,'松风');
          size=Math.max(size,text.length);
          assert.deepEqual(next.game,current.game);
          assert.deepEqual(next.total,current.total);
          assert.deepEqual(next.rows,current.rows);
          held=restored;current=next;loads++;
        }
        assert(playLocal(held,current,decide(g,g.turn)));
      }
      if(kind==='mahjong'){
        assert.equal(current.rows.length,k%16+1);
        assert.deepEqual(current.rows,validHistory(current.rows,k%16+1,current.total));
        assert.deepEqual(balance(current.rows.at(-1)),current.game.delta);
        if(k%16<15){
          const restored=restoreHolds(JSON.parse(JSON.stringify(held)));
          const again=seatLocal(restored,kind,'松风');
          assert.equal(again.num,k+2);
          assert.deepEqual(again.total,current.total);assert.deepEqual(again.rows,current.rows);
          assert.deepEqual(again.game,seatLocal(held,kind,'松风',current).game);
          assert.equal(again.game.seq,0);
        }else assert.equal(held.mahjong,undefined);
      }else assert.equal(held[kind],undefined);
    }
  }
}
const held={};seatLocal(held,'landlord','松风');seatLocal(held,'mahjong','南枝');
assert.deepEqual(Object.keys(restoreHolds(held)),tableKinds);
const bad=structuredClone(held);
bad.mahjong.moves.push(4122);bad.landlord.total[0]=-12;
assert.deepEqual(restoreHolds(bad),{});
held.landlord.moves.push(24);
assert.equal(seatLocal(held,'landlord','松风').game.seq,0);
assert(held.mahjong);assert.equal(held.landlord.moves.length,0);
console.log('PASS',loads,'local hand restores including redeals, 16-hand totals and invalid saves. Largest compact checkpoint',size);
