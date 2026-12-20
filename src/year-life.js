import {atTime,attendSession,minute,nextSession,time,weekDay} from './handset/model.js';
import {origin} from './academy-kit.js';
import {destinations} from './term-plan.js';
import {chapters,goal,phaseName,yearName,stem,canJoin,canStudy,termNumber} from './year-plan.js';
import {events} from './year-activities.js';
import {sports,lessonOf,siteFor,venue} from './year-courses.js';
import {scenes} from './year-scenes.js';
import {yearPages} from './year-pages.js';

const closeTo=(p,q,d)=>q&&Math.hypot(p.x-q[1],p.z-q[2])<d;
export function yearLife(ctx,ui){
  const {state,places,porch,save,sounds,notify}=ctx,{talk,book}=ui;
  const progress=state.term,y=progress.year,lookup=name=>places.find(p=>p[0]===name)||destinations.teaching;
  const training=lookup('体育馆南广场');
  const active=()=>progress.stage===3;
  const home=s=>siteFor(s,lookup);
  const selected=()=>lessonOf(y);
  const plan=()=>y.enroute?lessonOf({lesson:y.enroute}):selected();
  const needed=()=>events[chapters[y.index]?.event];
  function booked(){
    if(!active())return;
    const e=events[y.booking];
    if(e&&canJoin(y,e))return e;
  }
  function nextPlace(){
    const ch=chapters[y.index],s=stem(y);
    return {drill:training,exam:destinations.teaching,finish:training,course:home(s),event:porch,field:ch&&lookup(ch.where),
      final:destinations.dorm,holiday:destinations.dorm,senior:destinations.welcome,done:destinations.welcome}[goal(y)]||porch;
  }
  function move(place,{hour,room,spawn,caption,session,newDate=false}={}){
    const moved=room?ctx.warp(room,spawn):ctx.go(place);
    if(!moved){notify('稍等片刻，再次出发');return false}
    if(session){
      attendSession(state,session);
      caption=weekDay(state.handset.day)+' '+time(minute(state.hour))+' · '+caption;
    }else if(Number.isFinite(hour)){
      state.hour=newDate?hour:Math.max(state.hour,hour);
    }
    if(state.pin?.[0]===place[0])state.pin=null;
    book.close();talk.close();sounds.confirm();save();
    notify(caption||place[0]+'　·　按 E 互动');
    return true;
  }
  function goClass(s){
    if(!active()||!canStudy(y,termNumber(s.id)))return;
    const previous=y.lesson;
    // A reserved academy activity stays on the calendar during a class.
    y.lesson=s.id;
    const target=sports(s)?null:!s.room?'suite':'classroom';
    const caption=sports(s)?'体育课集合　·　按 E 练习':!s.room?'C310　·　按 E 自修':'入座上课　·　按 E';
    if(move(home(s),{session:s,room:target,caption})){
      y.enroute='';ctx.social.joinCourse(s);save();return true;
    }else y.lesson=previous;
  }
  function goEvent(e){
    if(!active()||!canJoin(y,e))return;
    const previous=[y.lesson,y.booking];
    y.booking=e.id;
    if(move(porch,{session:e,room:'academy',spawn:e.space.spawn,caption:'健雄书院 · '+e.space.name+'　按 E 参加'})){
      y.lesson='';ctx.social.joinEvent(e);save();return true;
    }else [y.lesson,y.booking]=previous;
  }
  function goGoal(){
    if(!active())return;
    const which=goal(y);
    if(which==='course')return goClass(stem(y));
    if(which==='event')return goEvent(needed());
    if(which==='holiday'){book.close();actions.holiday();return}
    if(which==='exam')move(destinations.teaching,{hour:18.5,room:'exam',spawn:[0,2.7,0],caption:'教一 211　·　按 E 参加考试'});
    else if(which==='final'){y.lesson='';move(destinations.dorm,{hour:20.7,room:'suite',caption:'桃八 C310　·　按 E 整理笔记'})}
    else {if(sports(selected()))y.lesson='';
      const hour={drill:y.drill===2?17.25:8,finish:9.5,field:[16.35,14.4,17.3,15.6,17,15.8][y.index],senior:8.4,done:8.4}[which];
      // From the August exam to the September closing ceremony.
      move(nextPlace(),{hour,newDate:which==='finish'&&state.interior?.id==='exam'})}
  }
  const actions=scenes(ctx,{...ui,goGoal});
  const pages=yearPages(ctx,{...ui,goGoal,goClass,goEvent,nextPlace,active,booked,training,home});
  function near(p,id){
    if(!active())return '';
    const ch=chapters[y.index],s=id==='classroom'?selected():plan(),g=goal(y);
    if(id==='classroom')return s&&p.z<4.22?'class':'';
    if(id==='exam'&&g==='exam'&&p.z<4.22)return 'paper';
    if(id==='suite'&&Math.abs(p.x-2800)<2.18&&p.z> -2.8&&p.z<3.25){
      if(s&&!s.room&&(y.enroute||!y.attended.includes(s.id)))return 'class';
      if(g==='final')return 'closeTerm';
      if(g==='holiday')return 'letter';
      if(s&&!s.room)return 'class';
    }
    if(id)return '';
    if(state.academy){
      const e=booked();
      if(!e)return '';
      const x=p.x-origin,z=p.z;
      if(e.place==='hall')return x> -17.94&&x< -9.12&&z> -2.37&&z<6.82?'attendance':'';
      if(z< -3.31&&Math.abs(x-e.space.focus[0])<2.67)return 'attendance';
      return '';
    }
    if(Math.abs(p.y)>7.5)return '';
    if((g==='drill'||g==='finish')&&closeTo(p,training,8.85))return g==='drill'?'gather':'closing';
    if(g==='field'&&closeTo(p,lookup(ch.where),9))return 'field';
    if((g==='senior'||g==='done')&&closeTo(p,destinations.welcome,3.75))return 'newcomer';
    if(s&&sports(s)&&closeTo(p,home(s),8.15))return 'class';
    if(s?.room&&!sports(s)&&(y.enroute||!y.attended.includes(s.id))&&closeTo(p,home(s),4.28))return 'doorClass';
    return '';
  }
  function label(opt){
    const s=state.interior?.id==='classroom'?selected():plan();
    switch(opt){
      case 'gather':return y.drill?'继续军训':'到 JH01 班集合';
      case 'closing':return '参加军训结营';
      case 'paper':return y.checked?'继续英语分级考试':'入座 · 英语分级考试';
      case 'attendance':{
        const e=booked();if(!e)return '';
        return (nextSession(state,e).live?'参加 · ':'等候 · ')+e.title;
      }
      case 'doorClass':return '进入 '+venue(s);
      case 'class':return (sports(s)?'集合':s?.room?'入座':'自修')+' · '+s?.name;
      case 'field':return chapters[y.index]?.field;
      case 'closeTerm':return '整理期末笔记';
      case 'letter':return '读阿禾的来信';
      case 'newcomer':return y.phase==='done'?'重读迎新便笺':'换我来迎新';
      default:return '';
    }
  }
  // Walking in, switching characters and blinking to a room all bypass
  // the journal's travel button. Offer a wait before taking a seat.
  function waitFor(s,begin){
    const slot=nextSession(state,s);
    if(slot.live){begin();return}
    const when=atTime(slot,state.handset.day);
    const reason=minute(state.hour)>=slot.until&&(!s.day||slot.day-state.handset.day===7)?'今天这场已经结束。':'还没到开始时间。';
    ui.say(s.title||s.name,reason+'下一场是'+when+'，现在是 '+time(minute(state.hour))+'。',[
      ['等到'+when,()=>{attendSession(state,s);save();begin()}],['先去别处逛逛',ui.close]
    ],s.time);
  }
  function interact(opt){
    if(!active()||!label(opt))return false;
    switch(opt){
      case 'gather':actions.gather();break;
      case 'closing':actions.finish();break;
      case 'paper':ctx.sitStory('exam');actions.exam();break;
      case 'doorClass':goClass(plan());break;
      case 'class':{
        const s=state.interior?.id==='classroom'?selected():plan(),view=sports(s)?'sports':!s.room?'desk':'class';
        waitFor(s,()=>{
          if(s.id===y.enroute){y.lesson=s.id;y.enroute='';save()}
          if(state.pair.other?.mode!=='lesson'||state.pair.other.lesson!==s.id)ctx.social.joinCourse(s);
          if(view==='class')ctx.sitStory('classroom');
          actions.lesson(s,view);
        });break;
      }
      case 'attendance':{
        const e=booked();
        waitFor(e,()=>{ctx.social.joinEvent(e);ctx.sitStory(e.place);actions.atEvent(e)});break;
      }
      case 'field':actions.field();break;
      case 'closeTerm':actions.final();break;
      case 'letter':actions.holiday();break;
      case 'newcomer':actions.senior();break;
    }
    return true;
  }
  function title(id){
    const g=goal(y),s=selected();
    const cap={drill:y.drill===2?'接收英语考试通知':'军训 · 体育馆南广场',exam:'英语分级 · 教一 211',finish:'返回广场参加结营',course:'选一门课，去上课',
      event:needed()?.title+' · 健雄书院',field:chapters[y.index]?.field,final:'回 C310 整理期末笔记',holiday:'阿禾寄来一封信',
      senior:'回迎新引导处帮忙',done:'四年纪念页 · 自由漫游'};
    const info=state.academy&&booked()?booked().space.name+' · '+booked().title:id==='classroom'&&s?venue(s)+' · '+s.name:cap[g];
    return [phaseName(y)+'　/　'+ctx.social.name(),info];
  }
  function roleChanged(){
    if(!talk.open)return;
    if(['hall','lectern'].includes(talk.dataset.view)&&booked()?.id==='ten')actions.atEvent(booked());
    if(y.phase==='holiday'&&document.getElementById('speaker').textContent==='阿禾的来信')actions.holiday();
    if(goal(y)==='field'&&talk.dataset.view==='field')actions.field();
  }
  return {roleChanged,active,training,booked,near,interact,label,title,goGoal,goClass,goEvent,nextPlace,pages,lesson:selected,
    outside:()=>selected()?home(selected()):destinations.teaching};
}
