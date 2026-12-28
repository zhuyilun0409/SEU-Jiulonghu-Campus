import css from './style.css';
import html from './studio.html';
import {icon,esc} from '../handset/ui.js';
import {cards,groups,inkColors} from './cards.js';
import {drawCard,printSheet} from './render.js';
import {sketchPad} from './sheet.js';
import {generator,prompts,options,soloQuestions,roundScore,inkProfile,studioLength,drawTime,chooseTime,revealTime} from './rules.js';

const $=id=>document.getElementById(id);
const today=()=>{const d=new Date();return String(d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate())};
const btn=(id,text,cls='',attrs='')=>`<button type="button" data-ink="${id}" class="${cls}" ${attrs}>${text}</button>`;
const line=(iconId,t,small='')=>`${icon(iconId)}<span>${t}${small?' <small>'+small+'</small>':''}</span>`;
const qty=(n,title)=>`<span><b>${n}</b> ${title}</span>`;
const heading=(sub,title)=>`<div class="ikHeading"><small>${sub}</small><h3>${title}</h3></div>`;
const pairView=ids=>`<div class="ikPair">${ids.map((id,i)=>btn('pick'+i,line('PenLine',cards[id].name),'ikChoice')).join('')}</div>`;
const text=t=>' <p>'+t+'</p>';
const strip=content=>'<div class="ikRow">'+content+'</div>';
const note=(heading,str)=>`<b>${heading}</b><span>${str}</span>`;
const passName=i=>(i+1)+' 号同学';
const home=(t='回社团')=>btn('home',t);
const primary=(id,t,ic='ChevronRight')=>btn(id,t+' '+icon(ic),'ikGo');
const problems={busy:'先结束房间里的其他活动',partner:'伙伴离开了，画桌已收好',full:'这一局已经开始',expired:'邀请已结束',
  timeout:'等候时间到了，可以重新开桌',invalid:'笔迹没能同步，请重新开桌',disconnect:'已离开好友房'};

export function installInk(){
 const style=document.createElement('style');style.textContent=css;document.head.append(style);
 document.body.insertAdjacentHTML('beforeend',html);
 $('ikBrand').innerHTML=icon('PenLine');$('inkClose').innerHTML=icon('X');
}
export function inkSession(ctx){
 const {state,sounds,network:net}=ctx,dialog=$('inkDesk'),side=$('ikSide'),canvas=$('ikPaper');
 const profile=state.sketch=inkProfile(state.sketch);
 let mode='',phase='',daily=false,deck=[],i=0,answer=0,choices=[],guesses=[],correct=0,score=0,results=[],hint=false;
 let elapsed=0,prev=0,frame=0,stamp=0,timer=0,draftTimer=0,warning=0,partySize=2,turn=0,album=0;
 let table=null,sent=false,sideId=-1,link,invite,end=0,confirm=null,lastDraw=-1;
 const seated=()=>!!table&&sideId>=0&&!!table.here[sideId];
 const host=()=>net?.self===table?.host;
 const drawing=()=>phase==='draw'&&(mode!=='room'||sideId===table.round-1)&&dialog.open;
 function warn(message){
   clearTimeout(warning);$('ikWarn').textContent=message;$('ikWarn').hidden=false;
   warning=setTimeout(()=>$('ikWarn').hidden=true,2350);
 }
 function write(op,detail={}){
   return net?.send({t:'ink',op,id:table?.id,round:table?.round,...detail});
 }
 const pad=sketchPad(canvas,{net,edit:()=>drawing()&&!confirm,write:(parts,rev)=>write('paint',{parts,rev}),warn,
   changed(){
     if(mode==='studio'){
       profile.lines=pad.paper.lines;clearTimeout(draftTimer);draftTimer=setTimeout(()=>ctx.save(),700);
     }
     if(drawing())buttons();
   }
 });
 function stop(){
   cancelAnimationFrame(frame);frame=0;clearInterval(timer);timer=0;
 }
 function ask(heading,detail,label,fn){
   const el=$('ikModal');confirm=fn;el.querySelector('h3').textContent=heading;el.querySelector('p').textContent=detail;
   el.querySelector('div').innerHTML=btn('back','取消')+primary('accept',label);
   for(const child of dialog.children)if(child!==el)child.inert=true;
   el.hidden=false;el.querySelector('button').focus({preventScroll:true});
 }
 function back(){
   for(const child of dialog.children)child.inert=false;
   $('ikModal').hidden=true;confirm=null;prev=performance.now();
 }
 function layout(next,tag,banner,body,foot='',veil=''){
   if(next!==phase)back();
   dialog.scrollTop=0;
   phase=next;dialog.dataset.phase=next;dialog.dataset.mode=mode;
   $('ikTag').textContent=tag;$('inkHome').hidden=mode==='menu'||mode==='room';
   $('ikBanner').innerHTML=banner;
   const v=$('ikVeil');v.hidden=!veil;v.innerHTML=veil;canvas.hidden=!!veil;
   canvas.classList.toggle('draw',drawing());
   $('ikNote').innerHTML=foot;
   side.innerHTML=body;side.scrollTop=0;
 }
 function menu(){
   stop();pad.reset();back();mode='menu';
   const track=profile.date===today()&&profile.day?profile.day+' 分':'今日未挑战';
   layout('menu','画本 · 01',note('校园速写','收集 '+profile.learned.length+' / 48'),
     heading('拿起画笔','今天怎么玩？')+
     btn('solo',line('Zap','单人速猜','六张图 · 最高 '+profile.best+' 分'),'ikMenu ikGo')+
     btn('day',line('CalendarDays','每日六题',track),'ikMenu')+
     btn('share',line('UsersRound','同机传画','2 至 6 人 · 轮流接棒'),'ikMenu')+
     btn('studio',line('SquarePen','自由画板',profile.lines.length?'继续上次的画':'本地存稿 · 可导出'),'ikMenu')+
     text('想一起在线猜？进入好友房，在聊天面板点「画猜」。'),
     btn('album',line('BookHeart','翻开图册'))+'<span>看过的图里，有几张你认得？</span>');
   drawCard(canvas,5);
 }
 function open(){
   if(dialog.open||!ctx.prepare())return;
   ctx.resetInput();canvas.width=1440;canvas.height=960;dialog.showModal();sounds.paper();
   if(net){mode='room';roomView()}else menu();
 }
 function cleanup(){
   stop();back();pad.release();clearTimeout(draftTimer);clearTimeout(warning);
   $('ikWarn').hidden=true;
   if(net){if(seated()||sent)write('leave');sent=false}
   else ctx.save();
   mode='';phase='';pad.reset();ctx.resetInput();ctx.redraw();
   side.replaceChildren();canvas.width=canvas.height=1;
 }
 function exit(close){
   const fn=()=>{if(close||net)dialog.close();else menu()};
   if(confirm){back();return}
   if(net&&seated()&&!['wait','end'].includes(phase)){
     ask('离开这张画桌？','其他同学至少还剩两人时，他们能接着玩。','离开',fn);return;
   }
   if((mode==='solo'||mode==='share')&&!['result','setup'].includes(phase)){
     ask('收起这一局？','已认出的题卡会留在图册里，这一局不计成绩。','收起',fn);return;
   }
   fn();
 }
 dialog.oncancel=e=>{e.preventDefault();exit(mode==='menu'||mode==='room')};
 dialog.onclose=cleanup;
 function book(id=0){
   stop();mode='album';album=id;
   const c=cards[id],knew=profile.learned.includes(id);
   const rows=groups.map((g,n)=>`<div class="ikPages"><b>${g}</b><div>${cards.slice(n*8,n*8+8).map(card=>
     btn('card'+card.id,profile.learned.includes(card.id)?'✓':card.id+1,card.id===id?'ikSel':profile.learned.includes(card.id)?'ikDone':'')).join('')}</div></div>`).join('');
   layout('album','校园图册',note('第 '+(id+1)+' 张',knew?c.name:'尚未猜中'),heading('累计猜中 '+profile.learned.length+' / 48','我的画册')+rows,
     btn('prior',icon('ChevronLeft'),'','aria-label="上一页"')+'<span>'+c.hint+'</span>'+btn('later',icon('ChevronRight'),'','aria-label="下一页"'),
     knew?'':icon('BookHeart')+'<strong>'+groups[c.group]+'</strong><span>在单人模式认出这张图</span>');
   if(knew)drawCard(canvas,id);
 }
 function start(day){
   stop();mode='solo';daily=day;stamp=today();
   const random=day?generator(Number(stamp)*31+9):Math.random;
   deck=soloQuestions(random,day?[]:profile.learned);
   i=correct=score=0;results=[];round();
 }
 function round(){
   elapsed=0;prev=performance.now();guesses=[];hint=false;
   answer=deck[i].id;choices=deck[i].choices;
   layout('guess',daily?'每日六题':'单人速猜',
     note(groups[cards[answer].group],`<span id="ikTime">18.0 秒</span>`)+meter(),
     heading('第 '+(i+1)+' / 6 张　·　'+score+' 分','画的是什么？')+answerPanel()+
     strip(btn('hint',line('BookOpen','提示 −14'))+btn('skip','揭晓')),'');
   feedback();lastDraw=-1;drawCard(canvas,answer,0,true);frame=requestAnimationFrame(step);
 }
 function meter(){return '<i id="ikMeter"><i></i></i>'}
 function clock(ratio,seconds){
   const time=$('ikTime');
   if(time)time.textContent=seconds;
   const bar=$('ikMeter');if(bar)bar.firstChild.style.transform='scaleX('+Math.max(0,Math.min(1,ratio))+')';
 }
 function step(at){
   frame=0;
   if(phase!=='guess'||mode!=='solo'||!dialog.open||document.hidden)return;
   if(!confirm)elapsed+=Math.max(0,Math.min(250,at-prev));
   prev=at;
   if(elapsed>=studioLength){reveal(false);return}
   const f=elapsed/studioLength;
   if(lastDraw<.74&&(f>=.74||f-lastDraw>1/540)){drawCard(canvas,answer,Math.min(1,f/.74),true);lastDraw=f}
   clock(1-f,((studioLength-elapsed)/1000).toFixed(1)+' 秒');
   frame=requestAnimationFrame(step);
 }
 document.addEventListener('visibilitychange',()=>{
   if(!dialog.open)return;
   if(mode==='studio'&&document.hidden){pad.release();ctx.save()}
   if(phase!=='guess'||mode!=='solo')return;
   stop();if(!document.hidden){prev=performance.now();frame=requestAnimationFrame(step)}
 });
 function answerPanel(done=false){
   return `<div class="ikAnswers">${choices.map((id,n)=>btn('guess'+n,`<i>${n+1}</i>${cards[id].name}`,
    guesses.includes(n)?'ikPicked':'',done||guesses.includes(n)?'disabled':'')).join('')}</div>`;
 }
 function feedback(){
   $('ikNote').innerHTML=note(guesses.length?'再猜一次':'两次机会',hint?cards[answer].hint:mode==='solo'?'越早猜中，得分越高':'看线条，选一个答案');
 }
 function guess(n){
   if(phase!=='guess'||guesses.includes(n))return;
   if(n<0||choices[n]===answer||guesses.length){reveal(n>=0&&choices[n]===answer);return}
   guesses.push(n);const b=side.querySelector('[data-ink="guess'+n+'"]');b.disabled=true;b.className='ikPicked';feedback();
   sounds.paper();
 }
 function reveal(hit){
   stop();const pass=mode==='share';
   const won=hit?roundScore(elapsed/studioLength,guesses.length,hint):0;
   if(hit){score+=won;correct++;sounds.success()}else sounds.paper();
   const last=i+1===deck.length;
   results.push({answer,won});
   if(!pass){
     if(hit&&!profile.learned.includes(answer))profile.learned.push(answer);
     if(last){
       profile.best=Math.max(profile.best,score);profile.correct=Math.max(profile.correct,correct);
       if(daily){profile.day=Math.max(profile.date===stamp?profile.day:0,score);profile.date=stamp}
     }
     ctx.save();drawCard(canvas,answer);
   }
   layout('show',pass?'同机传画':daily?'每日六题':'单人速猜',
    note('第 '+(i+1)+' / '+deck.length+' 张',hit?'猜中啦！':'答案揭晓'),
    heading(hit?'本张 +'+won+' 分':'下一张再接再厉',cards[answer].name)+text(cards[answer].hint)+
    strip(qty(score,'分')+qty(correct,'张猜中'))+primary('next',last?'查看成绩':pass?'下一位画手':'下一张')+(pass?btn('print','导出这张图'):''),
    note(groups[cards[answer].group],pass?'画手 · '+passName(i):hit?'已收入校园图册':'下一次再来收集'));
 }
 function summary(){
   const pass=mode==='share';
   layout('result',pass?'同机传画':daily?'每日六题':'单人速猜',note('本次画册',correct+' / '+deck.length+' 张'),
     heading(pass?'全桌合计':daily?'今日最高 '+profile.day+' 分':'个人最高 '+profile.best+' 分',score+' 分')+
     '<div class="ikList">'+results.map(({answer,won},n)=>strip('<span>'+(pass?n+1+' 号　':'')+cards[answer].name+'</span><b>'+(won?'+'+won:'—')+'</b>')).join('')+'</div>'+
     primary('again','再来一局','RotateCcw')+home(),text(pass?'轮到下一位同学发起新一局。':'猜中的图，可以在图册里重看。'));
   if(pass)pad.show();else drawCard(canvas,results.slice().sort((a,b)=>b.won-a.won)[0].answer);
 }

 function share(){
   mode='share';stop();
   layout('setup','同机传画',note('接力赛','2 至 6 人'),
     heading('一台设备 · 每人画一张','有几位同学？')+text('画手私下二选一，画好后盖住题目，传给下一位猜。猜完就轮到这位画。')+
     strip([2,3,4,5,6].map(n=>btn('players'+n,n,partySize===n?'ikSel':'')).join(''))+primary('begin','传给 1 号'),
     note('友情约定','只画图，不写答案。'));
   drawCard(canvas,7);
 }
 function begin(){
   deck=prompts().slice(0,partySize);results=[];elapsed=i=score=correct=0;handover(false);
 }
 function handover(guessing){
   turn=guessing?(i+1)%partySize:i;
   layout(guessing?'relay':'hand','同机传画',note('第 '+(i+1)+' / '+deck.length+' 张',guessing?'猜题时间':'选词时间'),
     heading('请传给下一位',passName(turn)),text('确认屏幕只有你能看见，再按下按钮。'),
     icon('UsersRound')+'<strong>'+passName(turn)+'</strong>'+primary('take',guessing?'我是猜手，揭开画纸':'我是画手，查看选题'));
 }
 function take(){
   if(phase==='hand'){
     pad.reset();
     layout('choose','同机传画',note('画手',passName(i)),
       heading(groups[cards[deck[i][0]].group],'选一个来画')+pairView(deck[i])+text('只让自己看到题目。准备好后，把画好的图交给下一位。'),
       note('没有时间限制','完成后点「交棒」'),icon('PenLine')+'<strong>秘密选题</strong>');
   }else if(phase==='relay'){
     guesses=[];hint=false;
     layout('guess','同机传画',note(passName(turn),groups[cards[answer].group]),
       heading('第 '+(i+1)+' / '+deck.length+' 张','猜猜画的是什么')+answerPanel()+btn('skip','揭晓'));
     feedback();pad.show();
   }
 }
 const colorNames=['墨蓝','海蓝','湖绿','珊瑚红','琥珀黄','紫藤','樱粉','栗棕','青绿','雾蓝'];
 function buttons(){
   if(!drawing())return;
   const len=pad.paper.lines.length;
   side.querySelectorAll('[data-tool]').forEach(b=>{
     const a=b.dataset.ink;
     if(a==='undo'||a==='clear'||a==='pass'||a==='print')b.disabled=!len;
     if(a==='redo')b.disabled=!pad.redo;
     if(a.startsWith('color')||a.startsWith('size')){
       const sel=a==='color'+pad.brush.color||a==='size'+pad.brush.size;
       b.classList.toggle('ikSel',sel);b.setAttribute('aria-pressed',String(sel));
     }
   });
   const qty=$('ikUsage');if(qty)qty.textContent='笔迹 '+pad.usage+'%';
 }
 function tools(){
   const palette=inkColors.map((c,n)=>btn('color'+n,'<i style="background:'+c+'"></i>','','data-tool aria-label="'+colorNames[n]+'"')).join('');
   const sizes=[4,8,12,17].map((s,n)=>btn('size'+n,'<i style="width:'+s+'px;height:'+s+'px"></i>','','data-tool aria-label="笔宽 '+(n+1)+'"')).join('');
   return `<div class="ikPaint"><div class="ikColors">${palette}</div>
     <div class="ikSizes">${sizes}${btn('color10','橡皮','','data-tool')}</div></div>`+
    strip(btn('undo',line('RotateCcw','撤销'),'','data-tool')+(!net?btn('redo','重做','','data-tool'):'')+btn('clear','清纸','','data-tool'));
 }
 function artistView(){
   const free=mode==='studio',room=mode==='room';
   layout('draw',room?'好友画桌':free?'自由画板':'同机传画',
     note(room?'第 '+table.round+' 张':free?'个人画本':'画手 · '+passName(i),room?'<span id="ikTime"></span>':free?'自动存稿':'第 '+(i+1)+' / '+deck.length+' 张')+(room?meter():''),
     heading(free?'自由涂鸦':'只画图，不写字',free?'画点什么吧':cards[answer].name)+tools()+
     (room?'<div id="ikCrowd"></div>':btn(free?'print':'pass',free?'导出这张画':'画好了，交棒','ikGo','data-tool')),
     '<b id="ikUsage"></b><span>'+(free?'关掉画板，下次还能接着画':room?'好友正在看你画':'交棒后会自动盖住题目')+'</span>');
   buttons();pad.show();
 }
 function download(b){
   pad.show();const data=printSheet(canvas);
   if(ctx.native){ctx.native.postMessage({type:'photo',data:data.split(',')[1]});b.textContent='已提交保存';b.disabled=true}
   else{
     const a=document.createElement('a');a.href=data;a.download='九龙湖画猜社-'+Date.now()+'.jpg';a.click();
     b.textContent='再次导出';
   }
   sounds.shutter();
 }

 const who=n=>table.players[n]===net.self?'我':esc(net.players.get(table.players[n])?.name||'同学');
 const roster=()=>'<div class="ikList">'+table.players.map((id,n)=>{
   const s=table.here[n]?(id===table.host?'桌主':'已准备'):'已离开';
   return strip('<span>'+who(n)+'</span><b>'+s+'</b>');
 }).join('')+'</div>';
 function onlineMeter(){
   const left=Math.max(0,end-performance.now()),full=phase==='draw'?drawTime:phase==='choose'?chooseTime:revealTime;
   clock(left/full,Math.ceil(left/1000)+' 秒');
 }
 function roomView(update=false){
   if(!seated()){
     const pending=table?.state==='wait',occupied=table&&!pending;
     layout('wait','好友画桌',note('轮流画猜','2 至 6 人'),
       heading('好友房 · 每人画一张',pending?'一起猜画吗？':'你画我猜')+
       (pending?roster():text('画手用 12 秒选题，60 秒动笔。其他人同时猜，每人两次机会。猜得越快，分数越高。'))+
       (occupied?text('同学们正在画，稍后再来。'):primary(pending?'join':'create',pending?'坐下加入':'发起画桌','UsersRound')),
       note('画手也得分','按猜中的人数比例，最多拿 100 分。'));
     drawCard(canvas,2);return;
   }
   const {state,round,players,remaining}=table;
   const me=sideId,artist=round-1,own=artist===me,num=round+' / '+players.length;
   const tag='好友画桌',playing=state==='draw',choosing=state==='choose';
   const top=note('第 '+num+' 张','<span id="ikTime"></span>')+meter();
   const hit=table.won[me]||0;
   stop();end=performance.now()+remaining;
   if(state==='wait'){
     layout('wait',tag,note('房间已开',players.length+' / 6 人'),
       heading('每位同学画一张',host()?'等大家坐下':'等桌主开局')+roster()+
       (host()?btn('start','开始画猜','ikGo',players.length<2?'disabled':''):text('还可以邀请房间里的其他同学。')),
       note('邀请已发出','让好友点「画猜 · 加入」'));
     drawCard(canvas,2);
   }else if(choosing){
     pad.reset();
     layout('choose',tag,top,
       (own?heading('轮到你当画手','选一个来画')+pairView(table.pair)+text('超时自动选第一张，不要写出答案。'):
         heading('轮到 '+who(artist),'画手正在选题')+text('看画猜题。两次机会，答对得分。')),
       note('本轮画手',who(artist)),icon('PenLine')+'<strong>秘密选题</strong>');
   }else if(playing&&own){
     answer=table.answer;
     if(!update)artistView();
     const active=table.here.filter((b,n)=>b&&n!==artist).length;
     const solved=table.won.filter((n,j)=>n>0&&table.here[j]).length;
     $('ikCrowd').innerHTML=note('已经猜中',solved+' / '+active+' 人');
   }else if(playing){
     choices=table.choices;guesses=table.guesses;
     const locked=table.finished[me];
     layout('draw',tag,top,heading(who(artist)+' 正在画',locked?(hit?'猜对啦！ +'+hit:'等待揭晓'):'画的是什么？')+
        answerPanel(locked)+(locked?text('这张画结束后公布答案。'):btn('skip','放弃这张')),
        note(locked?'已交卷':guesses.length?'最后一次':'两次机会','个人得分 '+table.scores[me]));
     pad.show();
   }else if(state==='show'||state==='end'){
     const over=state==='end';
     if(over||!update){if(hit&&!over)sounds.success();else sounds.paper()}
     const order=players.map((id,n)=>n).filter(n=>table.here[n]).sort((a,b)=>table.scores[b]-table.scores[a]);
     const winner=order.filter(j=>table.scores[j]===table.scores[order[0]]);
     const names='<div class="ikList">'+order.map(j=>strip('<span>'+who(j)+'</span><small>'+(over?'猜中 '+table.correct[j]+' 张':table.won[j]?'+'+table.won[j]:'—')+'</small><b>'+table.scores[j]+' 分</b>')).join('')+'</div>';
     layout(state,tag,over?note('画桌成绩',players.length+' 张'):top,
       (over?heading('最终排名',winner.length>1?'并列第一':who(order[0])+' 获胜'):heading('答案揭晓',cards[table.answer].name))+names+
       strip((host()?primary(over?'again':'next',over?'再来一局':round<players.length?'下一张':'看成绩'):'')+
         (pad.paper.lines.length?btn('print','导出画作'):'')+(over&&!host()?btn('close','离开画桌'):'')),
       note(over?'本局结束':'画手 · '+who(artist),over?'桌主可重新邀请大家':'倒计时后自动翻页'));
     pad.show();
   }
   if(playing||choosing||state==='show'){onlineMeter();timer=setInterval(onlineMeter,200)}
 }
 function refresh(){
   const ready=table?.state==='wait'&&!seated(),live=net.connected;
   invite.hidden=!ready||!live;link.hidden=!live;
   link.classList.toggle('can-join',!!ready);link.disabled=!!table&&!ready;
   link.textContent=ready?'加入画猜':'画猜';
 }
 function receive(m){
   if(m.op==='paint'){
     if(seated()&&dialog.open&&table.id===m.id&&table.round===m.round&&phase==='draw'&&!drawing()){
       if(!pad.remote(m)){write('leave');dialog.close();ctx.notify(problems.invalid)}
     }
     return;
   }
   if(m.op==='error'){sent=false;if(dialog.open)warn(problems[m.why]||problems.expired);return}
   if(m.op==='closed'||m.op==='disconnect'){
     const on=seated();table=null;sent=false;sideId=-1;refresh();
     if(on||m.op==='disconnect'){
       if(dialog.open)dialog.close();
       if(on&&m.why!=='left')ctx.notify(problems[m.why]||problems.disconnect);
     }else if(dialog.open)roomView();
     return;
   }
   if(m.op!=='room'||!Array.isArray(m.players)||!Array.isArray(m.here))return;
   const update=table?.id===m.id&&table.round===m.round&&table.state===m.state;
   table=m;sideId=table.players.indexOf(net.self);sent=false;refresh();
   if(!dialog.open){if(seated())write('leave');return}
   roomView(update);
 }
 function action(k,b){
   if(confirm){
     if(k==='accept'){const f=confirm;back();f()}
     else if(k==='back'||k==='home'||k==='close')back();
     return;
   }
   if(k==='close'||k==='home'){exit(k==='close');return}
   if(k==='print'){download(b);return}
   if(drawing()){
     if(k.startsWith('color')){pad.brush.color=Number(k.slice(5));buttons()}
     if(k.startsWith('size')){pad.brush.size=Number(k.slice(4));buttons()}
     if(k==='undo'||k==='redo')pad.command(k);
     if(k==='clear')ask('换一张白纸？','清纸会移除这一页的全部笔迹。','清纸',()=>pad.command('clear'));
     if(k==='pass'&&pad.paper.lines.length){pad.release();handover(true)}
   }
   if(net){
     if(['create','join'].includes(k)&&!sent)sent=write(k);
     if(['start','again','next'].includes(k))write(k);
     if(k.startsWith('pick'))write('choose',{n:Number(k.at(-1))});
     if(k.startsWith('guess')||k==='skip')write('guess',{n:k==='skip'?-1:Number(k.at(-1))});
     return;
   }
   if(k==='solo'||k==='day')start(k==='day');
   if(k==='album')book(profile.learned[0]??0);
   if(k.startsWith('card'))book(Number(k.slice(4)));
   if(k==='prior'||k==='later')book((album+(k==='prior'?-1:1)+cards.length)%cards.length);
   if(k==='studio'){mode='studio';pad.reset(profile.lines);artistView()}
   if(k==='share')share();
   if(k.startsWith('players')){partySize=Number(k.at(-1));share()}
   if(k==='begin')begin();
   if(k==='take')take();
   if(k.startsWith('pick')){
     answer=deck[i][Number(k.at(-1))];choices=options(answer);artistView();
   }
   if(k.startsWith('guess')||k==='skip')guess(k==='skip'?-1:Number(k.at(-1)));
   if(k==='hint'){hint=true;b.disabled=true;feedback()}
   if(k==='next'){
     if(++i===deck.length)summary();else if(mode==='share')handover(false);else round();
   }
   if(k==='again'){if(mode==='share')begin();else start(daily)}
 }
 function keydown(e){
   const act=k=>{const b=dialog.querySelector('button[data-ink="'+k+'"]:enabled');if(b&&!b.closest('[hidden],[inert]')){b.click();return true}return false};
   if(e.repeat)return true;
   if(e.code==='Escape'){exit(mode==='menu'||mode==='room');return true}
   if(confirm)return false;
   if(drawing()&&(e.ctrlKey||e.metaKey)&&e.code==='KeyZ')return act(e.shiftKey?'redo':'undo');
   if(e.altKey||e.metaKey||e.ctrlKey)return false;
   if(mode==='album'&&['ArrowLeft','ArrowRight'].includes(e.code))return act(e.code==='ArrowLeft'?'prior':'later');
   if(/^Digit[1-6]$/.test(e.code))return act('guess'+(Number(e.code.slice(-1))-1));
   if(e.code==='Enter'&&phase==='show')return act('next');
   return false;
 }
 dialog.addEventListener('click',e=>{
   const b=e.target.closest('button[data-ink]');if(!b||b.disabled)return;
   action(b.dataset.ink,b);
 });
 if(net){
   link=document.createElement('button');link.id='roomInk';$('roomLeisure').append(link);
   invite=document.createElement('button');invite.className='club-invite';invite.id='inkInvite';
   invite.textContent='画猜 · 加入';$('roomButton').after(invite);
   invite.onclick=link.onclick=open;refresh();net.listenInk(receive);
 }
 return {open,dialog,keydown,get mode(){return mode},get phase(){return phase},get table(){return table},get drawing(){return drawing()},
   get game(){return {score,correct,i,answer:net?table?.answer:answer,choices,elapsed,results,guesses}},
   get paper(){return pad.paper},get profile(){return profile}};
}
