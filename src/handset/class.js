import {byId,days} from '../semester-data.js';
import {assembly} from './assembly.js';
import {chooseDay} from './rooms.js';
import {rooms,hours,meetings,className,contacts,duration} from './campus.js';
import {minute,time,weekDay,conflict,propose,atTime,ready,receiptCount,openMotion,threadId,classUpdate} from './model.js';
import {btn,detail,group,title,tile,tag,act,pair,panel,esc,hint,line,icon,chat,when,face} from './ui.js';

export function classOffice(ctx,ui){
  const {state,save,sounds}=ctx,p=state.handset,t=state.term;
  let draft=null;
  const motion=()=>openMotion(t,p);
  const busy=(day,at)=>conflict(t,day,at);
  const past=(day,at)=>day===p.day&&at<minute(state.hour);
  function firstSlot(day){
    return hours.find(at=>!past(day,at)&&!busy(day,at));
  }
  function reset(){
    const day=p.day+Number(firstSlot(p.day)===undefined);
    draft={day,at:firstSlot(day),place:0,line:''};
  }
  function create(){
    const id=motion();
    if(id<0)return archive();
    if(!draft||draft.day<p.day||past(draft.day,draft.at)||busy(draft.day,draft.at))reset();
    const m=draft,topic=meetings[id];
    return detail('班长 · '+topic.tag,topic.title,topic.lead)+
      title('集合地点')+panel(rooms.map((r,i)=>btn('room:'+i,tile(i?'School':'Landmark',i)+
        `<span class="h-grow"><b>${r.name}</b><small>${i?'教室查借 · 课后开放':'书院预约 · 北侧玻璃墙'}</small></span>${m.place===i?icon('CheckCircle2'):''}`,
        'h-line',`aria-pressed="${m.place===i}"`)).join(''))+
      title('集合时间',tag(duration+' 分钟','Clock3'))+
      panel(chooseDay(p.day,m.day,'onDay',d=>firstSlot(d)===undefined),`<div class="h-options h-hours">${hours.map((at,k)=>{
        const s=busy(m.day,at),ended=past(m.day,at);
        return btn('onTime:'+k,`<b>${time(at)}</b><small>${ended?'已过':s?'有课':time(at+duration)+' 散会'}</small>`,'',`aria-pressed="${at===m.at}" ${ended||s?'disabled':''}`);
      }).join('')}</div>`,hours.map(at=>{
        const s=busy(m.day,at);return s&&!past(m.day,at)?hint(time(at)+' 和「'+s.name+'」冲突'):'';
      }).join(''))+
      title('群公告',tag('仅游戏内'))+panel(`<div class="h-note"><b>${esc(topic.title)}　·　${atTime(m,p.day)}</b>
      <p>${rooms[m.place].name}，请在班群里确认收到。</p>
      <input type="text" id="hExtra" maxlength="48" value="${esc(m.line)}" placeholder="补充一句，比如记得带上地图" aria-label="补充群公告" autocomplete="off"></div>`)+
      act('announce','发到 '+className+' 班级群','Send','major')+
      (p.minutes.length?line('archive','班会纪要','已经收好 '+p.minutes.length+' 份','BookMarked'):'');
  }
  const roles=()=>p.meet?.task===1?'陈屿负责计时':'林栀负责记录';
  function status(){
    const m=p.meet;if(!m)return create();
    const n=receiptCount(m);
    return detail(className+' 班 · '+atTime(m,p.day),meetings[m.id].title,rooms[m.place].name+(m.line?'\n'+m.line:''))+
      title('通知回执',tag(n+' / 6','CheckCheck'))+
      panel(`<div class="h-roll">${contacts.map(([name],i)=>{
        const ok=i<=3||i===4&&m.route||i===5&&m.task;
        return `<div class="${ok?'is-ready':''}">${face(name,i)}<b>${name}</b>${ok?icon('Check'):''}</div>`;
      }).join('')}</div>`,hint('班委三人到场，其余同学在群里提交意见。'))+
      (!m.route?group('何畅还没找到地方',line('directions','给何畅发定位',rooms[m.place].way,'MapPin','待回复',3)):'')+
      (!m.task?group('方也在等分工',line('timekeeper','让陈屿计时','留出最后五分钟给班里投票。','Clock3','',1),
        line('scribe','让林栀做记录','把不同的意见也写进纪要。','PenLine','',4)):'')+
      (ready(m)?title('都到齐了',tag(roles()))+hint(rooms[m.place].way)+
        act(ui.scene.near()?'host':'gather',m.startedOn?'继续主持班会':ui.scene.near()?'在这里主持班会':'到集合时间，前往主持','UsersRound','major')+
        act('pin:'+rooms[m.place].pin,'标在地图上，自己走过去','MapPin'):'')+
      pair(act('thread','查看班群','MessagesSquare'),act('replan','改期或撤回','RotateCcw'));
  }
  function thread(){
    const m=p.meet,idx=motion(),last=p.minutes.at(-1);
    const pinned=byId.get(p.sharedLesson);
    const briefing=pinned?panel(line('lesson:'+pinned.id,pinned.name,days[pinned.day-1]+' '+pinned.time+' · '+(pinned.room||'地点待定'),'CalendarDays','班长置顶',1),
      chat('何畅',pinned.room?'收到，我把'+pinned.room+'记在笔记本上了。':'没标上课地点，这节先在宿舍准备吧。',4),
      btn('unpinLesson','取消置顶','h-unpin')):'';
    const roll=assembly(classUpdate(t,p),p);
    const photo=ui.preview(p.sharedPhoto),record=p.minutes.find(x=>x.photo===p.sharedPhoto&&x.photo);
    const reply=record?'这一张和「'+meetings[record.id].title+'」的纪要放在一起吧。':'班长，收到！等下次集合，再去这里拍一张吧。';
    return when(className+' 班 · 班务消息')+roll+(photo?photo+chat('林栀',reply,2)+btn('unshare','撤回照片','h-unpin'):'')+briefing+
      (last?chat('林栀','上次的纪要收好了。'+meetings[last.id].options[last.vote][1].replace('林栀','我'),2)+line('minute:'+last.id,'查看上次决议',meetings[last.id].options[last.vote][2],'ClipboardCheck'):'')+
      (idx<0?when('本阶段的班务已完成')+act('archive','翻开班会纪要','BookMarked'):
        chat('阿禾',meetings[idx].lead)+(!m?act('office','班长发起班会','SquarePen','major'):
        chat('我',meetings[m.id].title+'\n'+atTime(m,p.day)+'，'+rooms[m.place].name+'。大家看到请回一下。'+(m.line?'\n'+m.line:''),0,true)+
        chat('陈屿','收到！我下课就来。',1)+chat('林栀','我带相机。阿禾和周沅也确认了。',2)+
        chat('何畅','我刚到桃园，能发个定位吗？',4)+
        (m.route?chat('我',rooms[m.place].way,0,true)+chat('何畅','看到了，我帮你转给另一个小组。',4):act('directions','发集合点定位','MapPin'))+
        chat('方也','我把大家的问题发给你。现场谁来帮忙？',5)+
        (m.task?chat('我',roles()+'，我来主持。',0,true)+chat('方也','好，我这边也确认。',5):pair(act('timekeeper','陈屿计时','Clock3'),act('scribe','林栀记录','PenLine')))+
        act('office',ready(m)?'回执收齐，查看安排':'查看回执  '+receiptCount(m)+' / 6','ClipboardList','major')));
  }
  function archive(){
    return detail(className+' 班 · 班长手记','班会纪要',p.minutes.length?'每次讨论留下的决定，都能带你回到当时约好的地方。':'主持完第一次班会，这里就会多出第一份记录。')+
      panel([...p.minutes].reverse().map(m=>line('minute:'+m.id,meetings[m.id].title,meetings[m.id].options[m.vote][2],'BookMarked',meetings[m.id].tag,m.id%6)).join(''))+
      (motion()<0?hint('当前阶段的班务都完成了。可以继续校园旅程。')+act('journal:0','打开校园日志','BookOpen'):act('office','返回班务','ClipboardList','major'));
  }
  function minutePage(id){
    const m=p.minutes.find(v=>v.id===id);if(!m)return archive();
    const topic=meetings[id],[decision,body,mark,target]=topic.options[m.vote];
    return detail(topic.tag+' · '+weekDay(m.day)+' '+time(m.at),topic.title,rooms[m.place].name,tag('已归档','CheckCheck'))+
      ui.preview(m.photo)+title('班长的决定')+panel(`<div class="h-note"><b>${esc(decision)}</b><p>${esc(body)}</p>${hint('班长主持　·　'+(m.task===1?'陈屿计时':'林栀记录')+'　·　6 人回执')}</div>`)+
      title('留在地图上')+panel(line('pin:'+target,mark,'标记这次决定的地点','MapPinned','',3))+
      pair(act('archive','全部纪要','BookMarked'),act('home','回工作台','LayoutGrid','major'));
  }
  function page(name,id){
    switch(name){
      case 'office':return status();
      case 'archive':return archive();
      case 'minute':return minutePage(+id);
      case 'thread':return thread();
      case 'replan':return !p.meet?status():detail('通知调整','要撤回这次集合吗？','本次回执和分工会清空，已完成的纪要不受影响。')+
          pair(act('back','保留安排'),act('withdraw','撤回并重排','RotateCcw','major'));
    }
  }
  function run(action,v){
    const m=p.meet;
    switch(action){
      case 'examPost':
        if(classUpdate(t,p)==='exam-notice'&&!p.examPosted){p.examPosted=true;save();sounds.confirm();ui.refresh('top');ui.toast('考试提醒已发到游戏班群')}
        return true;
      case 'unpinLesson':p.sharedLesson='';save();ui.refresh('top');ui.toast('已取消班级群置顶');return true;
      case 'room':draft.place=+v;break;
      case 'onDay':draft.day=+v;draft.at=firstSlot(draft.day);break;
      case 'onTime':draft.at=hours[+v];break;
      case 'announce':
        if(!draft||!propose(state,draft.day,draft.at,draft.place,draft.line)){reset();ui.toast('时间有变化，已选到下一空档');break}
        draft=null;sounds.confirm();save();ui.to('thread',true);return true;
      case 'directions':if(m)m.route=true;break;
      case 'timekeeper':case 'scribe':if(m)m.task=action==='scribe'?2:1;break;
      case 'withdraw':p.meet=null;reset();save();ui.to('office',true);ui.toast('已撤回集合通知');return true;
      case 'host':ui.leave(()=>ui.scene.host());return true;
      case 'gather':ui.leave(()=>ui.scene.visit());return true;
      default:return false;
    }
    if(m){ui.read(threadId(m));sounds.confirm();save()}
    ui.refresh(m&&ui.current()==='thread'?'bottom':'keep');return true;
  }
  function select(day,at,place){
    if(p.meet||motion()<0||!hours.includes(at)||busy(day,at)||past(day,at))return false;
    draft={day,at,place,line:draft?.line||''};return true;
  }
  return {page,run,reset,select,input(v){if(draft)draft.line=v.slice(0,48)}};
}
