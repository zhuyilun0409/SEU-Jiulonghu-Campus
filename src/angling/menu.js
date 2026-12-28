import {banks,baits,moments,species,byId,stars,massText,weight,timeSlot,nearBank} from './guide.js';
import {portrait} from './specimen.js';

export const fill=(n,s)=>{if(n.textContent!==String(s))n.textContent=s};
const press=(n,b)=>n.setAttribute('aria-pressed',String(!!b));
const make=(parent,html,fn)=>{
 const b=document.createElement('button');b.type='button';b.innerHTML=html;
 b.onclick=fn;parent.append(b);return b;
};
export function journalMenu(ctx,stats,launch){
 const {$,state}=ctx;
 const selected={bank:stats.bank,bait:stats.bait,slot:timeSlot(state.hour),focus:'',assist:stats.assisted,race:false};
 let peek=0,mode=0,started=false,album='';
 const links=[['afBanks','bank',banks.map(b=>b.name)],['afSlots','slot',moments.map(m=>m.name)],['afBaits','bait',baits]];
 const btns={};
 function choose(k,i){
   selected[k]=i;
   if(k==='bait'||k==='bank')stats[k]=i;
   if(selected.focus&&byId[selected.focus][k]!==i)selected.focus='';
   update();
 }
 function track(){
   const f=species[peek];
   Object.assign(selected,{focus:f.id,bank:f.bank,bait:f.bait,slot:f.slot,race:false});
   mode=0;update();
   $('fishClub').scrollTop=0;$('afLaunch').focus({preventScroll:true});
 }
 const list=Object.values(species);
 function book(){
   const key=stats.total+'/'+Object.keys(stats.catches).join(',');
   if(album!==key){
     $('afSpecies').replaceChildren();album=key;
     list.forEach((f,i)=>{
       const r=stats.catches[f.id];
       const b=make($('afSpecies'),`<canvas></canvas><b>${f.name}<span>${r?r.length+' cm':stars[f.power]}</span></b>${r&&r.shimmer?'<i>流金</i>':''}`,
        ()=>{peek=i;book()});
       b.dataset.fish=f.id;
       portrait(b.firstElementChild,f,r,!r);
     });
   }
   const f=list[peek],r=stats.catches[f.id];
   [...$('afSpecies').children].forEach((b,j)=>press(b,j===peek));
   fill($('afName'),f.name+' · '+stars[f.power]);
   fill($('afHint'),[banks[f.bank].name,moments[f.slot].name,baits[f.bait],f.power===3?'远水':'近水'].join(' / '));
   fill($('afProfile'),r?'已记录 '+r.n+' 尾，最长 '+r.length+' cm，约 '+massText(weight(f,r.length))+'。 '+f.habit:f.habit);
   fill($('afTrack'),r?'挑战纪录':'去找它');
 }
 function mount(){
   if(started)return;
   started=true;
   for(const [i,txt] of ['自由垂钓','限时赛 <b>90 秒</b>','游鱼志 <b></b>'].entries()){
     const b=make($('afModes'),txt,()=>{mode=i;update()});b.dataset.fishMode=i;
   }
   for(const [parent,k,choices] of links){
     btns[k]=choices.map((label,i)=>{
       const b=make($(parent),label,()=>choose(k,i));b.dataset.fishSelect=k+i;
       if(k==='bank')b.style.setProperty('--af-bank',banks[i].ink);
       return b;
     });
   }
   $('afTrack').onclick=track;
   $('afAssist').onclick=()=>{stats.assisted=selected.assist=!selected.assist;update()};
   $('afLaunch').onclick=()=>launch({...selected,focus:mode?'':selected.focus,assist:!mode&&selected.assist});
   portrait($('afHero'),byId.brocade,{pattern:847});
 }
 function update(){
   const free=mode===0,race=mode===1,reading=mode===2;
   selected.race=race;
   $('afSetup').hidden=reading;$('afBook').hidden=!reading;
   $('afMain').hidden=false;$('afRecap').hidden=true;
   const n=Object.keys(stats.catches).length;
   fill($('afTitle'),reading?'九龙湖游鱼志':'湖畔垂钓');
   fill($('afSub'),reading?'野外手记　 /　鱼种收集':'九龙湖　 /　水岸活动');
   fill($('afLine'),reading?'收录 '+n+' / 12 种　·　累计 '+stats.total+' 尾':
    race?stats.tournaments?'个人最佳 '+stats.best+' 分　·　单场最多 '+stats.bestHaul+' 尾':'90 秒挑战　·　第一竿开始计时':'四处湖岸　·　十二种鱼　·　钓获后放流');
   [...$('afModes').children].forEach((n,i)=>press(n,mode===i));
   fill($('afModes').lastElementChild.lastElementChild,n+'/12');
   if(reading){book();return}
   for(const [k,bs] of Object.entries(btns))bs.forEach((b,i)=>press(b,i===selected[k]));
   const f=free&&byId[selected.focus],advice=$('afAdvice');
   advice.replaceChildren();
   if(f){
    const title=document.createElement('strong');
    fill(title,'追踪 · '+f.name);advice.append(title,'瞄准'+(f.power===3?'远水':'近水')+'，投进鱼群就能遇见。');
    make(advice,'取消追踪',()=>{selected.focus='';update()});
   }else{
     const hint=banks[selected.bank].hint;
     fill(advice,race?'远水额外 56 分。鱼冲刺时反向压竿并保持绿区，每次加 12 分，一尾最多 48 分。':
       selected.assist?'轻松模式会自动向反方向压竿，提竿和收线也更宽容。':hint+'。点鱼群可直接瞄准，跟着提示反向压竿。');
   }
   press($('afAssist'),free&&selected.assist);$('afAssist').disabled=race;
   fill($('afAssist'),race?'标准难度':selected.assist?'轻松模式 · 开':'轻松模式');
   fill($('afLaunch'),race?'开始挑战':f?'去钓'+f.name:'前往'+banks[selected.bank].name);
 }
 function setup(nearest=true,read=false){
   mount();
   if(nearest){
     mode=ctx.network?1:read?2:0;const i=nearBank(ctx.foot);
     selected.bank=i<0?stats.bank:i;selected.bait=stats.bait;selected.focus='';
     selected.slot=timeSlot(state.hour);
   }
   update();
 }
 function recap(g,best=false){
   const result=g.over;
   $('afMain').hidden=true;$('afRecap').hidden=false;
   fill($('afTitle'),result?best?'新的纪录':'限时赛结束':'垂钓暂停');
   fill($('afSub'),banks[g.bank].name+'　 /　'+moments[g.slot].name);
   fill($('afLine'),result?'90 秒　·　个人最佳 '+stats.best+' 分':g.race?'计时暂停　·　剩余 '+Math.ceil(g.remaining)+' 秒':'记录已收进游鱼志');
   $('afStats').innerHTML=['得分','钓获','鱼种','最长连竿'].map((k,i)=>`<span><b>${[g.score,g.count,g.distinct,g.chain][i]}</b>${k}</span>`).join('');
   const f=g.top;
   fill($('afTop'),f?'本场最大　'+byId[f.id].name+'　'+f.length+' cm　/　'+massText(f.mass):result?'湖面恢复了平静':'点鱼群瞄准，按住蓄力，绿区松开');
   fill($('afTips'),result?'精准落点 '+g.perfect+' 次，跑鱼 '+g.miss+' 次。'+(g.count?'鱼已放回湖里，最佳纪录留在游鱼志。':'先投近水，看到金圈再提竿。'):
     '等浮漂沉下才提竿。按住收线，张力高时松开。'+(g.assist?'轻松模式会帮你压竿。':'鱼向右冲时往左压竿，向左冲时往右压。')+
     (g.race?' 切换钓位会放弃本场得分。':' 换钓位也能翻阅游鱼志。'));
   fill($('afContinue'),result?'再赛一场':'继续垂钓');
   fill($('afAgain'),'更换钓位');
 }
 function lobby(status){
   const {room,side,name,pending,error}=status;
   const host=side===0,waiting=room?.state==='wait';
   if(room&&room.options){Object.assign(selected,room.options);update()}
   $('afModes').hidden=$('afAssist').hidden=$('afAgain').hidden=true;
   for(const bs of Object.values(btns))for(const b of bs)b.disabled=pending||!!room;
   fill($('afTitle'),'双人钓鱼赛');fill($('afSub'),'好友房　 /　湖畔垂钓');
   fill($('afLine'),'90 秒　·　同一片水域，同一群鱼');
   fill($('afAdvice'),error|| (host?'邀请已发出。好友点击「加入钓鱼赛」即可入场。':room?
    waiting?name+' 邀你一较高下，钓位、时段和鱼饵已由对方选好。':'两位同学正在比赛，结束后再来吧。':
    '双方到齐后倒数开赛。精准落点和连续钓获有额外得分，联机成绩独立于游鱼志。'));
   const b=$('afLaunch');b.disabled=pending||host||!!room&&!waiting;
   fill(b,pending?'正在连接…':host?'等待好友':room?'接受邀请':'发起邀请');
 }
 function onlineRecap(g,rival,status,done){
   const {name,yes,requested}=status;
   const outcome=g.score>rival.score?'本场获胜':g.score===rival.score?'平分秋色':'对方获胜';
   fill($('afTitle'),done?outcome:'双方已暂停');
   fill($('afLine'),'双人钓鱼赛　/　'+(done?'90 秒':'剩余 '+Math.ceil(g.remaining)+' 秒'));
   fill($('afTips'),'你 '+g.score+' 分，'+g.count+' 尾　/　'+name+' '+rival.score+' 分，'+rival.count+' 尾。\n'+
    (done?'两人都同意后重开一场。':'两人都确认后继续。')+' 90 秒无人操作会自动解散。');
   $('afContinue').disabled=!!yes;
   fill($('afContinue'),yes?'等待好友':done?requested?'接受再战':'再赛一场':requested?'同意继续':'继续比赛');
   $('afAgain').hidden=true;
 }
 return {setup,recap,lobby,onlineRecap};
}
