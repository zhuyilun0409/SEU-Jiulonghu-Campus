import {pictureRef} from './album.js';
import {days,semesters,slots,byId} from '../semester-data.js';
import {phaseName,goal} from '../year-plan.js';
import {meetings,rooms,feeds,hours,duration,contacts} from './campus.js';

export const brief=t=>t.stage<3?'入学报到':phaseName(t.year);
export const weekKey=t=>t.stage<3?'arrival':t.year.phase==='drill'&&t.year.drill===2?'drill-paper':t.year.phase+'-'+t.year.index;
// The opening chapters have named dates. Academic weeks begin on Monday.
export const firstDay=t=>t.stage<3?1:t.year.phase==='drill'?(t.year.drill===2?3:2):t.year.phase==='exam'?3:t.year.phase==='finish'?1:0;
export const current=t=>t.stage===3&&t.year.phase==='term'?semesters[t.year.index]:null;
export const timetable=(t,d)=>current(t)?.sessions.filter(s=>s.day===d)||[];
export const toMinutes=t=>Number(t.slice(0,2))*60+Number(t.slice(3,5));
export const start=s=>toMinutes(slots[s.start-1][0]);
export const end=s=>toMinutes(slots[s.end-1][1]);
export const minute=h=>Math.floor(h*60+.000001)%1440;
export const time=m=>[Math.floor(m/60)%24,m%60].map(v=>String(v).padStart(2,'0')).join(':');
export const weekday=d=>d%7+1;
export const weekDay=d=>days[d%7];
export const atTime=(m,now)=>[m.startedOn?'待继续':m.day===now?'今天':m.day===now+1?'明天':Math.floor(m.day/7)>Math.floor(now/7)?'下周'+weekDay(m.day).slice(-1):weekDay(m.day),time(m.at)].join(' ');
export const overlap=(a,b,c,d)=>a<d&&b>c;
export function conflict(t,day,at){
  if(t.stage===3&&t.year.phase==='exam'&&overlap(at,at+duration,1110,1230))return {name:'英语分级考试'};
  return timetable(t,weekday(day)).find(s=>overlap(start(s),end(s),at,at+duration));
}
// The actual class schedule wins over ambient lessons. The three rooms
// match the doors and blackboards in the navigable classroom building.
export function roomUse(state,number,day,at,span=1){
  const {term,handset:{meet}}=state;
  const during=(a,b)=>overlap(at,at+span,a,b);
  if(number==='109'&&meet?.place===1&&day===meet.day&&during(meet.at,meet.at+duration))return '本班班会';
  if(number==='211'&&term.stage===3&&term.year.phase==='exam'&&during(1110,1230))return '英语分级考试';
  const lesson=timetable(term,weekday(day)).find(s=>s.room==='教一-'+number&&during(start(s),end(s)));
  if(lesson)return lesson.name;
  if(current(term)&&weekday(day)<=5){
    if(number==='103'&&during(480,575))return '微积分';
    if(number==='109'&&during(590,685))return '线性代数';
    if(number==='211'&&during(840,935))return '英语练习';
  }
  return '';
}
export const agendaId=t=>t.stage<3?0:['term','holiday','senior','done'].includes(t.year.phase)?Math.min(7,t.year.index+1):0;
export function openMotion(t,p){
  const recent=agendaId(t),ready=i=>!p.minutes.some(r=>r.id===i);
  if(p.meet)return p.meet.id;
  if(ready(recent))return recent;
  return meetings.findIndex((_,i)=>i<=recent&&ready(i));
}
export const storyId=t=>t.stage<3?'s'+t.stage:t.year.index+'-'+goal(t.year)+'-'+t.year.drill;
export const today=(state)=>timetable(state.term,weekday(state.handset.day)).find(s=>end(s)>minute(state.hour));
export const attending=state=>{
  const s=today(state);
  return s&&start(s)<=minute(state.hour)?s:null;
};
export const clean=(v,n=48)=>typeof v==='string'?Array.from(v.replace(/[\u0000-\u001F\u007F]/g,' ').trim()).slice(0,n).join(''):'';
const between=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b;
const scrub=(v,a,b,fallback=0)=>between(v,a,b)?v:fallback;
const list=v=>Array.isArray(v)?v:[];
const cleanSet=(v,test,limit=60)=>[...new Set(list(v).filter(test))].slice(-limit);
export const receiptCount=m=>m?4+Number(m.route)+Number(!!m.task):0;
export const ready=m=>!!(m?.route&&m.task);
const gender=g=>g==='female'?'female':'male';
function validMeeting(m){
  if(!m||!between(m.id,0,meetings.length-1)||!between(m.place,0,rooms.length-1)||!hours.includes(m.at)||!between(m.day,0,1000000))return null;
  return {id:m.id,place:m.place,at:m.at,day:m.day,by:gender(m.by),line:clean(m.line),
    startedOn:clean(m.startedOn,24),photo:pictureRef(m.photo),route:m.route===true,task:scrub(m.task,0,2),called:m.called===true,roll:scrub(m.roll,0,2)};
}
export function restoreHandset(raw,t){
  const r=raw||{},minutes=[],ids=new Set();
  for(const row of list(r.minutes)){
    const m=validMeeting(row);
    if(!m||m.id>agendaId(t)||ids.has(m.id)||!between(row.vote,0,1))continue;
    ids.add(m.id);minutes.push({...m,vote:row.vote});
  }
  let meet=validMeeting(r.meet);
  if(meet&&(meet.id>agendaId(t)||ids.has(meet.id)))meet=null;
  if(meet&&!ready(meet)){meet.called=false;meet.roll=0;meet.startedOn=''}
  if(meet?.roll&&!meet.startedOn)meet.startedOn=weekKey(t);
  const ledger=list(r.ledger).filter(l=>l&&clean(l.item)&&between(l.value,-10000,10000))
    .slice(0,18).map(l=>({item:clean(l.item,54),stamp:clean(l.stamp,27),value:l.value}));
  const messages=list(r.messages).filter(m=>m&&between(m.who,-2,contacts.length-1)&&between(m.q,0,2)&&clean(m.a,115))
    .slice(-36).map(m=>({who:m.who,q:m.q,a:clean(m.a,115),stamp:clean(m.stamp,28),by:gender(m.by)}));
  const replies=list(r.replies).filter(m=>m&&between(m.thread,0,3)&&clean(m.text,64)).slice(-12)
    .map(m=>({thread:m.thread,text:clean(m.text,64),by:gender(m.by),stamp:clean(m.stamp,18)}));
  const lesson=current(t)?.sessions.find(s=>s.id===r.sharedLesson)?.id||'';
  const p={examPosted:r.examPosted===true,sharedPhoto:pictureRef(r.sharedPhoto),sharedLesson:lesson,lost:scrub(r.lost,0,3),replies,key:clean(r.key,24)||weekKey(t),day:scrub(r.day,0,999980,firstDay(t)),meet,minutes,ledger,messages,
    balance:scrub(r.balance,0,1000000,120),read:cleanSet(r.read,x=>typeof x==='string'&&x.length<60),
    likes:cleanSet(r.likes,x=>between(x,0,feeds.length-1)),
    reminders:cleanSet(r.reminders,id=>byId.has(id),76),study:scrub(r.study,0,2),quiet:r.quiet===true,
    dark:['light','dark','auto'].includes(r.dark)?r.dark:'auto',
    starredGames:cleanSet(r.starredGames,n=>typeof n==='string'&&n.length<24),
    recentGames:cleanSet(r.recentGames,n=>typeof n==='string'&&n.length<24,8),
    sent:cleanSet(r.sent,id=>typeof id==='string'&&id.length<60),stars:cleanSet(r.stars,n=>typeof n==='string'&&n.length<20,4)};
  syncWeek(t,p);
  if(p.meet&&!p.meet.startedOn){
    const m=p.meet;
    if(m.day<p.day||m.day>p.day+7)m.day=p.day;
    if(conflict(t,m.day,m.at)){m.at=hours[0];m.called=false}
    if(m.day!==p.day)m.called=false;
  }
  return p;
}
export function syncWeek(t,p){
  const key=weekKey(t);
  if(p.key===key)return;
  p.key=key;p.day=firstDay(t);
  p.sharedLesson='';
  // Keep a pending class decision across chapter changes. Never force a
  // story transition and never schedule a meeting across an actual lesson.
  if(p.meet&&!p.meet.startedOn){
    p.meet.day=p.day;
    if(conflict(t,p.day,p.meet.at))p.meet.at=hours[0];
    p.meet.called=false;
  }
}
export function rollMeeting(state){
  const p=state.handset,m=p.meet;
  if(!m||m.startedOn)return false;
  if(m.day>p.day||m.day===p.day&&minute(state.hour)<m.at+duration)return false;
  // Missed appointments repeat on the same weekday, preserving replies.
  m.day=p.day+(m.day-p.day+6)%7+1;
  m.called=false;
  return true;
}
// The semester is advanced only by story actions. The weekday follows
// natural clock rollover, not the pause menu's manual lighting slider.
export function tickClock(state,dt){
  if(!state.cycle)return;
  state.hour+=dt/90;
  if(state.hour>=24){state.hour-=24;advanceDay(state)}
}
export function advanceDay(state,days=1){
  const p=state.handset;
  p.day+=days;
  if(p.meet&&!p.meet.startedOn){
    while(p.meet.day<p.day)p.meet.day+=7;
    p.meet.called=false;
  }
}
// The timetable repeats weekly. Academy events and past-term replays have
// no assigned weekday. Joining an ongoing session keeps the current time.
export function nextSession(state,s){
  const {day}=state.handset,now=minute(state.hour);
  const at=s.at??start(s),until=s.until??end(s);
  const weekly=s.day&&current(state.term)?.sessions.includes(s);
  let offset=weekly?(s.day-weekday(day)+7)%7:0;
  if(!offset&&now>=until)offset=weekly?7:1;
  return {day:day+offset,at,until,live:!offset&&now>=at};
}
export function sessionHint(state,s){
  const slot=nextSession(state,s);
  return slot.live?'正在进行，完成后到 '+time(slot.until):'下一场 · '+atTime(slot,state.handset.day);
}
export function attendSession(state,s){
  const slot=nextSession(state,s);
  if(slot.live)return;
  if(slot.day>state.handset.day)advanceDay(state,slot.day-state.handset.day);
  state.hour=slot.at/60;
  rollMeeting(state);
}
export function finishSession(state,s){
  state.hour=Math.max(state.hour,(s.until??end(s))/60);
  rollMeeting(state);
}
export function propose(state,day,at,place,line=''){
  const p=state.handset,id=openMotion(state.term,p);
  if(id<0||p.meet||!between(day,p.day,p.day+7)||!hours.includes(at)||!rooms[place]||!Number.isInteger(place))return false;
  if(day===p.day&&at<minute(state.hour)||conflict(state.term,day,at))return false;
  p.meet={id,place,at,day,startedOn:'',photo:'',line:clean(line),by:state.gender,route:false,task:0,called:false,roll:0};
  return true;
}
export function closeMeeting(state,vote){
  const p=state.handset,m=p.meet;
  if(!ready(m)||!m.called||m.roll!==2||!between(vote,0,1)||p.minutes.some(v=>v.id===m.id))return false;
  p.minutes.push({...m,vote});p.meet=null;
  if((!m.startedOn||m.startedOn===p.key)&&p.day===m.day&&minute(state.hour)<m.at+duration)state.hour=(m.at+duration)/60;
  return true;
}
export function transact(state,item,value){
  const p=state.handset;
  if(!p||!Number.isInteger(value)||value===0||Math.abs(value)>10000||p.balance+value<0||p.balance+value>1000000)return false;
  p.balance+=value;
  p.ledger.unshift({stamp:brief(state.term)+' · '+weekDay(p.day)+' '+time(minute(state.hour)),item:clean(item,54),value});
  p.ledger.length=Math.min(p.ledger.length,18);return true;
}
export const mealPrices={'鸡排饭':12,'番茄炒蛋':7,'牛肉面':13,'小馄饨':8,'时蔬饭':6,'红烧肉饭':14};
const goodsPrices={'方格本':4,'黑色中性笔':2,'便签纸':3,'全麦吐司':7,'燕麦片':10,'牛角包':5,'海盐饼干':5,'话梅糖':4,'小麻花':5,'抽纸':3,'洗衣液':14,'牙刷':5,'乌龙茶':4,'鲜牛奶':5,'酸奶':4};
export const basketCost=items=>items.reduce((sum,i)=>sum+(goodsPrices[i]||3),0);
export const threadId=m=>'class-'+m.id+'-'+m.day+'-'+m.route+'-'+m.task;
export function classUpdate(t,p){
  if(t.stage!==3)return '';
  const y=t.year;
  if(y.phase==='exam'&&y.checked)return '';
  if(y.phase==='exam'||y.phase==='drill'&&y.drill===2)return 'exam-notice';
  if(y.phase==='drill'&&p.minutes.some(m=>m.id===0))return 'drill-assembly';
  return '';
}
export function unread(t,p){
  const keys=[storyId(t),'dorm','friend'],update=classUpdate(t,p);
  if(update)keys.push(update);
  if(p.meet)keys.push(threadId(p.meet));
  else if(openMotion(t,p)>=0)keys.push('intro-'+openMotion(t,p));
  if(p.minutes.length)keys.push('recap-'+p.minutes.length);
  return keys.filter(key=>!p.read.includes(key));
}
