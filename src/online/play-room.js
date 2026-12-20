import {pretty,message,capacity} from './protocol.js';
import {classmates} from './avatars.js';
import css from './room.css';
import {createElement,MessageCircle,Users,Copy,Hand,X,Send,LocateFixed,LockKeyhole} from 'lucide';
const $=id=>document.getElementById(id);
const icon=i=>createElement(i).outerHTML;
const add=(parent,tag,copy,cls)=>{
 const item=document.createElement(tag);
 if(cls)item.className=cls;
 if(copy)item.textContent=copy;
 parent.append(item);return item;
};

export function roomUI(){
 document.body.classList.add('withRoom');
 add(document.head,'style',css);
 $('hud').insertAdjacentHTML('beforeend',`
  <div id="roomCorner">
    <button id="roomButton" aria-haspopup="dialog" aria-label="打开房间聊天" aria-keyshortcuts="Enter">
      ${icon(MessageCircle)}<span id="roomCount"></span><kbd>Enter</kbd><i hidden></i>
    </button>
    <div id="roomPeek" hidden></div>
  </div>`);
 $('pause').closest('header').querySelector('#place span').textContent='东南大学 · 联机漫游';
 $('mapOpen').insertAdjacentHTML('beforebegin','<button class="action" id="roomMenu">'+icon(Users)+'好友与聊天</button>');
 document.body.insertAdjacentHTML('beforeend',`
 <dialog id="roomChat" aria-label="好友与聊天">
   <header><div><small id="roomNumber"></small><h2>校园漫游<span id="roomLock" hidden>${icon(LockKeyhole)}需密码</span></h2></div>
    <button id="copyRoom">${icon(Copy)}复制邀请</button>
    <button class="close" aria-label="收起聊天">${icon(X)}</button></header>
   <input id="inviteText" aria-label="房间邀请" readonly hidden>
   <div id="roomRoster" aria-label="在线成员"></div>
   <div id="roomHistory" role="log" aria-label="房间消息" aria-live="polite"></div>
   <div id="roomTip" role="status"></div>
   <form id="roomSend" autocomplete="off">
     <button type="button" id="wave" title="挥手" aria-label="挥手">${icon(Hand)}</button>
     <input type="text" aria-label="输入消息" id="roomInput" placeholder="和大家说点什么…" maxlength="200">
     <button aria-label="发送" type="submit">${icon(Send)}</button>
   </form>
   <button id="roomBack" hidden>返回标题</button>
 </dialog>`);
}

export function roomPlayers(ctx){
 const {room,foot,resetInput,notify,go}=ctx;
 const people=classmates(ctx),muted=new Set();
 const dialog=$('roomChat'),input=$('roomInput'),log=$('roomHistory'),badge=$('roomButton');
 let pending=false,timeout,time=0;
 const tip=text=>{$('roomTip').textContent=text};
 function line(name,text,mine=false){
   const row=add(log,'div','',!name?'roomSystem':mine?'roomMine':'');
   if(name)add(row,'strong',name);
   add(row,'span',text);
   while(log.childElementCount>60)log.firstElementChild.remove();
   log.scrollTop=log.scrollHeight;
   if(dialog.open||mine)return;
   const preview=$('roomPeek');
   preview.textContent=(name?name+'　':'')+text;preview.hidden=false;
   clearTimeout(timeout);timeout=setTimeout(()=>preview.hidden=true,4300);
   if(name)badge.querySelector('i').hidden=false;
 }
 function roster(){
   const count=room.players.size+1;
   $('roomCount').textContent=room.connected?'好友房 · '+count+'/'+capacity:'连接中断';
   const list=$('roomRoster');list.replaceChildren();
   if(!room.connected)return;
   const self=add(list,'div','','roomSelf');add(self,'b',room.name);add(self,'small','我');
   for(const p of room.players.values()){
     const row=add(list,'div');
     add(row,'b',p.name);add(row,'small','准备中').dataset.range=p.id;
     const warp=add(row,'button');warp.innerHTML=icon(LocateFixed)+'会合';
     warp.setAttribute('aria-label','去'+p.name+'身边');
     warp.onclick=()=>{
       if(!p.p){tip('对方正在进入校园');return}
       if(go(p.p)){dialog.close();notify('已到达 '+p.name+' 附近')}
       else tip('附近没有适合的落脚点，换个位置再试试。');
     };
     const mute=add(row,'button',muted.has(p.id)?'取消静音':'静音');
     mute.onclick=()=>{
       if(muted.has(p.id))muted.delete(p.id);else muted.add(p.id);
       mute.textContent=muted.has(p.id)?'取消静音':'静音';
     };
   }
   distances();
 }
 function distances(){
   for(const el of $('roomRoster').querySelectorAll('[data-range]')){
     const p=room.players.get(el.dataset.range)?.p;
     if(p)el.textContent=Math.round(Math.hypot(p[0]-foot.x,p[2]-foot.z))+' m';
   }
 }
 function open(){
   if(dialog.open)return;
   resetInput();pending=false;
   if($('panel').open)$('panel').close();
   $('roomPeek').hidden=badge.querySelector('i').hidden=true;
   roster();dialog.showModal();log.scrollTop=log.scrollHeight;
   if(room.connected)input.focus({preventScroll:true});
 }
 function disconnected(){
   people.clear();roster();
   $('roomSend').hidden=$('copyRoom').hidden=$('inviteText').hidden=true;
   $('roomBack').hidden=false;
   tip('房间已断开。你可以继续在本地漫游，也可以返回标题重新加入。');
   line('','连接已中断');
   if(!dialog.open)notify('房间已断开 · 按 Enter 查看');
 }
 $('roomNumber').textContent='房间 '+pretty(room.code);
 $('roomLock').hidden=!room.locked;
 if(room.locked)badge.querySelector('svg').replaceWith(createElement(LockKeyhole));
 const inviteTip=room.locked?'邀请不含密码，请单独发给好友。':'只将邀请发给认识的朋友。';
 $('inviteText').value=room.invite;
 $('copyRoom').onclick=async()=>{
   const field=$('inviteText');
   try{await navigator.clipboard.writeText(room.invite);tip('已复制邀请。'+inviteTip)}
   catch{field.hidden=false;field.focus();field.select();tip('邀请已选中。'+inviteTip)}
 };
 badge.onclick=$('roomMenu').onclick=open;
 $('wave').onclick=()=>{room.send({t:'wave'});input.focus()};
 $('roomBack').onclick=()=>location.reload();
 $('roomSend').onsubmit=e=>{
   e.preventDefault();
   if(pending||!room.connected)return;
   const text=message(input.value);
   if(!text){tip('每条消息可以写 1 至 100 个字。');return}
   if(room.send({t:'say',text})){input.value='';tip('按 Esc 收起聊天。')}
   else tip('暂时无法发送，稍后再试。');
   input.focus();
 };
 input.oncompositionstart=()=>pending=true;input.oncompositionend=()=>pending=false;
 dialog.addEventListener('keydown',e=>{
   // Keep typed shortcuts, numeric travel and keyup-to-fire inside this dialog.
   e.stopPropagation();
   if(e.code==='Escape'&&!e.isComposing){e.preventDefault();dialog.close()}
 });
 dialog.addEventListener('keyup',e=>e.stopPropagation());
 dialog.addEventListener('close',()=>{$('inviteText').hidden=true;resetInput()});
 roster();
 line('',room.embedded?'本机房间 · 离开后房间将关闭。':'欢迎来到九龙湖。聊天记录仅保留在本次漫游中。',true);
 tip(room.invite.startsWith('ws://127.')?'当前邀请仅限本机使用。'+(room.locked?'邀请不含密码。':''):inviteTip);
 room.listen(m=>{
   if(m.t==='pose'){people.pose(m.id,m.p);return}
   if(m.t==='disconnect'){disconnected();return}
   if(m.t==='hint'){tip(m.text);return}
   if(m.t==='enter'||m.t==='leave'){
     if(m.t==='enter')people.enter(m);
     else{people.leave(m.id);muted.delete(m.id)}
     roster();line('',m.name+(m.t==='enter'?' 加入房间':' 离开房间'));return;
   }
   if(muted.has(m.id))return;
   line(m.name,m.text,m.id===room.self);
   people.say(m.id,m.text,m.t==='wave');
 });
 if(!room.connected)disconnected();
 addEventListener('pagehide',()=>room.close(),{once:true});
 return {dialog,open,room,tracks:people.tracks,
   frame(now,dt,camera,night,status){
     people.frame(now,dt,camera,night,status);
     if(dialog.open&&now-time>400){time=now;distances()}
   }};
}
