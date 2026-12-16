import assert from 'node:assert/strict';
import {semesters,byId,days,slots} from '../src/semester-data.js';
import {pageFor,siteFor,schedule} from '../src/year-courses.js';
import {events} from '../src/year-activities.js';
import {goal,restoreYear,chapters,markOf,examItems,questions,letters,canJoin,canStudy,stem,termNumber,graduate,turnover} from '../src/year-plan.js';
import {addMoment,affection,relation,scenesForTwo} from '../src/duet.js';
import {messageFrom,lastPage} from '../src/after-class.js';
import {matchSpot,manualPoint,savedSpots,catalogue} from '../src/blink-list.js';
assert.deepEqual(semesters.map(s=>s.sessions.length),[14,18,13,15,8,8,0]);
assert.equal(byId.size,76);assert.equal(events.ten.title,'大学十问');
assert.equal(examItems.length,5);assert.equal(questions.length,10);
assert.deepEqual([0,1,2].map(k=>Object.values(events).filter(e=>e.type===k).length),[2,6,4]);
assert.equal(markOf(examItems.map(q=>q.right)),5);
assert.equal(markOf(examItems.map(q=>(q.right+1)%3)),0);
assert.equal(new Set(byId.values().map(s=>s.name)).size,57);
assert.equal(new Set([...byId.values()].map(s=>pageFor(s).q)).size,76);
let unplaced=0,total=0;
const validate=p=>{
  for(const f of [p.title,p.q,p.note,...p.choices])assert(f?.length>0&&!f.includes('undefined'));
  assert.equal(new Set(p.choices).size,2);assert(p.choices[p.right]);total++;
};
for(const [i,t] of semesters.entries()){
  const actual=[];
  for(const s of t.sessions){
    assert.equal(i,termNumber(s.id));assert.equal(s.time,slots[s.start-1][0]+'–'+slots[s.end-1][1]);assert(schedule(s).includes(days[s.day-1]));
    assert(s.end>=s.start&&s.end<=13);assert(byId.has(s.id));
    validate(pageFor(s));
    for(let n=s.start;n<=s.end;n++){const pos=s.day+'-'+n;assert(!actual.includes(pos));actual.push(pos)}
    if(!s.room)unplaced++;
    assert(siteFor(s,n=>n));
  }
  for(const name of t.other)validate(pageFor({name}));
}
assert.equal(unplaced,3);assert.equal(total,79);
const bad=restoreYear({phase:'term',index:99,checked:'no',answers:[0,1,7,2],attended:['foo','大一上-1-1','大一上-1-1','大一下-1-1'],letters:{male:{question:-1,inscription:'x'.repeat(91)},female:{draftAt:23}},booking:'__proto__',enroute:'大三下-2-3'},events);
assert.equal(bad.index,0);assert.equal(bad.booking,'');assert.equal(bad.enroute,'');assert.equal(bad.checked,false);assert.equal(bad.letters.male.inscription.length,54);
assert.equal(bad.letters.female.draftAt,0);assert.deepEqual(bad.answers,[0,1]);assert.deepEqual(bad.attended,['大一上-1-1']);
assert.equal(goal(restoreYear(undefined,events)),'drill');
assert(!canStudy(bad,-1));assert(!canStudy(bad,7));
for(const route of [0,1]){
  let y=restoreYear({phase:'term',letters:{male:{question:4,inscription:'向前走'},female:{question:9,inscription:'再回头'}}},events);
  assert(letters(y).includes('向前走')&&letters(y).includes('再回头'));
  for(let i=0;i<6;i++){
    assert.equal(goal(y),'course');assert.equal(y.index,i);assert.equal(stem(y).name,chapters[i].feature);
    assert(canStudy(y,i));assert(!canStudy(y,i+1));assert(!turnover(y,0));
    const e=events[chapters[i].event];assert(!canJoin(y,e));assert.equal(e.from,i);
    y.attended.push(semesters[i].sessions.at(route?-1:0).id);
    assert(canJoin(y,e));assert.equal(goal(y),'event');
    y.visits.push(e.id);assert.equal(goal(y),'field');y.paths[i]=route;assert.equal(goal(y),'final');
    y.phase='holiday';assert(!canStudy(y,i+1));assert(!turnover(y,4));assert(turnover(y,route));
    y=restoreYear(JSON.parse(JSON.stringify(y)),events);
  }
  assert.equal(goal(y),'senior');assert.equal(y.index,6);assert(!canStudy(y,6));
  assert(Object.values(events).every(e=>canJoin(y,e)));assert(graduate(y,route));assert.equal(goal(y),'done');assert(!graduate(y,1-route));
}
const pair={relation:'open',log:[]};
function stamp(id,n){return addMoment(pair,'male',id,'记住今天',n,'大一上')}
assert.equal(stamp('chat:0',5),5);assert.equal(stamp('chat:0',5),0);
for(const s of scenesForTwo){assert(affection(pair)>=s.need);stamp('date:'+s.id,8)}
assert.equal(affection(pair),53);assert.equal(relation(pair),'心意未明');
const memories=new Set(),ends=new Set();
for(const branch of ['love','open','friend']){
  pair.relation=branch;memories.add(messageFrom({gender:'female',pair},0));ends.add(lastPage(pair));
}
assert.equal(memories.size,3);assert.equal(ends.size,3);
for(let i=0;i<50;i++)stamp('event:'+i,8);assert.equal(affection(pair),100);
const candidates=catalogue([['教学楼3',0,0,0]]);
assert(matchSpot(candidates[0],'教三'));assert(matchSpot(candidates[0],'J3'));
assert.deepEqual(savedSpots([[1,2,3],null,'x','in-exam',[Infinity,0,0],[1,2,3]]),[[1,2,3],'in-exam']);
assert.equal(manualPoint(1,2,3).pin.length,4);
console.log('PASS 76 meetings, 3 readings, 6 terms × 2 paths, 12 activities, 10 notes, 3 relationships, six outings, saved map points');
