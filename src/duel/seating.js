import {allSchools,campusSchools,schools,getSchool,tenths,controlBonus} from './powers.js';
import {playerKeys,pairID} from './shared.js';
import {pairNote} from '../together.js';
import {icon} from './icons.js';
import {moveFacts} from './notes.js';
import {counterCue} from './battle.js';
import css from './seating.css';

const label=(el,s)=>{if(el.textContent!==s)el.textContent=s};
const genre=id=>campusSchools.some(s=>s.id===id)?1:0;
const touch=()=>matchMedia('(pointer:coarse)').matches;
const glyph=(i,s,flags)=>`<span class="sdNum">${i+1}P</span><b>${s.name}</b><em>${s.type}</em>${flags}`;
export function dualRoster({$,state,show,watch,start}){
 const dialog=$('duelSession');
 const style=document.createElement('style');style.textContent=css;document.head.append(style);
 dialog.insertAdjacentHTML('afterbegin',`<section id="sdRoster" aria-label="双人选择异能">
   <div id="sdLayout">
    <div class="sdLine"><button type="button" id="sdBack">←　返回校园</button>
      <div><span>九龙湖　／　同屏双人</span><h2>异能对决</h2></div>
      <button id="sdLast" type="button">上场回放</button></div>
    <div id="sdGrid"><article id="sdSeat0"></article><article id="sdSeat1"></article></div>
    <div id="sdBottom"><div><b>三局两胜　·　每局 60 秒</b><span id="sdRecord"></span></div>
      <button type="button" id="sdRandom">随机搭配</button>
      <button type="button" id="sdStart" class="duelGo" disabled>准备擂台…</button></div>
   </div>
 </section>`);
 $('duelHand').insertAdjacentHTML('afterend',`<div id="sdDecks">${[0,1].map(i=>`<div class="sdDeck">
    <div class="sdSignal"><b>${i+1}P</b><span id="sdCall${i}"></span></div>
    <div class="sdRack" id="sdRack${i}"></div></div>`).join('')}</div>`);
 const last=state.lastPairDuel;
 const picked=last?[last.hero,last.rival]:['math','flare'];
 const go=$('sdStart');
 function one(i,k){
   const host=$('sdSeat'+i),s=getSchool(picked[i]),g=genre(s.id),list=g?campusSchools:schools;
   const keys=playerKeys[i];
   host.style.setProperty('--ink',s.color);
   const cap=touch()?'点击对应招式，掌击打断，左闪或右闪躲避':
     `<kbd>${keys[3]}</kbd><kbd>${keys[5]}</kbd> 闪身　<kbd>${keys[4]}</kbd> 掌击打断`;
   host.innerHTML=`<div class="sdAccent"><i>${icon(s.id)}</i><div>${glyph(i,s,'')}</div></div>
   <div class="sdGroups">${['经典异能','校园专业'].map((name,j)=>`<button data-sd-tab="${j}" aria-pressed="${j===g}">${name}</button>`).join('')}</div>
   <div class="sdPowers" data-count="${list.length}">${list.map(v=>`<button data-sd-id="${v.id}" aria-pressed="${v.id===s.id}" style="--skill:${v.color}">${icon(v.id)}${v.name}</button>`).join('')}</div>
   <div class="sdMoves">${s.moves.map((m,j)=>`<div><kbd>${touch()?j+1:keys[j]}</kbd><b>${m.name}</b><span>${String(m.brief??m.tip).replace(m.name,'').trim()}</span></div>`).join('')}</div>
   <p class="sdCap">${cap}</p>`;
   if(k)host.querySelector(k)?.focus({preventScroll:true});
 }
 function open(loaded){
   show('pairs');
   one(0);one(1);go.disabled=!loaded;
   label(go,loaded?'开始对决　→':'准备擂台…');
   const replay=$('sdLast');
   replay.disabled=!state.lastPairDuel;
   label(replay,state.lastPairDuel?'上场回放':'暂无回放');
   label($('sdRecord'),state.together[pairID].played?pairNote(state,pairID):touch()?'两人各选一种异能，可跨类别对战':'选人时可用 A / D、J / L 切换异能');
   $('sdRoster').scrollTop=0;
   if(loaded)go.focus({preventScroll:true});
 }
 function choose(i,id,focus){
   picked[i]=id;one(i,focus);
 }
 for(const i of [0,1]){
   $('sdSeat'+i).addEventListener('click',ev=>{
     const b=ev.target.closest('button');
     if(!b)return;
     if(b.dataset.sdId)choose(i,b.dataset.sdId,'[data-sd-id="'+b.dataset.sdId+'"]');
     else if(b.dataset.sdTab&&genre(picked[i])!==Number(b.dataset.sdTab)){
       const tab=Number(b.dataset.sdTab);
       choose(i,(tab?campusSchools:schools)[i].id,'[data-sd-tab="'+tab+'"]');
     }
   });
 }
 function key(code){
   if(code==='Enter'){if(!go.disabled)start();return}
   const m={KeyA:[0,-1],KeyD:[0,1],KeyJ:[1,-1],KeyL:[1,1],ArrowLeft:[1,-1],ArrowRight:[1,1]}[code];
   if(!m)return;
   const [i,inc]=m;
   const j=allSchools.findIndex(s=>s.id===picked[i]);
   choose(i,allSchools[(j+inc+allSchools.length)%allSchools.length].id);
 }
 go.onclick=start;
 $('sdBack').onclick=()=>dialog.close('campus');
 $('sdLast').onclick=()=>watch(state.lastPairDuel);
 $('sdRandom').onclick=()=>{
   for(let i=0;i<2;i++){
     const deck=allSchools.filter(s=>s.id!==picked[i]&&s.id!==picked[1-i]);
     choose(i,deck[Math.floor(Math.random()*deck.length)].id);
   }
 };
 return {picked,open,key};
}
export function duoGuide(g){
 return g.fighters.map((f,i)=>{
   const s=getSchool(f.id);
   return `<div class="sdGuide" style="--ink:${s.color}">
     <b>${i+1}P　${s.name}</b>
     ${s.moves.map((m,k)=>`<p><strong>${playerKeys[i][k]}　${m.name}</strong>${moveFacts(m)}<small>${m.brief??m.tip}</small></p>`).join('')}
    </div>`;
 }).join('');
}
export function signal(el,g,i,chain){
 const f=g.fighters[i],enemy=g.fighters[1-i];
 const attack=g.bolts.find(b=>b.from!==i&&b.slot>0&&b.move.damage)||enemy.action;
 let text='',mark='';
 if(g.stage==='live'){
   if(f.lock){mark='hurt';text='受控 '+tenths(f.lock)+'s'+(f.kit[3].escape&&!f.cd[3]?' · 可解控':'')}
   else if(chain){mark='link';text='连击窗口　+'+controlBonus+'%'}
   else if(attack?.slot&&attack.move.damage){
     mark=counterCue(g,attack,i);
     text=mark==='palm'?'掌击可打断':mark==='slip'?'现在闪身':attack.move.name+'来袭';
   }else if(enemy.lock){text='对方受控 '+tenths(enemy.lock)+'s'}
   else if(f.queue&&f.queue.slot>0&&f.queue.slot<4)text=f.kit[f.queue.slot].name+' · 已接招';
 }
 label(el,text||getSchool(f.id).name);
 if(el.dataset.flag!==mark)el.dataset.flag=mark;
}
export function versusStats($,g,state){
 const one=g.stats[0],two=g.stats[1];
 const names=g.fighters.map(f=>getSchool(f.id).name);
 label($('duelMatchup'),'同屏双人　／　'+names.join('　对　'));
 label($('duelVictory'),g.winner+1+'P 获胜');
 label($('duelScore'),g.wins.join('　∶　'));
 $('duelBonus').hidden=false;label($('duelBonus'),pairNote(state,pairID));
 const stats=$('duelStats');
 stats.innerHTML=`<div><b>1P</b><span>本场数据</span><b>2P</b></div>`+
   [['damage','造成伤害'],['best','最高连击'],['interrupts','成功打断'],['dodges','成功闪身'],['bonusDamage','连击增伤']].map(([id,name])=>`<div>
     <b data-lead="${one[id]>two[id]}">${one[id]}</b><span>${name}</span><b data-lead="${two[id]>one[id]}">${two[id]}</b></div>`).join('');
}
