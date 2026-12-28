import {schoolName} from '../identity.js';
import css from './screen.css';
import {weekDay,weekday,minute,time,start,today,brief,syncWeek,timetable,unread,openMotion,receiptCount,classUpdate,atTime,ready,rollMeeting,storyId,threadId} from './model.js';
import {className,rooms,meetings} from './campus.js';
import {icon,btn,esc,line,panel,title,tag,hint,tile,options,skyline} from './ui.js';
import {meetingScene} from './meeting.js';
import {roomFinder} from './rooms.js';
import {classOffice} from './class.js';
import {studyDesk} from './academic.js';
import {services,destinationsFor} from './services.js';
import {bulletinBoard} from './forum.js';
import {inbox} from './inbox.js';
import {stampPage,keepsake,renderStampPrint,printStampCard} from './stamp-page.js';
import {stampFor,stamps} from '../activity-stamps.js';
import {activities,activityScreen,validActivity} from './activities.js';

const $=id=>document.getElementById(id);
const tabs=[['inbox','消息','MessageCircle'],['contacts','通讯录','NotebookTabs'],['home','工作台','LayoutGrid'],['feeds','资讯','Newspaper'],['profile','我','UserRound']];
const apps=[
  ['office','班长事务','ClipboardList',0,'班会 通知 群公告 回执 班委'],
  ['schedule','课表','CalendarDays',1,'课程 上课 教务'],
  ['card','校园卡','CreditCard',3,'一卡通 充值 余额 账单'],
  ['bus','校园接驳车','BusFront',5,'校车 线路'],
  ['agenda','我的日程','CalendarRange',2,'时间 钟 预约'],
  ['explore','校园地图','Map',0,'云游东南 瞬移'],
  ['lib','图书馆','LibraryBig',1,'阅读位 预约 借书 自习 追光剧场'],
  ['meals','食堂超市','Utensils',4,'美食 用餐 桃北 湖滨 橘园'],
  ['events:0','素质讲座','MicVocal',4,'人文 大学十问 健雄书院'],
  ['events:2','导师交流','Coffee',3,'健雄书院 午谈'],
  ['events:1','特色课程','School',2,'研讨 学业生活'],
  ['journal:0','校园日志','BookOpen',0,'剧情 主线 任务'],
  ['friend','同伴位置','LocateFixed',1,'邀请 好友 双角色'],
  ['album','相册','Images',2,'拍照 摄影 双人'],
  ['archive','班会纪要','BookMarked',5,'存档 历史'],
  ['thread','班级群','MessagesSquare',0,'聊天 消息 班长'],
  ['rooms','教室查借','DoorOpen',0,'空教室 教室借用 教一 学习 自习 讨论 班会'],
  ['calendar','东大校历','CalendarCheck2',3,'学校日历 放假 学期 寒假 暑假 学年'],
  ['sports','运动场馆','Trophy',2,'游泳 体育馆 球场'],
  ['forum','虎踞龙蟠','MessageSquareText',1,'BBS 论坛 寻物 失物招领 发帖'],
  ['party','九龙湖大乱斗','Gamepad2',0,'游乐场 游戏 竞赛'],
  ['leisure','课余活动','Disc3',4,'休闲 课外 娱乐 常玩 个人纪录 成绩 小游戏 收藏 集章册 纪念卡 盖章 金章']
];
const heading=Object.fromEntries([...tabs,...apps].map(([id,label])=>[id,label]));
Object.assign(heading,{home:'数智东南',stamp:'校园集章册',keepsake:'我的纪念卡',search:'搜索应用',lesson:'课程详情',events:'健雄书院',event:'活动详情',bulletin:'校园通知',
  thread:className+' 班级群',minute:'班会纪要',site:'地点详情',book:'馆藏小辑',line:'接驳线路',recharge:'校园卡',photo:'校园相册',
  post:'帖子详情',replan:'调整集合',profile:'我',custom:'管理常用应用'});
const starter=apps.slice(0,4).map(a=>a[0]);
const def=key=>apps.find(([id])=>id===key);

export function installHandset(){
  const style=document.createElement('style');style.textContent=css;document.head.append(style);
  $('pause').insertAdjacentHTML('beforebegin',`<button id="handsetToggle" aria-label="校园手机" title="校园手机 · N" aria-keyshortcuts="N">${icon('Smartphone')}<span>手机</span><i hidden></i></button>`);
  $('termMenu').insertAdjacentHTML('beforebegin',`<button class="action" id="handsetMenu">${icon('Smartphone')}校园手机　N</button>`);
  document.body.insertAdjacentHTML('beforeend',`<dialog id="handset" aria-labelledby="hHeading">
    <div id="hShell">
      <div id="hStatus"><b></b><span></span><div>${icon('Signal')}${icon('Wifi')}${icon('BatteryFull')}</div></div>
      <div id="hBar"></div><div id="hScreen" tabindex="-1"></div><div id="hToast" role="status" hidden></div>
      <nav id="hDock" aria-label="校园手机导航"></nav>
      ${btn('home','<span></span>','h-home','aria-label="回工作台"')}
    </div>
    </dialog><dialog id="classSession" aria-label="主持班会"></dialog>`);
}
export function handset(ctx){
  const {state,save,social,hall,resetInput,notify}=ctx,p=state.handset,t=state.term;
  const dialog=$('handset'),screen=$('hScreen'),dock=$('hDock'),toggle=$('handsetToggle'),count=toggle.querySelector('i');
  let history=[],route='home',timer,previous='',lastMinute=-1;
  p.starredGames=p.starredGames.filter(validActivity);
  p.recentGames=p.recentGames.filter(validActivity);
  const current=()=>route.split(':')[0];
  // Compare ranks only on entering the phone. A first visit after loading
  // an old save should show its earned stamps without stale alerts.
  let seen=stamps(state).map(item=>item.tier),pending=[];
  function checkCollection(){
    pending=stamps(state).filter(item=>seen[item.index]<item.tier);
  }
  const night=()=>state.hour>=18.25||state.hour<6.25;
  const scene=meetingScene(ctx,open);
  const pins=destinationsFor(ctx.places);
  const west=ctx.bus.fleet.flatMap(v=>v.stops).find(s=>s.label==='体育馆西');
  pins.gymWest=west?['体育馆西站',west.x,west.z,0]:pins.gym;
  function mark(key){
    if(!p.read.includes(key)){p.read.push(key);if(p.read.length>60)p.read.shift()}
  }
  function badge(){
    const n=unread(t,p).length;
    count.hidden=n===0||p.quiet;
    if(count.textContent!==String(n))count.textContent=String(n);
    return n;
  }
  function toast(msg){
    clearTimeout(timer);$('hToast').textContent=msg;$('hToast').hidden=false;
    timer=setTimeout(()=>$('hToast').hidden=true,1950);
  }
  function leave(fn){
    resetInput();dialog.close();
    if(fn?.()===false)notify('暂时无法前往，换个位置再试试');
  }
  function pin(site){
    if(!site){toast('地点暂不可用');return}
    state.pin=site.slice();save();leave();notify('已标记 · '+site[0]);
  }
  function toggleIn(list,v){
    const n=list.indexOf(v);if(n<0)list.push(v);else list.splice(n,1);save();
  }
  const ui={scene,open,to,back,refresh,leave,toast,pin,pins,night,current,read:mark,toggle:toggleIn};
  const office=classOffice(ctx,ui),studies=studyDesk(ctx,ui),servicesUI=services(ctx,ui),mail=inbox(ctx,ui);
  ui.preview=servicesUI.preview;
  const forum=bulletinBoard(ctx,ui);
  const features=[office,studies,servicesUI,mail,roomFinder(ctx,ui,office),forum];
  const favorites=()=>p.stars.length===4&&p.stars.every(def)?p.stars:starter;
  const weather=()=>state.weather===1?['薄雾','CloudFog']:state.weather===2?state.season===4?['小雪','Snowflake']:['阵雨','CloudRain']:
    state.hour<6||state.hour>=18.25?['晴夜','Moon']:['晴朗','Sun'];
  function grid(list){
    return `<div class="h-grid">${list.map(([id,label,glyph,tone])=>btn(id,tile(glyph,tone)+'<span>'+esc(label)+'</span>','h-app')).join('')}</div>`;
  }
  function home(){
    const s=today(state),m=p.meet,idx=openMotion(t,p),[sky,symbol]=weather();
    const next=s?s.time.slice(0,5)+'  '+s.name:mail.bulletin()[0];
    const common=favorites(),available=apps.filter(([id])=>!common.includes(id));
    const section=(name,items)=>items.length?title(name)+panel(grid(items)):'';
    const lead=idx<0?'翻开班会纪要':meetings[idx].title;
    return btn('agenda',`${skyline(night())}<div class="h-hero-text"><div>${icon(symbol)}九龙湖　·　${sky}</div>
        <strong>${esc(weekDay(p.day))}<i></i>${esc(brief(t))}</strong>
        <span>${icon(s?'Clock3':'Mail')}${esc(next)}</span></div>`,'h-hero')+
      btn(m||idx>=0?'office':'archive',tile('ClipboardCheck',0)+`<span class="h-grow"><small>${className} 班　/　班长　${m?(ready(m)?atTime(m,p.day):'回执 '+receiptCount(m)+' / 6'):''}</small>
        <b>${esc(lead)}</b></span><em>${m?(ready(m)?'去主持':'收回执'):idx<0?'查看':'发通知'}${icon('ChevronRight')}</em>`,'h-work')+
      title('常用应用',btn('custom',icon('SquarePen')+'编辑','h-more'))+panel(grid(common.map(def)))+
      section('日常必备',available.filter(a=>apps.indexOf(a)<8))+
      section('学业生活',available.filter(a=>apps.indexOf(a)>=8&&apps.indexOf(a)<12))+
      section('校园服务',available.filter(a=>apps.indexOf(a)>=16))+
      section('班级与好友',available.filter(a=>apps.indexOf(a)>=12&&apps.indexOf(a)<16))+
      hint('九龙湖来信　·　单机游戏内的虚构校园服务');
  }
  function profile(){
    return `<div class="h-id">${tile('UserRoundCheck')}<div><strong>${esc(social.name())}</strong>${tag('班长')}<small>${esc(schoolName(state.profile))} · ${className} 班　/　${esc(brief(t))}</small></div></div>`+
      hint('班长由你担任。切换主角后，班务和课表保留，私聊换到对方视角。')+
      panel(line('studio','主角造型室','捏脸、染发、换装、配饰与改名','UserRound','',2))+
      panel(line('archive','班会纪要',p.minutes.length+' 份记录','ClipboardList'),line('album','校园相册','最近的照片与同行回忆','Images','',2),
        line('card','校园卡','余额 ¥'+p.balance.toFixed(2),'CreditCard','',3),line('journal:4','我的笔记',t.year.attended.length+' 堂课　'+t.year.visits.length+' 场书院活动','BookOpen','',1))+
      title('手机设置')+panel(line('custom','常用应用','调整工作台第一排','LayoutGrid'),
        line('quiet','消息提醒',p.quiet?'静音中，打开消息仍可查看':'未读角标与课前提醒',p.quiet?'BellOff':'Bell',p.quiet?'已关':'已开',4))+
      title('显示外观')+options(['跟随昼夜','浅色','深色'],['auto','light','dark'].indexOf(p.dark),'theme')+
      hint('《九龙湖来信》游戏模拟。所有消息、消费和预约均在本地，不连接学校账号。');
  }
  function custom(){
    const list=favorites();
    return hint('点应用替换最早加入的一项，第一排始终保留四个入口。')+
      title('常用应用',btn('defaults','恢复默认','h-more'))+panel(grid(list.map(def)))+
      title('添加到第一排')+panel(grid(apps.filter(([id])=>!list.includes(id)).map(([id,...a])=>['star:'+id,...a])));
  }
  function results(str){
    const clean=v=>v.replace(/\s+/g,'').toLowerCase(),q=clean(str);
    const filtered=apps.filter(([,n,,,terms])=>clean(n+terms).includes(q));
    const matches=q?activities.filter(([,name,terms])=>clean(name+terms).includes(q)):[];
    const shortcuts=matches.length?title('校园活动')+panel(...matches.map(([id,name,,note,glyph])=>line(id,name,note,glyph))):'';
    return shortcuts+(filtered.length?panel(grid(filtered)):matches.length?'':hint('没找到。试试“课表”“篮球”或“跑酷”。'));
  }
  function render(key,v,w,u){
    switch(key){
      case 'home':return home();
      case 'stamp':return stampPage(state,v);
      case 'keepsake':return keepsake(state,v);
      case 'leisure':return activityScreen(state,v||'all');
      case 'profile':return profile();
      case 'custom':return custom();
      case 'search':return `<label class="h-search">${icon('Search')}<input id="hQuery" type="search" autocomplete="off" aria-label="搜索应用" placeholder="搜课表、篮球、跑酷、射箭…"></label><div id="hResults">${results('')}</div>`;
    }
    for(const tool of features){const html=tool.page(key,v,w,u);if(html!==undefined)return html}
    return home();
  }
  function refresh(scroll='keep'){
    const [key,v,...args]=route.split(':'),old=screen.scrollTop;
    if(key==='leisure'&&v==='album'&&pending.length){
      for(const row of pending)seen[row.index]=row.tier;
      pending=[];
    }
    const bar=$('hBar'),label=key==='dm'?mail.lookup(+v):heading[key]||'工作台';
    const focus=dialog.contains(document.activeElement)?document.activeElement.dataset.do:'';
    const atRoot=tabs.some(([name])=>name===key);
    const section=atRoot?key:history[0]?.route||'home';
    if(key==='thread'||key==='office'){
      mark('intro-'+openMotion(t,p));if(p.meet)mark(threadId(p.meet));
      if(key==='thread'){
        mark('recap-'+p.minutes.length);
        const update=classUpdate(t,p);if(update)mark(update);
      }
    }
    if(key==='minute'||key==='archive')mark('recap-'+p.minutes.length);
    if(key==='bulletin')mark(storyId(t));
    if(key==='dm'&&+v<0)mark(+v===-1?'friend':'dorm');
    const n=badge();
    dialog.classList.toggle('h-dark',p.dark==='dark'||p.dark==='auto'&&night());
    $('hStatus').firstChild.textContent=time(minute(state.hour));
    bar.innerHTML=(!atRoot?btn('back',icon('ChevronLeft'),'h-round','aria-label="返回"'):'')+
      `<div id="hHeading">${esc(label)}${key==='home'?'<small>工作台</small>':''}</div>`+
      (key==='home'?btn('leisure:all',icon('Gamepad2')+'活动','h-play-link','aria-label="打开课余活动"'):'')+
      (key==='home'?btn('search',icon('Search'),'h-round','aria-label="搜索应用"'):'')+
      btn('dismiss',icon('X'),'h-round','aria-label="收起手机"');
    dock.innerHTML=tabs.map(([id,name,glyph])=>btn(id,icon(glyph)+'<span>'+name+'</span>'+(id==='inbox'&&n?'<i>'+n+'</i>':''),'',`aria-pressed="${section===id}"`)).join('');
    screen.dataset.page=key;screen.innerHTML=render(key,v,...args);
    if(key==='keepsake')renderStampPrint(state,v);
    if(pending.length&&['home','leisure'].includes(key)){
      const next=key==='home'?'leisure:all':'selectGames:album';
      const b=dialog.querySelector('[data-do="'+next+'"]');
      if(b){
        b.classList.add('h-has-prize');
        b.setAttribute('aria-label',(key==='home'?'课余活动':'集章')+'，有 '+pending.length+' 枚新印章');
      }
    }
    screen.scrollTop=scroll==='bottom'?screen.scrollHeight:scroll==='top'?0:typeof scroll==='number'?scroll:old;
    if(dialog.open){
      const restore=scroll==='keep'&&focus?[...dialog.querySelectorAll('[data-do]')].find(b=>b.dataset.do===focus):null;
      (restore||screen).focus({preventScroll:true});
      if(key==='search')$('hQuery').focus();
    }
  }
  function to(next,replace=false){
    if(tabs.some(([id])=>next===id))history=[];
    else if(!replace&&route!==next){
      if(!history.length&&route!=='home'&&!tabs.some(([id])=>id===route))history.push({route:'home',y:0});
      history.push({route,y:screen.scrollTop});
      if(history.length>15)history.splice(1,1);
    }
    route=next;refresh(current()==='dm'||current()==='thread'&&!p.sharedLesson&&!p.sharedPhoto&&!classUpdate(t,p)?'bottom':'top');
  }
  function back(){
    const last=history.pop();route=last?.route||'home';refresh(last?.y||0);
  }
  function open(start='home'){
    if(ctx.blocked()||dialog.open||ctx.paused())return;
    resetInput();syncWeek(t,p);rollMeeting(state);history=[];route=start;
    if(start!=='home')history.push({route:'home',y:0});
    checkCollection();
    $('hToast').hidden=true;office.reset();refresh('top');
    dialog.showModal();screen.focus({preventScroll:true});
  }
  function run(id){
    const [action,v,w,u]=id.split(':');
    switch(action){
      case 'back':back();return;
      case 'dismiss':leave();return;
      case 'studio':leave(ctx.openStudio);return;
      case 'party':leave(()=>ctx.openParty(v,route==='stamp:basket'?'three':undefined));return;
      case 'tablePoker':leave(()=>ctx.openDorm('landlord'));return;
      case 'tableTile':leave(()=>ctx.openDorm('mahjong'));return;
      case 'disc':leave(ctx.openLawn);return;
      case 'trial':leave(ctx.openTrial);return;
      case 'fair':leave(ctx.openFair);return;
      case 'ink':leave(ctx.openInk);return;
      case 'nook':leave(ctx.openNook);return;
      case 'cats':leave(ctx.openCats);return;
      case 'dispatch':leave(ctx.openDispatch);return;
      case 'football':leave(ctx.openFootball);return;
      case 'shuttle':leave(ctx.openShuttle);return;
      case 'gala':leave(ctx.openGala);return;
      case 'ascent':leave(ctx.openBooks);return;
      case 'mailRide':leave(ctx.openPost);return;
      case 'lantern':leave(ctx.openLantern);return;
      case 'nightwatch':leave(ctx.openWatch);return;
      case 'putting':leave(ctx.openPutting);return;
      case 'canteenRush':leave(ctx.openKitchen);return;
      case 'angling':leave(ctx.openFishing);return;
      case 'kite':leave(ctx.openKite);return;
      case 'photoQuiz':leave(ctx.openPhoto);return;
      case 'browseGallery':leave(()=>ctx.openGallery(true));return;
      case 'selectGames':to('leisure:'+v,true);return;
      case 'printStyle':if(route!=='keepsake:'+v)to('keepsake:'+v,true);return;
      case 'printCard':{
        try{printStampCard()}catch{toast('未能下载，可长按纪念卡保存')}
        return;
      }
      case 'wear':{
        const mark=stampFor(state,v);
        if(mark?.tier)leave(()=>ctx.openKite(v));
        return;
      }
      case 'likeGame':{
        const mode=id.slice(9);
        if(validActivity(mode)){
          toggleIn(p.starredGames,mode);
          refresh();toast(p.starredGames.includes(mode)?'已加入常玩':'已从常玩移除');
        }
        return;
      }
      case 'quiet':p.quiet=!p.quiet;save();refresh();return;
      case 'theme':p.dark=['auto','light','dark'][+v];save();refresh();return;
      case 'star':p.stars=[...favorites().slice(1),id.slice(5)];save();refresh();toast('已加入常用应用');return;
      case 'defaults':p.stars=[];save();refresh();return;
      case 'journal':leave(()=>hall.journal(+v));return;
    }
    for(const tool of features)if(tool.run(action,v,w,u))return;
    to(id,current()==='events'&&action==='events');
  }
  dialog.addEventListener('click',e=>{
    const b=e.target.closest('button[data-do]');
    if(e.target===dialog){
      const box=dialog.getBoundingClientRect();
      if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)leave();
      return;
    }
    if(!b||!dialog.open)return;
    run(b.dataset.do);
  });
  dialog.addEventListener('submit',e=>{
    e.preventDefault();
    if(e.target.id==='hReply')e.target.querySelector('button').click();
  });
  dialog.addEventListener('input',e=>{
    if(e.target.id==='hQuery')$('hResults').innerHTML=results(e.target.value);
    if(e.target.id==='hExtra')office.input(e.target.value);
  });
  dialog.addEventListener('change',e=>{
    if(e.target.matches('select[data-field]'))servicesUI.change(e.target.dataset.field,+e.target.value,route);
  });
  dialog.addEventListener('keydown',e=>{
    if(e.key==='Enter'&&!e.isComposing&&e.target.id==='hQuery')$('hResults').querySelector('button')?.click();
    if(e.key==='Backspace'&&!e.target.matches('input,textarea')){e.preventDefault();back()}
  });
  dialog.addEventListener('cancel',e=>{if(history.length){e.preventDefault();back()}});
  dialog.addEventListener('close',()=>{clearTimeout(timer);badge()});
  toggle.onclick=()=>open();
  $('handsetMenu').onclick=()=>{$('panel').close();open()};
  function tick(){
    const stamp=storyId(t)+'-'+weekDay(p.day);
    if(previous!==stamp){previous=stamp;syncWeek(t,p);badge();lastMinute=-1}
    const now=minute(state.hour);
    if(lastMinute!==now){
      lastMinute=now;
      if(rollMeeting(state)){
        save();badge();
        if(!p.quiet)notify('已为你保留回执，班会顺延至'+atTime(p.meet,p.day));
      }
      const s=timetable(t,weekday(p.day)).find(s=>p.reminders.includes(s.id)&&start(s)>now&&start(s)-now<=10);
      const m=p.meet;
      const id=s?'class-'+s.id:ready(m)&&!m.called&&m.day===p.day&&m.at>=now&&m.at-now<=10?'meet-'+m.id:'';
      const key=p.key+'-'+p.day+'-'+id;
      if(id&&!p.quiet&&!p.sent.includes(key)){
        p.sent.push(key);if(p.sent.length>48)p.sent.shift();
        notify(s?s.name+' · '+s.time.slice(0,5)+' '+(s.room||'自修'):'班长，'+time(m.at)+' 在'+rooms[m.place].short+'集合');
      }
    }
    if(p.study===1&&state.interior?.id==='reading'&&ctx.indoor.activity==='reading'&&ctx.indoor.time>.3){
      p.study=2;save();ctx.sounds.confirm();notify('图书馆预约 · 西窗阅读位已签到');
    }
  }
  badge();
  function startActivity(id){
    if(!validActivity(id))return;
    if(id==='site:range'){open(id);return}
    // A stamp page can request the three-point variant. Opening a game
    // from the gallery should not inherit a previously visited stamp.
    route='leisure:all';run(id);
  }
  return {open,dialog,scene,forum,tick,startActivity,snapshot:servicesUI.snapshot,findPhoto:servicesUI.findPhoto};
}
