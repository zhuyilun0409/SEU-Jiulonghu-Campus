import {icon,esc} from '../handset/ui.js';
import {cards,clubs,kindName,keyword,ticket} from './cards.js';
import {attack,has} from './model.js';
export {icon,esc};
export const list=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
export const num=n=>String(n).padStart(2,'0');
export const btn=(key,body,cls='',i='',attrs='')=>`<button type="button" data-f="${key}" class="${cls}" data-i="${i}" ${attrs}>${body}</button>`;
export const opt=(k,title,cls='',off=false)=>btn(k,title,cls,'',off?'disabled':'');
export const ico=(key,id,hint,cls='',i='')=>btn(key,icon(id),'frIcon '+cls,i,'title="'+hint+'" aria-label="'+hint+'"');
export const go=(id,title,off=false)=>opt(id,title+icon('ArrowRight'),'frGo',off);
export const tone=i=>`style="--tone:${clubs[i]?.color||'#eecc88'}"`;
export const motif=icon('BookOpen');
export const badge=i=>`<svg viewBox="0 0 32 32" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round" fill="none" aria-hidden="true">${[
 '<path d="M13 14C15 8 17 7 15 2C23 6 23 13 22 16L26 12C30 19 25 29 16 29C5 29 2 18 10 9Q10 13 13 14ZM16 29Q8 25 17 16Q17 20 20 22Q21 27 16 29"/>',
 '<path d="M16 8Q9 4 3 6V25Q9 23 16 27Q23 23 29 25V6Q22 4 16 8V27M7 11L12 12M20 12L25 11M20 17L25 16M7 16L12 17"/>',
 '<path d="M16 2 28 9V23L16 30 4 23V9ZM4 9 16 16 28 9M16 16V30M10 6 22 13V18"/>',
 '<path d="M12 23V7L27 3V19M12 11 27 7"/><ellipse cx="8" cy="24" rx="4.5" ry="3.8"/><ellipse cx="23" cy="20" rx="4.5" ry="3.8"/>'
 ][i]||'<path d="M16 2 20 12 30 16 20 20 16 30 12 20 2 16 12 12Z"/>'}</svg>`;
export function artwork(id,leader=false){
 if(!leader&&id===ticket)return `<i class="frArt frTicket">${motif}</i>`;
 const n=leader?2:3,a=leader?6:Math.floor(id/9),k=id%(n*n);
 return `<i class="frArt" aria-hidden="true" style="--tile:var(--sheet${a});--dim:${100*n}%;--cx:${100*(k%n)/(n-1)}%;--cy:${100*Math.floor(k/n)/(n-1)}%"></i>`;
}
export const portrait=i=>artwork(i,true);
export const pennant=(s,cls='')=>`<span class="frTag ${cls}">${s}</span>`;
export const gem=n=>`<b class="frCost" aria-label="消耗 ${n} 行动点">${n}</b>`;
export const stats=(a,h,gear=false)=>`<b class="frAtk" aria-label="攻击 ${a}">${a}</b><b class="frHp ${gear?'gear':''}" aria-label="${gear?'耐久':'体力'} ${h}">${h}</b>`;
export function fullCard(id,u=null){
 const lead=!!u?.cap,c=lead?clubs[u.club]:cards[id],club=lead?u.club:c.club;
 const words=Object.keys(keyword).filter(k=>u?k==='shield'?u.shield:has(u,k):c[k]);
 const gear=lead&&u.gear>=0?cards[u.gear]:null;
 return `<div class="frFull" ${tone(club)}>
  <div class="frFullImg">${lead?portrait(club):artwork(id)}${lead?'':gem(c.cost)}<i class="frSig">${badge(club)}</i>
   ${u?stats(attack(u),u.hp):c.atk?stats(c.atk,c.life,c.kind==='gear'):''}</div>
  <div class="frFullInfo"><small>${clubs[club]?.name||'校园通用'}　·　${lead?'社长':kindName[c.kind]}</small>
   <strong>${lead?c.captain:c.name}</strong>
   ${words.length?'<b>'+words.map(k=>keyword[k][0]).join(' · ')+'</b>':''}
   <p>${lead?'<b>'+c.skill+'</b>　':''}${c.text||words.map(k=>keyword[k][1]).join('')}</p>
   ${gear?'<p><b>'+gear.name+' · 耐久 '+u.dur+'</b>　'+gear.text+'</p>':''}
  </div></div>`;
}
export const charge=(n,max=4)=>`<span class="frCharge" aria-label="灵感 ${n} / ${max}">${list(max,i=>'<i class="'+(i<n?'lit':'')+'"></i>')}</span>`;
export const topper=(sub,title,right)=>`<header class="frHeader"><div class="frWord">${motif}<span><small>${sub}</small><strong>${title}</strong></span></div><nav>${right}</nav></header>`;
export const modal=(subtitle,heading,body,buttons='',cls='')=>`<div class="frMask"><section role="dialog" aria-modal="true" aria-label="${esc(heading)}" class="frPopup ${cls}"><header><div><small class="frOver">${subtitle}</small><strong>${heading}</strong></div>${ico('dismiss','X','关闭')}</header><div class="frBody">${body}</div>${buttons?'<footer>'+buttons+'</footer>':''}</section></div>`;
