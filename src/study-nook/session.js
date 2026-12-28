import template from './panel.html';
import css from './styles.css';
import sprite from '../../assets/activity/nook-items.jpg';
import {icon} from './icons.js';
import {available,styles} from './catalog.js';
import {openRecord,journal} from './model.js';
import {actions} from './input.js';
import {header,message,rack,orderPage,endings,pictureList,help} from './page.js';
import {room} from './world.js';
import {suiteTable} from './suite.js';
import {stamps} from '../activity-stamps.js';
import {today} from '../skybooks/course.js';

export function installNook(){
 const node=document.createElement('style');
 node.textContent=css.replace('%%NKSPRITE%%',()=>sprite);document.head.append(node);
 document.body.insertAdjacentHTML('beforeend',template);
 for(const i of document.querySelectorAll('[data-nki]'))i.outerHTML=icon(i.dataset.nki);
}
export function nookSession(ctx){
 const {$,state,pocket,sounds,save,redraw,renderer}=ctx;
 const dialog=$('nkStudio'),shade=$('nkShade'),content=$('nkContent'),field=$('nkField'),notice=$('nkNotice'),visit=$('nkVisit');
 let book=state.nook=openRecord(state.nook),model=null,game=null,overlay='',timer=0,timerText=0,mini=null,stale=true,photoData='';
 let grid=false,tab=0,hint=null,angle=0,zoom=1,photos=[];
 const ui={$,show,refresh,inform,back,close,commit,suggest,choosePhoto,zoomBy,
   get game(){return game},get world(){return model},get overlay(){return overlay},get photos(){return photos},
   get grid(){return grid},get tab(){return tab},get hint(){return hint}};
 const input=actions(ui);
 const activeShot=()=>pocket.findPhoto(state.catBook?.pages?.[book.photo]?.picture);
 function record(){
   clearTimeout(timer);timer=setTimeout(save,350);
 }
 function refresh(){
   if(!dialog.open)return;
   redraw();
 }
 function inform(text){
   clearTimeout(timerText);notice.textContent=text;notice.hidden=false;
   timerText=setTimeout(()=>notice.hidden=true,2160);
 }
 function size(){
   if(!model)return;
   model.size(field.getBoundingClientRect(),innerWidth,innerHeight,angle,zoom);
 }
 function zoomBy(f){
   zoom=Math.min(1.62,Math.max(.88,zoom*f));
   $('nkZoom').setAttribute('aria-pressed',zoom>1.04);
   refresh();
 }
 function rebuild(){
   model?.dispose();
   model=room({renderer,state,style:book.style,photo:activeShot(),refresh});
   refresh();
 }
 function frame(){
   if(!dialog.open||!model)return;
   // Static dialog draws on invalidation only. No background render loop.
   size();model.sync(game,grid,hint);model.draw();
 }
 function show(fast=false){
   if(!game)return;
   message(ui);
   if(!fast){const top=$('nkRack').scrollTop;header(ui);rack(ui);$('nkRack').scrollTop=top}
   refresh();
 }
 function commit(){
   hint=null;show();record();sounds.paper();
 }
 function back(){
   photoData='';overlay='';shade.hidden=true;content.replaceChildren();
   for(const e of dialog.children)if(e!==shade)e.inert=false;
   field.focus({preventScroll:true});
 }
 function panel(id,title,html){
   input.disconnect();overlay=id;shade.hidden=false;notice.hidden=true;
   for(const e of dialog.children)if(e!==shade)e.inert=true;
   shade.dataset.page=id;
   $('nkTop').querySelector('h3').textContent=title;
   content.innerHTML=html;
   $('nkPanel').scrollTop=0;
   $('nkBack').focus({preventScroll:true});
 }
 function orders(){
   panel('orders','整理挑战',orderPage(game));
 }
 function resetView(){
   hint=null;tab=0;zoom=1;angle=game.stage?2:0;grid=false;
   $('nkZoom').setAttribute('aria-pressed','false');
   $('nkRack').scrollTop=0;
   show();
 }
 function select(i){
   back();game.swap(i);resetView();record();
 }
 function check(){
   if(!game.stage||!game.inspect().packed){orders();return}
   const score=game.award();record();
   if(score===3)sounds.success();else sounds.confirm();
   panel('result',game.stage.title,endings(game));
 }
 function choosePhoto(){
   panel('pick','换一张照片',pictureList(ui));
 }
 function suggest(){
   if(!game.stage)return;
   if(hint){hint=null;show();return}
   const sample=game.stage.sample;
   hint=game.selected?sample.find(p=>p.id===game.selected.id):
     sample.find(p=>!game.placed(p.id))??sample.find(p=>{
       const q=game.placed(p.id);
       return q.r!==p.r||q.x!==p.x||q.z!==p.z;
     });
   if(!hint){inform('和参考摆法一致，试试结算');return}
   game.choose(hint.id);
   inform('黄色格是一个可选位置，方向也可以调整');
   show();field.focus({preventScroll:true});
 }
 function capture(){
   if(!model)return;
   size();photoData=model.photoScene(game);refresh();sounds.shutter();
   panel('save','桌面留影',`<img id="nkPreview" alt="书桌照片" src="${photoData}"><div class="nkButtons"><button data-nk-act="close">回去调整</button><button data-nk-act="print" class="nkGo">导出照片</button></div>`);
 }
 function download(link){
   if(!photoData)return;
   if(ctx.native){
     ctx.native.postMessage({type:'photo',data:photoData.split(',')[1]});
     link.textContent='已提交保存';link.disabled=true;
   }else{
     const a=document.createElement('a');a.href=photoData;
     a.download='C310-'+styles[book.style].name+'-'+Date.now()+'.jpg';a.click();
     link.textContent='再次导出';
   }
 }
 function open(){
   if(game||dialog.open||!ctx.prepare())return;
   if(book.day!==today())book=state.nook=openRecord(book);
   photos=[];
   state.catBook?.pages.forEach(({picture},id)=>{
     if(!picture)return;
     const shot=pocket.findPhoto(picture);if(shot)photos.push({id,shot});
   });
   game=journal(book,available(stamps(state)));
   input.disconnect();ctx.resetInput();document.body.classList.add('nkEditing');visit.hidden=true;
   dialog.showModal();back();resetView();rebuild();frame();
   if(!game.stage&&!book.edited)inform('点物品试试，也可以直接拖动桌上的小物');
 }
 function close(){
   if(!game)return;
   input.disconnect();back();clearTimeout(timer);clearTimeout(timerText);notice.hidden=true;
   model?.dispose();model=game=null;
   $('nkRack').replaceChildren();photos=[];photoData='';hint=null;
   stale=true;document.body.classList.remove('nkEditing');dialog.close();ctx.resetInput();
   save();ctx.resize();redraw();
 }
 function pad(action){
   if(!game||overlay)return;
   const rack=$('nkRack'),rows=Array.from(rack.children);
   const cols=getComputedStyle(rack).gridTemplateColumns.split(' ').length;
   const move={left:[-1,0],right:[1,0],down:[0,1],up:[0,-1]}[action];
   if(action==='stop')return input.escape();
   if(action==='take'){
     if(game.selected)input.drop();
     else (rack.contains(document.activeElement)?document.activeElement:rows[0])?.click();
   }else if(move){
     if(game.selected){game.nudge(...move);show(true);return}
     const j=rows.indexOf(document.activeElement);
     const i=j<0?0:Math.min(rows.length-1,Math.max(0,j+move[0]+move[1]*cols));
     rows[i]?.focus({preventScroll:true});rows[i]?.scrollIntoView({block:'nearest'});
   }else if(action==='tab'){
     if(game.stage)$('nkClue')?.click();
     else $('nkTabs').children[1-tab].click();
   }else{
     const key={turn:game.selected?'nkTurn':'nkStyle',box:game.selected?'nkRemove':'nkNext',angle:'nkAngle',
       old:'nkUndo',new:'nkRedo',snap:'nkShot',orders:'nkModes',clue:'nkClue',photo:'nkPick'}[action];
     if(key)$(key)?.click();
   }
 }
 function inSuite(scene,visible,near){
   if(visit.hidden===near)visit.hidden=!near;
   if(!scene){
     if(mini){mini.dispose();mini=null;stale=true}
     return;
   }
   if(!mini||scene!==mini.root.parent||stale){
     mini?.dispose();mini=suiteTable(scene,book,activeShot(),redraw);stale=false;
   }
   mini.root.visible=visible;
 }
 $('nkRack').onclick=e=>{
   const b=e.target.closest('[data-nk-id]');if(!b)return;
   hint=null;input.choose(b.dataset.nkId);
 };
 $('nkTabs').onclick=e=>{
   const b=e.target.closest('[data-nk-tab]');if(!b)return;
   tab=+b.dataset.nkTab;game.cancel();show();$('nkRack').scrollTop=0;
 };
 $('nkStyle').onclick=()=>{book.style=(book.style+1)%styles.length;rebuild();show();record()};
 $('nkAngle').onclick=()=>{angle=(angle+1)%4;refresh();inform(['正侧面','另一侧','俯视整理','面向书桌'][angle])};
 $('nkZoom').onclick=()=>zoomBy((zoom>1.04?1:1.28)/zoom);
 $('nkModes').onclick=orders;$('nkNext').onclick=check;
 $('nkExplain').onclick=()=>panel('help','布置指南',help);
 $('nkPlace').onclick=input.drop;$('nkDiscard').onclick=input.escape;
 $('nkRemove').onclick=input.remove;$('nkTurn').onclick=()=>{input.turn();field.focus({preventScroll:true})};
 $('nkUndo').onclick=()=>{if(game.undo())commit()};
 $('nkRedo').onclick=()=>{if(game.redo())commit()};
 $('nkErase').onclick=()=>{
   if(!game.list.length)return;
   game.empty();commit();inform('已收回全部小物 · 选撤销可恢复');
 };
 $('nkGrid').onclick=()=>{grid=!grid;show()};
 $('nkShot').onclick=capture;$('nkClose').onclick=close;
 $('nkBack').onclick=back;shade.onclick=e=>{if(e.target===shade)back()};
 content.onclick=e=>{
   const node=e.target.closest('button');if(!node)return;
   if(node.hasAttribute('data-nk-order'))return select(+node.dataset.nkOrder);
   if(node.hasAttribute('data-nk-photo')){
     book.photo=+node.dataset.nkPhoto;
     back();rebuild();show();record();return;
   }
   switch(node.dataset.nkAct){
    case 'print':download(node);break;
    case 'close':back();break;
    case 'copy':if(game.adopt()){back();resetView();commit();inform('已布置到 C310 · 可撤销')}break;
    case 'next':if(game.index<6)select(game.index+1);else orders();break;
   }
 };
 visit.onclick=open;
 dialog.addEventListener('cancel',e=>{e.preventDefault();input.escape()});
 addEventListener('resize',refresh);
 $('game').addEventListener('webglcontextrestored',refresh);
 return {open,close,dialog,frame,inSuite,pad,keydown:input.keydown,refresh,
   get active(){return !!game},get game(){return game},get world(){return model},get mini(){return mini},
   get overlay(){return overlay},get near(){return !visit.hidden}};
}
