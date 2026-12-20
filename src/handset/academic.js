import {byId,semesters,days} from '../semester-data.js';
import {canStudy,canJoin,termNumber,chapters,goal} from '../year-plan.js';
import {pageFor,venue,siteFor} from '../year-courses.js';
import {events} from '../year-activities.js';
import {brief,weekday,weekDay,minute,time,start,end,current,timetable,advanceDay,atTime,rollMeeting,sessionHint} from './model.js';
import {meetings,rooms} from './campus.js';
import {btn,detail,group,title,tag,act,pair,panel,esc,hint,line,icon,options} from './ui.js';

export function studyDesk(ctx,ui){
  const {state,hall,save,places}=ctx,t=state.term,y=t.year,p=state.handset;
  const access=s=>!!s&&t.stage===3&&canStudy(y,termNumber(s.id));
  const available=e=>t.stage===3&&canJoin(y,e);
  const subject=s=>s.name.startsWith('体育')?3:s.start>=11?2:s.start>=6?1:0;
  const place=s=>siteFor(s,name=>places.find(point=>point[0]===name)||ui.pins.teaching);
  function lessons(sessions,live=false){
    return sessions.map(s=>{
      const now=live&&minute(state.hour)>=start(s)&&minute(state.hour)<end(s);
      return btn('lesson:'+s.id,`<span class="h-block h-t${subject(s)}"><b>${s.time.slice(0,5)}</b><small>${s.time.slice(-5)}</small></span>
      <span class="h-grow"><b>${esc(s.name)}</b><small>${esc(venue(s))}　·　${esc(s.period)}</small></span>${now?tag('课中'):y.attended.includes(s.id)?icon('CheckCircle2'):p.reminders.includes(s.id)?icon('Bell'):icon('ChevronRight')}`,'h-line');
    }).join('');
  }
  function schedule(i,d){
    const term=semesters[i]||semesters[y.index],live=term===current(t);
    const on=d||weekday(p.day),list=term.sessions.filter(s=>s.day===on);
    const weekly=i<6?`<div class="h-week">${days.map((day,k)=>{
      const has=term.sessions.some(s=>s.day===k+1);
      return btn('dow:'+i+':'+(k+1),`<small>周</small><b>${day[1]}</b>${has?'<i></i>':''}`,'',`aria-pressed="${on===k+1}" aria-label="${day}"`);
    }).join('')}</div>`:'';
    return panel(options(semesters.map(v=>v.label),i,'sem','h-sem'),weekly)+
      title(i===6?'自由学年':days[on-1]+'　·　'+list.length+' 堂课',tag(live?'本学期':i>y.index||!access(term.sessions[0])?'预览':'回顾'))+
      (i===6?detail('大四 · 九龙湖','今天不用赶去上课','这一年没有排课。去迎新棚看看，或回到校园里喜欢的角落。')+act('journal:0','看看校园日志','BookOpen'):
      (list.length?panel(lessons(list,live&&on===weekday(p.day))):panel(hint('这一天没有排课。'),line('events:0','去书院看看','人文讲座、特色课程与导师交流','Landmark')))+
      (term.notice?hint(term.notice):'')+(term.other.length?hint('另行安排　'+term.other.join('、')):'')+
      (!live&&!access(term.sessions[0])?hint('先预览代表周。随主线进入这个学期后可以到场上课。'):'')+
      (live?act('agenda','回到今天的日程','CalendarDays'):''));
  }
  function lesson(id){
    const s=byId.get(id);if(!s)return schedule(y.index);
    const here=termNumber(id),taken=y.attended.includes(id),enabled=access(s),live=semesters[here]===current(t);
    return detail(semesters[here].label+' · '+days[s.day-1]+' · '+s.period,s.name,s.time+'　 '+venue(s),tag(taken?'已听课':enabled?'可以参加':'课表预览'))+
      (taken?group('课后笔记',hint(pageFor(s).note)):'')+
      (enabled?act('attend:'+id,taken?'再去听一次':'按课表时间去上课','GraduationCap','major')+
        act('wayclass:'+id,'标记地点，自己过去','MapPin'):hint('完成报到、入住和军训，进入对应学期即可参加。')+act('journal:0','查看当前旅程','NotebookTabs','major'))+
      (live?act('remind:'+id,p.reminders.includes(id)?'关闭课前提醒':'提前 10 分钟提醒我','Bell')+
        act(p.sharedLesson===id?'thread':'broadcast:'+id,p.sharedLesson===id?'已置顶 · 查看班级群':'班长 · 置顶到班级群','MessagesSquare'):'')+
      hint((enabled?sessionHint(state,s)+'。':'')+(s.room?'到场互动后才算出勤。':'这堂课没有指定场地，可以回宿舍自修。'));
  }
  function activities(k){
    const list=Object.values(events).filter(e=>e.type===k);
    return options(['人文讲座','特色课程','导师交流'],k,'events')+
      title('健雄书院',tag(list.length+' 场'))+
      panel(list.map(e=>line('event:'+e.id,e.title,e.space.name+' · '+e.time,k===0?'MicVocal':k===1?'BookOpen':'Coffee',
        y.booking===e.id?'已预约':y.visits.includes(e.id)?'已参加':available(e)?'预约':semesters[e.from].label,k)).join(''))+
      hint('活动跟随学期开放。预约后，可沿地图自己走到书院，也可以直接赴约。');
  }
  function event(id){
    const e=events[id],on=y.booking===id,allowed=available(e);
    return detail(e.kind+' · '+semesters[e.from].label+'起',e.title,e.subtitle)+
      group('集合信息',line('pin:academy','健雄书院 · '+e.space.name,e.time,'MapPin','标记'),hint(e.space.tip+(allowed?'。'+sessionHint(state,e):'')))+
      (allowed?(on?'':act('book:'+id,y.booking?'改约这一场':'预约并加入日程','CalendarPlus2','major'))+
        act('join:'+id,on?'按时赴约':'预约并前往现场','Navigation',on?'major':'')+
        (on?act('cancelEvent:'+id,'取消这场预约','X'):y.booking?hint('改约后会替换「'+events[y.booking].title+'」的预约。'):''):
        panel(hint(t.stage<3||!canStudy(y,e.from)?'跟随旅程进入'+semesters[e.from].label+'后开放。':'先在本学期听一堂课，就能预约这一场。'),
          line('journal:0','查看当前旅程','跟着校园日志继续','NotebookTabs')))+
      (y.visits.includes(id)?act('journal:4','已经参加 · 查看笔记','BookMarked'):'');
  }
  function agenda(){
    const m=p.meet,booking=events[y.booking],s=timetable(t,weekday(p.day)),live=current(t);
    const intro=t.stage<3?['到北门红棚找小程','进入健雄书院，在报到席领钥匙','去桃八 C 放好行李'][t.stage]:
      ({drill:'在体育馆南广场集合',exam:'英语分级 · 教一 211',finish:'回到广场结营',course:'去上本学期的第一堂课',event:'健雄书院 · '+events[chapters[y.index]?.event]?.title,
        field:chapters[y.index]?.field,final:'整理期末笔记',holiday:'拆开假期来信',senior:'回迎新棚帮忙',done:'翻阅四年纪念页'})[goal(y)];
    return detail('校园时间 · '+brief(t),weekDay(p.day)+'  '+time(minute(state.hour)),state.cycle?'正在使用昼夜流转，收起手机后继续。':'校园时钟已暂停，可在设置里开启昼夜流转。')+
      title('待办与预约')+panel(line('journal:0',intro,'校园日志 · '+brief(t),'Flag','',3),
      m?line('office',meetings[m.id].title,atTime(m,p.day)+' · '+rooms[m.place].short,'UsersRound','班务'):'',
      booking&&available(booking)?line('event:'+booking.id,booking.title,booking.space.name+' · '+booking.time,'CalendarCheck2','已约',2):'',
      p.lost===1||p.lost===2?line('post:0',p.lost===1?'去西窗找速写本':'把速写本交给服务台','虎踞龙蟠 · 方也的寻物帖','BookHeart','寻物',3):'',
      p.study===1?line('lib','图书馆 · 西窗阅读位','三楼 B303 · 入座签到','Armchair','已约',1):'')+
      title('今日课表',btn('schedule','全周课表'+icon('ChevronRight'),'h-more'))+
      panel(s.length?lessons(s,true):hint(live?'今天没有排课。':y.index===6?'大四没有排课。':'本阶段没有正式课程，可以打开全周课表预览。'))+
      title('安排时间',btn('calendar','东大校历'+icon('ChevronRight'),'h-more'))+
      pair(act('tomorrow','明早 07:30','Sun'),act('evening','下一次傍晚','Moon'))+
      hint('跳到指定时间会改变校园光线和同学的去向。学期和主线进度保持不变。');
  }
  function calendar(){
    const active=t.stage===3&&['term','holiday','senior','done'].includes(y.phase);
    const first=t.stage<3?'新生报到　·　健雄书院、桃八 C':'军训、英语分级与结营';
    const list=semesters.map((term,i)=>{
      const ch=chapters[i];
      const current=active&&i===y.index;
      const subtitle=ch?ch.start+' 至 '+ch.end+'\n'+(i%2?'暑假':'寒假')+'　'+ch.break:'2026 — 2027　·　自由学年';
      return line('schedule:'+i+':1',term.label+'　'+(ch?.name||'回到迎新棚'),subtitle,i===6?'GraduationCap':'CalendarDays',
        current?'当前':i<y.index?'回顾':i===6?'无课':'课表',current?0:i%2?2:1);
    });
    return title('东大校历',tag('剧情时间'))+panel(line('agenda',brief(t)+'　·　'+weekDay(p.day),'查看今日安排与班级预约','Clock3','日程'))+
      title('入学季')+panel(line('journal:0',first,'2023.08 — 09　·　新生入学','Flag',active?'回顾':'当前',3))+
      title('四年在校时光',tag('六张课表'))+panel(...list)+hint('日期用于游戏章节。点学期查看代表周，查看和调整日程都不会自动推进主线。');
  }
  function page(name,v,w){
    switch(name){
      case 'schedule':return schedule(v===undefined?y.index:+v,+w);
      case 'lesson':return lesson(v);
      case 'events':return activities(+v||0);
      case 'event':return event(v);
      case 'agenda':return agenda();
      case 'calendar':return calendar();
    }
  }
  function run(action,v,w){
    const s=byId.get(v),e=events[v];
    switch(action){
      case 'sem':ui.to('schedule:'+v+':1',true);break;
      case 'dow':ui.to('schedule:'+v+':'+w,true);break;
      case 'attend':if(access(s))ui.leave(()=>hall.year.goClass(s));break;
      case 'wayclass':if(access(s)){y.enroute=s.id;ui.pin(place(s))}break;
      case 'broadcast':
        if(!s||!current(t)?.sessions.includes(s))return false;
        p.sharedLesson=v;save();ctx.sounds.confirm();ui.to('thread');ui.refresh('top');ui.toast('已置顶上课提醒');break;
      case 'remind':if(s){ui.toggle(p.reminders,v);ui.refresh();ui.toast(p.reminders.includes(v)?'已设课前提醒':'已关闭提醒')}break;
      case 'book':case 'cancelEvent':
        if(available(e)){y.booking=action==='book'?v:'';save();ui.refresh();ui.toast(y.booking?'已加入书院日程':'已取消预约')}break;
      case 'join':if(available(e))ui.leave(()=>hall.year.goEvent(e));break;
      case 'tomorrow':case 'evening':
        if(action==='tomorrow'||state.hour>=17.5)advanceDay(state);
        state.hour=action==='tomorrow'?7.5:17.5;rollMeeting(state);
        save();ui.refresh('top');ui.toast(weekDay(p.day)+' '+time(minute(state.hour)));break;
      default:return false;
    }
    return true;
  }
  return {page,run};
}
