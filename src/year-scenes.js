import {classMemory} from './handset/campus.js';
import {finishSession,minute} from './handset/model.js';
import {messageFrom,lastPage,classEcho} from './after-class.js';
import {semesters} from './semester-data.js';
import {chapters,questions,examItems,markOf,examLine,thought,letters,goal,phaseName,keepsake,taken,turnover,graduate,imprint,mail} from './year-plan.js';
import {pageFor,venue,schedule} from './year-courses.js';
import {events,eventNote} from './year-activities.js';

const num=n=>String(n).padStart(2,'0');
export function scenes(ctx,ui){
  const {state,sounds,save}=ctx,{say,close,add,talk,open,goGoal}=ui;
  const y=state.term.year,msg=document.getElementById('message');
  const menu=(tab=0)=>{close();open(tab)};
  const remember=(id,line,points=0)=>ctx.social.stamp(id,line,points);
  function commit(){sounds.success();save()}
  function next(caption){return [[caption,goGoal],['打开日志',()=>menu()],['稍后再去',close]]}
  function gather(){
    const line=(title,text,buttons)=>say(title,text,buttons,y.drill===2?'体育馆南广场　 /　 08.31　散训':'体育馆南广场　 /　 08.23　集合','drill');
    if(!y.drill){
      const meeting=classMemory(state,0);
      const late=minute(state.hour)-480;
      if(late<0){
        line('还没到集合时间','八点才点名。阿禾正在把 JH01 的班旗展开。',[
          ['等到 08:00',()=>{state.hour=8;save();gather()}],['先去逛逛',close]
        ]);return;
      }
      const title=meeting?'班旗在这儿':late===0?'准时集合':late===10?'迟到的十分钟':'赶到集合点';
      line(title,(meeting||'我和阿禾绕着体育馆跑了半圈，才看见印着 JH01 的小旗。')+'我接过班旗，点完名。队尾的'+ctx.social.other()+'举起手，给我们空出两个位置。',[
        ['向同学道谢',()=>{y.bond=0;y.drill=1;remember('hello','军训第一天，在队尾留了两个位置',3);save();gather()}],
        ['先帮忙传水',()=>{y.bond=1;y.drill=1;remember('hello','军训第一天，接力把水传到了队尾',3);save();gather()}]
      ]);return;
    }
    if(y.drill===1){
      line('队列练习　·　跟上同伴',(y.bond?'水瓶刚刚传回箱子。':'阿禾帮我抚平了翻着的领子。')+'领队拍了四下手。听清重拍，再跟着队伍走一次。',[]);
      let n=0;
      const beats=add(msg,'div','','beats');
      const loop=['左','右','左','右'];
      loop.forEach((s,i)=>add(beats,'span',s+'　'+(i+1)));
      const note=add(msg,'small','按顺序点四步，随时可重新跟上。');
      const keys=add(msg,'div','','choices');
      for(const foot of ['左','右'])add(keys,'button',foot+'脚').onclick=()=>{
        if(foot!==loop[n]){note.textContent='慢半拍，下一步是'+loop[n]+'脚。';return}
        sounds.paper();beats.children[n].className='hit';n++;
        note.textContent=n<4?'下一步　'+loop[n]+'脚':'步子齐了。';
        if(n===4){y.drill=2;state.hour=17.25;save();gather()}
      };
      return;
    }
    line('军训第九天　·　班群通知','八月三十一日，散训。阿禾从帽子里翻出那张画反的纸，在背面写下“教一 211”。\n今晚 18:30 英语分级考试，带上身份证和一卡通。这一回，我们终于提前十分钟出发。',[
      ['收好证件，前往教一 211',()=>{y.phase='exam';commit();goGoal()}],
      ['我自己走过去',()=>{y.phase='exam';state.hour=Math.max(state.hour,18.2);commit();close()}]
    ]);
  }
  let speech;
  function hush(){if(speech){speech.onend=speech.onerror=null;window.speechSynthesis?.cancel();speech=null}}
  talk.addEventListener('close',hush);
  function listening(item){
    const panel=add(msg,'div','','listening');msg.querySelector('.choices').before(panel);
    const play=add(panel,'button','▷　播放听力'),details=add(panel,'details','');
    add(details,'summary','查看听力原文');add(details,'p',item.transcript);
    play.onclick=()=>{
      hush();
      const synth=window.speechSynthesis;
      const v=synth?.getVoices().find(v=>v.localService&&v.lang.toLowerCase().startsWith('en'));
      const fallback=()=>{details.open=true;play.textContent=state.sound?'本机无可用语音，已显示原文':'已静音，显示原文'};
      if(!v||!state.sound)return fallback();
      try{
        speech=new SpeechSynthesisUtterance(item.transcript);speech.lang=v.lang;speech.voice=v;speech.rate=.87;
        speech.onend=()=>{play.textContent='▷　再听一遍'};speech.onerror=fallback;
        play.textContent='正在播放 · 重听';synth.speak(speech);
      }catch{fallback()}
    };
  }
  function exam(edit=-1){
    const review=Number.isInteger(edit)&&edit>=0&&edit<y.answers.length;
    const n=review?edit:y.answers.length,item=examItems[n],line=(t,s,buttons)=>say(t,s,buttons,'教一 211　 /　 08.31　18:30 — 20:30','exam');
    if(!y.checked){
      line('英语分级考试　·　A 卷',(state.handset?.examPosted?'何畅在二楼冲我招手，举起了刚从寝室带来的证件。\n':'')+'墙上的时钟刚跳到六点半。把证件放在桌面左上角，手机收进包里。\n游戏模拟卷共 5 题，可随时合上试卷，成绩不改变你的课表。',[
        ['摆好身份证和一卡通',()=>{state.hour=Math.max(state.hour,18.5);y.checked=true;save();exam()}],['再准备一下',close]
      ]);return;
    }
    if(item){
      line(num(n+1)+' / 05　'+item.part,(item.text?item.text+'\n\n':'')+item.q,item.choices.map((a,i)=>['ABC'[i]+'　'+a,()=>{
        hush();y.answers[n]=i;sounds.paper();save();exam()
      }]));
      if(item.transcript)listening(item);
      if(review){
        const back=add(msg,'button','保留 '+('ABC'[y.answers[n]])+'，返回核对','backToPaper');
        back.onclick=()=>{hush();exam()};
      }
      return;
    }
    line('交卷前核对','已答 5 / 5　　'+y.answers.map((v,i)=>(i+1)+'. '+'ABC'[v]).join('　'),[
      ['交卷',()=>{y.phase='finish';state.hour=Math.max(state.hour,20.5);remember('exam','一起走出教一，夜灯已经亮了',3);commit();score()}],
      ['修改上一题',()=>exam(4)]
    ]);
    const grid=add(msg,'div','','tenfold');msg.querySelector('.choices').before(grid);
    y.answers.forEach((v,i)=>{const b=add(grid,'button','改 '+(i+1));b.setAttribute('aria-label','修改第 '+(i+1)+' 题');b.onclick=()=>exam(i)});
  }
  function score(){
    const n=markOf(y.answers);
    say('英语分级　·　'+n+' / 5',examLine(n)+'\n试卷已存入课堂笔记。军训还有最后一段，我们约好再去一次集合点。',next('前往结营集合点'),'教一 211　 /　 08.31　20:30','exam');
  }
  function finish(){
    say('最后一次点名','九月十二日，帽檐上的汗已经干透。阿禾把纸地图还给我。“明年把它留给新生吧。咱们绕的那十分钟，总得有点用。”\n六天后，大学的第一节课要开始了。',[
      ['翻到 9 月 18 日，开始大一上',()=>{y.phase='term';state.hour=7.65;remember('start','在结营那天约定一起做地图');commit();menu()}],
      ['在广场再待一会',close]
    ],'体育馆南广场　 /　 09.12　结营','drill');
  }
  function lesson(s,view='class'){
    const p=pageFor(s),where=venue(s)+'　 /　 '+schedule(s),repeat=y.attended.includes(s.id);
    say(s.name,p.title+'\n'+p.q,p.choices.map((a,i)=>[a,()=>{
      finishSession(state,s);
      if(!repeat){
        y.attended.push(s.id);y.result[s.id]=i;
        if(goal(y)==='event'&&!y.booking)y.booking=chapters[y.index].event;
        remember('lesson:'+s.id,'上完《'+s.name+'》 · '+venue(s),2);
        commit();
      }else save();
      const opts=[];
      if(goal(y)==='event')opts.push(['去书院看活动',()=>menu(2)]);
      opts.push(['再看课表',()=>menu(1)],['下课',close]);
      say(i===p.right?'回答正确　·　'+p.title:'再看一遍　·　'+p.title,
        (i===p.right?'':'参考答案　'+p.choices[p.right]+'\n')+p.note+'\n'+(repeat?'重听完成，首次笔记已保留。':'笔记已收进本学期的课堂记录。'),opts,where,view);
    }]),where,view);
  }
  function atEvent(e){
    const where='健雄书院 · '+e.space.name+'　 /　 '+e.kind;
    const line=(title,text,buttons)=>say(title,text,buttons,where,e.place);
    const done=y.visits.includes(e.id),role=state.gender,sheet=y.letters[role];
    const leave=()=>{y.booking='';save();close()};
    function receipt(){
      const out=[['收好笔记，离场',leave],['再看活动册',()=>{y.booking='';save();menu(2)}]];
      if(goal(y)==='field')out.unshift(['前往'+chapters[y.index].where,()=>{y.booking='';save();goGoal()}]);
      if(e.id==='ten'){
        line('给大四的我',questions[sheet.question][0]+'\n“'+sheet.inscription+'”\n便笺已夹进地图。回到迎新棚时，会再读到这句话。',out);
      }else line(e.title+'　·　活动笔记',eventNote(y,e)+'。\n'+e.turns[y.record[e.id]?.[0]??0][1],out);
    }
    function complete(){
      finishSession(state,e);
      if(!done){y.visits.push(e.id);remember('event:'+e.id,'在健雄书院参加《'+e.title+'》',4)}
      commit();receipt();
    }
    function follow(i){
      line(e.type===2?'导师的回应':e.type===0?'散场之后':'同伴的反馈',e.turns[i][1]+'\n你准备把什么带走？',e.wrap.map(([label],j)=>[label,()=>{
        y.record[e.id]=[i,j];complete()
      }]));
    }
    function ten(i){
      const [title,detail,a,b]=questions[i];
      line('第 '+num(i+1)+' 问　 /　 我的听讲笔记',title+'\n'+detail,[[a,()=>write(i,0)],[b,()=>write(i,1)]]);
      const tabs=add(msg,'div','','tenfold');msg.prepend(tabs);
      for(let n=0;n<10;n++){
        const key=add(tabs,'button',num(n+1),sheet.responses[n]===undefined?'':'penciled');
        key.setAttribute('aria-pressed',n===i);key.setAttribute('aria-label','第 '+(n+1)+' 问');key.onclick=()=>ten(n);
      }
      add(msg,'div','任选一问封存，也可以逐页作答。十个问题均为游戏创作。','aside');
    }
    function write(i,r){
      sheet.responses[i]=r;if(sheet.draftAt!==i)sheet.draft='';sheet.draftAt=i;save();
      const label=questions[i][2+r];
      const pending=sheet.responses.findIndex((v,j)=>v===undefined&&j>i);
      const remain=pending<0?sheet.responses.indexOf(undefined):pending;
      let input;
      const opts=[['封存这一问',()=>{
        sheet.question=i;sheet.inscription=input.value.trim()||label;sheet.draft='';
        remember('letter:'+role,'给大四的自己留下一张便笺');complete()
      }],[remain<0?'回看十问':'再答一问',()=>ten(remain<0?i:remain)],['换个回答',()=>ten(i)]];
      line('投进时间信箱',questions[i][0]+'\n'+label,opts);
      input=add(msg,'input','','inscription');input.maxLength=54;input.setAttribute('aria-label','写给大四的自己');
      input.placeholder='也可以写自己的话，最多 54 个字';input.value=sheet.draft||'';
      input.oninput=()=>{sheet.draft=input.value;save()};msg.querySelector('.choices').before(input);
    }
    if(e.id==='ten'){
      const opts=[['翻开十问',()=>ten(sheet.inscription?sheet.question:Math.max(0,sheet.responses.indexOf(undefined)))],['稍后听讲',close]];
      // Switch between two fixed sight lines. Returning here does not mark
      // the event complete, change the active student or modify their notes.
      function frontRow(side){
        say('江老师　·　大学十问','',[
          [side?'看正面':'看侧面',()=>frontRow(!side)],['返回听讲',()=>atEvent(e)]
        ],where,'lectern');
        talk.dataset.angle=side?'side':'front';
        msg.querySelector('button').focus({preventScroll:true});
      }
      opts.push(['近看讲台',()=>frontRow(true)]);
      if(sheet.inscription)opts.unshift(['读封存的便笺',receipt]);
      if(sheet.draft)opts.unshift(['接着写便笺',()=>write(sheet.draftAt,sheet.responses[sheet.draftAt]??0)]);
      line('大学十问　·　江老师 主讲',classMemory(state,1)+e.opening+'\n现在由'+ctx.social.name()+'写听讲笔记，每个人都能单独封存一张。',opts);
    }else{
      const opts=e.turns.map(([label],i)=>[label,()=>follow(i)]);
      if(done)opts.push(['翻看上次笔记',receipt]);
      line(e.title,e.opening,opts);
    }
  }

  function field(){
    const i=y.index,ch=chapters[i],event=events[ch.event];
    const memory=i===0?'地图里夹着刚才那张纸，“'+thought(y,state.gender)+'”。':eventNote(y,event);
    say(ch.field,(i?classMemory(state,i+1):'')+ch.detail+'\n'+memory,ch.paths.map(([label,result,token],index)=>[label,()=>{
      y.paths[i]=index;remember('field:'+i,'与阿禾在'+ch.where+'留下'+token,2);commit();
      if(i===4&&index===0)sounds.bell();
      say('收进地图　·　'+token,result+'\n'+classEcho(state,i,index),next('回 C310 整理学期笔记'),ch.where+'　 /　 '+phaseName(y),'field');
    }]),ch.where+'　 /　 '+phaseName(y),'field');
  }
  function final(){
    const i=y.index,ch=chapters[i],s=taken(y,i).find(s=>s.name===ch.feature)||taken(y,i)[0],p=pageFor(s),where='桃八 C310　 /　 '+ch.end;
    say(phaseName(y)+'　·　期末回看','桌角压着'+keepsake(y)+'。翻到《'+s.name+'》那一页，试着不看答案再答一次。\n'+p.q,p.choices.map((answer,k)=>[answer,()=>{
      const v=k===p.right;
      say(v?'还记得这一页':'翻开那一页',p.note+'\n'+ch.ending,[
        ['收起课本，开始'+(i%2?'暑假':'寒假'),()=>{
          y.finals[i]=Number(v);y.phase='holiday';y.booking='';state.hour=19.25;
          remember('final:'+i,semesters[i].label+' · '+keepsake(y));commit();menu();
        }],['先不放假',close]
      ],where,'desk')
    }]),where,'desk');
  }
  function holiday(){
    const i=y.index,ch=chapters[i],label=semesters[i+1].label;
    const post=messageFrom(state,i);
    say('阿禾的来信',ch.letter+'\n'+post+'\n给阿禾回信后，时间将来到'+label+'。旧课和书院活动仍可回看。',[
      ...ch.gifts.map(([text],j)=>[text,()=>{
        if(goal(y)!=='holiday')return;
        remember('postcard:'+i,post);
        if(!turnover(y,j))return;
        state.hour=8;commit();menu();
      }]),['留在假期',close]
    ],phaseName(y)+'　 /　 '+ch.break);
  }
  function senior(){
    const where='迎新引导处　 /　 大四';
    const end=()=>say('九龙湖来信',classMemory(state,7)+imprint(y)+'\n'+lastPage(state.pair)+'\n小程把一支红笔递给我。这回，换我给别人画路了。\n大四没有排课。你可以继续漫游、赴约、回听课堂。',[
      ['查看四年纪念页',()=>menu()],['和同学们继续逛逛',close]
    ],where,'field');
    if(y.phase==='done'){end();return}
    const text='行李箱的轮子一路咔嗒响。三年前传到手里的那张纸，现在从地图里掉了出来。\n'+letters(y,state.profile,state.names)+'\n棚外的同学探头问：“请问，健雄书院怎么走？”';
    say('又见面了，JH01',text,['带新同学走一遍','递一张纸，请他画下自己的路'].map((a,k)=>[a,()=>{
      if(!graduate(y,k))return;
      remember('postscript',lastPage(state.pair));remember('graduate','在迎新棚翻开大一的便笺',5);commit();end()
    }]),where,'field');
  }
  return {gather,exam,finish,lesson,atEvent,field,final,holiday,senior,score};
}
