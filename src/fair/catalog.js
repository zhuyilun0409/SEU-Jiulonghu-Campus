import {cards,clubs,presets,starter,keyword,kindName,explain,ticket,byCost} from './cards.js';
import {badge,btn,esc,fullCard,icon,ico,gem,list,num,go,artwork,topper,tone} from './bits.js';
const groups=['全部','社团','校园','已选','伙伴','活动','装备'];
function entry(v,id,n){
 const c=cards[id],qty=n[id],selected=id===v.highlight;
 return `<div class="frEntry ${selected?'chosen':''}" ${tone(c.club)}>
  ${btn('see',`<i class="frMini">${artwork(id)}${gem(c.cost)}</i><span><b>${c.name}</b><small>${c.atk?c.atk+' / '+c.life+'　':''}${kindName[c.kind]}${c.flags.length?' · '+keyword[c.flags[0]][0]:''}</small></span>`,'',id)}
  <div>${btn('minus','−','',id,'aria-label="移除'+c.name+'"'+(qty?'':' disabled'))}<b>${qty}</b>${btn('plus','+','',id,'aria-label="加入'+c.name+'"'+(qty>=2||v.draft.length>=30?' disabled':''))}</div></div>`;
}
export function catalogRows(v){
 const {draft,edit,group,query,highlight}=v,q=query.trim().toLowerCase();
 const ids=cards.filter(c=>c.id<ticket&&(c.club===-1||c.club===edit)&&
  [true,c.club===edit,c.club===-1,draft.includes(c.id),c.kind==='unit',c.kind==='event',c.kind==='gear'][group]&&
  (!q||[c.name,c.cost,explain(c),kindName[c.kind]].join(' ').toLowerCase().includes(q))).map(c=>c.id).sort(byCost);
 const n=Array(ticket).fill(0);
 for(const id of draft)n[id]++;
 return ids.map(id=>entry(v,id,n)).join('')||'<p class="frEmpty">没有匹配的卡牌</p>';
}
export function catalog(v){
 const {edit,group,draft,highlight}=v;
 const current=draft.slice().sort(byCost).join();
 const preset=[0,1].find(k=>starter(edit,k).join()===current);
 const n=draft.length,kinds=['伙伴','活动','装备'].map((k,j)=>k+' '+draft.filter(id=>kindName[cards[id].kind]===k).length).join('　');
 const curve=Array(7).fill(0);
 for(const id of draft)curve[cards[id].cost-1]++;
 const high=Math.max(...curve,4);
 return `<div class="frSub frEditor">${topper('百团大战　/　54 张卡牌','图鉴组牌',
  btn('code',icon('CreditCard')+'牌组码')+btn('cancelEdit','返回')+go('store','保存',n!==30))}
  <main ${tone(edit)}>
  <aside>
   <div class="frEdCard">${fullCard(highlight)}</div>
   <div class="frCurve" aria-label="费用分布">${list(7,i=>`<span><i style="--h:${100*curve[i]/high}%"></i><b>${curve[i]||''}</b>${i+1}</span>`)}</div>
   <small>${kinds}</small>
  </aside>
  <section>
   <div class="frTabs">${clubs.map((c,i)=>btn('editClub',badge(i)+c.name,i===edit?'on':'',i,tone(i))).join('')}</div>
   <div class="frDeckMeta">
    <strong>${n}<small> / 30</small></strong><span>${preset!=null?presets[edit][preset]+' · 推荐 '+(preset+1):n===30?'牌组已满，先减再加':'同名牌至多两张'}</span>
    ${btn('starter',preset!=null?'换套推荐':'推荐牌组')}${btn('clear','清空')}
   </div>
   <div class="frFilter"><label>${icon('Search')}<input id="frQuery" type="search" aria-label="查找卡牌" placeholder="找牌名、效果" value="${esc(v.query)}" maxlength="20"></label>
   <nav>${groups.map((t,i)=>btn('group',t,group===i?'on':'',i)).join('')}</nav></div>
   <div id="frRows">${catalogRows(v)}</div>
   <button type="button" data-f="zoom" class="frEdNote"><b>${cards[highlight].name}</b><span>${explain(cards[highlight])}</span>${icon('ScanSearch')}</button>
  </section>
  </main></div>`;
}
