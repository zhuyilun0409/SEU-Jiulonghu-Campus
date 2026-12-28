import {lessons,progress} from './challenge.js';
import {set,checked} from '../desk.js';
import {stages,rules,grades,modes,clean,supply,lifeCounts,tint,sides} from './rules.js';
import day from '../../../assets/activity/arena0.jpg';
import dusk from '../../../assets/activity/arena1.jpg';
import night from '../../../assets/activity/arena2.jpg';
const prints=[day,dusk,night];
const naming=(g,p)=>p.bot?g.practice?'陪练':'电脑 '+(p.id+1-g.people):(p.id+1)+'P';
export const seatName=naming;
const explain=[
 ['击飞','连射会让对手失衡。百分比越高，下一次命中推得越远。掉下书梯或飞出两侧会失去一颗星。'],
 ['回场','按两次跳跃，第二次可以留到下落时。朝平台冲刺，能穿过迎面来的子弹。脚下有书时可按下穿。'],
 ['瞄准','朝左或右移动来转身。按住连射自动开火，站到相同高度更容易命中。捡到空投会自动换装。'],
 ['汽水','按一次抛出，再按一次提前引爆。泡沫会推开附近的同学，也会推你一把。每九秒补充一罐，最多两罐。'],
 ['加时','时间到时比剩余星数，换枪赛比击飞。并列时场地收窄，击退变强，率先领先的一方获胜。']
];
const layout=(dual,touch)=>touch?dual?'两人各用一侧按键，连点跳跃可二段跳。建议横屏。':'可点「自动」持续连射，连点跳跃可二段跳。再点汽水引爆。':dual?
 '1P　A D 移动　W 跳　S 下穿　E 射　Q 汽水　F 冲刺\n2P　← → 移动　↑ 跳　↓ 下穿　J 射　K 汽水　L 冲刺':
 'A D 移动　W 或空格二段跳　S 下穿\n按住 E 连射　Q 扔汽水，再按引爆　F 冲刺';
function result(g,side){
 if(!g.over)return g.practice?'试枪暂停':'中场暂停';
 if(g.winner<0)return '平分秋色';
 if(g.mode===2)return sides[g.winner]+'获胜';
 const w=g.seats[g.winner];
 if(!g.localPair&&w.id===side)return '你赢了！';
 return naming(g,w)+' 获胜';
}
export function arenaDesk(ctx,book,actions){
 const {$,network}=ctx,touch=matchMedia('(pointer:coarse)').matches;
 const a=book.arena,online=!!network;
 let opts=clean(a.settings),info,local=false,panel=null,help=-1,lesson=-1;
 const stagesUI=lessons.map((l,i)=>{
   const b=document.createElement('button');b.dataset.baLesson=i;
   b.innerHTML='<b>0'+(i+1)+'　'+l.title+'</b><span></span>';
   b.onclick=()=>course(i);$('baGrid').append(b);
   return b;
 });
 const hasNext=g=>g.lesson>=0&&g.lesson+1<lessons.length;
 const capacity=v=>v.mode?v.humans??2:2;
 const canFill=()=>info?.room?.state==='wait'&&info.side===0&&info.room.players.length>=2;
 function lineup(){
   return info.roster.map((name,i)=>(i+1)+'P '+[...name].slice(0,6).join('')).join('　');
 }
 function course(i){
   if(online||local||panel)return;
   lesson=i;paint();
 }
 function goalPage(){
   const v=lessons[lesson];
   set($('baKicker'),'课间闯关　/　'+a.marks.reduce((n,j)=>n+j,0)+' 颗星');
   set($('baHeading'),v.title);
   for(const [i,b] of stagesUI.entries()){
     const n=a.marks[i];
     checked(b,i===lesson);set(b.lastElementChild,'★'.repeat(n)+'☆'.repeat(3-n));
     b.setAttribute('aria-label',lessons[i].title+'　'+n+' 星');
   }
   set($('baModifier'),v.twist);
   set($('baGoals'),'★ 获胜　★ '+v.goals[0]+'　★ '+v.goals[1]);
   set($('baNote'),modes[v.mode]+'　·　'+rules[v.rule].name+'　·　'+grades[v.level]+'人机　·　'+(v.rule===1?'六次击飞':'每人三颗星'));
   set($('baGo'),'挑战第 '+(lesson+1)+' 关　→');
 }
 const seats=[...$('baSeats').querySelectorAll('button')];
 for(const [i,b] of seats.entries())b.onclick=()=>{local=!!i;paint()};
 function chooseRow(id,caption,k,names,values=names.map((_,i)=>i)){
   const host=$(id),hold=document.createElement('div');
   const label=document.createElement('span');label.textContent=caption;
   host.append(label,hold);
   const buttons=names.map((text,i)=>{
     const b=document.createElement('button');b.textContent=text;
     b.dataset.baChoice=k;b.dataset.value=values[i];
     b.onclick=()=>{opts[k]=values[i];paint()};
     hold.append(b);return b;
   });
   return (v,lock)=>{
     host.hidden=(k==='lives'&&v.rule===1)||(k==='humans'&&(!online||!v.mode))||
       (k==='level'&&(!v.mode&&(local||online)||online&&capacity(v)===4));
     for(const [i,b] of buttons.entries()){
       checked(b,(k==='humans'?capacity(v):v[k])===values[i]);b.disabled=!!lock;
     }
   };
 }
 const rows=[
   chooseRow('baModes','对阵','mode',modes),
   chooseRow('baHumans','真人','humans',['2 人','3 人','4 人'],[2,3,4]),
   chooseRow('baRules','赛制','rule',rules.map(r=>r.name)),
   chooseRow('baMaps','场地','stage',stages.map(r=>r.name)),
   chooseRow('baStars','生命','lives',lifeCounts.map(i=>i+' 颗星'),lifeCounts),
   chooseRow('baCPU','人机','level',grades)
 ];
 function art(v){
   const b=$('baArt'),s=stages[v.stage],url=prints[v.stage];
   if(b.getAttribute('src')!==url)b.src=url;
   $('baCover').dataset.stage=v.stage;
   set($('baSeal'),'0'+(v.stage+1)+'　'+s.name);
   set($('baCaption'),s.note);
 }
 function guide(){
   const page=help===0?explain:supply.slice(help===1?0:help===2?4:7,help===1?4:help===2?7:11);
   $('baHelpList').innerHTML=page.map(v=>{
     const [k,text]=v.name?[v.name,v.brief]:v;
     return `<div><b style="--chip:${v.color||'#ffc568'}">${k}</b><span>${text}</span></div>`;
   }).join('');
   set($('baHeading'),['怎么玩','文具武器　Ⅰ','文具武器　Ⅱ','空投道具'][help]);
   set($('baPage'),(help+1)+'　/　4');
   set($('baNote'),layout(local,touch));set($('baGo'),'我知道了');
 }
 function scores({g,side,badge}){
   const p=g.seats[side];
   set($('baHeading'),result(g,side));
   const ending={out:'最后一颗星',ladder:'完成六次击飞',time:'计时结束',draw:'加时平局'};
   set($('baWin'),(ending[g.why]||'本局用时')+'　·　'+Math.floor((g.t-(g.over?77:0))/60)+' 秒');
   $('baSheet').innerHTML='<div><span>选手</span><span>击飞</span><span>出界</span><span>救场</span><span>连击</span></div>'+
     g.seats.map(r=>`<div style="--seat:${tint(r)}"><b>${naming(g,r)}${r.team===g.winner?' ★':''}</b><span>${r.kos}</span><span>${r.losses}</span><span>${r.escaped}</span><span>${r.spree}</span></div>`).join('');
   const high=badge?.first?'首次拿下这片场地！':badge?.high?'刷新个人击飞纪录！':'';
   set($('baBreak'),g.over?high+' 本局捡到 '+p.picked+' 份补给，投出 '+p.tossed+' 罐汽水。':
     g.practice?'选择下方武器，点「陪练」切换定点、往返和跳跃。键盘可按 1 到 7 选武器，T 换陪练动作。':rules[g.rule].blurb+' 失衡越高，越容易被打飞。');
   set($('baNote'),info?.error||(info?info.yes?'等同学确认…':info.requested?'同学已经准备好了':'双方确认后继续':
     g.over?g.localPair?'同屏已完成 '+a.local+' 局':'单人挑战 '+a.won+' 胜　·　累计击飞 '+a.kos+' 次':layout(local,touch)));
   if(info?.roster?.length>2&&!info.error){
     const count=info.room.ready.filter(Boolean).length;
     set($('baNote'),lineup()+'\n'+count+' / '+g.people+' 已确认　·　全员确认后'+(g.over?'再战':'继续'));
   }
   if(g.lesson>=0){
     const row=lessons[g.lesson],stamp=badge?.marks;
     set($('baKicker'),'第 '+(g.lesson+1)+' 关　/　'+row.title);
     set($('baWin'),g.over?stamp?'★'.repeat(stamp.stars)+'☆'.repeat(3-stamp.stars)+'　·　'+Math.floor((g.t-77)/60)+' 秒':'挑战结束　·　'+row.title:row.title);
     set($('baBreak'),g.over?(stamp?'已通关　':'获胜后可得星　')+row.goals.map((goal,i)=>(stamp?.achieved[i]?'★ ':'☆ ')+goal).join('　'):row.twist);
     set($('baNote'),'本关最高 '+a.marks[g.lesson]+' 星　·　累计 '+a.marks.reduce((n,j)=>n+j,0)+' / 18 星');
   }
   const next=g.over&&g.winner===0&&hasNext(g);
   set($('baSwap'),g.lesson>=0?'选关':'换场');
   $('baRedo').hidden=!next;
   set($('baGo'),info?.yes?'已确认':next?'下一关　→':g.over?g.lesson>=0?'再战本关':'再来一局　→':'继续　→');
   $('baGo').disabled=!!info?.yes;
   $('baExit').hidden=false;$('baWatch').hidden=!g.over||!actions.ready()||!!info?.yes;
   $('baSwap').hidden=!!info;
 }
 function paint(){
   const status=info?.room,wait=status?.state==='wait';
   const join=wait&&info.side<0,lock=!!(info?.pending||info?.seated);
   const v=panel?.g||status?.options||lessons[lesson]||opts;
   const helpOpen=help>=0;
   art(v);
   $('baLessons').hidden=!!panel||helpOpen||lesson<0;
   $('baSetup').hidden=!!panel||helpOpen||lesson>=0;$('baRecap').hidden=!panel||helpOpen;
   $('baHelp').hidden=!helpOpen;
   $('baClassic').hidden=lesson>=0||!!panel||lock||!!status||helpOpen;
   $('baManual').hidden=helpOpen;
   $('baCourse').hidden=helpOpen||!!panel||online||local;
   set($('baCourse'),lesson>=0?'自由对战':'闯关');
   $('baRedo').hidden=true;
   $('baExit').hidden=$('baWatch').hidden=$('baSwap').hidden=$('baTry').hidden=true;
   $('baGo').disabled=false;
   $('baSeats').hidden=online;
   set($('baKicker'),(online?'局域网好友房':local?'双人同屏':'单人挑战')+'　/　'+(panel?modes[v.mode]+' · '+rules[v.rule].name:'文具枪战'));
   if(helpOpen)return guide();
   if(panel)return scores(panel);
   if(lesson>=0)return goalPage();
   for(const [i,b] of seats.entries())checked(b,local===!!i);
   for(const row of rows)row(v,lock||!!status);
   set($('baClassic'),!local&&!online&&book.check?'经典攀登 · 续登':'经典攀登　↗');
   set($('baHeading'),join?'加入同学的对局':wait?'等同学入场':'准备开战');
   const side=online||local;
   const n=capacity(v);
   const intro=online&&n>2?(v.mode===1?(n===4?'四位同学':'三位同学和一名电脑')+'各自为战':'1P、2P 蓝队，3P、'+(n===4?'4P':'电脑')+' 橙队'):
     ['一对一',side?'两位同学和两名电脑，各自为战':'四位选手，各自为战',side?'与同学并肩，迎战两名电脑':'和电脑队友一起打二对二'][v.mode];
   set($('baTips'),intro+'。'+rules[v.rule].blurb+(v.mode===2?' 队友免伤。':''));
   set($('baNote'),info?.error||(wait?join?info.name+' 发起了对战，按房主设置入场。':'邀请已送出，等一位同学加入。':
     status?'同学们正在对战，请稍后再试。':layout(local,touch)));
   set($('baGo'),online?info.pending?'连接中…':info.seated?'等待同学…':join?'加入对局　→':'发起邀请　→':'开战　→');
   $('baGo').disabled=lock||!!status&&!join;
   if(wait&&n>2){
     const here=status.players.length;
     set($('baHeading'),(join?'加入对战':'等待入场')+'　'+here+' / '+n);
     set($('baNote'),info.error||lineup()+'\n'+(join?'你将使用 '+(here+1)+'P，坐满自动开战。':'坐满自动开战。'+(canFill()?'也可以让电脑补齐空位。':'')));
     if(canFill()){
       $('baGo').disabled=false;set($('baGo'),'补电脑开战　→');
     }
   }
   $('baTry').hidden=local||online;
 }
 function setup(status,duo,reset=false){
   info=status;panel=null;
   if(reset){local=duo;help=lesson=-1;opts=clean(a.settings)}
   paint();
 }
 function recap(g,side,badge,status,reset=false){
   info=status;panel={g,side,badge};if(reset)help=-1;paint();
 }
 function closeHelp(){
   if(help<0)return false;
   help=-1;paint();$('baGo').focus({preventScroll:true});return true;
 }
 function submit(practice=false){
   if(closeHelp()||$('baGo').disabled)return;
   if(panel)return actions.continue();
   if(canFill())return actions.fill();
   if(lesson>=0)return actions.launch(opts,false,false,lesson);
   const selected=clean(info?.room?.options||opts);
   if(online&&selected.mode)selected.humans=capacity(info?.room?.options||opts);
   if(!online&&!practice)a.settings=clean(opts);
   actions.launch(selected,local,practice);
 }
 $('baCourse').onclick=()=>course(lesson>=0?-1:progress(a.marks));
 $('baRedo').onclick=()=>{if(!online&&panel?.g?.over&&panel.g.lesson>=0)actions.redo()};
 $('baGo').onclick=()=>submit();$('baTry').onclick=()=>submit(true);
 $('baManual').onclick=()=>{help=0;paint();$('baGo').focus({preventScroll:true})};
 $('baNext').onclick=()=>{help=(help+1)%4;paint()};
 $('baPrev').onclick=()=>{help=(help+3)%4;paint()};
 $('baWatch').onclick=actions.review;
 $('baClose').onclick=()=>{if(!closeHelp())actions.dismiss()};
 $('baClassic').onclick=()=>actions.classic(local);$('baExit').onclick=actions.finish;
 $('baSwap').onclick=actions.change;
 return {setup,recap,submit,closeHelp,course,hasNext};
}
