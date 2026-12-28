import assert from 'node:assert/strict';
import {campusSchools,restorePrefs,kit,canFollowUp} from '../src/duel/powers.js';
import {moveTip} from '../src/duel/notes.js';
import {validPower} from '../src/duel/versus.js';
import {duel,press,skipIntro,stepDuel} from '../src/duel/battle.js';
import {readFileSync} from 'node:fs';

assert.equal(campusSchools.length,8);
assert(validPower('information')&&validPower('electronics'));
// Two schools use a nova, but their setup moves have different names.
const computer=campusSchools.find(s=>s.id==='computer');
assert.doesNotMatch(moveTip(computer.moves[1]),/黏弹/);
assert.equal(new Set(campusSchools.map(s=>s.id)).size,campusSchools.length);
assert.equal(new Set(campusSchools.flatMap(s=>s.moves.map(m=>m.name))).size,24);
for(const school of campusSchools){
  assert.equal(school.moves.length,3);
  assert(school.faculty&&school.color&&school.tone);
  assert(school.moves.every(m=>m.visual));
  assert(school.moves.every(m=>m.role&&m.brief&&!m.brief.includes(m.name)),school.id+' distinct skill copy');
  assert(school.moves[0].stun>0);
  assert(school.moves[1].damage>school.moves[0].damage);
  assert.equal(kit(school.id).length,5);
  const prefs=restorePrefs({category:'campus',hero:school.id,rival:'math',rank:2});
  assert.equal(prefs.category,'campus');
  assert.equal(prefs.hero,school.id);
}

function run(hero,slot,impact=true){
  const g=duel({category:'campus',hero,rival:'computer',rank:1},42);
  skipIntro(g);
  assert(press(g,slot));
  let guard=0;
  while((impact?!g.events.some(e=>e.tag==='impact'&&e.source===0):
    (g.fighters[0].queue||g.fighters[0].action))&&guard++<160)stepDuel(g);
  if(impact)assert(g.events.some(e=>e.tag==='impact'&&e.source===0));
  return g;
}
for(const school of campusSchools){
  const bind=run(school.id,1), damage=run(school.id,2), trait=run(school.id,3,false);
  const [a,b]=bind.fighters;
  assert.equal(b.lock,school.moves[0].stun,school.id+' control duration');
  assert.equal(a.id,school.id);
  assert(damage.stats[0].hits>0,school.id+' damage hit');
  assert(school.moves[2].kind==='jam'&&trait.fighters[1].jam>0||
    school.moves[2].kind==='anchor'&&trait.fighters[1].anchor>0||
    school.moves[2].kind==='pierce'&&trait.fighters[0].pierce>0||
    school.moves[2].kind==='ward'&&trait.fighters[0].shield>0||
    school.moves[2].kind==='boost'&&trait.fighters[0].boost>0||
    school.moves[2].kind==='phase'&&trait.fighters[0].phase>0||
    school.moves[2].kind==='reflect'&&trait.fighters[0].reflect>0||
    school.moves[2].kind==='recharge'&&trait.fighters[0].reset>0,school.id+' trait');
  assert(canFollowUp(school.moves[1],b.lock));
}

assert.equal(campusSchools.filter(s=>s.moves[2].kind==='ward').length,0,'campus traits should not repeat shields');

// The campus traits have distinct, deterministic combat effects.
const electronics=duel({category:'campus',hero:'electronics',rival:'computer',rank:1},7);
electronics.peer={seat:0};skipIntro(electronics);assert(press(electronics,3));
for(let i=0;i<40&&!electronics.fighters[0].reflect;i++)stepDuel(electronics);
assert(electronics.fighters[0].reflect>0);
assert(press(electronics,2,0,1));
for(let i=0;i<100&&!electronics.events.some(e=>e.tag==='reflect');i++)stepDuel(electronics);
assert(electronics.events.some(e=>e.tag==='reflect'),'electronics reflect');

const math=duel({category:'campus',hero:'math',rival:'computer',rank:1},8);
math.peer={seat:0};skipIntro(math);assert(press(math,1));
for(let i=0;i<100;i++)stepDuel(math);
const beforeReset=math.fighters[0].cd[1];assert(beforeReset>0);
assert(press(math,3));
for(let i=0;i<100&&!math.fighters[0].reset;i++)stepDuel(math);
assert(math.fighters[0].reset>0&&math.fighters[0].cd[1]<beforeReset&&math.fighters[0].palms===2,'math reset');

const jam=duel({category:'campus',hero:'computer',rival:'math',rank:1},9);
jam.peer={seat:0};skipIntro(jam);assert(press(jam,3));
for(let i=0;i<80&&!jam.fighters[1].jam;i++)stepDuel(jam);
assert(jam.fighters[1].jam>0&&press(jam,3,0,1)===false,'computer jam');

const anchor=duel({category:'campus',hero:'architecture',rival:'math',rank:1},10);
anchor.peer={seat:0};skipIntro(anchor);assert(press(anchor,3));
for(let i=0;i<80&&!anchor.fighters[1].anchor;i++)stepDuel(anchor);
assert(anchor.fighters[1].anchor>0&&press(anchor,4,-1,1)===false,'architecture anchor');

const pierce=duel({category:'campus',hero:'materials',rival:'frost',rank:1},11);
pierce.peer={seat:0};skipIntro(pierce);pierce.fighters[1].shield=26;pierce.fighters[1].ward=240;
assert(press(pierce,3));for(let i=0;i<80&&!pierce.fighters[0].pierce;i++)stepDuel(pierce);
assert(pierce.fighters[0].pierce>0&&press(pierce,2));
for(let i=0;i<120&&!pierce.events.some(e=>e.tag==='shatter');i++)stepDuel(pierce);
assert(pierce.events.some(e=>e.tag==='shatter')&&pierce.fighters[1].shield===0,'materials pierce');

const html=readFileSync('output/九龙湖来信.html','utf8');
assert(html.includes('\\u6821\\u56ED\\u4E13\\u4E1A'));
for(const s of campusSchools)assert(readFileSync('src/duel/powers.js','utf8').includes(s.name),s.name+' missing from source');
console.log('PASS campus abilities',campusSchools.map(s=>s.name).join('、'));
