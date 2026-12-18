import {normalizeName,validName} from '../identity.js';
import {accessories,roles,dyes,faceValues,facePresets,fabrics,outfits,looks,restoreLook,restoreWardrobe} from './catalog.js';
import {icon,options,categories,resetFields,number} from './options.js';
import {seal,landscape,breeze} from './art.js';
import {mirror} from './mirror.js';
import css from './studio.css';

const roleText={male:'男主',female:'女主'};
const plain=restoreLook();
const choose=items=>items[Math.floor(Math.random()*items.length)];
const equality=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const copy=v=>JSON.parse(JSON.stringify(v));
const button=(id,glyph,description)=>`<button class="symbol" id="${id}" aria-label="${description}" title="${description}">${icon(glyph)}</button>`;
function shell(){
  return `<dialog id="studio" aria-labelledby="studioTitle">
    <div class="stage" id="stage" data-focus="face">
      <div class="wash"></div>${landscape}${breeze}<div class="floor"></div>
      <canvas tabindex="0" id="model" aria-label="主角预览。拖动或用左右方向键旋转，滚轮或加减键缩放"></canvas>
      <div class="mark">${seal}<h1 id="studioTitle">造型室</h1></div>
      <button id="compare" class="glass" aria-pressed="false" title="按住查看修改前的造型">${icon('Eye')}<span>按住对比</span></button>
      ${button('left','ChevronLeft','向左转')+button('right','ChevronRight','向右转')}
      <div class="views">${button('front','RotateCcw','回到正面')}
        <div class="distance" role="group" aria-label="预览范围">
          <button data-frame="face">面部</button><button data-frame="half">半身</button><button data-frame="all">全身</button>
        </div>${button('run','Footprints','试跑')}</div>
      <div id="loading" role="status">准备试衣镜…</div>
    </div>
    <div class="desk" id="desk">
      <header>
        <div class="switch" role="group" aria-label="选择要编辑的主角">
          ${roles.map(r=>`<button data-role="${r}" aria-label="${roleText[r]}">${icon(r==='male'?'Mars':'Venus')}${roleText[r]}<b></b></button>`).join('')}
        </div>${button('dismiss','X','取消并关闭')}
      </header>
      <div class="identity">
        <label for="newName">姓名</label>
        <div class="field"><input id="newName" autocomplete="off" autocapitalize="off" spellcheck="false"
          placeholder="输入名字" aria-describedby="message"><small id="count"></small>
        <button id="rename" aria-label="编辑姓名" title="编辑姓名">${icon('Pencil')}</button></div>
      </div>
      <nav aria-label="造型分类">${categories.map(([id,name,glyph])=>`<button data-page="${id}">${icon(glyph)}${name}</button>`).join('')}</nav>
      <div id="options" tabindex="-1"></div>
      <footer>
        <div class="changes">${button('undo','Undo2','撤销')+button('redo','Redo2','重做')}</div>
        <button id="cancel">取消</button>
        <button id="apply">${icon('Check')}保存造型</button>
      </footer>
      <div id="message" role="status" aria-live="polite" hidden></div>
    </div>
  </dialog>`;
}

// A private draft for both roles, including the closet. No changes escape
// via the game's periodic save, C key or NPC AI before the user commits.
export function studio(state,makeActor,apply){
  const host=document.createElement('div');host.id='dressingRoom';document.body.append(host);
  const root=host.attachShadow({mode:'open'});
  const style=document.createElement('style');style.textContent=css;root.append(style);
  const body=document.createElement('div');body.innerHTML=shell();root.append(body.firstElementChild);
  const $=id=>root.getElementById(id),dialog=$('studio'),pane=$('options'),input=$('newName');
  const view=mirror(root,makeActor),undo=[],redo=[];
  let role,page='face',draft,recorded,saving=false,comparing=false,timer;
  const look=()=>draft.wardrobe[role];
  const pageView=()=>categories.find(([id])=>id===page)[3];
  const alert=text=>{
    clearTimeout(timer);$('message').hidden=false;$('message').textContent=text;
    timer=setTimeout(()=>$('message').hidden=true,2700);
  };
  const updateTools=()=>{
    $('undo').disabled=!undo.length;$('redo').disabled=!redo.length;
  };
  function record(){
    if(!draft||equality(draft,recorded))return;
    if(undo.length>=50)undo.shift();
    undo.push({data:recorded,role,page});
    recorded=copy(draft);redo.length=0;updateTools();
  }
  function changeHistory(from,to){
    record();if(!from.length)return;
    const item=from.pop();
    to.push({data:recorded,role:item.role,page:item.page});
    recorded=item.data;draft=copy(recorded);
    const moved=page!==item.page||role!==item.role;
    role=item.role;page=item.page;
    draw(moved);
  }
  function title(){
    for(const b of root.querySelectorAll('[data-role]')){
      const r=b.dataset.role;
      b.setAttribute('aria-pressed',String(r===role));
      b.querySelector('b').textContent=normalizeName(draft.names[r])||'未命名';
    }
    const name=normalizeName(input.value);
    $('count').textContent=[...name].length+' / 12';
    input.setAttribute('aria-invalid',String(!validName(name)));
  }
  function draw(reframe=false){
    const scroll=reframe?0:pane.scrollTop;
    const focused=root.activeElement,previous=pane.contains(focused)?focused:null;
    const key=previous?.getAttributeNames().filter(s=>s.startsWith('data-')).map(s=>'['+s+'="'+previous.getAttribute(s)+'"]').join('');
    if(input.value!==draft.names[role])input.value=draft.names[role];
    title();
    for(const b of root.querySelectorAll('[data-page]'))b.setAttribute('aria-pressed',String(b.dataset.page===page));
    pane.dataset.pageId=page;
    pane.innerHTML=options(page,look(),role,draft.wardrobe.closet[role]);
    if(key&&!reframe)pane.querySelector(key)?.focus({preventScroll:true});
    pane.scrollTop=scroll;
    view.update(draft.wardrobe,role);updateTools();
    if(reframe)view.frame(pageView());
  }
  function compare(held){
    if(!draft||held===comparing)return;
    comparing=held;$('compare').setAttribute('aria-pressed',String(held));
    $('compare').querySelector('span').textContent=held?'修改前':'按住对比';
    view.update(held?state.wardrobe:draft.wardrobe,role);
  }
  $('compare').onpointerdown=e=>{
    if(e.button!==0)return;
    e.currentTarget.setPointerCapture(e.pointerId);compare(true);
  };
  $('compare').onpointerup=$('compare').onpointercancel=$('compare').onlostpointercapture=$('compare').onblur=()=>compare(false);
  $('compare').onkeydown=e=>{if(e.code==='Space'||e.code==='Enter'){e.preventDefault();compare(true)}};
  $('compare').onkeyup=()=>compare(false);
  $('compare').oncontextmenu=e=>e.preventDefault();
  function useLook(preset){
    const v=look();
    Object.assign(v,{...plain,...faceValues(v),skin:v.skin,hair:v.hair,tips:v.tips,eyes:v.eyes},preset);
  }
  function choice(el){
    const data=el.dataset,v=look(),saved=draft.wardrobe.closet[role];
    if(data.role||data.page){
      $('message').hidden=true;
      record();
      if(data.role)role=data.role;
      if(data.page)page=data.page;
      draw(true);return;
    }
    if(data.face!==undefined)Object.assign(v,faceValues(facePresets[+data.face][1]));
    else if(data.zero)v[data.zero]=0;
    else if(data.swatch)v[data.swatch]=data.value;
    else if(data.outfit){
      if(v.outfit!==data.outfit){v.outfit=data.outfit;v.coat=''}
    }else if(data.part){
      v[data.part]=data.item;
      view.frame(data.part==='necklace'?'half':'face');
    }else if(data.action==='reset'){
      for(const key of resetFields[page])v[key]=plain[key];
    }else if(data.combo!==undefined)useLook(looks[+data.combo][1]);
    else if(data.load!==undefined){
      draft.wardrobe[role]={...saved[+data.load]};alert('已试穿收藏 '+(+data.load+1));
    }else if(data.store!==undefined){
      saved[+data.store]={...v};alert('已放入收藏 '+(+data.store+1)+'，保存造型后生效');
    }else if(data.remove!==undefined){
      saved[+data.remove]=null;alert('已清空收藏 '+(+data.remove+1)+'，可撤销');
    }else if(data.action==='original'){
      draft.wardrobe[role]={...plain};
      alert(roleText[role]+'已换回初始造型，保留姓名和收藏');
    }else if(data.action==='shuffle'){
      const outfit=choose(outfits)[0];
      useLook({outfit,coat:choose(fabrics)[1],hair:choose(dyes)[1]});
      for(const [key,[,,list]] of Object.entries(accessories))v[key]=Math.random()<.45?list[0][0]:choose(list.slice(1))[0];
    }else return;
    record();draw();
  }
  input.oninput=()=>{
    if(!draft)return;
    $('message').hidden=true;
    draft.names[role]=input.value;title();
  };
  input.onchange=record;
  input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();input.blur()}};
  $('rename').onclick=()=>{input.focus();input.select()};
  $('undo').onclick=()=>changeHistory(undo,redo);
  $('redo').onclick=()=>changeHistory(redo,undo);
  $('desk').addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(!saving&&b&&Object.keys(b.dataset).length)choice(b);
  });
  pane.oninput=e=>{
    const t=e.target,v=look();
    if(t.dataset.slider){
      const key=t.dataset.slider;
      v[key]=Number(t.value);
      t.style.setProperty('--pos',50+v[key]*.5+'%');
      pane.querySelector('[data-zero="'+key+'"]').textContent=number(v[key]);
      for(const b of pane.querySelectorAll('[data-face]'))b.setAttribute('aria-pressed','false');
    }else if(t.dataset.color){
      const key=t.dataset.color;
      v[key]=t.value;
      t.parentElement.style.setProperty('--c',t.value);
      t.parentElement.classList.add('own');
      pane.querySelector('[data-tone="'+key+'"]').textContent=t.value.toUpperCase();
      for(const dot of pane.querySelectorAll('[data-swatch="'+key+'"]'))dot.setAttribute('aria-pressed','false');
    }else return;
    view.update(draft.wardrobe,role);
  };
  pane.onchange=e=>{
    record();
    if(e.target.dataset.color)draw();
    if(e.target.dataset.slider){
      const v=faceValues(look());
      for(const b of pane.querySelectorAll('[data-face]')){
        b.setAttribute('aria-pressed',String(equality(v,faceValues(facePresets[+b.dataset.face][1]))));
      }
    }
  };
  dialog.addEventListener('keydown',e=>{
    if(e.isComposing||e.keyCode===229)return;
    if((e.ctrlKey||e.metaKey)&&e.code==='KeyZ'&&e.target!==input){
      e.preventDefault();(e.shiftKey?$('redo'):$('undo')).click();
    }
  });
  $('dismiss').onclick=$('cancel').onclick=()=>{if(!saving)dialog.close()};
  dialog.addEventListener('cancel',e=>{if(saving)e.preventDefault()});
  dialog.addEventListener('close',()=>{
    if(dialog.open)return;
    compare(false);view.stop();clearTimeout(timer);
    draft=recorded=null;undo.length=redo.length=0;
  });
  $('apply').onclick=async()=>{
    if(saving)return;
    const names={};
    for(const r of roles){
      names[r]=normalizeName(draft.names[r]);
      if(!validName(names[r])){
        role=r;draw();input.focus();
        alert(roleText[r]+'姓名请用 1 至 12 个字，以文字或数字开头。');return;
      }
    }
    if(names.male===names.female){
      alert('请给两位主角起不同的名字，方便区分同行标记。');
      input.focus();input.select();return;
    }
    saving=true;$('desk').inert=true;
    try{
      await apply(names,restoreWardrobe(draft.wardrobe));
      dialog.close();
    }catch(e){
      console.warn('造型未写入存档',e);
      alert('保存失败，改动仍在。请检查本机剩余空间后重试。');
    }finally{saving=false;$('desk').inert=false}
  };
  function open(){
    if(dialog.open||saving)return;
    role=state.gender;comparing=false;
    draft={names:{...state.names},wardrobe:restoreWardrobe(state.wardrobe)};
    recorded=copy(draft);undo.length=redo.length=0;$('message').hidden=true;
    draw(true);dialog.showModal();
    view.start(draft.wardrobe,role,pageView());
    pane.focus({preventScroll:true});
  }
  return {dialog,open};
}
