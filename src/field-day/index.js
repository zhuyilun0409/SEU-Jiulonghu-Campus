import {icon,esc} from '../handset/ui.js';
import {covers} from '../gallery/covers.js';
import {events,names,rotate,shuffle,create,arm,disarm,winner,tally,nextLeg} from './model.js';
import {localGames} from '../together.js';
import {print} from './print.js';
import css from './style.css';
const photo=[covers.football,covers.shuttle,covers.basket,covers.duel],
 rules=['90 秒 · 先得 3 球','先得 5 分 · 7 分封顶','90 秒 · 先得 11 分','三局两胜'];
export function installDay(){
 const style=document.createElement('style');style.textContent=css;document.head.append(style);
 document.body.insertAdjacentHTML('beforeend','<dialog id="dayMeet" aria-labelledby="dmTitle"></dialog>');
}

export function fieldDay({$,state,native,save,resetInput,launch,blocked,games,doors}){
 const dialog=$('dayMeet'),book=state.fieldDay;
 let draft=create(),archive=-1,ask=false,armed=-1,back;
 const at=()=>archive<0?book.card||draft:book.history[archive];
 const observer=new MutationObserver(()=>{
   if(armed<0||games[armed].active||doors[armed].open)return;
   observer.disconnect();disarm(book);armed=-1;save();
   if(!book.card)archive=0;
   show();
 });
 function show(){
   resetInput();draw();dialog.showModal();focus('dayAdvance');
 }
 function open(returnTo){
   if(dialog.open||armed>=0)return;
   back=returnTo;ask=false;archive=-1;
   const prev=book.history[0];
   draft=create(prev?.players,undefined,prev?.venue);
   show();
 }
 function focus(id){$(id)?.focus({preventScroll:true})}
 function leave(){
   if(ask){ask=false;draw();focus('dmClear');return}
   if(archive>=0){archive=-1;draw();focus('dayAdvance');return}
   dialog.close();resetInput();back?.();back=null;
 }
 function start(){
   if(ask)return;
   if(archive>=0){
     const finished=at();archive=-1;
     if(!book.card)draft=create(finished.players,rotate(finished.order,finished.order[1]),finished.venue);
     draw();focus('dayAdvance');return;
   }
   if(blocked()){$('dmNote').textContent='请回到室外，步行时再开始比赛。进度会留在这里。';return}
   if(!book.card)book.card=create(draft.players,draft.order,draft.venue);
   const id=nextLeg(book.card);
   if(!arm(book,events[id]))return;
   dialog.close();resetInput();save();
   if(!launch[id](book.card.venue)){
     disarm(book);show();$('dmNote').textContent='本场暂时无法开始，回到室外后可继续。';return;
   }
   armed=id;
   observer.observe(doors[id],{attributes:true,attributeFilter:['open']});
 }
 function draw(){
   const c=at(),setup=archive<0&&!book.card,pts=tally(c),champ=winner(pts),
     n=c.scores.length,next=nextLeg(c),extra=n===5||n===4&&next===1,final=archive>=0;
   const pending=extra?'同分加赛':'第 '+(n+1)+' 项',headline=final?esc(c.players[champ])+' 赢得四项赛':setup?'同屏四项赛':extra?'羽球决胜局':'同屏四项赛';
   const player=i=>`<div class="dmSeat"><div><small>${i+1}P　${final?(champ===i?'冠军':'亚军'):pts[i]>pts[1-i]?'领先':i?'右侧按键':'左侧按键'}</small>${setup?`<input id="dmPlayer${i}" data-seat="${i}" aria-label="${i+1}P 昵称" type="text" maxlength="8" autocomplete="off" spellcheck="false" value="${esc(c.players[i])}">`:`<b>${esc(c.players[i])}</b>`}</div><strong>${pts[i]}</strong></div>`;
   function tile(id,i){
     const score=c.scores[i],w=score?winner(score):-1,here=i===n&&!final;
     return `<button data-event="${id}" class="dmTile ${here?'dmHere':''}" ${setup?'':'disabled'} aria-label="${setup?'首项选择':''}${names[id]}">
       <img alt=""><span>${i===4?'加赛':'0'+(i+1)}</span>
       <div><b>${names[id]}</b><small>${score?(w===-1?'平局  +1 / +1':(w+1)+'P   +2'):rules[id]}</small></div>
       <strong>${score?score[0]+' ∶ '+score[1]:here?setup?'首项':'下一场':'待赛'}</strong></button>`;
   }
   const links=book.history.map((m,i)=>`<button data-recall="${i}" aria-pressed="${i===archive}" title="${esc(m.players.join(' vs '))}">${i?'前 '+i+' 届':'上届'}　${tally(m).join('∶')}</button>`).join('');
   const menu=setup?`<div class="dmTools"><span>篮球场地</span>${['gym','outdoor'].map(v=>`<button id="dm${v}" data-venue="${v}" aria-pressed="${c.venue===v}">${v==='gym'?'主馆':'室外'}</button>`).join('')}<button id="dmMix">打乱顺序</button></div>`:
     `<div class="dmTools"><span>篮球 · ${c.venue==='gym'?'主馆':'室外'}</span>${!final?'<button id="dmClear">放弃本届</button>':''}<button id="dmPrint">保存成绩单</button></div>`;
   dialog.dataset.view=ask?'confirm':final?'archive':setup?'draw':'game';
   dialog.innerHTML=`<div class="dmPaper">
     <header><div><small>九 龙 湖　 /　 校 园 运 动 会</small><h2 id="dmTitle">${headline}</h2></div>
       <button id="dmClose" aria-label="关闭四项赛">${icon('X')}</button></header>
     <section class="dmSeats">${player(0)}<i>VS</i>${player(1)}</section>
     <div class="dmOrder"><b>${setup?'点选首项 · 昵称可编辑':final?'全场赛果':'已完成 '+n+' 项'}</b>${menu}</div>
     <section class="dmTiles ${extra?'dmExtra':''}">${c.order.concat(extra?[1]:[]).map(tile).join('')}</section>
     <div class="dmRules">每胜一场积 2 分，平局各积 1 分。四项同分加赛羽毛球。${final?'':'每项结束自动保存，中途离开只重打当前项。'}</div>
     <footer aria-live="polite">${ask?`<div><b>确认放弃这一届吗？</b><p>清除这次赛程，保留单项战绩和历届成绩。</p></div><button id="dmDiscard">放弃本届</button><button id="dayAdvance">保留赛程</button>`:
       `<div><b>${final?'冠军　'+(champ+1)+'P　'+esc(c.players[champ]):pending+'　/　'+names[next]}</b><p id="dmNote">${final?'双方的积分和每一场比分都能保存成一张图片。':localGames[events[next]].keys}</p></div>
       <button id="dayAdvance">${final?book.card?'回到本届':'再办一届':setup?'开赛':extra?'加赛羽球':'继续比赛'}　→</button>`}</footer>
     ${links&&!ask?`<nav><span>近六届</span>${links}${final?'<button id="dmReturn">返回</button>':''}</nav>`:''}</div>`;
   for(const node of dialog.querySelectorAll('[data-event]'))node.querySelector('img').src=photo[node.dataset.event];
 }
 dialog.addEventListener('input',e=>{
   if(e.target.dataset.seat!==undefined)draft.players[Number(e.target.dataset.seat)]=e.target.value;
 });
 dialog.addEventListener('click',e=>{
   const b=e.target.closest('button');if(!b||b.disabled)return;
   const {event,recall,venue}=b.dataset;
   if(b.id==='dmClose'||b.id==='dmReturn'){leave();return}
   if(b.id==='dmPrint'){print(at(),native);return}
   if(b.id==='dayAdvance'){if(!ask){start();return}ask=false}
   if(b.id==='dmClear')ask=true;
   if(b.id==='dmDiscard'){book.card=null;ask=false;save()}
   if(event!==undefined)draft.order=rotate(draft.order,Number(event));
   if(venue)draft.venue=venue;
   if(b.id==='dmMix')draft.order=shuffle(draft.order);
   if(recall!==undefined)archive=Number(recall);
   draw();focus(venue||b.id==='dmMix'?b.id:'dayAdvance');
 });
 dialog.addEventListener('cancel',e=>{e.preventDefault();leave()});
 dialog.addEventListener('keydown',e=>{
   e.stopPropagation();
   if(e.isComposing||e.keyCode===229)return;
   if(e.key==='Escape'){e.preventDefault();leave()}
   if(e.target.tagName!=='INPUT'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&/^(Key[A-Z]|Digit[0-9])$/.test(e.code))e.preventDefault();
   if(e.key==='Enter'&&e.target.tagName==='INPUT'){e.preventDefault();focus(e.target.dataset.seat==='0'?'dmPlayer1':'dayAdvance')}
 });
 return {open,dialog,get armed(){return armed}};
}
