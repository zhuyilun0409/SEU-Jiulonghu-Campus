import assert from 'node:assert/strict';
import {duel,press,skipIntro,stepDuel,post,recordWin,counterCue} from '../src/duel/battle.js';
import {schools,names,ranks,restorePrefs,hz,roundSeconds,restoreTicks,evadeTicks,stepTicks,stepRecovery,quick,dodge,canFollowUp,controlBonus,tenths} from '../src/duel/powers.js';
import {decide} from '../src/duel/brain.js';

const start=(hero='volt',rival='ember',rank=0)=>{
  const g=duel({hero,rival,rank});skipIntro(g);return g;
};
function advance(g,n,rival={}){
  for(let i=0;i<n;i++)stepDuel(g,rival);
}
function use(g,i,side=1){
  assert(press(g,i,side),'could not press '+i);
  advance(g,1);
  const f=g.fighters[0];
  assert(f.cd[i]>0);
  return f.action;
}
const release=(g,s)=>advance(g,s.due-g.tick);
assert.equal(schools.length,6);
assert.equal(new Set(schools.map(s=>s.id)).size,schools.length);
assert.equal(new Set(schools.flatMap(s=>s.moves.map(m=>m.name))).size,18);
for(const {id,moves} of schools){
  assert.equal(moves.length,3);
  assert(moves[0].stun>0&&moves[1].damage>moves[0].damage);
  for(let i=0;i<names.length;i++){
    const g=start(id),[a,b]=g.fighters;
    const s=use(g,i);
    assert(!press(g,i,-1),'cooldowns block repeated input');
    if(i===4){assert(a.step&&a.slip);advance(g,11);assert(a.x>.8);advance(g,stepTicks);assert.equal(a.x,0);continue}
    release(g,s);
    assert.equal(b.hp,100-s.move.damage);
    assert.equal(a.id,id);assert.equal(g.hero,id);
    if(i===1){assert.equal(b.lock,moves[0].stun);assert(b.resist>b.lock)}
    if(i===3){
      if(id==='volt'){assert.equal(s.move.kind,'storm');assert.equal(a.z,post)}
      if(id==='frost')assert.equal(a.shield,26);
      if(id==='ember')assert.equal(a.boost,5*hz);
      if(id==='veil')assert.equal(a.phase,hz);
      if(id==='tide')assert.equal(b.z,-post);
      if(id==='flare')assert(s.move.damage>30&&s.move.wind>40);
    }
  }
}
// Cold shield: perfect absorption prevents both damage and control.
{
  const g=start('frost','volt'),[a,b]=g.fighters;
  use(g,3);advance(g,14);stepDuel(g,{slot:1});release(g,b.action);
  assert.equal(a.hp,100);assert.equal(a.lock,0);assert.equal(a.shield,18);
  assert.equal(g.stats[0].absorbed,8);
  advance(g,240);assert.equal(a.shield,0);
}
// Veil can break out of control. Other powers cannot cast until it expires.
for(const id of ['veil','volt']){
  const g=start(id,'frost'),[a,b]=g.fighters;
  stepDuel(g,{slot:1});release(g,b.action);
  assert(a.lock>70);assert.equal(press(g,2),false);
  assert(!press(g,4,-1));assert(!press(g,4,1));
  assert.equal(press(g,3),id==='veil');advance(g,8);
  assert.equal(!!a.phase,id==='veil');assert.equal(!a.lock,id==='veil');
}
{
  const g=start('tide','flare'),[a,b]=g.fighters;
  stepDuel(g,{slot:3});const incoming=b.action;advance(g,incoming.move.wind);
  assert.equal(g.bolts.length,1);
  release(g,use(g,3));assert.equal(a.hp,100);assert.equal(g.bolts.length,0);
  assert(g.events.some(e=>e.tag==='repel'));
}
{
  const g=start('ember'),[a,b]=g.fighters;
  use(g,3);advance(g,36);const s=use(g,0);release(g,s);
  assert.equal(b.hp,100-s.move.damage-5);
  assert(a.boost>0);advance(g,300);assert.equal(a.boost,0);
}
// One press, one palm. Repeated taps cannot bypass either interval.
{
  const g=start(),[a]=g.fighters;
  use(g,0);assert.equal(a.palms,1);assert(!press(g,0));
  advance(g,quick.cd+1);assert.equal(a.palms,1);use(g,0);assert.equal(a.palms,0);
  const serial=g.serial;
  while(a.refill){assert(!press(g,0));advance(g,1)}
  assert.equal(a.palms,2);assert.equal(g.serial,serial);
  assert.equal(restoreTicks,150);use(g,0);
}
// Hit one tick before, on or after release. Do not delete an attack that
// has already left the opponent's hands. A shield also prevents interrupts.
for(const offset of [-1,0,1]){
  const g=start('volt','flare'),[a,b]=g.fighters;
  stepDuel(g,{slot:3});const incoming=b.action;
  advance(g,incoming.move.wind-quick.wind-quick.reach-1+offset);
  assert.equal(counterCue(g,incoming)==='palm',offset<0);
  const palm=use(g,0);assert.equal(palm.due,incoming.at+offset);
  release(g,palm);
  assert.equal(g.stats[0].interrupts,Number(offset<0));
  assert.equal(g.events.some(e=>e.interrupted==='超新星'),offset<0);
  advance(g,45);assert.equal(a.hp,offset<0?100:69);
}
{
  const g=start('volt','frost'),[a,b]=g.fighters;
  stepDuel(g,{slot:3});advance(g,38);stepDuel(g,{slot:2});
  const s=b.action;assert.equal(counterCue(g,s),'');release(g,use(g,0));
  assert.equal(g.stats[0].interrupts,0);assert.equal(b.hp,100);assert.equal(b.action,s);
  release(g,s);assert(a.hp<100);
}
{
  const g=start('flare','volt'),[a,b]=g.fighters;
  use(g,3);stepDuel(g,{slot:0});release(g,b.action);
  assert.equal(a.action,null);assert.equal(g.stats[1].interrupts,1);
  assert.equal(a.cd[3],96);
}
// Left and right share one cooldown and automatically return to centre.
// A late sidestep evades the impact. An early one leaves the player exposed.
for(const sign of [-1,1]){
  const g=start(),[a]=g.fighters;
  assert(!press(g,4));use(g,4,sign);assert.equal(a.cd[4],75);
  assert(!press(g,4,-sign));advance(g,10);assert.equal(Math.sign(a.x),sign);
  advance(g,evadeTicks-10);assert(!a.slip&&Math.abs(a.x)<.36);
  advance(g,stepTicks-evadeTicks-stepRecovery);assert.equal(a.x,0);assert.equal(a.z,post);
  while(a.cd[4]){assert(!press(g,4,-sign));advance(g,1)}
  use(g,4,-sign);assert.equal(a.cd[4],dodge.cd);
}
for(const remaining of [0,6,evadeTicks-1,evadeTicks,evadeTicks+1]){
  const g=start(),[a,b]=g.fighters;
  stepDuel(g,{slot:2});const attack=b.action;
  advance(g,attack.due-remaining-g.tick-1);
  assert.equal(counterCue(g,attack)==='slip',remaining<evadeTicks);
  use(g,4,-1);release(g,attack);
  assert.equal(g.stats[0].dodges,Number(remaining<evadeTicks));
  assert.equal(a.hp===100,remaining<evadeTicks);
}
// Flood each simulation tick, including hit-stop, with alternating sides or
// extra palm presses. Changing input sources cannot bypass either cooldown.
for(const slot of [0,4]){
  const g=start(),a=g.fighters[0];
  let moves=0,safe=0;
  while(g.stage==='live'&&g.tick<10*hz&&g.clock<12*hz){
    for(let n=0;n<6;n++)press(g,slot,(moves+n)%2?1:-1);
    const before=g.tick;
    advance(g,1);
    if(before!==g.tick&&a.slip)safe++;
    moves+=g.events.filter(e=>!e.n&&e.t===g.clock&&e.tag===(slot?'step':'cast')).length;
  }
  assert.equal(g.tick,10*hz);assert.equal(moves,8);
  assert.equal(safe,slot?moves*evadeTicks:0);
}
{
  const g=start(),[a,b]=g.fighters;
  use(g,0);use(g,4);assert(!a.action);advance(g,80);assert.equal(b.hp,100);
  use(g,2);assert(!press(g,4,-1));advance(g,1);assert(a.action&&!a.step);
}
{
  const g=start(),[a,b]=g.fighters;
  const s=use(g,1);release(g,s);advance(g,4);
  const launch=use(g,2);release(g,launch);
  assert.equal(g.stats[0].best,2);assert(b.lock>0);
  assert.equal(b.hp,100-s.move.damage-launch.move.damage-1-4);
  assert.equal(g.stats[0].bonusDamage,4);assert.equal(g.stats[0].followUps,1);
  advance(g,110);assert.equal(a.combo,0);
}
// The two progress bars read the same clock as impacts. Even the last
// simulation tick is shown as remaining time, never an early zero.
assert.equal(controlBonus,25);
assert.deepEqual([0,1,6,7,60,83].map(tenths),['0.0','0.1','0.1','0.2','1.0','1.4']);
function bind(g){
  release(g,use(g,1));advance(g,g.freeze);
}
// Two palm hits, lock, then storm. The fourth hit is still part of the
// same string, but the ordinary damage bonus never grows past +2.
{
  const g=start(),[a]=g.fighters;
  release(g,use(g,0));advance(g,g.freeze+a.cd[0]);
  release(g,use(g,0));advance(g,g.freeze+a.recovery);
  bind(g);
  assert.equal(a.combo,3);
  release(g,use(g,3));
  const hit=g.events.at(-1);
  assert.equal(hit.combo,4);assert.equal(g.stats[0].best,4);
  assert.equal(hit.damage,28);assert.equal(hit.bonus,6);
  advance(g,110);assert.equal(a.combo,0);
}
for(const {id,moves} of schools){
  const g=start(id),[a,b]=g.fighters;
  bind(g);
  assert.equal(b.lockDuration,moves[0].stun);assert.equal(b.lock,b.lockDuration);
  assert(b.lockDuration<=a.comboTime);
  assert(!g.stats[0].bonusDamage&&!g.stats[0].followUps);
  assert(!canFollowUp(quick,b.lock)&&!canFollowUp(moves[0],b.lock));
  assert(canFollowUp(moves[1],b.lock));
  if(!moves[2].damage)assert(!canFollowUp(moves[2],b.lock));
  release(g,use(g,2));
  const e=g.events.at(-1);
  assert(e.follow&&e.combo===2&&b.lock>0);
  assert.equal(e.bonus,Math.round(moves[1].damage*.25));
  assert.equal(e.damage,moves[1].damage+1+e.bonus);
  assert.equal(g.stats[0].bonusDamage,e.bonus);
}
// After seeing the bind land, the player has a quarter second for nova.
// It lands on tick 101 if pressed after 14 ticks, or at expiry after 15.
for(const delay of [0,14,15]){
  const g=start('flare'),[a,b]=g.fighters;
  bind(g);
  assert.equal(b.lock,102);assert.equal(a.kit[1].cd,348);
  advance(g,delay);
  assert.equal(canFollowUp(a.kit[3],b.lock),delay<15);
  release(g,use(g,3));
  const hit=g.events.at(-1);
  assert.equal(hit.bonus,delay<15?8:0);assert.equal(hit.damage,delay<15?40:31);
}
for(const delta of [-1,0,1]){
  const g=start(),[a,b]=g.fighters;
  bind(g);
  const m=a.kit[2];
  advance(g,b.lock-1-m.wind-m.reach+delta);
  assert.equal(canFollowUp(m,b.lock),delta<0);
  release(g,use(g,2));
  const hit=g.events.at(-1);
  assert.equal(hit.follow,delta<0);
  assert.equal(hit.bonus,delta<0?4:0);
  assert.equal(hit.damage,delta<0?22:18);
}
{
  const g=start('ember','volt'),[a,b]=g.fighters;
  stepDuel(g,{slot:1});release(g,b.action);
  assert.equal(a.lock,a.lockDuration);
  advance(g,g.freeze);
  stepDuel(g,{slot:2});release(g,b.action);
  assert.equal(g.stats[1].bonusDamage,4);assert.equal(g.stats[1].best,2);
  assert.equal(a.hp,70);
}
{
  const g=start('volt','volt'),[a,b]=g.fighters;
  press(g,1);stepDuel(g,{slot:1});release(g,a.action);
  assert(a.lock>0&&a.lock===b.lock);assert(!g.stats.some(s=>s.followUps));
  while(g.freeze)advance(g,1);
  advance(g,1);assert.equal(a.lock,a.lockDuration-1);assert.equal(b.lock,a.lock);
}
{
  const g=start('frost','veil'),[a,b]=g.fighters;
  bind(g);const hit=use(g,2);
  stepDuel(g,{slot:3});assert(!b.lock);
  release(g,hit);assert(!b.phase&&!g.stats[0].followUps&&!g.stats[0].bonusDamage);
}
{
  const g=start(),[a,b]=g.fighters;
  bind(g);release(g,use(g,0));
  assert(b.lock>0&&!g.stats[0].followUps&&!g.stats[0].bonusDamage);
}
for(const [hp,shield,extra] of [[19,0,1],[5,0,0],[60,26,0],[60,21,1]]){
  const g=start(),[a,b]=g.fighters;
  bind(g);b.hp=hp;b.shield=shield;b.ward=100;
  release(g,use(g,2));
  assert.equal(g.stats[0].bonusDamage,extra);
  assert.equal(g.stats[0].followUps,Number(shield<22));
}
// Same CPU decision, with only the remaining control time changed. A
// slower attack landing exactly on expiry loses to one that still fits.
for(const [id,left,slot] of [['volt',65,3],['volt',64,2],['tide',87,2],['tide',62,3],['flare',86,2]]){
  const g=start('frost',id,2);
  g.bot.seed=1;g.fighters[0].lock=left;
  assert.equal(decide(g)?.slot,slot);
  assert(canFollowUp(g.fighters[1].kit[slot],left,0));
}
{
  const g=start(),[a,b]=g.fighters;
  a.hp=88;g.tick=hz*roundSeconds-1;advance(g,1);
  assert.equal(g.winner,1);assert.equal(g.stage,'break');
  advance(g,g.wait);assert.equal(g.round,2);
  assert.deepEqual(g.wins,[0,1]);
  assert(g.fighters.every(f=>f.hp===100&&!f.action&&!f.step&&f.cd.every(x=>!x)));
}
{
  const g=start('volt','volt'),[a,b]=g.fighters;
  a.hp=b.hp=1;press(g,0);stepDuel(g,{slot:0});release(g,a.action);
  assert.equal(g.stage,'live');assert.equal(a.hp,1);assert.equal(b.hp,1);
  assert(g.tick>=hz*roundSeconds);
  advance(g,60);release(g,use(g,0));assert.equal(g.winner,0);
}
// Private inputs do not affect a CPU decision.
{
  const g=start('ember','veil',2),other=structuredClone(g);
  press(g,3);g.fighters[0].cd[4]=19;
  assert.deepEqual(decide(g),decide(other));assert.deepEqual(g.bot,other.bot);
}
assert.deepEqual(restorePrefs({hero:'switch',rank:3,rival:'<x>',record:{volt0:[4,1],x:[1,1]}}),restorePrefs());
const outcomes=new Set();
let total=0;
function replay(hero,rival,rank,seed){
  const prefs=restorePrefs({hero,rival,rank});
  const g=duel(prefs,seed);let previous=0;
  recordWin(prefs,g);assert.deepEqual(prefs.record,{});
  while(g.stage!=='done'&&g.clock<hz*200){
    const [me,cpu]=g.fighters;
    if(g.stage==='live'&&g.tick%19===1){
      const slot=[1,3,2].find(i=>!me.cd[i]);if(slot)press(g,slot);
    }
    if(g.tick%7===0&&cpu.action&&cpu.action.due-g.tick<=17&&!me.cd[4])press(g,4,g.round===1?-1:1);
    else if(g.tick%37===0&&cpu.action?.slot&&!me.cd[0])press(g,0);
    stepDuel(g);
    if(g.clock%31===0){
      for(const f of g.fighters){
        assert.equal(f.id,f.n?rival:hero);
        assert(f.hp>=0&&f.hp<=100);
        assert(Math.abs(f.x)<=.84&&f.z===(f.n?-post:post));
        assert(f.step||f.x===0);assert(f.palms>=0&&f.palms<=2);
      }
      assert(g.round>=previous&&g.round<=3);previous=g.round;
    }
  }
  assert.equal(g.stage,'done');assert.equal(g.wins[g.winner],2);
  for(const s of g.stats){
    assert(s.followUps<=s.hits&&s.bonusDamage<=s.damage);
    assert(!s.bonusDamage||s.followUps>0);
  }
  recordWin(prefs,g);recordWin(prefs,g);
  assert.deepEqual(restorePrefs(prefs).record[hero+rank],[Number(!g.winner),1]);
  const elapsed=g.clock;stepDuel(g);assert.equal(g.clock,elapsed);
  return [g.wins,g.stats,g.clock,g.serial];
}
for(const {id:a} of schools)for(const {id:b} of schools)for(let i=0;i<ranks.length;i++){
  const seed=9421+total++;
  const first=replay(a,b,i,seed);
  assert.deepEqual(first,replay(a,b,i,seed));outcomes.add(first[0].join('-'));
}
assert(outcomes.size>=2);
console.log('异能对决通过，18 招，'+total+' 组固定种子对局回放一致。');
