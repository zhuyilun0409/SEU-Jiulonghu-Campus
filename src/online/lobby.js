import {nickname} from './protocol.js';
import {roomPassword} from './password.js';
import {targetFor} from './targets.js';
import {connectRoom} from './connection.js';
import {outfits,roomOutfit} from './outfits.js';
import {arriving} from '../north-arrival.js';
import {makeProfile} from '../identity.js';
import {roomUI,roomPlayers} from './play-room.js';

export function roomLobby({$,root,portraits,launch,hosted=false}){
 const bridge=window.webkit?.messageHandlers?.roomHost;
 const looks=[...root.querySelectorAll('[data-look]')],form=$('lobby');
 let gender='male',outfit='campus',join=false,request=null;
 const styles=Object.entries(outfits).map(([id,[label,color]])=>{
   const btn=document.createElement('button');
   btn.type='button';btn.textContent=label;btn.dataset.outfit=id;
   btn.style.setProperty('--swatch',color);btn.onclick=()=>{outfit=id;display()};
   $('roomStyle').append(btn);return btn;
 });
 const password=$('roomPassword');
 let route='officialRelay',locked=false;
 const native=()=>!!bridge&&!join&&route==='localHost';
 const custom=()=>!hosted&&route==='customRelay';
 function mask(show=false){
   password.type=show?'text':'password';
   $('showPassword').setAttribute('aria-pressed',show);
   $('showPassword').setAttribute('aria-label',show?'隐藏密码':'显示密码');
 }
 function clearPassword(){
   mask();password.value='';password.removeAttribute('aria-invalid');
 }
 function passProblem(message){
   problem(message);password.setAttribute('aria-invalid','true');
   password.focus();password.select();
 }
 function problem(text=''){
   $('roomProblem').hidden=!text;$('roomProblem').textContent=text;
 }
 function display(){
   const full=join&&$('invitation').value.includes('#');
   $('hostRoom').setAttribute('aria-pressed',!join);
   $('joinRoom').setAttribute('aria-pressed',join);
   $('roomInvite').hidden=!join;
   $('roomNetwork').hidden=hosted;
   $('localHost').hidden=!bridge||join;
   $('customRelay').textContent=join?'局域网 / 自建':'自建服务';
   for(const id of ['officialRelay','localHost','customRelay'])$(id).setAttribute('aria-pressed',route===id);
   $('roomPath').hidden=!custom()||full;
   $('roomAccess').hidden=join;
   $('openRoom').setAttribute('aria-pressed',!locked);
   $('protectRoom').setAttribute('aria-pressed',locked);
   $('passwordBox').hidden=!join&&!locked;
   password.required=!join&&locked;
   password.placeholder=join?'免密房请留空':'设置 4 位密码';
   $('passwordNote').textContent='4 位数字或英文字母 · 区分大小写';
   $('roomGo').querySelector('span').textContent=request?'正在连接…':join?'加入房间':'创建房间';
   $('roomInfo').textContent=native()?'邀请同一局域网的朋友。房主退出时房间关闭。':
    custom()?(full?'请先确认这是好友的服务器。局域网房间请用一次性密码。':'仅连接你信任的服务。留空使用本机 127.0.0.1:8787。'):
    join?'粘贴好友的邀请链接，也可以输入 10 位房间码。':
    locked?'邀请链接不含密码。请使用独立的房间密码。':'凭邀请链接或房间码加入。最后一人离开时房间关闭。';
   for(const b of form.elements)b.disabled=!!request;
   for(const b of styles)b.setAttribute('aria-pressed',b.dataset.outfit===outfit);
   for(const b of looks)b.setAttribute('aria-pressed',b.dataset.look===gender);
 }
 for(const btn of looks){
   btn.querySelector('img').src=portraits[btn.dataset.look];
   btn.onclick=()=>{gender=btn.dataset.look;display()};
 }
 function tab(next){
   if(join!==next){join=next;clearPassword();locked=false}
   if(join&&route==='localHost')route='customRelay';
   problem();display();
 }
 $('hostRoom').onclick=()=>tab(false);
 $('joinRoom').onclick=()=>tab(true);
 for(const id of ['officialRelay','localHost','customRelay']){
   $(id).onclick=()=>{
     if(route!==id){route=id;clearPassword()}
     problem();display();
   };
 }
 $('openRoom').onclick=()=>{locked=false;clearPassword();problem();display()};
 $('protectRoom').onclick=()=>{locked=true;problem();display();password.focus()};
 $('showPassword').onclick=()=>{mask(password.type==='password');password.focus()};
 password.oninput=()=>{problem();password.removeAttribute('aria-invalid')};
 password.onpaste=e=>{
   const text=e.clipboardData?.getData('text');
   if(text&&password.value.length+text.length-(password.selectionEnd-password.selectionStart)>4){
     e.preventDefault();clearPassword();passProblem('密码只能粘贴 4 位数字或英文字母。');
   }
 };
 $('invitation').oninput=()=>{
   const text=$('invitation').value.trim();
   if(!hosted&&text.includes('#')){
     const next=/^https:\/\//i.test(text)?'officialRelay':'customRelay';
     if(route!==next){route=next;clearPassword()}
   }
   problem();display();
 };
 form.onsubmit=async e=>{
   e.preventDefault();if(request)return;
   const name=nickname($('nickname').value);
   if(!name){problem('请用 1 至 12 个字填写昵称，以汉字、字母或数字开头。');$('nickname').focus();return}
   let pass='';
   try{if(join?password.value:locked)pass=roomPassword(password.value)}
   catch(e){passProblem(e.message);return}
   const controller=request=new AbortController();
   mask();problem();display();
   try{
     let target;
     if(native()){
       const ready=await bridge.postMessage('start');
       if(controller.signal.aborted){await bridge.postMessage('stop');return}
       target={...ready,code:'',embedded:true};
     }else target=targetFor({hosted,origin:location.origin,custom:custom(),join,
       text:$('invitation').value,address:$('roomAddress').value});
     const connection=connectRoom({...target,name,outfit,password:pass},controller.signal);
     pass='';
     const room=await connection;
     clearPassword();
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
     if(['locked','password','format','unlocked','cooldown'].includes(e?.reason)){
       clearPassword();
       request=null;display();passProblem(e.message);
     }else problem(e?.message||'无法打开房间，请检查网络或更换服务器。');
   }finally{
     if(request===controller){request=null;display()}
   }
 };
 return {
   focus(){problem();display();$('nickname').focus({preventScroll:true})},
   cancel(){request?.abort();request=null;clearPassword();locked=false;display()}
 };
}
