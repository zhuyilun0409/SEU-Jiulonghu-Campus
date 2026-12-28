import assert from 'node:assert/strict';
import {stamps,stampIds,stampFor,stampStats} from '../src/activity-stamps.js';
import {sealSVG} from '../src/stamp-art.js';
import {defaultKite,normalizeKite,createFlight} from '../src/kite/model.js';
import {broadcastStyle,sameKite} from '../src/kite/link.js';

const blank=stamps({});
assert.equal(blank.length,28);
assert.equal(new Set(blank.map(x=>x.route)).size,stampIds.length);
assert.deepEqual(stampStats(blank),{collected:0,gold:0,points:0});
assert.equal(stampFor({},'constructor'),null);
assert.equal(stampFor({},{}),null);
const source=defaultKite('star');
assert(!normalizeKite({...source,stamp:{id:'__proto__',tier:1}}).stamp);
const opts={kiteBest:[249,250,750,1500],photoCorrect:[0,1,3,5]};
for(let tier=0;tier<4;tier++){
  const r={cupBest:[10,50,120,180][tier],hideBest:[5,30,65,100][tier],rushLateScore:[0,400,2000,4000][tier],
    threeGym:[0,1,12,20][tier],lap2:[null,161,100,84][tier]};
  const record={};
  for(let n=0;n<[0,1,3,6][tier];n++){
    record['id'+n+'0']=[1,3];
    record['id'+n+'2']=[2,3];
  }
  const s={kiteBest:opts.kiteBest[tier],photoCorrect:opts.photoCorrect[tier],partyRecords:r,
    trials:{depth:[0,1,3,4][tier]},
    post:{done:[[0,0,0],[1,0,0],[2,2,0],[3,3,3]][tier]},
    fair:{won:Array([0,1,2,4][tier]).fill(1)},
    gala:{wins:Array([0,1,3,6][tier]).fill(1)},
    football:{goals:[0,1,5,15][tier]},
    sketch:{correct:[0,1,4,6][tier]},
    nook:{best:Array.from({length:6},(_,i)=>Math.max(0,Math.min(3,[0,1,8,18][tier]-i*3)))},
    catBook:{pages:Array.from({length:8},(_,i)=>({stars:Math.max(0,Math.min(3,[0,1,8,20][tier]-i*3))}))},
    dispatch:{stars:tier},shuttle:{ranks:Array(tier).fill(true)},ascent:{clear:Array(tier).fill(1)},lantern:{won:Array(tier).fill(1)},nightwatch:{seen:Array([0,1,12,32][tier]).fill(0)},
    putting:{leaves:Array([0,1,4,9][tier]).fill(true)},
    kitchen:{bestServed:[0,1,10,19][tier]},
    angling:{catches:Object.fromEntries(Array.from({length:[0,1,6,12][tier]},(_,i)=>[i,{n:1}]))},
    rangeBests:{'bow-fixed-10':[0,10,60,90][tier]},discStats:{chain:[0,1,4,8][tier]},
    dormStats:{mahjong:{high:[0,8,16,32][tier]},landlord:{won:[0,1,3,6][tier]}},duel:{record}};
  const json=JSON.stringify(s);
  const items=stamps(s);
  assert.equal(JSON.stringify(s),json);
  assert.equal(stampStats(items).points,stampIds.length*tier);
  for(const id of stampIds){
    const item=stampFor(s,id);assert.equal(item.tier,tier,id);
    assert.equal(item.goals.length,3);assert(!/undefined|NaN/.test(JSON.stringify(item)));
    assert.equal(item.id,id);assert(sealSVG(id).includes('<path'));
    const decorated=normalizeKite({...source,stamp:{id,tier,layer:8899,extra:'do not retain'}});
    assert.deepEqual(decorated.stamp,tier?{id,tier,layer:source.strokes.length}:undefined);
    assert.deepEqual(decorated.strokes,source.strokes);
    const flight=createFlight(true);
    assert(sameKite(broadcastStyle(decorated)(flight,{}),broadcastStyle(source)(flight,{})));
    assert.deepEqual(broadcastStyle(decorated)(flight,{}),broadcastStyle(source)(flight,{}));
  }
}
assert.equal(stampFor({partyRecords:{lap2:84.04}},'race').tier,2);
assert.equal(stampFor({partyRecords:{threeOutdoor:20,threeGym:2}},'basket').tier,3);
console.log('PASS all single-player stamps, old and empty records, all ranks and no room data changes');
