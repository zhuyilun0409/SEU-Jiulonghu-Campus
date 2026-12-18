import {roomUse,minute,weekDay,time,conflict,atTime,openMotion} from './model.js';
import {hours,duration,meetings,rooms} from './campus.js';
import {btn,act,esc,tag,title,panel,hint,line,icon} from './ui.js';

const roomsInOne=[
  ['103','一层 · 阶梯座位','teaching',[-2.22,3.14,0]],
  ['109','一层 · 小组圆桌','teaching',[2.25,3.05,-.49]],
  ['211','二层 · 英语教室','exam',[0,3.08,0]]
];

export function chooseDay(today,selected,action,disabled=()=>false){
  return `<div class="h-week">${Array.from({length:7},(_,k)=>{
    const d=today+k,caption=k===0?'今天':k===1?'明天':Math.floor(d/7)>Math.floor(today/7)?'下周':'本周';
    return btn(action+':'+d,`<span>${caption}</span><b>${weekDay(d).slice(-1)}</b>`,'',`aria-label="${k<2?caption+weekDay(d):caption+weekDay(d).slice(-1)}" aria-pressed="${d===selected}" ${disabled(d)?'disabled':''}`);
  }).join('')}</div>`;
}
export function roomFinder(ctx,ui,office){
  const {state,warp,notify}=ctx,t=state.term,p=state.handset;
  const available=day=>hours.findIndex(at=>!(day===p.day&&at<minute(state.hour))&&!conflict(t,day,at)&&!roomUse(state,'109',day,at,duration));
  function query(day=p.day,k=-1){
    const now=minute(state.hour);
    if(day!==p.day&&k<0)k=0;
    const at=k<0?now:hours[k],span=k<0?1:duration;
    const booking=p.meet,motion=openMotion(t,p);
    const use=number=>roomUse(state,number,day,at,span);
    const select=chooseDay(p.day,day,'findDay');
    const periods=[-1,0,1,2].map(i=>{
      const past=i===-1?day!==p.day:day===p.day&&hours[i]<now;
      return btn('findAt:'+day+':'+i,i<0?'现在':time(hours[i]),'',`aria-pressed="${k===i}" ${past?'disabled':''}`);
    });
    const clash=conflict(t,day,at),inactive=motion<0;
    let borrow='';
    if(booking){
      borrow=title('本班安排',tag('已通知'))+panel(line('office',meetings[booking.id].title,atTime(booking,p.day)+' · '+rooms[booking.place].short,'ClipboardCheck'));
    }else if(!inactive){
      const i=k===-1?available(day):k;
      const reason=i<0?'今天的借用时段已过，试试明天。':use('109')&&k>=0?'教一 109 使用中，可换一个时间。':
        i===k&&clash?'本班有「'+clash.name+'」，请改选空档。':'';
      borrow=title('教一 109 · 班会借用',tag('25 分钟'))+
        (reason?panel(hint(reason)):act('borrow:'+day+':'+i,weekDay(day)+' '+time(hours[i])+'　选此时段开班会','CalendarPlus2','major'))+
        hint('在班长事务确认并发出群公告后留座。撤回通知会释放时段。');
    }else borrow=hint('本阶段班务已完成。进入新的章节后，还可以借用圆桌区。');
    const result=roomsInOne.map(([number,desc],i)=>{
      const busy=use(number),go=!busy&&k<0;

      const label=`<div class="h-block h-t${busy?3:0}"><b>${number}</b><small>教一</small></div><span class="h-grow"><b>${esc(busy||'空闲')}</b><small>${desc}</small></span>`;
      return go?btn('studyRoom:'+i,label+tag('自习')+icon('ChevronRight'),'h-line'):`<div class="h-line">${label}${tag(busy?'占用':'可用')}</div>`;
    });
    return title('教一 · 空教室',tag(time(at)+(k<0?'':' – '+time(at+duration)),'Clock3'))+
      panel(select,`<div class="h-options">${periods.join('')}</div>`)+panel(...result)+borrow+
      act('pin:teaching','在地图上标记教一','MapPin')+hint('游戏内模拟的教室使用情况。选择“现在”可以直接去空教室自习。');
  }
  function run(action,v,w){
    const d=+v;
    switch(action){
      case 'findDay':ui.to('rooms:'+d+':'+(d===p.day?-1:0),true);break;
      case 'findAt':ui.to('rooms:'+d+':'+w,true);break;
      case 'borrow':
        if(!office.select(d,hours[+w],1)){ui.toast('该时段有安排，请另选时间');break}
        ui.to('office');break;
      case 'studyRoom':{
        const [n,,place,spawn]=roomsInOne[d];
        if(roomUse(state,n,p.day,minute(state.hour))){ui.toast('当前教室正在使用');break}
        ui.leave(()=>{
          if(!warp(place,spawn))return false;
          notify('教一 '+n+' · 走到空座旁，坐下自习');return true;
        });break;
      }
      default:return false;
    }
    return true;
  }
  return {run,page(key,d,i){if(key==='rooms')return query(d===undefined?p.day:+d,i===undefined?-1:+i)}};
}
