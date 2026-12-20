import {messageFrom,lastPage} from './after-class.js';
import {chapters,phaseName,dateTag,goal,taken,thought,letters,questions,examItems,markOf,examLine,keepsake,mail,imprint,canStudy,canJoin,stem,termNumber,inCollege} from './year-plan.js';
import {semesters,byId,days} from './semester-data.js';
import {events,eventNote} from './year-activities.js';
import {schedule,venue,sports,pageFor} from './year-courses.js';
import {destinations} from './term-plan.js';
import {sessionHint} from './handset/model.js';

// A folding map, with the four-season palette keyed to the journal chapter.
function illustration(parent,tone){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 278 138');svg.setAttribute('aria-hidden','true');
  const palettes=[['#749d83','#f2c575','#295756'],['#83ab98','#ffe9ad','#366d6c'],['#82a8bd','#fff0c1','#3a536c'],['#9ca997','#df9b77','#3d635e']];
  const [tree,sun,ink]=palettes[tone%4];
  svg.innerHTML=`<circle cx="192" cy="56" r="40" fill="${sun}"/><path d="M4 96Q34 83 85 86T179 79T276 71V130H4" fill="${tree}" opacity=".58"/>
  <g fill="${ink}"><path d="M74 103V64L66 63V60L174 40L230 59V63H225V103Z"/>
  <path d="M48 67L174 39L249 61L244 62L174 45L55 69Z"/><rect x="89" y="103" width="131" height="5" rx="1"/>
  <path d="M131 66V46L167 38L207 52V102H131Z"/></g>
  <g stroke="#f8ecd2" stroke-width="2" fill="none"><path d="M78 70L171 53L225 67M82 78L171 64L224 74M83 87L171 78L222 83M74 99L171 94L223 96"/>
  ${Array.from({length:13},(_,i)=>'<path d="M'+(83+i*11)+' '+(70-Math.min(i,8)*1.63+Math.max(0,i-8)*2.8)+'V101"/>').join('')}</g>
  <path d="M137 102V73L169 66L198 75V102Z" fill="${ink}"/><path d="M146 102V78L168 73L190 78V103M168 73V102" fill="none" stroke="#ffebb2" stroke-width="3"/>
  <path d="M36 109H275L257 113H7Z" fill="${tree}"/><g stroke="${tree}" stroke-width="2"><path d="M38 118H187m9 0h32m-201 7h170m12 0h40m-180 7h48m12 0h56"/></g>
  ${[36,62,91,225,241,258].map((x,i)=>'<g transform="translate('+x+' '+[85,68,80,82,63,80][i]+')"><path d="M0 0V'+[21,38,26,24,43,26][i]+'" stroke="'+ink+'" stroke-width="3"/><ellipse rx="'+[13,17,13,17,14,16][i]+'" ry="'+[18,25,17,17,29,19][i]+'" fill="'+(i%2?tree:ink)+'"/></g>').join('')}
  <path d="M24 40q7-3 10 2q0-6 8-8m14-7q5-1 8 3q1-5 6-7m13 11q6-2 9 2q2-6 10-6" fill="none" stroke="${ink}" stroke-width="1.5"/>`;
  parent.append(svg);
}
export function yearPages(ctx,ui){
  const {state,save,porch}=ctx,{add,choices,entry,open,goGoal,goClass,goEvent,point,nextPlace,active,booked,legacy}=ui;
  const y=state.term.year;
  const small=t=>add(entry,'div',t,'aside'),text=t=>add(entry,'p',t),heading=t=>add(entry,'h3',t);
  const note=t=>add(entry,'div',t,'rubric');
  const reset=()=>{entry.replaceChildren();entry.scrollTop=ui.book.scrollTop=0};
  function row(label,info,badge,fn){
    const b=add(entry,'button','','course'),d=add(b,'div','');
    add(d,'b',label);add(d,'span',info);add(b,'em',badge);b.onclick=fn;return b;
  }
  function banner(label,title,date,tone){
    const b=add(entry,'div','','folio');
    illustration(b,tone);add(b,'small',label);add(b,'strong',title);add(b,'span',date);
  }
  function chapter(){
    const g=goal(y),i=y.index,ch=chapters[i],s=stem(y),e=events[ch?.event];
    const name={drill:'九龙湖来信',exam:'八月的晚自习',finish:'最后一次点名',holiday:'假期里的来信',
      senior:'这回换我带路',done:'四年纪念页'}[g]||ch?.name;
    banner(phaseName(y)+'　/　JH01',name,dateTag(y),g==='holiday'?2:i);
    if(g==='done'){
      text(imprint(y)+'\n'+lastPage(state.pair));heading('大一留下的问题');text(letters(y,state.profile,state.names));
      choices(entry,[['去迎新棚重读',goGoal],['看看两人的相册',()=>ctx.social.album()]]);
      for(const [n,c] of chapters.entries())row(semesters[n].label+'　'+c.name,keepsake(y,n)+' · '+mail(y,n),'翻阅',()=>archive(n));
      note('大四没有排课。所有上过的课程、书院的约定，以及还没走完的路都留在这里。');return;
    }
    const intro=['drill','exam','finish'].includes(g);
    const order=intro?['drill','exam','finish']:y.phase==='term'?['course','event','field','final']:null;
    if(order){
      const items=add(entry,'div','','threads');
      const list=intro?['队列集合','英语考试','军训结营']:['上课','书院','走访','期末'];
      list.forEach((title,n)=>add(items,'span',(n<order.indexOf(g)?'✓ ':n+1+'　')+title,n<order.indexOf(g)?'past':order[n]===g?'now':''));
    }
    const assembly=state.handset?.minutes.find(m=>m.id===0);
    const gathering=assembly?['林栀在班群里标出了红旗的位置。到体育馆南广场以后，班长负责点名。','陈屿约好在桃八楼下等大家。到体育馆南广场以后，班长负责点名。'][assembly.vote]:'阿禾把闹钟提前了十分钟。可我们拿着小程的地图，还是绕到了体育馆另一边。先找到 JH01 班的小旗。';
    const lines={
      drill:[y.drill?'还在队伍里':'早上八点，体育馆南广场',y.drill===2?'散训时，教官在队伍前面展开了英语分级考试通知。':gathering,'前往军训集合点'],
      exam:['教一 211　·　18:30 — 20:30','军训第九天，晚上的英语分级考试就要开始了。身份证和一卡通已经装好。\n模拟卷已答 '+y.answers.length+' / 5 题，退出可以继续。','前往教一 211'],
      finish:['九月的第二个星期二','交卷那晚我们并排走回桃园。'+examLine(markOf(y.answers))+' 今天是军训的最后一天。','返回广场结营'],
      course:['去听一堂课',ch?.lead+'\n'+ch?.classLine,'去上《'+s?.name+'》'],
      event:['健雄书院 · '+e?.space.name,ch?.invite,'参加《'+e?.title+'》'],
      field:[ch?.where,'阿禾已经在等我了。'+(i===0?'手里那两张纸，一张画着路线，另一张写着大学里的第一个问题。':ch?.detail.split('。')[0]+'。'),ch?.field],
      final:['回桃八 C310',keepsake(y)+'已经夹进书里。回寝室整理这一学期的课堂笔记，和阿禾商量假期的事。','整理期末笔记'],
      holiday:[phaseName(y)+'　·　旧信封',ch?.letter+'\n回信后将进入'+(semesters[i+1]?.label||'新的学期')+'，也可以留在假期继续逛逛。','拆信，给阿禾回信'],
      senior:['没有早八的第一天','这学期的课表是一张白纸。阿禾把小程当年的红马甲递给我。信封里还装着'+mail(y,5)+'。想参加迎新时，就回北门的红棚吧。','回迎新引导处']
    };
    const [title,body,cta]=lines[g];heading(title);text(body);
    const options=[[cta,goGoal]];
    if(g==='course')options.push(['自己选课',()=>open(1)]);
    if(g==='event')options.push(['浏览活动',()=>open(2)]);
    if(g!=='holiday')options.push(['地图标记',()=>{
      const p=nextPlace();
      if(g==='course')y.enroute=s.id;
      if(g==='event')y.booking=e.id;
      point(p);
    }]);
    else options.push(['继续过假期',()=>ui.book.close()]);
    choices(entry,options);
    if(g==='course')small(schedule(s)+'　'+venue(s)+'　'+sessionHint(state,s));
    if(g==='event')small(e.subtitle+'　·　'+e.time+'　'+sessionHint(state,e));
    if(g==='course'&&i)small('返校行李　/　'+mail(y,i-1));
    if(g==='holiday')row('这一学期留下了什么？',keepsake(y),'回看',()=>archive(i));
    note('到达后按 E 或点互动按钮。按 J 随时查看进度，只有你的选择会推进学期。');
  }
  function strip(labels,chosen,fn){
    const list=add(entry,'div','','weekStrip');
    labels.forEach((title,i)=>{const b=add(list,'button',title);b.setAttribute('aria-pressed',i===chosen);b.onclick=()=>fn(i)});
    return list;
  }
  function courses(i=y.index){
    reset();const t=semesters[i];
    strip(semesters.map(v=>v.label),i,courses);
    const access=active()&&canStudy(y,i);
    heading(i===6?'大四 · 自由学年':t.label+'　/　'+t.sessions.length+' 个上课时段');
    if(i===6){
      text('最后一页是空白的。这一年没有安排课程。选前面的学期可以重温课堂。');
      choices(entry,[['去健雄书院看看',()=>open(2)],['回看大一上',()=>courses(0)]]);
    }else{
      small('样本周　'+t.date+'　·　'+(access?(i===y.index&&y.phase==='term'?'选一门课即可推进剧情':'可以自由回听'):'到本学期后可以上课'));
      for(let d=1;d<=7;d++){
        const list=t.sessions.filter(s=>s.day===d);if(!list.length)continue;
        add(entry,'h4',days[d-1],'weekday');
        for(const s of list){
          const visited=y.attended.includes(s.id),featured=s.name===chapters[i].feature;
          row(s.name,s.time+'　'+s.period+'　'+venue(s),visited?'✓ 笔记':featured?'主线推荐':access?'选课':'预览',()=>courseDetail(s,i));
        }
      }
      if(t.other.length){add(entry,'h4','未标注节次','weekday');
        for(const name of t.other)row(name,'课表单列，保留为自读题','翻阅',()=>selfStudy(name,i));
      }
      if(t.notice)small(t.notice);
    }
    choices(entry,[['教一日常练习',()=>{reset();legacy(false);choices(entry,[['返回课表',()=>courses(i)]])}]]);
  }
  function selfStudy(name,i){
    const p=pageFor({name});reset();heading(name);text(p.q);
    choices(entry,p.choices.map((a,j)=>[a,()=>{reset();heading(j===p.right?'回答正确':'翻开参考页');text(p.note);choices(entry,[['返回课表',()=>courses(i)]])}]));
  }
  function courseDetail(s,i){
    reset();const p=pageFor(s),done=y.attended.includes(s.id),access=active()&&canStudy(y,i);
    heading(s.name);small(semesters[i].label+'　'+schedule(s)+'　'+venue(s));
    text(p.title+'\n'+p.q);
    if(done)text('课堂笔记　/　'+p.note);
    const options=[];
    if(access){
      small(sessionHint(state,s));
      options.push([done?'再去听课':!s.room?'到 C310 自修':sports(s)?'前往体育集合点':'前往 '+s.room,()=>goClass(s)]);
    }
    else small('推进到'+semesters[i].label+'后可前往上课。');
    if(access)options.push(['标记上课地点',()=>{y.enroute=s.id;point(ui.home(s))}]);
    options.push(['返回课表',()=>courses(i)]);choices(entry,options);
    note(!s.room?'这次课表没有标出教室，在宿舍完成自修。':sports(s)?'体育课按原课表记名，在相应园区附近集合。':'教学场景共用一套教室，投影和门牌随所选课程更新。');
  }

  function house(filter=0){
    reset();heading('健雄书院　/　活动册');
    small('到场后按 E 参与。早到可以等候，错过的场次顺延到次日。');
    strip(['全部','人文讲座','特色课程','导师交流'],filter,house);
    const current=goal(y)==='event'?chapters[y.index].event:'';
    const list=Object.values(events).filter(e=>filter===0||e.type===filter-1).sort((a,b)=>
      Number(b.id===current)-Number(a.id===current)||a.from-b.from||a.type-b.type);
    for(const e of list){
      const live=active()&&canJoin(y,e);
      const label=e.id===current?'本章':y.visits.includes(e.id)?'✓ 已参加':live?'预约':semesters[e.from].label+'开放';
      row(e.title,(e.id==='ten'?'江老师 主讲　':'')+e.kind+' · '+e.space.name+'　'+e.time,label,()=>detail(e,filter));
    }
    note('活动原型来自吴健雄学院公开资料。互动故事、对话、问题和玩家笔记均为游戏创作。');
  }
  function detail(e,filter=0){
    reset();const record=y.visits.includes(e.id);
    banner(e.kind,e.title,'健雄书院 · '+e.space.name,e.type);
    heading(e.subtitle);small(e.time+'　·　'+e.space.tip);
    if(record){
      if(e.id==='ten')text(letters(y,state.profile,state.names));
      else text('我的笔记　/　'+eventNote(y,e));
    }else text(e.opening);
    const options=[];
    if(active()&&canJoin(y,e)){
      small(sessionHint(state,e));
      options.push([record?'重返活动现场':'预约并前往',()=>goEvent(e)],['预约，自己走过去',()=>{y.booking=e.id;save();point(porch)}]);
      if(y.booking===e.id)options.push(['结束本场预约',()=>{y.booking='';save();house(filter)}]);
    }else text('到'+semesters[e.from].label+(e.main?'上完一门课':'开学')+'后，就可以预约。');
    options.push(['返回活动册',()=>house(filter)]);choices(entry,options);
    if(e.id==='ten'){
      note('以《大学十问》为灵感。主讲人和十张便笺均为游戏创作。');
      const sheet=y.letters[state.gender];
      sheet.responses.forEach((v,i)=>{if(v!==undefined)small(questions[i][0]+'　'+(i===sheet.question&&sheet.inscription?sheet.inscription:questions[i][v+2]))});
    }else if(e.type===2)note('本场为健雄书院导师交流时间的游戏改编。坐下后先提一个问题，再定一件想试的小事。');
  }
  function paper(){
    reset();heading('英语分级　/　'+markOf(y.answers)+' 分');
    small('08.31　教一 211　·　原创模拟卷');
    examItems.forEach((p,i)=>{
      const right=y.answers[i]===p.right;
      add(entry,'h4',(right?'✓ ':'△ ')+(i+1)+'　'+p.part,'weekday');
      text([p.transcript,p.text,p.q].filter(Boolean).join('\n'));
      small('你的选择　'+p.choices[y.answers[i]]+(right?'':'　 /　参考　'+p.choices[p.right]));
      text(p.note);
    });
    choices(entry,[['回到笔记',()=>open(4)]]);
  }
  function archive(i){
    reset();const ch=chapters[i];
    banner(semesters[i].label,ch.name,ch.start+' — '+ch.end,i);
    if(y.paths[i]!==undefined)text(ch.paths[y.paths[i]][1]);
    if(y.finals[i]!==undefined)text(ch.ending);
    if(y.gifts[i]!==undefined){small('假期记忆　·　'+mail(y,i));
      if(state.pair.log.some(m=>m.id==='postcard:'+i))text(messageFrom(state,i));
    }
    for(const s of taken(y,i))row(s.name,pageFor(s).note,'重温',()=>courseDetail(s,i));
    const e=events[ch.event];
    if(y.visits.includes(e.id))row(e.title,e.id==='ten'?thought(y,state.gender):eventNote(y,e),'回看',()=>detail(e));
    choices(entry,[['查看这学期的课表',()=>courses(i)],['返回笔记',()=>open(4)]]);
  }
  function notes(){
    if(state.term.notes.length||!inCollege(y))legacy(true);
    if(y.answers.length===examItems.length&&y.phase!=='exam')row('英语分级 · 已交卷','教一 211　·　8 月 31 日晚',markOf(y.answers)+' / 5',paper);
    for(let i=Math.min(5,y.index);i>=0;i--)if(taken(y,i).length)row(semesters[i].label+' · '+chapters[i].name,taken(y,i).length+' 份笔记　·　'+keepsake(y,i),'翻阅',()=>archive(i));
    if(y.visits.length){
      add(entry,'h4','健雄书院　/　'+y.visits.length+' 场','weekday');
      for(const id of [...y.visits].reverse()){
        const e=events[id];row(e.title,id==='ten'?thought(y,state.gender):eventNote(y,e),'详情',()=>detail(e));
      }
    }
    if(inCollege(y)&&!state.term.notes.length)small('教一的三堂日常练习也会在这里留下笔记。');
    choices(entry,[['教一日常练习',()=>{reset();legacy(false)}],['查看课表',()=>open(1)]]);
  }
  return {chapter,courses,house,notes,banner,row,strip,reset,small,text,heading,note};
}
