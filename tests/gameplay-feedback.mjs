import assert from 'node:assert/strict';
import {allSchools} from '../src/duel/powers.js';
import {press,recordWin} from '../src/duel/battle.js';
import {drill,stepDrill,lesson} from '../src/duel/drill.js';
import {createFlight,stepFlight,landKite,kiteRing,field} from '../src/kite/model.js';
import {gumStreak} from '../src/gum-streak.js';
import {reviewRound,roundHistory} from '../src/range/review.js';
import {finishRun,runningPace} from '../src/party/rush-pace.js';
import {rushSolo,stepRush} from '../src/party/rush.js';
import {solo,stepMatch,setInput,freshInput,snapshot} from '../src/party/match.js';
import {validSplits,beginSplits,finishSplits,gateMessage,splitRows} from '../src/party/splits.js';
import {shootingReport} from '../src/party/basket-report.js';
import {basketSolo,freshBasketInput,setBasketInput,stepBasket} from '../src/party/basket.js';
import {spectator} from '../src/party/spectator.js';
import {cleanOptions} from '../src/settings/preferences.js';

const student={id:'me',name:'试跑'};
const made=(time,points,course='normal')=>({course,players:[{finish:time,points}]});
const book={rushNormal:98};
assert.deepEqual(finishRun(made(102,380),book),{faster:false,higher:true,time:98,score:380});
assert.deepEqual(finishRun(made(91,300),book),{faster:true,higher:false,time:91,score:380});
assert.deepEqual(finishRun(made(92,710,'late'),book),{faster:true,higher:true,time:92,score:710});
assert.equal(book.rushNormalScore,380);
const route=seed=>rushSolo({seed,student});
const run=route(99),trace=runningPace(run);
for(let i=0;i<15000&&!run.players[0].finish;i++){
  const racing=run.phase==='live';
  stepRush(run);
  if(racing)trace.step();
}
const ref=trace.reference();
assert(ref.finish>60&&ref.samples.length>1000&&ref.samples.length<5000);
assert.equal(runningPace(route(101),ref).previous,null);
const replay=route(99),pace=runningPace(replay,ref);
for(let i=0;i<3000;i++){
  const racing=replay.phase==='live';
  stepRush(replay);
  if(racing)pace.step();
  if(!replay.ghost)continue;
  for(const k of ['d','lane','y','vy','side','speed','glide','air','slide','land','brake'])assert(Number.isFinite(replay.ghost[k]),k);
}
assert(replay.hasPace&&replay.ghost&&Math.abs(replay.paceGap)<.065);
replay.paceEnabled=false;pace.step();assert.equal(replay.ghost,null);
console.log('PASS independent rush PBs, legacy time, exact-route ghost, no drift after penalties');

let combos=0;
for(const {id:hero} of allSchools){
  const prefs={hero,rival:'volt',record:{}};
  for(const slot of drill(prefs).drill.options){
    const g=drill(prefs);press(g,1);
    for(let i=0;i<120&&!g.drill.expiry;i++)stepDrill(g);
    assert(g.drill.expiry>0);assert.match(lesson(g)[0],/接/);
    const move=g.fighters[0].kit[slot];
    const last=g.fighters[1].lock+g.freeze-move.wind-move.reach-2;
    assert(last>=0);
    // Test both sides of the final legal tick using only normal commands.
    for(const miss of [0,1]){
      const retry=drill(prefs);press(retry,1);
      while(!retry.drill.expiry&&retry.clock<140)stepDrill(retry);
      for(let i=0;i<last+miss;i++)stepDrill(retry);
      assert(press(retry,slot));
      for(let i=0;i<150&&!retry.drill.result;i++)stepDrill(retry);
      assert.equal(retry.drill.ok,!miss,hero+' '+slot+' '+retry.drill.result);
      if(miss)assert.match(lesson(retry)[0],/晚了 0.02 秒/);
      else assert(retry.stats[0].bonusDamage>0);
      retry.stage='done';recordWin(prefs,retry);
      assert.deepEqual(prefs.record,{});
    }
    combos++;
  }
  const guard=drill({hero:'ember',rival:hero},'counter');
  for(let i=0;i<200&&!guard.drill.release;i++)stepDrill(guard);
  assert(press(guard,0));
  for(let i=0;i<90&&!guard.drill.result;i++)stepDrill(guard);
  assert.match(guard.drill.result,/掌击打断/);
  let reset=false;
  for(let i=0;i<200&&!reset;i++)reset=stepDrill(guard);
  assert(reset);
  const next=drill(prefs,'counter',guard.drill);
  assert.equal(next.drill.success,1);assert.notEqual(next.drill.attackAt,guard.drill.attackAt);
}
assert.equal(combos,17);
const dodge=drill({hero:'math'});press(dodge,4,-1);
for(let i=0;i<46;i++)stepDrill(dodge);
assert.equal(dodge.fighters[0].step,0);
console.log('PASS 17 real combo boundaries, 14 interrupt opponents, dodge recovery, retry and no practice wins');

const neutral=createFlight(),up=createFlight(),down=createFlight(),boost=createFlight();
for(const [g,input] of [[neutral,{}],[up,{y:1}],[down,{reel:true}],[boost,{boost:true}]])stepFlight(g,input,.53);
assert(up.y>neutral.y&&boost.y>neutral.y&&down.y<neutral.y&&down.altitude<12&&up.altitude>12);
assert(up.line>down.line);
const target=createFlight(),[tx,ty]=kiteRing(0);
target.x=tx+(field.radius+.12)/field.width;target.y=ty;
stepFlight(target,{},.01);assert.equal(target.rings,0);
target.x=tx;stepFlight(target,{},.02);assert.equal(target.rings,1);
stepFlight(target,{},.34);[target.x,target.y]=kiteRing(1);
stepFlight(target,{},.02);assert.equal(target.chain,2);assert.equal(target.reward,85);
stepFlight(target,{},4.1);assert.equal(target.chain,0);
const profile={};landKite(target,profile);
assert.equal(profile.kiteStamps,1);assert(profile.kiteBest>=160);
const slow=createFlight(),fast=createFlight();
for(let i=0;i<550;i++)stepFlight(slow,{x:Math.sin(i/18)},.1);
for(let i=0;i<3300;i++)stepFlight(fast,{x:Math.sin(Math.floor(i/6)/18)},1/60);
assert.equal(slow.time,55);assert.equal(fast.time,55);
assert.equal(slow.rings,fast.rings);assert(Math.abs(slow.score-fast.score)<.01);
console.log('PASS kite world plane, direction, lift, reel, hit border, streak, badges and frame-rate independence');

const st=gumStreak(),step=(y,ground,bounce,foot=true)=>st.update(1/60,y,foot,ground,bounce);
step(1,true,false);step(4,false,false);assert.equal(st.current,null);
step(1,true,true);step(3,false,false);step(1,true,true);step(4.5,false,false);
assert.equal(st.current.count,2);assert.equal(st.current.peak,3.5);
step(1,true,false);assert(!st.current.air);step(1,true,true);assert.equal(st.current.count,1);
step(12,false,false,false);assert.equal(st.current,null);
console.log('PASS gum chain, landing, flight and normal jump isolation');

const history=roundHistory(),fixed={tool:'bow',mode:'fixed',distance:18,score:74,shots:Array.from({length:10},()=>({x:-.25,y:.23,points:7}))};
assert.match(reviewRound(fixed),/偏左上/);assert.equal(history(fixed),null);
for(const patch of [{mode:'signal'},{tool:'pistol'},{distance:25}])assert.equal(history({...fixed,...patch}),null);
assert.equal(history(fixed).score,74);
assert.doesNotMatch(reviewRound({...fixed,mode:'track'}),/偏/);
assert.doesNotMatch(reviewRound({...fixed,shots:fixed.shots.slice(0,2)}),/偏/);
const report=shootingReport(Array.from({length:3},()=>({kind:'jump',grade:'green',points:3,cover:2,made:false})));
assert.match(report.tip,/贴得很近/);
assert.deepEqual(report.lines.at(-1),['受扰命中','0 / 3']);
console.log('PASS range scope, bias sample threshold, basketball pressure advice');

// Same spawn, spread the seeds across the full 16-bit range. The player
// makes a stationary jumper with or without a pump fake. No RNG overrides.
function openings(fake,hold){
  const totals={blocks:0,made:0,open:0};
  for(let i=0;i<256;i++){
    const g=basketSolo({type:'bot',student,seed:(i*40503+29)%65536});
    const start=fake?60:22;
    while(g.phase==='ready')stepBasket(g);
    for(let t=0;t<start+hold+155;t++){
      setBasketInput(g,0,{...freshBasketInput(),act:t===start?1:fake&&t===18?2:0,aim:t>=start&&t<start+hold});
      stepBasket(g);
    }
    totals.blocks+=g.players[1].blocks;
    totals.made+=Number(g.attempts[0].made);
    totals.open+=Number(!g.attempts[0].cover);
  }
  return totals;
}
const timed=openings(false,40),fake=openings(true,40),early=openings(false,24);
assert(timed.blocks>0&&timed.blocks<95);
assert(fake.blocks<timed.blocks&&fake.made>timed.made&&fake.open>timed.open);
assert(timed.made>early.made);
console.log('PASS same 256 opening positions: timed, fake then timed, early',timed,fake,early);

const records={};
assert(!validSplits(new Array(12),2));
for(const laps of [1,2]){
  for(const wait of [0,120]){
    const g=solo({mode:'race',laps,seed:7},student),me=g.players[0];
    beginSplits(me,laps,records);
    let gate=0;
    for(let i=0;i<13000&&!me.finish;i++){
      setInput(g,0,{...freshInput(),y:Math.round(g.elapsed*60)>=wait?1:0});stepMatch(g);
      if(me.gate>gate){
        gate=me.gate;
        if(gate===1)assert.match(gateMessage(me,g.elapsed),wait?/比上次慢/:/本段/);
      }
    }
    assert(me.finish);assert(finishSplits(me,laps,records));
    const rows=splitRows(me);
    assert.equal(rows.length,6*laps);
    assert.equal(rows.reduce((a,b)=>a+b.time,0),Math.round(me.finish*1000));
    assert.equal(rows.filter(r=>r.collected!=null).length,4*laps);
    if(wait)assert(Math.abs(rows[0].delta-2000)<=1);else assert.equal(rows[0].delta,null);
    assert(!('sectors' in snapshot(g,0).players[0]));
  }
}
const view=spectator(),hidden={index:1,found:0,get form(){throw Error('hidden')},get x(){throw Error('coordinate')}};
view.reveal([{index:0,form:0,found:1},hidden]);
assert(view.choose(2));assert(!view.choose(1));assert(!view.choose(6));
view.reveal([hidden,{index:0,form:0,found:1},{index:2,found:3,form:2}]);
assert.match(view.report,/1 \/ 1/);assert.equal(view.pick,-1);
assert.deepEqual(cleanOptions({ambienceLevel:20,actionLevel:-2,cueLevel:102,bubbleStats:false,duelFlash:null}),{ambienceLevel:20,bubbleStats:false});
console.log('PASS two race lengths, split sums, acceleration strips, no wire change, local spectator and settings validation');
