import {games,partsList,colors,labels,humanName} from './rules.js';
import {placing} from './model.js';
import {earned,result,timer} from './record.js';
import a from '../../assets/activity/gala0.jpg';
import b from '../../assets/activity/gala1.jpg';
import c from '../../assets/activity/gala2.jpg';
import d from '../../assets/activity/gala3.jpg';
import e from '../../assets/activity/gala4.jpg';
import f from '../../assets/activity/gala5.jpg';
const posters=[a,b,c,d,e,f];
const set=(el,s)=>{if(el.textContent!==s)el.textContent=s};
const press=(el,v)=>el.setAttribute('aria-pressed',v?'true':'false');
const el=(tag,text,cls='')=>{const n=document.createElement(tag);n.textContent=text;n.className=cls;return n};
const choose=rounds=>rounds===1?'指定单项':rounds===3?'随机三项':'全能六项';
const lineUp=list=>list?.map((n,i)=>(i+1)+'P '+[...n].slice(0,5).join('')).join('　')||'';
const score='每项按名次得 5、3、2、1 分。并列同分，总分相同时先比单项第一的次数。';
const keys=(touch,pair)=>touch?(pair?'两侧各有摇杆和两个动作键，建议横屏。':'拖动左侧摇杆移动，右侧按冲撞或本项动作。'):
 pair?'1P　WASD 移动　E 冲撞　空格 动作\n2P　方向键 移动　J 冲撞　K 动作':'WASD 移动　E 冲撞　空格或 Q 使用本项动作';
export function desk(ctx,book,actions){
 const {$,network}=ctx,net=!!network,touch=matchMedia('(pointer:coarse)').matches;
 let prefs={...book.prefs},pair=false,info=null,game=null,side=0,tally=null,manual=false,view=prefs.pick;
 const rows=[];
 function row(id,title,key,values,names){
   const host=$(id),tag=el('b',title),bar=el('div','');host.append(tag,bar);
   const buttons=values.map((v,i)=>{
     const button=el('button',names[i]);button.dataset.gaChoice=key;button.dataset.value=v;
     button.onclick=()=>{
       if(key==='pair')pair=!!v;
       else{
         if(key==='rounds'){
           prefs.tricks=v==='tricks';
           prefs.rounds=prefs.tricks?3:v;
         }else prefs[key]=v;
         if(key==='count'&&net)prefs.humans=Math.min(v,prefs.humans);
         if(key==='humans'&&net)prefs.count=Math.max(v,prefs.count);
         if(key==='rounds'&&v===1)prefs.pick=view;
       }
       render();
     };
     bar.append(button);return button;
   });
   rows.push((o,frozen)=>{
     const k=key==='pair'?+pair:key==='rounds'&&o.tricks?'tricks':o[key];
     for(let j=0;j<buttons.length;j++){
       const btn=buttons[j];press(btn,values[j]===k);btn.disabled=frozen;
     }
     host.hidden=key==='level'&&(net?o.humans:pair?2:1)===o.count;
   });
 }
 if(net)row('gaPlayers','真人','humans',[2,3,4],['2 人','3 人','4 人']);
 else row('gaPlayers','玩家','pair',[0,1],['单人挑战','双人同屏']);
 row('gaRounds','赛程','rounds',[1,3,'tricks',6],['单项','随机三项','捣蛋三项','全能六项']);
 row('gaCount','总台数','count',[2,3,4],['2 台','3 台','4 台']);
 row('gaLevel','人机','level',[0,1,2],labels);
 const tabs=games.map((entry,i)=>{
   const btn=el('button','');btn.dataset.gaPick=i;
   const im=document.createElement('img');im.alt='';im.src=posters[i];im.draggable=false;
   btn.append(im,el('span',entry.name));btn.title=entry.name;
   btn.onclick=()=>{
     if(game||info?.room||info?.pending)return;
     view=i;
     if(!manual){prefs.pick=i;prefs.rounds=1;prefs.tricks=false}
     render();
   };
   $('gaChoices').append(btn);return btn;
 });
 function rankings(g){
   const table=$('gaTable');
   table.replaceChildren();
   const stats=placing(g);
   const head=el('div','','gaList gaListHead');
   for(const s of ['选手',g.over?'单项第一':'本项成绩','冲撞','总分'])head.append(el('span',s));
   table.append(head);
   const list=g.seats.slice().sort((x,y)=>stats[x.id]-stats[y.id]);
   for(const p of list){
     const i=p.id,s=el('div','','gaList');
     s.style.setProperty('--seat',colors[i]);
     const local=i===side||g.localPair&&i===1;
     if(local)s.classList.add('gaSelf');
     const label=el('div','');
     label.append(el('i',(i+1)+'P'),el('b',p.bot?'电脑':g.localPair?(i+1)+' 号玩家':i===side?'你':humanName(g,i,info?.roster)));
     s.append(label,el('span',g.over?p.wins+' 次':result(g.id,p.score,p.done)),el('span',''+p.bump),el('strong',''+p.points));table.append(s);
   }
   if(g.over){
     const events=el('div','','gaLog');
     for(const [j,r] of g.history.entries()){
       const card=el('button','');
       card.dataset.gaLog=j;
       const leaders=r.ranks.map((n,i)=>n===1?(i+1)+'P':'').filter(Boolean);
       card.append(el('b',games[r.id].name),el('span',leaders.length===g.count?'全员平分':leaders.join(' · ')));
       press(card,r.id===view);
       card.onclick=()=>{view=r.id;render()};
       events.append(card);
     }
     table.append(events);
   }
 }
 function story(){
   const o=info?.room?.options||prefs;
   const detail=games[view];
   if(o.tricks)return '随机三项，抢零件捣乱！弹簧撞开对手，满电刷新冷却，泡泡糖黏住人。冲刺能挣脱。';
   if(o.rounds===1)return detail.tip+'　'+detail.act+'。';
   return (o.rounds===3?'随机抽三个不同项目。':'六个项目全部上场，顺序随机。')+score;
 }
 function awardLine(g){
   const r=g.history.find(a=>a.id===view);
   if(!r)return games[view].tip;
   return r.scores.map((v,i)=>(i+1)+'P　'+result(view,v,r.times[i])).join('　 ');
 }
 function render(){
   const g=game,room=info?.room,o=room?.options||prefs;
   const frozen=!!room||!!info?.pending;
   const final=!!g?.over,mode=g?final?'end':'pause':'menu';
   const wait=room?.state==='wait',loading=room?.state==='load',join=wait&&!info?.seated;
   const fill=wait&&info.side===0&&room.players.length>=2;
   const item=games[view],duo=g?g.localPair:pair;
   const tricks=(g||o).tricks;
   const title=net?'局域网好友房':duo?'双人同屏':'单人挑战';
   const kind=tricks?'捣蛋三项':choose((g||o).rounds);
   const seats=g?.count??o.count;
   $('gaDesk').dataset.view=mode;$('gaDesk').classList.toggle('gaHelp',manual);
   set($('gaOverline'),title+'　/　'+seats+' 台参赛');
   set($('gaKind'),kind);set($('gaNo'),'0'+(view+1));set($('gaStation'),item.name);set($('gaSeconds'),item.seconds+' 秒');
   if($('gaPoster').dataset.i!==String(view)){
     $('gaPoster').src=posters[view];$('gaPoster').alt=item.name+'比赛台';$('gaPoster').dataset.i=view;
   }
   $('gaChoices').hidden=!!g;
   for(const [i,tab] of tabs.entries()){
     press(tab,view===i&&(manual||o.rounds===1));tab.disabled=frozen;
     tab.classList.toggle('gaWin',!net&&book.wins[i]>0);
   }
   $('gaForm').hidden=!!g||manual;$('gaTable').hidden=!g||manual;$('gaManual').hidden=!manual;
   $('gaGuide').hidden=manual;$('gaPick').hidden=net||!g||manual;
   $('gaExit').hidden=!g||manual;
   $('gaClose').setAttribute('aria-label',manual?'收起规则':g&&!final&&!net?'继续派对':'离开机巧派对');
   set($('gaCaption'),g?final?awardLine(g):item.rules:manual?item.tip:room?'按房主的赛程开始。':'点一张场地卡，直接玩这一项。');
   let head='',status='',go='',disabled=false;
   if(manual){
     head=item.name;
     const help=$('gaManual');help.replaceChildren();
     help.append(el('strong',item.place+'　·　'+item.seconds+' 秒'),el('p',item.rules),el('b',item.move+'　/　'+item.act),el('p',keys(touch,duo)),el('p',score));
     if(tricks){
       help.append(el('p',partsList.map(v=>v.name+'　'+v.hint).join('\n')));
     }else if(!net){
       const n=book.best[view];
       help.append(el('strong',n?'个人最佳　'+(view===4?timer(n):n+' 分'):'完成单人对局后记录最佳成绩'));
     }
     go='返回';status=g?'可在暂停时随时查看本项规则。':'点场地卡查看其他项目。';
   }else if(!g){
     head=loading?'正在进场':wait?join?'收到邀请':'等待同学':tricks?'捣蛋三项':o.rounds===1?item.name:'选择赛程';
     for(const fn of rows)fn(o,frozen);
     set($('gaExplain'),story());
     set($('gaPadGuide'),room?lineUp(info.roster):keys(touch,pair));
     go=loading?'准备中…':info?.pending?'连接中…':wait?join?'加入派对':fill?'补电脑开赛':'等同学加入…':net?'发起邀请　→':o.rounds===1?'开始单项　→':'开始派对　→';
     disabled=!!info?.pending||loading||wait&&!join&&!fill;
     status=info?.error||(room?room.players.length+' / '+o.humans+' 位同学已入场　·　'+(o.count-o.humans)+' 台电脑':
       net?o.humans+' 位同学　·　'+(o.count-o.humans)+' 台电脑':
       pair?'完成 '+book.pairs+' 场同屏赛　·　'+(o.count-2)+' 台电脑':tricks?'捣蛋赛 '+book.scraps+' 冠　·　抢到 '+book.parts+' 枚零件':'单项首胜 '+earned(book)+' / 6　·　冠军 '+book.titles+' 次');
   }else{
     const winners=g.winners;
     head=!final?'中场暂停':winners.length>1?'并列第一':!duo&&winners[0]===side?'你赢了！':(winners[0]+1)+'P 获胜';
     rankings(g);
     const h=g.history.length;
     set($('gaPick'),final?'换项目':'重选');
     set($('gaExit'),net?'离开好友赛':'退出');
     go=info?.yes?'已确认':final?'再来一场　→':'继续　→';
     disabled=!!info?.yes;
     status=net?(room?.ready.filter(Boolean).length||0)+' / '+g.people+' 人确认　·　全员同意后'+(final?'再战':'继续'):
       !final?'第 '+(g.index+1)+' / '+g.rounds+' 项　·　'+keys(touch,duo):
       tricks?'本场抢到 '+(duo?g.seats[0].parts+g.seats[1].parts:g.seats[side].parts)+' 枚零件　·　独立计分':
       tally?.newMarks?'新增 '+tally.newMarks+' 枚首胜星　·　已收集 '+earned(book)+' / 6':
       tally?.highs?.length?'刷新 '+tally.highs.length+' 项个人最佳':h>1?'点单项成绩可以回顾这一项。':item.rules;
   }
   set($('gaHeading'),head);set($('gaGo'),go);$('gaGo').disabled=disabled;
   set($('gaStatus'),status);$('gaStatus').classList.toggle('gaProblem',!!info?.error);
 }
 function enter(local,data){
   info=data;pair=local;game=tally=null;side=0;manual=false;
   prefs={...book.prefs};if(net)prefs.humans=2;
   view=data?.room?.options.pick??prefs.pick;
   render();
 }
 function update(data){
   info=data;if(data?.room&&!game){view=data.room.options.pick;manual=false}
   render();
 }
 function show(g,i,stats,data){
   game=g;side=i;info=data;view=g.id;tally=stats;manual=false;render();
 }
 function closeHelp(){
   if(!manual)return false;
   manual=false;view=game?.id??info?.room?.options.pick??prefs.pick;render();return true;
 }
 function primary(){
   if(closeHelp())return;
   if(game)actions.go();
   else if(info?.room?.state==='wait'&&info.side===0&&info.room.players.length>=2)actions.fill();
   else actions.start({...prefs},pair);
 }
 $('gaGuide').onclick=()=>{manual=true;render();$('gaGo').focus({preventScroll:true})};
 $('gaPick').onclick=()=>actions.change(view);
 $('gaGo').onclick=primary;$('gaClose').onclick=()=>{if(!closeHelp())actions.dismiss()};
 $('gaExit').onclick=actions.leave;
 return {enter,show,update,closeHelp,primary};
}
