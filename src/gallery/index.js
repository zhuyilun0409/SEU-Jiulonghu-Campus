import {pairNote} from '../together.js';
import html from './index.html';
import css from './style.css';
import {covers} from './covers.js';
import {icon,esc} from '../handset/ui.js';
import {activities,validActivity,recordBook} from '../handset/activities.js';
import {stamps,stampStats} from '../activity-stamps.js';
import {indexOfGames,visibleGames} from './data.js';

const categories=['全部','继续','最近','常玩','同屏','休闲','运动','挑战','牌桌','联机'];
export function installGallery($){
 const style=document.createElement('style');style.textContent=css;document.head.append(style);
 document.body.insertAdjacentHTML('beforeend',html);
 for(const el of $('activityBook').querySelectorAll('[data-gb-icon]'))el.replaceWith(elIcon(el.dataset.gbIcon));
 $('panel').querySelector('.top').insertAdjacentHTML('afterend',
   `<button class="action" id="openGallery" aria-haspopup="dialog" aria-keyshortcuts="Shift+O">${icon('Gamepad2')}<span>课余活动</span><small>${activities.length} 项</small><kbd>Shift + O</kbd></button>`);
}
function elIcon(name){
 const holder=document.createElement('span');holder.innerHTML=icon(name);return holder.firstElementChild;
}
const direct={fairDesk:'fair',gaDesk:'gala',fcDesk:'football',inkDesk:'ink',nkStudio:'nook',ctDesk:'cats',dbDesk:'dispatch',birdDesk:'shuttle',booksDesk:'ascent',postDesk:'mailRide',fishClub:'angling',lanternDoor:'lantern',kitchenDoor:'canteenRush',puttDoor:'putting',watchDoor:'nightwatch',kiteSession:'kite',lawnHub:'disc',rangeSession:'site:range',photoChallenge:'photoQuiz'};
function observeRecent($,p){
 // Record when an activity actually opens, including a walk-up interaction,
 // not when the player searches, previews or clicks a blocked action.
 function recent(id){
   if(!validActivity(id)||p.recentGames.at(-1)===id)return;
   p.recentGames=p.recentGames.filter(v=>v!==id).slice(-7);
   p.recentGames.push(id);
 }
 const monitor=new MutationObserver(events=>{
   const changed=new Set(events.map(e=>e.target));
   // A shortcut can open a setup dialog and start the round in one task.
   // In that case .open is already false by the time WebKit delivers both
   // mutations. Record the transition from an absent open attribute too.
   const opened=new Set(events.filter(e=>e.attributeName==='open'&&e.oldValue===null).map(e=>e.target));
   for(const node of changed){
     if(!node.open&&!opened.has(node))continue;
     const {id,dataset}=node;
     if(id==='dormTable'){
       if(dataset.kind==='mahjong')recent('tableTile');
       if(dataset.kind==='landlord')recent('tablePoker');
     }else if(id==='party'){
       const choice=node.querySelector('[data-mode][aria-pressed="true"]');
       if(choice)recent('party:'+choice.dataset.mode);
     }else if(id==='duelSession'){
       if(dataset.view==='trial')recent('trial');
       else if(dataset.view==='setup')recent('party:duel');
     }else recent(direct[id]);
   }
 });
 for(const id of [...Object.keys(direct),'dormTable','party','duelSession']){
   const node=$(id);if(!node)continue;
   const extra=id==='dormTable'?['data-kind']:id==='party'||id==='duelSession'?['data-view']:[];
   monitor.observe(node,{attributes:true,attributeOldValue:true,attributeFilter:['open',...extra]});
 }
}
export function gallery({$,state,pocket,save,paused,blocked,resetInput,notify,together,meet}){
 const dialog=$('activityBook'),query=$('gbQuery'),list=$('gbList'),panel=$('gbFocus'),tabs=$('gbTabs'),p=state.handset;
 let tab='全部',selected='',from='',entries=[],shown=[],count=0;
 const cards=new Map();
 const searchMeet=()=>/四项|运动会|同屏联赛|积分赛/.test(query.value.replace(/\s/g,''));
 const current=()=>shown.find(item=>item.id===selected);
 const selectedButton=()=>list.querySelector('button[aria-pressed=true]');

 function focus(target){
   if(!target)return;
   target.focus({preventScroll:true});target.scrollIntoView({block:'nearest',inline:'nearest'});
 }
 function read(){
   const marks=stamps(state);count=stampStats(marks).collected;
   entries=indexOfGames(state,activities,marks,recordBook(state));
   $('gbAlbum').innerHTML=icon('Trophy')+'<span>集章册</span> '+count+' / '+marks.length;
 }
 function controls(){
   tabs.replaceChildren();
   for(const label of categories){
     const available=visibleGames(entries,label,'').length;
     if((label==='继续'||label==='最近')&&!available)continue;
     const b=document.createElement('button');
     b.dataset.filter=label;b.textContent=label;
     if(label==='继续')b.textContent+=' '+available;
     b.setAttribute('aria-pressed',String(label===tab));tabs.appendChild(b);
   }
 }
 function shared(e){
   return !!e?.local&&(tab==='同屏'||/同屏|共用键盘/.test(query.value)||query.value.includes(e.local.name));
 }
 function detail(){
   const e=current();
   if(!e&&searchMeet()){
     panel.innerHTML='<div class="gbQuiet">'+icon('Trophy')+'<b>同屏四项赛</b><p>两人共用一台设备，比三人足球、羽毛球、半场篮球和异能对决。四项打平，羽球决胜。</p><button id="gbTournament">打开赛程</button></div>';
     return;
   }
   if(!e){
     panel.innerHTML=`<div class="gbQuiet">${icon(tab==='常玩'?'Star':'Search')}<b>${tab==='常玩'&&!query.value?'还没有常玩的活动':'没有匹配的活动'}</b><p>${tab==='常玩'&&!query.value?'选中一项活动，点星号收藏。':'试试别的关键词，或查看全部活动。'}</p><button id="gbReset">查看全部</button></div>`;
     return;
   }
   const m=e.mark;
   const pair=shared(e);
   const note=pair?pairNote(state,e.id):e.continue||e.played||'还没有个人纪录';
   const action=pair?e.local.name:['photoQuiz','ascent','fair'].includes(e.id)&&e.continue&&tab!=='继续'?'选择玩法':e.continue?'继续'+(e.id==='photoQuiz'?'定向':e.id==='dispatch'?'值班':e.id==='ascent'?'攀登':e.id==='putting'?'巡游':e.id==='trial'?'试炼':'牌局'):e.id==='site:range'?'查看地点':'打开活动';
   const intro=pair?e.local.keys:e.room&&tab==='联机'?'在局域网好友房按 '+e.room+'。当前画册打开单人玩法。':e.intro;
   const tier=m.tier,rank=['未点亮','铜印','银印','金印'][tier];
   panel.innerHTML=`<div class="gbShot"><img alt=""><span>${icon('MonitorPlay')} 实机画面</span></div>
    <div class="gbInfo"><span class="gbType">${pair?'本机双人 · 共用键盘':esc(e.format)}</span>
    <div class="gbName"><h3>${esc(e.name)}</h3><button id="gbStar" aria-pressed="${e.liked}" aria-label="${e.liked?'取消收藏':'收藏'}${esc(e.name)}" title="${e.liked?'从常玩移除':'加入常玩'}">${icon('Star')}</button></div>
    <p id="gbIntro">${esc(intro)}</p>
    <div class="gbRecord">${icon(e.continue?'ArrowRight':'Clock3')}<span>${esc(note)}</span></div>
    ${pair?'<div class="gbTogether">无需开房 · 成绩单独记录</div>':`<div class="gbGoal" data-tier="${tier}">
      <div>${icon('Trophy')}<b>${esc(m.title)}</b><em>${rank}</em><span>${esc(m.score)}${tier===3?'':' / '+esc(m.goals[tier])}</span></div>
      <div class="gbSteps">${[0,1,2].map(i=>'<i class="'+(i<tier?'gbOn':'')+'"></i>').join('')}</div>
    </div>`}
    <button id="gbLaunch">${action} ${icon('ArrowRight')}</button></div>`;
   panel.querySelector('.gbShot img').src=covers[e.key];
 }
 function pick(id,push=false){
   if(!shown.some(x=>x.id===id))return;
   selected=id;
   for(const el of list.querySelectorAll('[data-game]')){
     const on=el.dataset.game===id;el.tabIndex=on?0:-1;el.setAttribute('aria-pressed',String(on));
   }
   detail();if(push)focus(selectedButton());
 }
 function render(hold=false){
   const top=hold?list.scrollTop:0;
   shown=visibleGames(entries,tab,query.value);
   if(!hold||!current())selected=shown[0]?.id||'';
   // Reuse the thumbnails across keystrokes. The offline data URLs can
   // exceed 60 KB per card, so never concatenate them into HTML.
   const nodes=shown.map((row,i)=>{
     const on=row.id===selected;
     let card=cards.get(row.id);
     if(!card){
       card=document.createElement('button');card.dataset.game=row.id;card.setAttribute('aria-label',row.name);
       card.innerHTML=`<span class="gbImage"><img alt="" decoding="async">
         <em>继续</em>${row.room?'<i title="也可在局域网好友房游玩">'+icon('UsersRound')+'</i>':''}
         <strong>${icon('Star')}</strong></span>
         <span class="gbLabel">${esc(row.name)}</span>`;
       const thumbnail=card.querySelector('img');
       thumbnail.loading=i<8?'eager':'lazy';thumbnail.src=covers[row.key];
       cards.set(row.id,card);
     }
     card.setAttribute('aria-pressed',String(on));card.tabIndex=on?0:-1;
     card.querySelector('em').hidden=!row.continue;
     if(row.room)card.querySelector('i').hidden=!!row.continue;
     card.querySelector('strong').hidden=!row.liked;
     return card;
   });
   list.replaceChildren(...nodes);
   $('gbBody').classList.toggle('gbEmpty',!shown.length);
   const card=state.fieldDay?.card;
   $('gbNextMeet').textContent=card?(card.scores.length===4?'四项赛 · 加赛':'四项赛 '+card.scores.length+'/4'):'同屏四项赛';
   $('gbRandom').disabled=shown.length<2;
   $('gbCount').textContent=!shown.length&&searchMeet()?'本机双人　·　四项赛':tab+'　·　'+shown.length+' 项'+(tab==='联机'?'　好友房里可以邀请同学':'');
   list.scrollTop=top;detail();
 }
 function filter(next){
   tab=next;selected='';query.value='';controls();render();
   const filter=tabs.querySelector('[aria-pressed=true]');focus(filter);
 }
 function open(back=''){
   if(dialog.open)return;
   if(blocked()){notify('请先结束当前活动');return}
   if($('panel').open){back='pause';$('panel').close()}
   if(paused())return;
   resetInput();from=back;tab='全部';query.value='';
   read();controls();render();dialog.showModal();tabs.scrollLeft=0;list.scrollTop=0;
   selectedButton()?.focus({preventScroll:true});
 }
 function close(back=false){
   if(!dialog.open)return;
   dialog.close();resetInput();
   if(back&&from==='pause'){$('pause').click();$('openGallery').focus({preventScroll:true})}
   else if(back&&from==='phone')pocket.open('leisure:all');
   from='';
 }
 function launch(){
   const e=current();if(!e){if(searchMeet())$('gbMeet').click();return}
   const local=shared(e);
   close();
   if(local)together[e.id]();
   else if(e.id==='fair'&&e.continue&&tab==='继续'){
     pocket.startActivity(e.id);
     const desk=$('fairDesk');
     if(!desk?.open)return;
     if(state.fair?.held)desk.querySelector('[data-f="resume"]')?.click();
     else if(state.fair?.cup){
       desk.querySelector('[data-f="mode"][data-i="1"]')?.click();
       desk.querySelector('[data-f="begin"]')?.click();
     }
   }else if(e.id==='ascent'&&e.continue&&tab==='继续'){
     pocket.startActivity(e.id);$('baClassic')?.click();
   }else if(e.id==='photoQuiz'&&e.continue&&tab==='继续'){
     pocket.startActivity(e.id);$('photoOrient').click();$('rqKeep')?.click();
   }else pocket.startActivity(e.id);
 }
 function star(){
   const e=current();if(!e)return;
   if(e.liked)p.starredGames.splice(p.starredGames.indexOf(e.id),1);
   else p.starredGames.push(e.id);
   save();read();render(true);
   if(tab==='常玩')focus(selectedButton()||$('gbReset'));
   else $('gbStar').focus({preventScroll:true});
 }
 function random(){
   if(shown.length<2)return;
   const index=shown.indexOf(current());
   pick(shown[(index+1+Math.floor(Math.random()*(shown.length-1)))%shown.length].id,true);
 }
 query.oninput=()=>render();
 list.onclick=e=>{
   const el=e.target.closest('[data-game]');if(!el)return;
   pick(el.dataset.game);
 };
 list.ondblclick=e=>{if(e.target.closest('[data-game]')===selectedButton())launch()};
 panel.onclick=e=>{
   const id=e.target.closest('button')?.id;
   if(id==='gbTournament')$('gbMeet').click();
   if(id==='gbLaunch')launch();if(id==='gbStar')star();if(id==='gbReset')filter('全部');
 };
 $('gbMeet').onclick=()=>{const origin=from;close();meet.open(()=>open(origin))};
 $('gbRandom').onclick=random;
 $('gbAlbum').onclick=()=>{close();pocket.open('leisure:album')};
 $('gbClose').onclick=()=>close(true);
 $('openGallery').onclick=()=>open();
 tabs.onclick=e=>{const b=e.target.closest('button');if(b)filter(b.dataset.filter)};
 dialog.oncancel=e=>{e.preventDefault();close(true)};
 dialog.onkeydown=e=>{
   e.stopPropagation();
   if(e.isComposing||e.keyCode===229||e.metaKey||e.ctrlKey||e.altKey)return;
   if(e.key==='Escape'||e.shiftKey&&e.code==='KeyO'&&e.target!==query){
     e.preventDefault();
     if(e.target===query&&query.value){query.value='';render()}
     else close(true);
     return;
   }
   if(e.target===query){
     if(e.key==='Enter'){e.preventDefault();launch()}
     if(e.key==='ArrowDown'){e.preventDefault();focus(selectedButton())}
     return;
   }
   if(e.code==='Slash'){e.preventDefault();query.focus();return}
   if(!e.shiftKey&&e.key.length===1&&e.key!==' ')e.preventDefault();
   if((e.key==='Enter'||e.key===' ')&&(list.contains(e.target)||e.target===dialog)){
     e.preventDefault();launch();return;
   }
   if(!e.key.startsWith('Arrow'))return;
   e.preventDefault();
   if(tabs.contains(e.target)&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){
     const other=e.key==='ArrowLeft'?e.target.previousElementSibling:e.target.nextElementSibling;
     if(other)filter(other.dataset.filter);return;
   }
   if(!shown.length)return;
   const n=shown.indexOf(current()),columns=getComputedStyle(list).gridTemplateColumns.split(' ').length;
   const delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:-columns,ArrowDown:columns}[e.key];
   pick(shown[Math.max(0,Math.min(shown.length-1,n+delta))].id,true);
 };
 observeRecent($,p);
 return {open,close,dialog};
}
