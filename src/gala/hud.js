import {scoreOf} from './model.js';
import {games,partsList,colors,beatLeft,humanName,lap,toolName} from './rules.js';
const {max,min,floor,ceil}=Math;
const set=(a,s)=>{if(a.textContent!==s)a.textContent=s};
function standing(g,p){
 const n=scoreOf(g,p);
 let place=1;
 for(const q of g.seats)if(scoreOf(g,q)>n)place++;
 return place;
}
const score=(p,g,place)=>{
 if(g.id!==4)return p.score+' 分';
 if(p.done)return '第'+place+'名';
 return place+'位 '+min(3,floor(p.distance/lap)+1)+'/3圈';
};
export function hud($){
 const a=$('gaScoreLeft'),b=$('gaScoreRight'),clock=$('gaClock'),alert=$('gaAlert'),cue=$('gaCue'),list=$('gaCueList');
 let cards=[],last='',beat=-1;
 function start(g,side,nicks){
   last='';beat=-1;a.replaceChildren();b.replaceChildren();
   $('gaHud').classList.toggle('gaTwo',!!g.localPair);
   $('gaHud').classList.toggle('gaShort',g.count<=2);
   cards=g.seats.map((p,i)=>{
     const node=document.createElement('div');
     node.className='gaChip';
     const mine=g.localPair?i<2:i===side;
     node.classList.toggle('gaYours',mine);node.style.setProperty('--seat',colors[i]);
     node.innerHTML='<i></i><b></b><strong></strong><small></small><em></em>';
     const [num,name,pts,hint,bar]=node.children;
     set(num,(i+1)+'P');
     set(name,p.bot?'电脑':g.localPair?'玩家':mine?'你':humanName(g,i,nicks));name.title=name.textContent;
     (i%2?b:a).append(node);
     return {node,pts,hint,bar};
   });
 }
 function prompt(g,entry){
   list.replaceChildren();
   if(g.phase==='brief'){
     set($('gaCueK'),'第 '+(g.index+1)+' / '+g.rounds+' 项　·　'+entry.place);
     set($('gaCueH'),entry.name);set($('gaCueP'),entry.tip+(g.tricks?'\n抢零件自动生效，冲刺能挣脱泡泡糖。':''));
     const row=document.createElement('div');
     const mobile=matchMedia('(pointer:coarse)').matches;
     row.className='gaBindings';
     row.textContent=(mobile?'':g.localPair?'E / J　':'E　')+entry.move+'　　 '+(mobile?'':g.localPair?'空格 / K　':'空格　')+entry.act;
     list.append(row);
   }else if(g.phase==='round'){
     const r=g.history.at(-1);
     set($('gaCueK'),'第 '+(g.index+1)+' 项　/　'+entry.name);
     const winners=r.ranks.map((n,i)=>n===1?(i+1)+'P':'').filter(Boolean);
     set($('gaCueH'),winners.length===g.count?'全员同分':winners.join('、')+' 第一');
     set($('gaCueP'),g.index+1===g.rounds?'赛程结束':'下一项　'+games[g.order[g.index+1]].name);
     list.textContent=g.seats.map(p=>(p.id+1)+'P 加 '+r.pts[p.id]+' 分').join('，');
   }
 }
 function update(g,sound){
   const entry=games[g.id],key=g.index+'-'+g.phase,newState=last!==key;
   if(newState){
     last=key;beat=-1;
     set($('gaRound'),(g.index+1)+' / '+g.rounds+'　'+entry.name);
     prompt(g,entry);
     cue.dataset.kind=g.phase;
     $('gaHud').classList.toggle('gaResults',g.phase==='round'||g.over);
   }
   const run=g.phase==='run',brief=g.phase==='brief',rem=beatLeft(g),t=max(0,g.limit-g.at);
   const warn=run&&(g.id===2||g.id===0)&&rem<=113;
   const cold=run&&g.id===3&&g.at>=663&&g.at<780;
   const tag=g.id===4?'内 ←　→ 外':g.id===5?'金色格 × 3':g.id===3?g.at<780?'捡齿轮':'双扫针':g.id===1?'金色件 3 分':
     (g.id===0?'喷发 ':'放电 ')+(rem/60).toFixed(1)+' s';
   set(clock,(t<300?(t/60).toFixed(1):ceil(t/60))+'s');set($('gaEvent'),tag);
   $('gaTime').classList.toggle('gaUrgent',warn||t<300);
   for(const p of g.seats){
     const card=cards[p.id],hot=g.id===2&&p.id===g.hot;
     const place=standing(g,p);
     set(card.pts,score(p,g,place));card.node.classList.toggle('gaHot',hot);
     const hint=p.gum?'冲刺挣脱':p.charge?'满电':hot?'带电':p.bag===3?'金色件':p.bag?'包裹':p.stun?'受撞':p.brace?toolName(g,p):p.done?(p.done/60).toFixed(2)+' 秒':g.id===4?(p.boost||p.dash?'加速中':Math.floor(p.distance/(3*lap)*100)+'%'):g.rounds===1?'第 '+place+' 名':p.points+' 积分';
     set(card.hint,hint);
     if(g.id===4){
       card.bar.hidden=false;card.bar.style.transform='scaleX('+Math.min(1,p.distance/(lap*3))+')';
     }else card.bar.hidden=true;
   }
   cue.hidden=run||g.over;
   if(brief||g.phase==='round'){
     const tick=ceil(g.left/60);
     set($('gaCountIn'),brief?''+tick:g.index+1===g.rounds?'':tick+' 秒后');
     if(brief&&tick!==beat&&tick<=3&&!newState)sound?.({type:'signal',x:0,t:g.t});
     beat=tick;
   }
   const part=g.lastPart;
   if(run&&part&&g.t-part.t<78){
     const detail=part.kind===2&&part.target>=0?(part.target+1)+(g.seats[part.target].gum?'P 被黏住':'P 已挣脱'):part.kind===1?'加速！':part.kind===0?part.count?'弹开 '+part.count+' 台':'防撞！':'冷却刷新';
     alert.hidden=false;
     set(alert,(part.user+1)+'P '+partsList[part.kind].name+'　'+detail);
     return;
   }
   const note=run&&(cold||g.at<=31||g.id===4&&g.seats.some(p=>p.done));
   alert.hidden=!note;if(note)set(alert,cold?'第二根扫针即将启动':g.at<=31?'开始！':'冲线倒计时');
 }
 return {update,start};
}
