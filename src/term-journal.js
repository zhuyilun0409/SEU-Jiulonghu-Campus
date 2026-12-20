import {schoolName} from './identity.js';
import {selectTab,turnPage} from './interface-motion.js';
import css from './term.css';
import journalStyle from './year.css';
import {yearLife} from './year-life.js';
import {destinations,lessons} from './term-plan.js';
import {academyArrival} from './taoyuan-plan.js';

const $=id=>document.getElementById(id);
export function installJournal(profile){
  const style=document.createElement('style');style.textContent=css+journalStyle;document.head.append(style);
  $('hud').insertAdjacentHTML('beforeend',`<button id="quest" aria-label="校园日志" title="校园日志 · J"><i data-lucide="book-open"></i><div><small id="questChapter"></small><strong id="questName"></strong></div><distance id="questDistance"></distance></button>`);
  $('mapOpen').insertAdjacentHTML('beforebegin','<button id="termMenu" class="action"><i data-lucide="notebook-pen"></i>校园日志与课表</button>');
  document.body.insertAdjacentHTML('beforeend',`<dialog id="journal" aria-labelledby="journalTitle">
    <div class="top"><div><small>${schoolName(profile)}　 /　 JH01 班 · 班长</small><h2 id="journalTitle">校园日志</h2></div><button class="takeRole" id="bookSwap" type="button"></button><button class="close" aria-label="合上日志"><i data-lucide="x"></i></button></div>
    <nav><button id="storyTab">旅程</button><button id="classTab">课表</button><button id="houseTab">书院</button><button id="pairTab">同行</button><button id="notesTab">笔记</button></nav><div id="entry"></div></dialog>
    <dialog id="episode" aria-labelledby="speaker"><div class="top"><div><small id="sceneName"></small><h2 id="speaker"></h2></div><button class="takeRole" id="episodeSwap" type="button"></button><button class="close" aria-label="稍后再说"><i data-lucide="x"></i></button></div><div id="message"></div></dialog>`);
}
function add(parent,tag,content,cls=''){
  const el=document.createElement(tag);el.className=cls;el.textContent=content;parent.append(el);return el;
}
function choices(parent,items){
  const group=add(parent,'div','','choices');
  for(const [caption,fn] of items)add(group,'button',caption).onclick=fn;
}
export function journalUI(ctx){
  const {state,resetInput,notify,save,go,sounds,porch,social}=ctx;
  const progress=state.term,book=$('journal'),talk=$('episode'),entry=$('entry'),target=$('quest');
  const nextPlace=()=>progress.stage===3?year.nextPlace():[destinations.welcome,porch,destinations.dorm][progress.stage];
  const titles=['初到九龙湖','到健雄书院报到','桃八 C310 的钥匙'];
  const diary=[
    '新同学，欢迎来到九龙湖！\n\n从北门进校，门内红棚下的小程会给你一张手绘地图。领到地图后，先到健雄书院一楼的 JH01 班报到席领钥匙。\n\n吴健雄学院迎新志愿队',
    '小程在地图上圈出了桃七八宿舍区。走进宿舍区南门，前面四栋是桃七，再往里的四栋才是桃八。走到中庭右转，进健雄书院找林老师报到。',
    '报到完成。穿过两座书院中间的小路，绕到健雄书院背后就是桃八 C。上三楼找到 C310，进去把行李放好。'
  ];
  function travel(p){
    const moved=go(p===porch?academyArrival:p);if(!moved){notify('暂时无法到达');return}
    if(state.pin?.[0]===p[0])state.pin=null;
    book.close();talk.close();sounds.confirm();save();
  }
  function point(p){state.pin=p;book.close();talk.close();save();notify('已标记 · '+p[0])}
  function links(p){return [['前往'+p[0],()=>travel(p)],['标在地图上',()=>point(p)]]}
  function chapter(){
    const s=progress.stage;
    if(s===3)return year.pages.chapter();
    year.pages.banner('初到九龙湖　/　0'+(s+1),'九龙湖来信','2023.08.22　迎新日',0);
    add(entry,'h3',titles[s]);add(entry,'p',diary[s],s===0?'fromLake':'');
    const items=links(nextPlace());
    if(s===0)items.push(['直接去健雄书院',()=>travel(porch)]);
    choices(entry,items);
    const record=['报到地点　健雄书院内','志愿者的手绘路线','一卡通  ·  C310 钥匙'][s];
    add(entry,'div',record,'rubric');
  }
  function courses(notes){
    const visible=lessons.filter((_,i)=>!notes||progress.notes.includes(i));
    if(!visible.length)add(entry,'p','笔记本还是空的。教一 103 的第一堂课讲的是极限。');
    for(const l of visible){
      const i=lessons.indexOf(l),done=progress.notes.includes(i);
      const b=add(entry,'button','','course'),desc=add(b,'div','');
      add(desc,'b',l.name+'  ·  教一 '+l.room);add(desc,'span',notes?l.note:l.topic);
      add(b,'em',notes?(progress.reviewed.includes(i)?'已复习':'复习'):done?'已记笔记':'选课');
      b.onclick=()=>{
        entry.replaceChildren();add(entry,'h3',l.name+'  /  '+l.room);add(entry,'p',notes?l.note:l.question);
        add(entry,'p',notes?'健雄书院的长桌和 C310 的书桌都可以复习本节内容。':i===2?'8 月 31 日 18:30，二层 211。游戏练习可随时参加，不计成绩。':'教一一层，'+(i?'走廊右侧的分组教室。':'走廊左侧的讲授教室。'));
        const dest=notes?porch:destinations.teaching;
        choices(entry,[[notes?'带到书院复习':'前往教一',()=>{progress.selected=i;travel(dest)}],['选为当前课程',()=>{progress.selected=i;book.close();save();notify(l.name+' · 已选')}]]);
      };
    }
    add(entry,'div',notes?'复习记录　'+progress.reviewed.length+' / 3':'当前课程　'+lessons[progress.selected].name+'　·　可随时旁听','rubric');
  }
  const tabs=book.querySelector('nav');
  tabs.querySelectorAll('button').forEach((button,i)=>button.onclick=()=>open(i));
  function open(tab=0){
    const oldHeight=book.offsetHeight;
    resetInput();year.pages.reset();$('journalTitle').textContent=social.name()+'的校园日志';
    const step=selectTab(tabs,tabs.children[tab]);
    if(tab===0)chapter();
    if(tab===1)year.pages.courses();
    if(tab===2)year.pages.house();
    if(tab===3)social.page(year.pages,{add,entry,choices,book,open,travel,point,say,close});
    if(tab===4)year.pages.notes();
    turnPage(entry,book.open?step:0,oldHeight);
    if(!book.open)book.showModal();
  }
  target.onclick=()=>open();$('termMenu').onclick=()=>{$('panel').close();open()};
  function say(speaker,line,options,where='初到九龙湖　 /　 迎新日',view=''){
    resetInput();$('speaker').textContent=speaker;$('sceneName').textContent=where;
    talk.dataset.office=String(where.startsWith('健雄书院')&&where.includes('报到'));
    talk.dataset.view=view;talk.scrollTop=0;
    const panel=$('message');panel.replaceChildren();add(panel,'p',line);choices(panel,options);
    if(!talk.open)talk.showModal();talk.scrollTop=0;
  }
  const close=()=>talk.close();
  const year=yearLife(ctx,{add,choices,entry,talk,book,open,say,close,travel,point,legacy:courses});
  function roleChanged(){
    if($('mentorChat').open&&progress.stage<2)mentor();
    if(talk.open){
      if($('speaker').textContent==='核对报到单'&&progress.stage<2){$('checkin').click();return}
      if($('message').querySelector('button')?.textContent.startsWith('我是 JH01 班的')){welcome();return}
      if(progress.stage===2&&talk.dataset.office!=='true'&&$('sceneName').textContent.includes('开学第一天')){unpack();return}
    }
    year.roleChanged();
  }
  social.connect({say,close,open,travel,point,book,talk,roleChanged});
  for(const id of ['bookSwap','episodeSwap'])$(id).onclick=()=>$('swapPlayer').click();
  function advance(n){
    if(n===2){if(!state.academy||progress.stage>=2)return false}
    else if(n!==progress.stage+1||n===3&&state.interior?.id!=='suite')return false;
    if(n===2)progress.resident=state.gender;
    progress.stage=n;sounds.success();
    if(n<3)state.pin=nextPlace();
    else state.hour=7.75; // The calendar now shows the first morning of training.
    save();
    return true;
  }
  function welcome(){
    if(progress.stage){say('小程  /  迎新志愿者','又见面了！要是找不到路，我送你过去。',[...links(nextPlace()),['自己逛逛',close]]);return}
    say('小程  /  迎新志愿者','同学，行李箱先靠这儿吧。是去健雄书院报到吗？',[
      ['我是 JH01 班的'+social.name(),()=>{
        sounds.paper();say('小程  /  迎新志愿者','从北门沿林荫大道往里走，在桃园路口左转，沿路找到桃七八宿舍区的南门。穿过门洞，到中庭右转就是健雄书院。进书院后，左边有 JH01 班的报到席。',[
          ['请带我过去',()=>{advance(1);travel(porch)}],['收下路线，自己走',()=>{advance(1);close()}]
        ]);
      }],['等我翻翻背包',close]
    ]);
  }
  function mentor(){
    $('checkin')?.remove();const menu=$('mentorTopics');
    const b=add(menu.parentNode,'button','','action');b.id='checkin';menu.before(b);
    const s=progress.stage;
    b.textContent=s<2?'JH01 班 · 办理新生报到':'请教课程与复习';
    if(s<2)$('mentorLine').textContent=(state.hour>=18||state.hour<6?'晚上好':'你好')+'，'+social.name()+'！欢迎来健雄书院。'+(s?'小程给你指过路了吧？':'')+'我们先核对一下班级和宿舍。';
    b.onclick=()=>{
      $('mentorChat').close();
      if(s<2)say('核对报到单','姓名　'+social.name()+'\n班级　JH01 班　 /　 '+schoolName(state.profile)+'\n班内职务　班长\n宿舍　桃园八舍 C 区三层 310 室',[
        ['确认报到，领取钥匙',()=>{
          if(!advance(2)){close();return}
          say('林老师','班长，这是你的一卡通和 C310 的钥匙。出门沿两座书院中间的小路往北走，过了 D 座再右转。\n'+(state.handset?.minutes.some(m=>m.id===0)?'第一次班会的纪要我看到了。下次集合也照你们说好的办。':state.handset?.meet?'班群里的通知我看到了。记得看一下还有谁没回复。':'安顿好以后，记得在手机里给大家发个班会通知。'),[
            ['前往桃八 C',()=>travel(destinations.dorm)],['收好钥匙',close]
          ],'健雄书院　 /　 报到完成');
        }],['稍后核对',close]
      ],'健雄书院　 /　 新生报到');
      else open(progress.stage===3?2:progress.notes.length?4:1);
    };
  }
  function unpack(){
    const owner=state.gender===progress.resident;
    say(social.name(),owner?'门锁咔哒一声。左手边的桌子贴着我的名字，窗边晾着两件刚洗的衣服。':'我帮'+social.other()+'把箱子抬过了门槛。我们说好，以后整理地图，就到 C310 这张桌子旁碰头。',[
      [owner?'把行李收进衣柜':'帮忙把行李收好',()=>{
        advance(3);say('阿禾的便签','“班长，我去食堂了！明早八点体育馆南广场集合。你拿班旗，我带地图。”',[
          ['跟阿禾去集合',year.goGoal],
          ['去教一认认路',()=>{progress.selected=2;travel(destinations.teaching)}],['先收拾一下书桌',close]
        ],'入住完成　 /　 桃八 C310');
      }],['先看看房间',close]
    ],'桃八 C310　 /　 开学第一天');
  }
  return {open,mentor,welcome,unpack,say,close,links,nextPlace,year};
}
