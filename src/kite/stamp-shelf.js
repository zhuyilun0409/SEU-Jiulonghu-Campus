import {stamps,stampFor} from '../activity-stamps.js';
import {sealSVG,sealColor} from '../stamp-art.js';

export function kiteStamps({state,$,network,wear}){
  const button=$('kiteMark'),shelf=$('kiteShelf');
  if(network)return {open:()=>{},close:()=>false,show:()=>{}};
  let items=[],chosen='';
  function close(){
    const active=!shelf.hidden;
    shelf.hidden=true;button.setAttribute('aria-expanded','false');
    if(active)button.focus({preventScroll:true});
    return active;
  }
  function show(design){
    const id=design.stamp?.id||'';
    if(chosen===id)return;
    chosen=id;
    const current=items.find(e=>e.id===id);
    button.textContent=current?'印章 · '+current.title:'加印章';
  }
  button.onclick=()=>{
    const unlocked=items.filter(e=>e.tier);
    const row=e=>`<button type="button" class="ks-entry" data-seal="${e.id}"
      style="--ks-color:${sealColor(e.tier)}" aria-pressed="${e.id===chosen}">
      ${sealSVG(e.id)}<span>${e.title}</span></button>`;
    shelf.innerHTML=`<div class="ks-top"><b>我的印章　${unlocked.length}/${items.length}</b>
      ${chosen?'<button class="ks-remove" type="button" data-seal="">取下印章</button>':''}
      <button data-done type="button" aria-label="关闭印章">×</button></div>
      <div class="ks-list">${unlocked.map(row).join('')}</div>
      <p>${unlocked.length?'点选试印，保存或放飞时保留。替换和取下都不影响手绘。':'在手机「课余活动」里集章，就能印在风筝上。'}</p>`;
    shelf.hidden=false;button.setAttribute('aria-expanded','true');
    shelf.scrollTop=0;shelf.querySelector('[data-done]').focus({preventScroll:true});
  };
  shelf.onclick=e=>{
    const b=e.target.closest('button');
    if(!b)return;
    const id=b.dataset.seal;
    if(id!==undefined&&chosen!==id){
      const entry=stampFor(state,id);
      if(!id||entry?.tier)wear(entry);
    }
    close();
  };
  function open(id){
    items=stamps(state);
    chosen=null;
    button.hidden=!items.some(e=>e.tier)&&!state.kiteDesign?.stamp;
    close();
    const item=items.find(e=>e.id===id);
    if(item?.tier)wear(item);
  }
  return {open,close,show};
}
