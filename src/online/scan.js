import {pretty} from './protocol.js';
const $=id=>document.getElementById(id);
export function scanInvite(room){
  const bridge=window.webkit?.messageHandlers?.roomHost;
  if(!room.embedded||!bridge||!room.phones?.length)return ()=>{};
  $('copyRoom').textContent='电脑邀请';
  $('inviteText').insertAdjacentHTML('afterend',`
    <button id="phoneShare" aria-haspopup="dialog"><span>手机扫码加入</span><small>同一 Wi-Fi　→</small></button>
    <dialog id="phoneSheet" aria-labelledby="phoneHeading">
      <div class="scanTop"><div><small>九龙湖来信　·　好友房</small><h3 id="phoneHeading">手机扫码加入</h3></div>
      <button type="button" id="phoneHide" aria-label="收起二维码">×</button></div>
      <div class="scanCode"><img id="phoneImage" alt="好友房的临时二维码" hidden><span id="scanWait">正在准备邀请…</span></div>
      <b id="phoneCode"></b>
      <p id="phoneNote"></p>
      <label id="scanNet">网络地址<select id="phoneNetwork" aria-label="选择与手机同网的 Mac 地址"></select></label>
      <button id="copyPhone">复制手机邀请</button>
      <input type="text" id="phoneText" readonly hidden aria-label="手机邀请链接">
    </dialog>`);
  const dialog=$('phoneSheet'),image=$('phoneImage'),field=$('phoneText'),select=$('phoneNetwork'),wait=$('scanWait');
  $('phoneCode').textContent=pretty(room.code);
  $('phoneNote').textContent='连上房主的 Wi-Fi，用系统相机扫码。'+
    (room.locked?'请另行告知 4 位密码。':'请只邀请认识的人。')+'房主退出后链接失效。';
  for(const address of room.phones){
    const option=document.createElement('option');
    option.textContent=new URL(address).hostname;option.value=address;select.append(option);
  }
  $('scanNet').hidden=room.phones.length<2;
  const link=()=>select.value+'#'+pretty(room.code);
  let serial=0;
  async function refresh(){
    const id=++serial,url=link();
    field.hidden=true;field.value=url;image.hidden=true;image.removeAttribute('src');
    wait.textContent='正在准备邀请…';wait.hidden=false;
    $('copyPhone').textContent='复制手机邀请';
    try{
      const data=await bridge.postMessage({op:'qr',url});
      if(id!==serial||!dialog.open)return;
      if(!data?.startsWith('data:image/png;base64,'))throw Error('No QR image');
      image.src=data;await image.decode();
      if(id!==serial||!dialog.open)return;
      image.hidden=false;wait.hidden=true;
    }catch{
      if(id===serial&&dialog.open)wait.textContent='暂时没有二维码，可复制下方邀请';
    }
  }
  select.onchange=refresh;
  $('phoneShare').onclick=()=>{
    if(!room.connected)return;
    dialog.showModal();refresh();
  };
  $('copyPhone').onclick=async()=>{
    const copied=link();
    try{
      await navigator.clipboard.writeText(copied);
      if(copied===link())$('copyPhone').textContent='已复制 · 邀请不含密码';
    }catch{
      field.hidden=false;field.focus();field.select();
      $('copyPhone').textContent='已选中 · 按 ⌘ C 复制';
    }
  };
  $('phoneHide').onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>{
    serial++;image.removeAttribute('src');image.hidden=true;field.value='';field.hidden=true;
  });
  $('roomChat').addEventListener('close',()=>{if(dialog.open)dialog.close()});
  return ()=>{
    if(dialog.open)dialog.close();
    $('phoneShare').hidden=true;
  };
}
