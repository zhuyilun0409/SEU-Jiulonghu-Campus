import {stampIds,stamps,stampFor,stampStats,stampTiers} from '../activity-stamps.js';
import {sealSVG,sealColor} from '../stamp-art.js';
import {icon,btn,hint,esc} from './ui.js';
import {paintCard,savePostcard} from './postcard.js';

const pad=n=>String(n).padStart(2,'0');
function mark(e){
  return `<span class="h-stamp-medal" style="color:${sealColor(e.tier)};--lean:${(6*Math.sin(43*e.index+3)).toFixed(1)}deg">${sealSVG(e.id)}</span>`;
}
const levels=e=>`<span class="h-stamp-stars" aria-hidden="true">${[1,2,3].map(n=>'<i'+(n<=e.tier?' class="got"':'')+'></i>').join('')}</span>`;
export function collection(items){
  const buttons=items.map(e=>btn('stamp:'+e.id,
    `<small>${pad(e.index+1)}</small>${mark(e)}<b>${e.title}</b>${levels(e)}`,
    'h-stamp-item',`data-level="${e.tier}" aria-label="${e.title} · ${stampTiers[e.tier]} · ${e.game}"`));
  return `<div class="h-stamp-page">
    <div class="h-stamp-note"><strong>${icon('Trophy')}金章　${stampStats(items).gold}</strong>
      ${btn('keepsake:day','我的纪念卡'+icon('ChevronRight'),'h-stamp-print')}</div>
    <div class="h-stamp-grid">${buttons.join('')}</div>
    <p>点印章看目标。点亮后就能印在风筝上。</p>
  </div>`;
}
export function stampPage(state,id){
  const item=stampFor(state,id);
  if(!item)return hint('这枚印章还没有收录。');
  const {index,tier,title,score,game,goals,tip,route}=item;
  const onKite=state.kiteDesign?.stamp?.id===id;
  return `<div class="h-stamp-detail" data-level="${tier}">
    <small>${pad(index+1)} / ${stampIds.length}　·　${game}</small>
    ${mark(item)}<strong>${title}</strong>
    <div>${stampTiers[tier]}　·　${score}</div>
    <ol>${goals.map((target,j)=>`<li class="${j<tier?'ok':j===tier?'next':''}">
      <span>${j<tier?'✓ ':''}${stampTiers[j+1]}</span><b>${target}</b></li>`).join('')}</ol>
    <p>${esc(tip)}</p>
  </div>
  <div class="h-stamp-actions">
    ${btn(route,'去挑战'+icon('ArrowRight'),'h-act major')}
    ${tier?btn('wear:'+id,icon('Wind')+(onKite?'查看风筝':'试印风筝'),'h-act'):''}
  </div>`;
}
export function keepsake(state,variant){
  const night=variant==='night',count=stampStats(stamps(state)).collected;
  return `<div class="h-print-tabs">${[['day','日光','Sun'],['night','月色','Moon']].map(([value,name,glyph])=>
    btn('printStyle:'+value,icon(glyph)+name,'',`aria-pressed="${(value==='night')===night}"`)).join('')}</div>
    <canvas id="hKeepsake" width="1500" height="2100" aria-label="集章纪念卡 · 已收集 ${count} 枚"></canvas>
    ${btn('printCard',icon('Images')+'保存纪念卡','h-act major')}
    ${hint('只含游戏成绩和印章。部分手机浏览器需要长按图片保存。')}`;
}
export function renderStampPrint(state,variant){
  const c=document.getElementById('hKeepsake');
  if(!c)return;
  paintCard(c,stamps(state),variant==='night');
  // In-app browsers may suppress downloads, but can still save an
  // ordinary image by long-press. Keep only the embedded JPEG in the DOM.
  const img=document.createElement('img');
  img.id='hCardPreview';img.alt=c.getAttribute('aria-label');img.src=c.toDataURL('image/jpeg',.94);c.replaceWith(img);
  c.width=c.height=1;
}
export function printStampCard(){
  const img=document.getElementById('hCardPreview');
  if(img?.src?.startsWith('data:image/jpeg;base64,'))savePostcard(img.src);
}
