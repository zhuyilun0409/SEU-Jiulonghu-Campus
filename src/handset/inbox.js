import {namesFor} from '../identity.js';
import {className,dormName,contacts,meetings,rooms,feeds} from './campus.js';
import {storyId,brief,weekDay,minute,time,openMotion,threadId,today,atTime,receiptCount,classUpdate} from './model.js';
import {chapters,goal} from '../year-plan.js';
import {affection,relation,scenesForTwo} from '../duet.js';
import {act,chat,btn,esc,panel,hint,title,group,line,icon,tag,pair,tile,face,when,dot,detail} from './ui.js';

const subjects=[
  ['在哪儿集合？','谁顺路一起吃饭？','回寝室再聊'],
  ['你现在在哪儿？','今天一起上课吗？','晚点去走走？'],
  ['忙什么呢？','班会有空吗？','有什么好去处？']
];
const places=['academy','gym','bridge','dining','teaching','library'];
const teasers=['书院的讨论室很安静，地图摊开也够大。','去体育馆看看吧，门口那片广场好认。','现在的连桥很好看，记得把湖面也拍进去。','我想吃桃北二楼的鸡排饭。','教一 109 有圆桌，适合大伙儿一起画图。','李文正图书馆三楼，沿窗坐一排吧。'];
export function inbox(ctx,ui){
  const names=namesFor(ctx.state.profile);
  const {state,social,save,sounds}=ctx,t=state.term,y=t.year,p=state.handset;
  function bulletin(){
    const chapter=chapters[y.index],g=goal(y);
    if(t.stage<3)return [
      ['新生报到提醒','从北门入校，先找门内红棚下的志愿者小程。报到席设在健雄书院里面，别直接往宿舍跑。','welcome'],
      ['到书院报到','进入健雄书院后，找林老师领钥匙。你的班级是 '+className+'。','academy'],
      ['把行李放好','钥匙拿到了。到'+dormName+' 收拾行李，别忘了明天集合。','dorm']
    ][t.stage];
    return ({
      drill:['军训集合','到体育馆南广场找班旗。'+(y.drill===2?'散训后记得拿英语分级考试通知。':'班长，到场后记得清点人数。'),'training'],
      exam:['英语分级考试','今晚 18:30 在教一 211。先准备好校园卡，进教室后入座。','teaching'],
      finish:['军训结营','回体育馆南广场，今天还有最后一次点名。','training'],
      course:['新学期课表',chapter?.classLine,'schedule'],
      event:['健雄书院邀请',chapter?.invite,'event:'+chapter?.event],
      field:['阿禾的消息',chapter?.where+'见。'+chapter?.field+'，这回带一支不掉色的笔。','journal:0'],
      final:['期末整理','把上课的笔记带回'+dormName+'，选一份整理进学期档案。','dorm'],
      holiday:['假期来信',chapter?.letter,'journal:0'],
      senior:['迎新志愿者','大四没有排课，去北门的红棚下见见新同学吧。','welcome'],
      done:['四年纪念页','已收好六个学期的课堂笔记和每一封回信。随时可以再回来。','journal:4']
    })[g];
  }
  const lookup=who=>who===-2?dormName+' 宿舍群':who===-1?social.other():contacts[who][0];
  const terms=who=>subjects[who===-2?0:who===-1?1:2];
  const history=who=>p.messages.filter(m=>m.who===who);
  function index(){
    const m=p.meet,a=openMotion(t,p),id=m?threadId(m):'intro-'+a;
    const category=(id,body,note,glyph,tone,unread)=>btn(id,tile(glyph,tone)+
      `<span class="h-grow"><b>${esc(body)}</b><small>${esc(note)}</small></span>${unread?dot():icon('ChevronRight')}`,'h-line h-preview');
    const [subject]=bulletin(),update=classUpdate(t,p),alert=update&&!p.read.includes(update);
    const latest=update==='exam-notice'?(p.examPosted?'班长　今晚 18:30，教一 211':'何畅　英语分级考在哪儿？'):
      update==='drill-assembly'?(p.minutes.find(m=>m.id===0).vote?'陈屿　我在桃八楼下等':'林栀　南广场集合，认准班旗'):'';
    const preview=m?'[回执 '+receiptCount(m)+'/6] '+meetings[m.id].title:a>=0?'阿禾　'+meetings[a].lead:'查看班会纪要';
    return title('置顶')+panel(
      category('thread',className+' 班级群',alert||!m&&latest?latest:preview,'UsersRound',0,alert||(a>=0&&!p.read.includes(id))||p.minutes.length&&!p.read.includes('recap-'+p.minutes.length)),
      category('bulletin','校园通知',subject,'Bell',3,!p.read.includes(storyId(t))))+
      title('最近联系')+panel(
        category('dm:-1',social.other(),history(-1).at(-1)?.a||'我在'+social.location()+'，找我随时发消息。','MessageCircle',1,!p.read.includes('friend')),
        category('dm:-2',lookup(-2),history(-2).at(-1)?.a||'周沅　到了桃八，记得在群里说一声。','Coffee',2,!p.read.includes('dorm')),
        ...[...new Set([...p.messages].reverse().filter(m=>m.who>=0).map(m=>m.who))].map(i=>category('dm:'+i,lookup(i),history(i).at(-1).a,'MessageCircle',i)))+
      act('contacts','打开通讯录','NotebookTabs');
  }
  function respond(who,k){
    let reply,meeting=p.meet;
    if(who===-1){
      const s=today(state);
      reply=['我在'+social.location()+'。在地图上找我就好。',s?'下一堂是'+s.name+'，我们到时候见。':'这会儿没有排课，可以一起走走。','好呀，选个地方发邀请给我吧。'][k];
    }else if(who===-2){
      reply=[t.stage<2?'先到健雄书院里报到，我们在玻璃门旁等你。':'在桃八 C 门口碰头。你从书院后面绕过来就到。',
       '我刚好在桃北。想吃什么？基本大伙在一楼，风味窗口在二楼。','好，门口那盏台灯给你留着。'][k];
    }else{
      reply=[contacts[who][3],meeting?atTime(meeting,p.day)+'，'+rooms[meeting.place].short+'，我记着呢。'+(who===4&&!meeting.route?'给我发个定位吧。':''):'班长把时间和地点发在群里吧，我看到了就回你。',teasers[who]][k];
    }
    if(!reply)return;
    p.messages.push({who,q:k,a:reply,by:state.gender,stamp:weekDay(p.day)+' '+time(minute(state.hour))});
    if(p.messages.length>36)p.messages.shift();
    sounds.confirm();save();ui.refresh('bottom');
  }
  function dm(who){
    const name=lookup(who),other=who===-1,group=who===-2;
    const at=other?'我在'+social.location()+'。要是有空，叫我一声。':group?'宿舍门牌是'+dormName+'，到了就来群里喊一声。':contacts[who][2];
    const h=history(who).slice(-9);
    return when(group?'宿舍群 · '+brief(t):name+' · '+(other?relation(state.pair):contacts[who][1]))+
      chat(group?'周沅':name,at,other?1:group?3:who)+h.map(m=>{
        const me=m.by===state.gender;
        return when(m.stamp)+chat(names[m.by],terms(who)[m.q],0,me)+chat(group?'周沅':other?names[m.by==='male'?'female':'male']:name,m.a,other?1:group?3:who,other&&!me);
      }).join('')+
      (other?panel(line('friend',name+' · '+social.location(),'去找对方、结伴出发或约时间','MapPin','',1)):
        group?pair(act('go:dorm','去桃八 C','DoorOpen'),act('meals','看看吃什么','Utensils')):
        pair(act('pin:'+places[who],'标记去处','MapPin'),act('thread','回班群','MessagesSquare')))+
      `<div class="h-replies">${terms(who).map((s,k)=>btn('respond:'+who+':'+k,esc(s))).join('')}</div>`;
  }
  function friend(){
    const name=social.other(),score=affection(state.pair);
    return detail(name+' · '+relation(state.pair),social.location(),'好感 '+score+' / 100',`<div class="h-meter"><i style="width:${score}%"></i></div>`)+
      pair(act('visit','去找'+name,'Navigation','major'),act('locate','标记位置','MapPin'))+
      (!social.inside()?act('call',state.pair.follow?'先各自走走':'叫到身边，一起走','Footprints'):'')+
      title('发出邀请')+panel(scenesForTwo.map(d=>line('invite:'+d.id,d.label,d.place+' · '+time(minute(d.hour)),'CalendarRange',score>=d.need?'赴约':'好感 '+d.need,2)).join(''))+
      hint('赴约会一起前往约定地点。到场后点同伴的名字交谈。');
  }
  function page(name,v){
    switch(name){
      case 'inbox':return index();
      case 'dm':return dm(+v);
      case 'friend':return friend();
      case 'contacts':return title('我的班级',tag('班长 · 我','UserRoundCheck'))+
        panel(line('thread',className+' 班级群','通知与回执','UsersRound'),line('dm:-2',lookup(-2),'同寝室的朋友','DoorOpen','',2))+
        title('同学')+panel(line('dm:-1',social.other(),social.location(),'MessageCircle','同行',1),
          ...contacts.map(([name,role],i)=>btn('dm:'+i,face(name,i)+'<span class="h-grow"><b>'+name+'</b><small>'+role+'</small></span>'+icon('MessageCircle'),'h-line')))+
        hint('班级、同学和对话是单机剧情，只写入当前游戏存档。');
      case 'bulletin':{
        const [name,body,target]=bulletin(),pin=ui.pins[target];
        return detail('校园通知 · '+brief(t),name,body)+(classUpdate(t,p)==='exam-notice'?act('thread',p.examPosted?'查看已发的考试通知':'去班群提醒大家带证件','MessagesSquare'):'')+(pin?pair(act('pin:'+target,'标记地点','MapPin'),act('go:'+target,'前往现场','Navigation','major')):
          act(target,'查看安排','CalendarDays','major'))+act('journal:0','查看主线进度','BookOpen');
      }
      case 'feeds':return title('校园动态',tag('九龙湖 · 游戏内'))+feeds.map(([source,headline,body,target,author],i)=>
        `<article class="h-post">${tag(source)} <small>${author}</small><b>${headline}</b><p>${body}</p>
          <div>${btn('like:'+i,icon('Heart')+(p.likes.includes(i)?'已喜欢':'喜欢'),'h-more',`aria-pressed="${p.likes.includes(i)}"`)}
          ${btn(target,'去看看'+icon('ArrowUpRight'),'h-more')}</div></article>`).join('');
    }
  }
  function run(action,v,w){
    switch(action){
      case 'like':ui.toggle(p.likes,+v);ui.refresh();break;
      case 'respond':respond(+v,+w);break;
      case 'visit':ui.leave(()=>social.visit());break;
      case 'locate':ui.pin(social.marker());break;
      case 'call':ui.leave(()=>{if(state.pair.follow)social.follow(false);else if(social.call())social.follow(true)});break;
      case 'invite':{
        const d=scenesForTwo.find(d=>d.id===v);
        if(affection(state.pair)<d.need){ui.toast('还差 '+(d.need-affection(state.pair))+' 点好感');break}
        ui.leave(()=>social.meet(d));break;
      }
      default:return false;
    }
    return true;
  }
  return {page,run,lookup,bulletin};
}
