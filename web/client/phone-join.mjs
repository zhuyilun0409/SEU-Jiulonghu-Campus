import {openCampus} from './start.mjs';
import {normalizeCode,validCode,validPassword,nickname,pretty} from '../../src/online/protocol.js';
import {connectRoom} from '../../src/online/connection.js';
import {seal} from './room-proof.mjs';
import css from './phone-join.css';

// An invitation contains only a route on this Mac and a room code.
// The hash never selects a different server, port or protocol.
const api=globalThis.__lettersPage,$=id=>document.getElementById(id);
const code=normalizeCode(location.hash.slice(1));
const valid=validCode(code),base=new URL('./',location.href);
const host=new URL('room',base);host.protocol=base.protocol==='https:'?'wss:':'ws:';
let loading=false,controller;
const style=document.createElement('style');style.textContent=css;document.head.append(style);
document.body.insertAdjacentHTML('beforeend',`
<dialog id="phoneJoin" aria-labelledby="arriveHeading">
 <form id="guestCheck" novalidate autocomplete="off">
  <div class="guestTitle">
   <div><small>九龙湖来信　/　局域网</small>
    <h2 id="arriveHeading">加入好友房</h2>
   </div>
   <button id="guestLeave" type="button" aria-label="返回封面" autofocus>×</button>
  </div>
  <div class="guestHome">
   <div><i></i>本次邀请 <strong id="guestRoom"></strong></div>
   <p>请和房主连同一个可信 Wi-Fi。离开后不保留本局进度。</p>
  </div>
  <div class="guestRows">
    <label>昵称<input id="guestName" placeholder="输入 1 至 12 个字" maxlength="24" autocomplete="off" spellcheck="false" enterkeyhint="next"></label>
    <label>房间密码<input id="guestPass" type="password" maxlength="4" placeholder="免密码请留空" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" pattern="[a-zA-Z0-9]{4}" enterkeyhint="go"></label>
    <label>人物<select id="guestLook"><option value="male">男生</option><option value="female">女生</option></select></label>
    <label>服装<select id="guestKit">
      <option value="campus">卫衣</option><option value="club">社团</option><option value="team">运动</option>
      <option value="formal">正装</option><option value="grad">毕业</option>
    </select></label>
  </div>
  <div id="guestProblem" role="alert" hidden></div>
  <div class="guestFoot">
    <span>有密码时，输入 4 位数字或字母，区分大小写。</span>
    <button id="guestSubmit" type="submit">加入房间　→</button>
  </div>
 </form>
</dialog>`);
const sheet=$('phoneJoin'),form=$('guestCheck'),pass=$('guestPass'),problem=$('guestProblem');
const nick=$('guestName'),join=$('guestSubmit');
function warn(text='',field=null){
  problem.textContent=text;problem.hidden=!text;
  if(field){field.focus();field.select()}
}
function wait(value){
  loading=value;
  for(const el of form.elements)if(el.id!=='guestLeave')el.disabled=value;
  join.disabled=value||!valid;
  join.textContent=value?'正在连接…':'加入房间　→';
}
$('guestRoom').textContent=valid?pretty(code):'缺少房间码';
$('label').textContent='加入好友房';
$('guestLeave').onclick=()=>sheet.close();
sheet.addEventListener('close',()=>{
  controller?.abort();controller=null;pass.value='';
  if(!api.guest)wait(false);
});
if(!valid){join.disabled=true;warn('链接不完整，请重新扫描房主显示的二维码。')}
pass.addEventListener('paste',e=>{
  const s=e.clipboardData?.getData('text');
  if(s&&s.length+pass.value.length-(pass.selectionEnd-pass.selectionStart)>4){
    e.preventDefault();pass.value='';warn('密码应为 4 位数字或英文字母。',pass);
  }
});
form.addEventListener('input',()=>{if(valid)warn()});
form.onsubmit=async e=>{
  e.preventDefault();
  if(loading||!valid||api.guest)return;
  const name=nickname(nick.value),outfit=$('guestKit').value,gender=$('guestLook').value;
  if(!name)return warn('昵称最多 12 个字，用汉字、字母或数字开头。',nick);
  if(pass.value&&!validPassword(pass.value))return warn('密码应为 4 位数字或英文字母，区分大小写。',pass);
  wait(true);warn();
  const request=controller=new AbortController();
  try{
    const task=connectRoom({url:host.href,invite:base.href,name,outfit,code,password:pass.value,seal},request.signal);
    pass.value='';
    const room=await task;
    if(request.signal.aborted){room.close();return}
    controller=null;
    api.guest={room,gender,outfit};
    sheet.close();sheet.remove();
    await openCampus().catch(api.fail);
  }catch(error){
    if(request.signal.aborted)return;
    if(api.guest){api.fail(error);return}
    controller=null;wait(false);
    const ask=['locked','password','unlocked','format'].includes(error.reason);
    warn(error.message||'连接失败，请重新扫码。',ask?pass:null);
  }
};
$('startGame').onclick=()=>{if(!api.guest)sheet.showModal()};
addEventListener('pagehide',()=>{controller?.abort();api.guest?.room.close()});
addEventListener('pageshow',e=>{if(e.persisted&&api.guest)location.reload()});
sheet.showModal();
