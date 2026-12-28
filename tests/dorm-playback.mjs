import assert from 'node:assert/strict';
import {playback,restoreRecord,playTrial} from '../src/dorm-games/playback.js';
import {decide,tableKinds} from '../src/dorm-games/match.js';
import {seatLocal,playLocal,restoreHolds} from '../src/dorm-games/checkpoint.js';
let seed=4221,cases=0,maxSize=0,rewinds=0,redo=0,draw=0,won=0;
Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
for(const kind of tableKinds){
  let held={},local;
  for(let n=0;n<100;n++){
    local=seatLocal(held,kind,'松风',local);
    const checkpoints=[];
    while(local.game.phase!=='over'){
      const g=local.game;
      const j=g.seq;
      if(!j||j%11===0)checkpoints.push([j,structuredClone(g)]);
      if(j%9===3){
        held=restoreHolds(JSON.parse(JSON.stringify(held)));
        local=seatLocal(held,kind,'松风');
      }
      const action=kind==='landlord'&&j<3?{type:'bid',n:0}:decide(g,g.turn);
      assert(playLocal(held,local,action));
    }
    if(local.game.winner===-1)draw++;else won++;
    const result=structuredClone(local.game),saved=JSON.stringify(held);
    const text=JSON.stringify(local.record);
    assert(!/players|name|hand|stock|claim|flow|total|score/.test(text));
    maxSize=Math.max(maxSize,text.length);
    const copy=restoreRecord(JSON.parse(text));
    const play=playback(kind,'松风',copy);
    assert(play);
    assert.deepEqual(play.final,result);
    assert(play.seek(play.n));assert.deepEqual(play.game,result);assert(!play.fork());
    for(const [j,g] of checkpoints.reverse()){
      assert(play.seek(j));assert.deepEqual(play.game,g);rewinds++;
      assert(!play.seek(-1));assert(!play.seek(.5));assert.equal(play.pos,j);
      const next=play.mine(1),last=play.mine(-1);
      if(next>=0)assert(next>j&&play.turns[next]===0);
      if(last>=0)assert(last<j&&play.turns[last]===0);
    }
    const start=play.turns.indexOf(0);if(start<0)continue;
    play.seek(start);
    const trial=play.fork();
    assert(trial?.trial);assert.notEqual(trial.game,play.game);assert.deepEqual(trial.game,play.game);
    for(const a of play.choices.slice(start))assert(playTrial(trial,a));
    assert.deepEqual(trial.game,result);assert.deepEqual(trial.total,result.delta);
    const alt=play.fork();
    if(alt.game.phase==='bid'){
      assert(playTrial(alt,{type:'bid',n:3}));redo++;
    }else if(alt.game.phase==='play'&&kind==='mahjong'){
      const id=alt.game.players[0].hand.find(k=>k!==play.choices[start].id);
      if(id!=null){assert(playTrial(alt,{type:'discard',id}));redo++}
    }
    while(alt.game.phase!=='over')assert(playTrial(alt,decide(alt.game,alt.game.turn)));
    assert.equal(JSON.stringify(held),saved);assert.equal(JSON.stringify(local.record),text);
    assert.deepEqual(play.final,result);assert.deepEqual(local.game,result);
    for(const moves of [copy.moves.slice(0,-1),[],[['win'],...copy.moves],[...copy.moves,0],[{}],Array(350).fill(0)]){
      assert.equal(playback(kind,'松风',{...copy,moves}),null);
    }
    cases++;
  }
}
console.log('PASS local playback and score isolation',{cases,rewinds,redo,draw,won,maxSize});
