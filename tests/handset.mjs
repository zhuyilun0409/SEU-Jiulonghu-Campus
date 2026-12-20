import assert from 'node:assert/strict';
import {byId,semesters} from '../src/semester-data.js';
import {events} from '../src/year-activities.js';
import {restoreYear} from '../src/year-plan.js';
import {meetings,rooms,hours,duration,classMemory} from '../src/handset/campus.js';
import {advanceDay,atTime,attending,basketCost,brief,classUpdate,clean,closeMeeting,conflict,attendSession,current,end,
  finishSession,minute,nextSession,openMotion,propose,ready,receiptCount,restoreHandset,rollMeeting,roomUse,start,syncWeek,
  tickClock,time,timetable,today,transact,unread,weekDay,weekday} from '../src/handset/model.js';

const session=(phase='term',index=0,stage=3)=>{
  const term={stage,year:restoreYear({phase,index},events)};
  return {gender:'male',hour:7.5,cycle:true,term,handset:restoreHandset(null,term)};
};
const roundTrip=s=>restoreHandset(JSON.parse(JSON.stringify(s.handset)),s.term);
const notice=(state,n=0,place=0,note='')=>propose(state,state.handset.day,hours[n],place,note);

assert.equal(weekDay(0),'周一');
assert.equal(weekday(7),1);
assert.equal(weekDay(13),'周日');
assert.equal(time(minute(17+35/60)),'17:35');
assert.equal(atTime({day:7,at:745},6),'明天 12:25');
assert.equal(atTime({day:7,at:745},0),'下周一 12:25');
assert.equal(clean('x\u0000\na '),'x  a');
assert.equal([...clean('👋'.repeat(57))].length,48);
assert.deepEqual(hours,[745,1055,1140]);
assert.equal(rooms.length,2);
assert.equal(meetings.length,8);
let lessons=0,clashes=0;
for(const [index,term] of semesters.entries()){
  const s=session(index<6?'term':'senior',index),p=s.handset;
  assert.equal(current(s.term),index<6?term:null);
  for(let day=0;day<7;day++){
    p.day=day;
    const list=timetable(s.term,day+1);
    assert.equal(list.length,term.sessions.filter(c=>c.day===day+1).length);
    for(const c of list){
      lessons++;
      s.hour=start(c)/60;
      assert.equal(attending(s),c);
      assert.equal(today(s),c);
      assert.equal(time(start(c)),c.time.slice(0,5));
      assert.equal(time(end(c)),c.time.slice(-5));
      s.hour=end(c)/60;
      assert.notEqual(attending(s),c);
      p.reminders.push(c.id);
    }
    for(const at of hours){
      s.hour=7;
      const clash=list.find(c=>start(c)<at+duration&&end(c)>at);
      assert.equal(conflict(s.term,day,at),clash);
      if(clash)clashes++;
      assert.equal(propose(s,day,at,1),!clash);
      p.meet=null;
    }
  }
  assert.deepEqual(roundTrip(s),p);
}
assert.equal(lessons,76);assert(clashes>0);
// A room reservation doesn't advance the clock. Travelling, joining a
// session already in progress, and completing it have distinct effects.
for(const [i,t] of semesters.entries())for(const c of t.sessions){
  const s=session('term',i);
  attendSession(s,c);
  assert.deepEqual([weekday(s.handset.day),minute(s.hour)],[c.day,start(c)]);
  const day=s.handset.day;
  s.hour+=(1.5/60);
  const arrival=s.hour;
  attendSession(s,c);
  assert.equal(s.hour,arrival);
  finishSession(s,c);
  assert.deepEqual([s.handset.day,minute(s.hour)],[day,end(c)]);
  assert(!nextSession(s,c).live);
  attendSession(s,c);
  assert.deepEqual([s.handset.day,minute(s.hour)],[day+7,start(c)]);
}
for(const e of Object.values(events)){
  const s=session();
  assert.equal(e.time,time(e.at)+' – '+time(e.until));
  assert(!nextSession(s,e).live);
  attendSession(s,e);
  assert.equal(minute(s.hour),e.at);
  assert(nextSession(s,e).live);
  s.hour=(e.until-.5)/60;
  attendSession(s,e);
  assert.equal(s.hour,(e.until-.5)/60);
  finishSession(s,e);
  assert.equal(minute(s.hour),e.until);
  assert(!nextSession(s,e).live);
  attendSession(s,e);
  assert.deepEqual([s.handset.day,minute(s.hour)],[1,e.at]);
}
{
  const s=session();
  assert(notice(s));
  s.hour=952/60;
  attendSession(s,events.life);
  assert.equal(s.handset.day,1);
  assert.equal(s.handset.meet.day,7);
  assert.equal(minute(s.hour),740);
  assert.deepEqual(roundTrip(s),s.handset);
}
console.log('PASS 76 weekly sessions, 12 academy windows, end boundaries, meeting rollover');
{
  const s=session('drill'),p=s.handset;
  assert.equal(p.day,2);
  assert.equal(classUpdate(s.term,p),'');
  p.minutes.push({id:0,vote:1,place:0,at:745,day:1});
  assert.equal(classUpdate(s.term,p),'drill-assembly');
  assert(unread(s.term,p).includes('drill-assembly'));
  p.read.push('drill-assembly');
  assert(!unread(s.term,p).includes('drill-assembly'));
  s.term.year.drill=2;syncWeek(s.term,p);assert.equal(p.day,3);
  assert.equal(classUpdate(s.term,p),'exam-notice');
  assert(unread(s.term,p).includes('exam-notice'));
  p.read.push('exam-notice');p.examPosted=true;
  s.term.year.phase='exam';syncWeek(s.term,p);assert.equal(p.day,3);
  assert.equal(classUpdate(s.term,p),'exam-notice');
  assert(!unread(s.term,p).includes('exam-notice'));
  assert.equal(roundTrip(s).examPosted,true);
  s.term.year.checked=true;assert.equal(classUpdate(s.term,p),'');
  s.term.year.phase='finish';syncWeek(s.term,p);assert.equal(p.day,1);
  s.term.year.phase='term';syncWeek(s.term,p);assert.equal(p.day,0);
  p.sharedLesson=semesters[0].sessions[0].id;
  assert.equal(roundTrip(s).sharedLesson,p.sharedLesson);
  s.term.year.phase='holiday';syncWeek(s.term,p);assert.equal(p.sharedLesson,'');
  assert.equal(restoreHandset({sharedLesson:semesters[3].sessions[0].id},s.term).sharedLesson,'');
}
for(const phase of ['drill','finish','holiday','senior','done']){
  const s=session(phase);
  assert.equal(today(s),undefined);assert.equal(attending(s),null);
}
{
  const s=session('exam');
  assert.equal(roomUse(s,'211',3,1110),'英语分级考试');
  assert.equal(roomUse(s,'211',3,1230),'');
  assert(!notice(s,2,1));
  assert(notice(s,1,1));
  assert.equal(roomUse(s,'109',s.handset.day,1055),'本班班会');
  assert.equal(roomUse(s,'109',s.handset.day,1080),'');
  assert(roomUse(s,'109',s.handset.day,1040,25));
  assert(!roomUse(s,'109',s.handset.day,1030,25));
  const withExam=restoreHandset({meet:{...s.handset.meet,at:1140}},s.term);
  assert.notEqual(withExam.meet.at,1140);
}
{
  const s=session(),p=s.handset;
  s.hour=23.99999;s.cycle=false;tickClock(s,.01);
  assert.equal(p.day,0);s.cycle=true;tickClock(s,.01);
  assert.equal(p.day,1);assert.equal(minute(s.hour),0);
  assert.equal(roomUse(s,'103',p.day,510),'微积分');
  assert.equal(roomUse(s,'109',p.day,605),'线性代数');
  s.hour=20;assert(!notice(s,1));assert(!notice(s,2));
  s.hour=11;
  assert(!propose(s,p.day,670,0));
  assert(!propose(s,p.day,745,100));
  assert(!propose(s,p.day+8,745,0));
  assert(notice(s,0,1,'<img> & 地图'));assert(!notice(s,0,0));
  assert.equal(roundTrip(s).meet.line,'<img> & 地图');
  const m=p.meet;m.route=true;m.task=2;
  assert.equal(rollMeeting(s),false);
  s.hour=770/60;
  assert(rollMeeting(s));assert.equal(m.day,8);assert(ready(m));assert(!m.called);
  attendSession(s,semesters[0].sessions.find(c=>c.day===4));assert.equal(p.day,3);
  assert.equal(m.day,8);assert(!rollMeeting(s));
  advanceDay(s,5);assert.equal(p.day,8);
  advanceDay(s);assert.equal(m.day,15);
  s.term.year.phase='holiday';syncWeek(s.term,p);
  assert.equal(m.day,0);assert.equal(p.day,0);assert.equal(brief(s.term),'大一寒假');
}
{
  const s=session(),p=s.handset;
  assert(notice(s));
  Object.assign(p.meet,{called:true,roll:1,task:2,route:true,startedOn:p.key});
  s.hour=21.5;
  assert(!rollMeeting(s));
  advanceDay(s,2);
  assert.deepEqual(roundTrip(s).meet,p.meet);
  assert.equal(atTime(p.meet,p.day),'待继续 12:25');
  p.meet.roll=2;
  assert(closeMeeting(s,0));
  assert.equal(s.hour,21.5);
  assert.equal(p.day,2);
}
for(const vote of [0,1]){
  const s=session('drill',0,0),p=s.handset;
  assert.equal(brief(s.term),'入学报到');
  assert.equal(unread(s.term,p).length,4);
  for(let i=0;i<meetings.length;i++){
    if(i){
      s.term.stage=3;
      s.term.year=restoreYear({phase:i===7?'senior':'term',index:i-1},events);
      syncWeek(s.term,p);
    }
    s.hour=9;s.gender=i%2?'female':'male';
    const story=JSON.stringify(s.term);
    assert.equal(openMotion(s.term,p),i);
    assert.equal(classMemory(s,i),'');
    assert(notice(s,0,i%2,'第 '+i+' 次讨论'));
    const m=p.meet;
    assert.equal(receiptCount(m),4);assert(!ready(m));assert(!closeMeeting(s,vote));
    m.route=true;assert.equal(receiptCount(m),5);
    m.task=vote+1;assert.equal(receiptCount(m),6);assert(ready(m));
    assert(!closeMeeting(s,vote));m.called=true;m.startedOn=p.key;m.roll=1;
    assert.deepEqual(roundTrip(s).meet,m);assert(!closeMeeting(s,vote));
    m.roll=2;assert(!closeMeeting(s,2));assert(closeMeeting(s,vote));
    assert(!closeMeeting(s,vote));assert.equal(p.minutes.length,i+1);
    assert.equal(p.minutes.at(-1).vote,vote);
    assert(classMemory(s,i).length>10);
    assert.equal(minute(s.hour),m.at+duration);
    assert.equal(JSON.stringify(s.term),story);
    assert.equal(p.meet,null);assert.equal(openMotion(s.term,p),-1);
    assert.deepEqual(roundTrip(s),p);
  }
  assert(!notice(s,1));
  assert.equal(restoreHandset({...p,minutes:[...p.minutes,...p.minutes]},s.term).minutes.length,8);
}
{
  const s=session(),p=s.handset;
  assert.equal(p.balance,120);assert(!transact(s,'无效消费',-121));assert.equal(p.ledger.length,0);
  assert(!transact(s,'无效消费',-1.5));assert(!transact(s,'无效消费',Infinity));
  assert.equal(basketCost(['方格本','黑色中性笔','鲜牛奶']),11);
  assert(transact(s,'食堂',-8));assert.equal(p.balance,112);
  assert(transact(s,'超市',-11));assert(transact(s,'模拟充值',50));assert.equal(p.balance,151);
  for(let i=0;i<30;i++)transact(s,'测试 '+i,1);
  assert.equal(p.ledger.length,18);assert.equal(p.ledger[0].item,'测试 29');
  assert.deepEqual(roundTrip(s),p);
  p.lost=2;p.replies=[{thread:0,text:'图书馆',stamp:'周一 12:25',by:'male'}];
  assert.deepEqual(roundTrip(s),p);
  const damaged=restoreHandset({meet:{id:-1},day:-5,reminders:[...byId.keys(),'不存在'],minutes:[null,1,{}],
    messages:[false,1,{who:300,a:'不存在',q:0}],balance:-1,ledger:[{},null],lost:-1,stars:['a','a'],dark:'bad'},s.term);
  assert.equal(damaged.balance,120);assert.equal(damaged.meet,null);assert.equal(damaged.lost,0);
  assert.equal(damaged.messages.length,0);assert.equal(damaged.minutes.length,0);
  assert.equal(damaged.reminders.length,76);assert.equal(damaged.dark,'auto');
  assert.deepEqual(damaged.stars,['a']);assert(damaged.day>=0);
}
console.log('PASS phone · 76 lessons, '+clashes+' conflicts, 8 meetings × 2 votes, exam, calendars, rollover, notices, receipts, balance, restoration');

{
  const {pictureKey,pictureRef,loadShots,keepShots}=await import('../src/handset/album.js');
  const state=session('senior',6),p=state.handset;
  const photos=Array.from({length:24},(_,i)=>({url:'data:image/jpeg;base64,AAA=',caption:'现场 '+i}));
  assert.equal(loadShots(photos).length,15);
  assert.equal(loadShots([{url:'bad',caption:''},{url:photos[0].url+'"',caption:''},null,{},false]).length,0);
  let stored=[];
  for(let i=0;i<8;i++){
    assert(notice(state));
    const photo=pictureKey(photos[i]);
    Object.assign(p.meet,{photo,route:true,task:1,called:true,roll:2});
    assert.equal(roundTrip(state).meet.photo,photo);
    stored=keepShots([photos[i],...stored],p);
    assert(closeMeeting(state,0));
    state.hour=9;
  }
  p.sharedPhoto=pictureKey(photos[8]);
  for(const item of photos.slice(8))stored=keepShots([item,...stored],p);
  assert.equal(stored.length,15);
  assert.deepEqual(stored.slice(0,6),photos.slice(-6).reverse());
  const reload=loadShots(JSON.parse(JSON.stringify(stored))).map(pictureKey);
  const restored=roundTrip(state);
  assert(restored.minutes.every(m=>reload.includes(m.photo)));
  assert(reload.includes(restored.sharedPhoto));
  assert.equal(pictureRef('unsafe <data>'),'');
  p.sharedPhoto='';
  assert.equal(keepShots(stored,p).length,14);
  console.log('PASS gallery · six recent, eight class records, one group photo, restoration and withdrawal');
}
