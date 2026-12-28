import {items,byId,size,styles,box,overlap} from './catalog.js';
import {icon} from './icons.js';
import {total} from './model.js';
import {cats} from '../cats/guide.js';

const stars=n=>'<b class="nkStars">'+'★'.repeat(n)+'<i>'+'★'.repeat(3-n)+'</i></b>';
const label=(text,n)=>'<span>'+text+'</span> <b>'+n+'</b>';
export function header(ui){
 const {$,game:g}=ui;
 const {book,stage:o}=g;
 const state=g.inspect();
 $('nkModes').querySelector('span').textContent=o?o.title:'自由摆放';
 $('nkStyle').querySelector('span').textContent=styles[book.style].brief;
 $('nkGrid').setAttribute('aria-pressed',String(ui.grid));
 $('nkGrid').hidden=!!o;
 $('nkGoals').hidden=!o;
 if(o){
   $('nkGoals').innerHTML=`<div class="nkLead"><strong>${state.packed?'已摆齐': '还差 '+state.left+' 件'}</strong> ${stars(state.stars)}
     <button id="nkClue" aria-pressed="${!!ui.hint}">${ui.hint?'收起提示':'摆放提示'}</button></div>
     <div class="nkDetails">${[...state.details,{text:'斜线区留空',ok:state.clear}].map(a=>`<span data-pass="${a.ok}">${a.ok?'✓':'○'} ${a.text}</span>`).join('')}</div>`;
   $('nkClue').onclick=ui.suggest;
 }
 $('nkNext').textContent=o?(state.packed?'结算':'整理任务'):'选挑战';
 $('nkNext').dataset.finish=String(!!state?.packed);
 $('nkUndo').disabled=!g.canUndo;
 $('nkRedo').disabled=!g.canRedo;
 $('nkErase').disabled=!g.list.length;
}
export function message(ui){
 const {$,game:g}=ui;
 const s=g.selected,n=$('nkMessage');
 $('nkIdle').hidden=!!s;$('nkEdit').hidden=!s;
 if(s){
   const [w,d]=size(s),err=g.error(),plate=g.stage&&overlap(box(s),g.stage.zone),f=s.id==='frame'&&ui.photos.length;
   $('nkPlace').disabled=!!err;$('nkRemove').disabled=!g.placed(s.id);
   n.innerHTML=`<strong>${byId[s.id].label} <small>${w}×${d}</small></strong>
    <span data-error="${!!err}">${err|| (plate?'压到留白区': '点桌面放下')}</span>${f?'<button id="nkPick">换照片</button>':''}`;
   if(f)$('nkPick').onclick=ui.choosePhoto;
 }else{
   n.innerHTML=g.stage?`<b>${g.stage.task}</b><span>放齐后可结算</span>`:
    `<b>桃八 · C310</b><span>点选小物，再点桌面</span>`;
 }
}
export function rack(ui){
 const {$,game:g}=ui;
 const tabs=g.stage?[['本关物品',g.list.length+' / '+g.stage.ids.length]]:
   [['日用','16'],['纪念品',g.unlocked.size-16+' / 8']];
 $('nkTabs').innerHTML=tabs.map(([t,n],i)=>`<button data-nk-tab="${i}" aria-pressed="${ui.tab===i}">${label(t,n)}</button>`).join('');
 const available=g.stage?g.ids().map(id=>byId[id]):items.filter(i=>!!i.prize===!!ui.tab);
 $('nkRack').innerHTML=available.map(({id,i,label,w,d,prize,tip})=>{
   const lock=prize&&!g.unlocked.has(id),on=g.placed(id),active=g.selected?.id===id;
   return `<button data-nk-id="${id}" aria-pressed="${active}" data-on="${!!on}" data-lock="${!!lock}"
     aria-label="${label} ${lock?tip:on?'桌上':'收纳中'}" title="${lock?tip:label+'　'+w+'×'+d}">
     <i style="background-position:${i%6*20}% ${(i/6|0)*100/3}%"></i>
     <small>${lock?icon('lock'):on?icon('check'):w+'×'+d}</small><span>${label}</span></button>`;
 }).join('');
}
export function orderPage(g){
 const {book}=g;
 return `<div class="nkList">${g.stages.map((o,i)=>`<button data-nk-order="${i}" aria-pressed="${g.index===i}">
   <span>${i===7?'每日':i?'0'+i:'C310'}</span>
   <div><strong>${o?.title??'自由摆放'}</strong><small>${o?.task??'布置自己的书桌，随时回来。'}</small></div>
   ${i?stars(i===7?book.today:book.best[i-1]):icon('home')}</button>`).join('')}</div>
   <div class="nkFoot">六关共 ${total(book)} / 18 ★　·　每日三星 ${book.clears} 次　·　各桌分别保存</div>`;
}
export function endings(g){
 const {stars:n}=g.inspect(),daily=g.index===7;
 return `<div class="nkResults">${stars(n)}<h4>${['','全部入座','摆放合意','收拾得真漂亮'][n]}</h4>
 <p>${n===3?(daily?'今日整理完成，明天再来试试新组合。':'这张桌子满足了所有要求。'):n===2?'把斜线区域腾出来，就可以拿到第三颗星。':'再看看清单，满足所有摆放要求就有第二颗星。'}</p>
 <div class="nkButtons"><button data-nk-act="close">再调整</button><button data-nk-act="copy">用在我的书桌</button>
 <button class="nkGo" data-nk-act="next">${g.index<6?'下一关':'其他任务'}</button></div></div>`;
}
export function pictureList(ui){
 return `<div class="nkPhotos"><button data-nk-photo="-1">窗外校园</button>${ui.photos.map(({id,shot})=>
   `<button data-nk-photo="${id}"><img alt="${cats[id].name}" src="${shot.url}">${cats[id].name}</button>`).join('')}</div>`;
}
export const help=`<div class="nkHelp">
 <h4>自由摆放</h4><p>从收纳栏点选，再点桌垫放下。已放好的可以直接拖动。按旋转调朝向，选错可以撤销。摆放会同步到桃八 C310，坐下自习时暂时收起。选中相框还可以换上寻猫手账里的照片。</p>
 <h4>整理挑战</h4><p>把物品全摆到桌上得一星，满足全部要求得两星，再把斜线区留空拿三星。紧挨时要有一条边相接，只碰一个角不算。后沿靠墙，前沿靠抽屉。点「摆放提示」会用黄色标出一种参考位置。</p>
 <h4>快捷键</h4><p>方向键微调　R 旋转　回车放下　Delete 收回　Z / Y 撤销或重做　V 视角　G 方格　T 换风格　P 留影　Esc 返回</p></div>`;
