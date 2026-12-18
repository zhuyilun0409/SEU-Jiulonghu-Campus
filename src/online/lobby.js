import {nickname,endpoint,invitation} from './protocol.js';
import {connectRoom} from './connection.js';
import {outfits,roomOutfit} from './outfits.js';
import {arriving} from '../north-arrival.js';
import {makeProfile} from '../identity.js';
import {roomUI,roomPlayers} from './play-room.js';

export function roomLobby({$,root,portraits,launch}){
 const bridge=window.webkit?.messageHandlers?.roomHost;
 const looks=[...root.querySelectorAll('[data-look]')],form=$('lobby');
 let gender='male',outfit='campus',join=false,request=null;
 const styles=Object.entries(outfits).map(([id,[label,color]])=>{
   const btn=document.createElement('button');
   btn.type='button';btn.textContent=label;btn.dataset.outfit=id;
   btn.style.setProperty('--swatch',color);btn.onclick=()=>{outfit=id;display()};
   $('roomStyle').append(btn);return btn;
 });
 const native=()=>!!bridge&&!join&&$('localHost').checked;
 function problem(text=''){
   $('roomProblem').hidden=!text;$('roomProblem').textContent=text;
 }
 function display(){
   const full=join&&$('invitation').value.includes('#');
   $('hostRoom').setAttribute('aria-pressed',!join);
   $('joinRoom').setAttribute('aria-pressed',join);
   $('roomInvite').hidden=!join;$('onMac').hidden=!bridge||join;
   $('roomPath').hidden=native()||full;
   $('roomGo').querySelector('span').textContent=request?'正在连接…':join?'加入房间':'创建房间';
   $('roomInfo').textContent=native()?'离开后房间关闭。异地联机请取消勾选，填写可用的 WSS 服务器地址。':
    join?(full?'确认邀请来自认识的朋友后再加入。':'完整邀请自带地址。若只有房间码，请填写与房主相同的服务器。'):
    '跨网联机请填写自建 WSS 服务地址。电脑上启动了附带的房间服务也可以填 127.0.0.1:8787。';
   for(const b of form.elements)b.disabled=!!request;
   for(const b of styles)b.setAttribute('aria-pressed',b.dataset.outfit===outfit);
   for(const b of looks)b.setAttribute('aria-pressed',b.dataset.look===gender);
 }
 for(const btn of looks){
   btn.querySelector('img').src=portraits[btn.dataset.look];
   btn.onclick=()=>{gender=btn.dataset.look;display()};
 }
 $('hostRoom').onclick=()=>{join=false;problem();display()};
 $('joinRoom').onclick=()=>{join=true;problem();display()};
 $('localHost').onchange=()=>{problem();display()};
 $('invitation').oninput=()=>{problem();display()};
 form.onsubmit=async e=>{
   e.preventDefault();if(request)return;
   const name=nickname($('nickname').value);
   if(!name){problem('请用 1 至 12 个字填写昵称，以汉字、字母或数字开头。');$('nickname').focus();return}
   const controller=request=new AbortController();
   problem();display();
   try{
     const address=$('roomAddress').value.trim()||'127.0.0.1:8787';
     let target;
     if(native()){
       const ready=await bridge.postMessage('start');
       if(controller.signal.aborted){await bridge.postMessage('stop');return}
       target={...ready,code:'',embedded:true};
     }else target=join?invitation($('invitation').value,address):{code:'',url:endpoint(address)};
     const room=await connectRoom({...target,name,outfit},controller.signal);
     if(controller.signal.aborted){room.close();return}
     const profile=makeProfile({name,gender,schoolId:'wjx'});
     const saved={...arriving(),profile,gender,wardrobe:roomOutfit(outfit),awakened:true,cycle:false};
     // Stagger the arrival points across the gate so friends see one another.
     const side=[0,1.1,-1.1,2.45,-2.55,-4.15][room.slot],front=[0,1.85,2.35,3.15,3.4,3.9][room.slot];
     const c=Math.cos(saved.yaw),s=Math.sin(saved.yaw);
     saved.pos[0]+=side*c-front*s;saved.pos[1]-=side*s+front*c;
     launch({key:'room-'+room.self,room,saved,roomUI,roomPlayers});
   }catch(e){
     if(controller.signal.aborted)return;
     problem(e?.message||'无法打开房间，请检查网络或更换服务器。');
   }finally{
     if(request===controller){request=null;display()}
   }
 };
 return {
   focus(){problem();display();$('nickname').focus({preventScroll:true})},
   cancel(){request?.abort();request=null;display()}
 };
}
