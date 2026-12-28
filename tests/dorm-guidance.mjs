import assert from 'node:assert/strict';
import {mahjong,tileAction,tileBot,tileView,waitsFor} from '../src/dorm-games/mahjong.js';
import {discardGuide,cardLedger} from '../src/dorm-games/desk-guide.js';
import {landlord,cardAction,cardBot,value} from '../src/dorm-games/landlord.js';
import {shanten,visibleTiles} from '../src/dorm-games/tile-shapes.js';
import {rank} from '../src/dorm-games/deal.js';
let seed=5551;
const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const names=['东','南','西','北'];
let rows=0,outs=0,waiting=0,ledger=0,hidden=0;
const durations=[];
for(let j=0;j<60;j++){
  const g=mahjong(names,j%4,random,j);
  while(g.phase!=='over'){
    const i=g.turn,p=g.players[i];
    if(g.phase==='play'&&g.seq%8===0){
      const view=tileView(g,i),seen=visibleTiles(view.players,i),copy=structuredClone(view);
      assert(view.players.every((v,k)=>k===i||!v.hand.length));
      const start=performance.now(),list=discardGuide(view,i);
      durations.push(performance.now()-start);
      assert.deepEqual(list,discardGuide(g,i));
      assert.deepEqual(view,copy);
      assert.equal(new Set(p.hand.map(rank)).size,list.length);
      hidden+=g.players.some((v,k)=>k!==i&&v.melds.some(m=>m.type==='hidden'));
      for(const a of list){
        rows++;
        const open=p.melds.length;
        const hand=p.hand.filter(id=>id!==a.id);
        assert.equal(shanten(hand,open),a.steps);
        assert(a.draws.every(d=>d.left===4-seen[d.r]&&d.left>0));
        if(a.steps>0){
          const legal=[];
          for(let r=0;r<34;r++)if(seen[r]<4&&shanten(hand.concat(4*r),open)<a.steps)legal.push(r);
          assert.deepEqual(legal,a.draws.map(d=>d.r));
          outs+=legal.length;
        }else{
          const expected=waitsFor(g,i,a.id);
          assert.deepEqual(a.draws,expected);
          assert.equal(a.available,expected.reduce((s,d)=>s+(d.claim>=8||d.draw>=8?d.left:0),0));
          waiting++;
        }
      }
    }
    assert(tileAction(g,i,tileBot(g,i)));
  }
  const cards=landlord(names.slice(0,3),j%3,random);
  while(cards.phase!=='over'){
    const k=cards.turn;
    if(cards.phase==='play'){
      const list=cardLedger(cards.players[k].hand,cards.spent);
      const other=cards.players.flatMap((p,i)=>i===k?[]:p.hand);
      for(const a of list){
        assert.equal(a.left,other.filter(x=>value(x)===a.r).length);
        assert.equal(a.played+a.left+a.n,a.r>=13?1:4);
      }
      ledger++;
    }
    assert(cardAction(cards,k,cardBot(cards,k),random));
  }
}
durations.sort((a,b)=>a-b);
console.log('PASS public-only advice, improving draws and opponent count',{rows,outs,waiting,hidden,ledger,p95:+durations[Math.floor(.95*durations.length)].toFixed(2)});
