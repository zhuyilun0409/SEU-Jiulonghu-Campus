import html from './trial.html';
import style from './trial.css';
import {glyph,pendant} from './ornament.js';
import {icon} from '../icons.js';
import {getSchool,ranks} from '../powers.js';
import {byId,paths,canShed,gauge} from './relics.js';
import {course,completed,losses,finished,todayCode,rollCode,newRun,replace,accept,offers,startLeg,finishLeg,restoreTrials,
  resumeReady,legScore,total} from './course.js';

const nums='一二三四';
const stepText=n=>'第'+nums[n]+'场';
const titleHero=r=>getSchool(r.hero).name+'　·　'+ranks[r.rank];
const text=(node,content)=>{if(node.textContent!==content)node.textContent=content};
function chips(ids,detail=false){
 return ids.map(id=>{
   const r=byId[id];
   return `<div class="tr-chip" style="--tr:${paths[r.path].color}">${glyph(r)}<b>${r.name}</b>${detail?' <span>'+r.detail+'</span>':'<small></small>'}</div>`;
 }).join('');
}
const hint={
 volt:'注意锁电。被控制时，对方的贯雷可能赶在解控前落地。',
 ember:'燎原蓄力较久，可以用掌击打断。',
 frost:'冰壁挡住掌击，就不能打断蓄力。可以等盾散。',
 veil:'能在受控时潜行，先骗出潜行再接重击。',
 tide:'逆场会震散飞来的攻击。先观察，再出重手。',
 flare:'黏弹控制时间长，尽量把闪身留给它。',
 math:'公理重置能补满掌击，小心蓄力被打断。',
 computer:'留意干扰。三技能被封时，其余招式还能用。',
 information:'缓存回写可以摆脱控制。留意它何时恢复。',
 electronics:'反相回路会反弹一次技能。掌击不会被反弹。',
 physics:'相位屏障能短暂躲开攻击，等它消失再追击。',
 architecture:'封路会限制闪身，掌击能抢先打断对方蓄力。',
 biology:'留意对手的强化状态，掌击可以抢先打断蓄力。',
 materials:'有破防手段，开盾也要注意躲避。'
};
function card(id,j){
 const r=byId[id],path=paths[r.path];
 return `<button type="button" data-tr-card="${id}" aria-pressed="false" style="--tr:${path.color};--tr-dark:${path.dark};--delay:${j*55}ms">
  <div class="tr-art">${pendant(r)}</div>
  <span class="tr-tag">${path.name}</span><i class="tr-n">0${j+1}</i>
  <div class="tr-copy"><div><b>${r.name}</b><span>${r.effect}</span></div>
   <strong>${r.trigger}</strong><p>${r.detail}</p></div><i class="tr-tick">✓</i></button>`;
}
export function installTrials($){
 const styleEl=document.createElement('style');styleEl.textContent=style;document.head.append(styleEl);
 $('duelSession').insertAdjacentHTML('beforeend',html);
 $('duelLearn').insertAdjacentHTML('afterend','<button id="trialMenu" disabled>至善试炼</button>');
 $('duelTop').insertAdjacentHTML('afterend','<div id="trRack" hidden></div><div id="trCall" hidden></div>');
 $('duelGuide').insertAdjacentHTML('afterend','<div id="trPaused" hidden></div>');
}
export function dojo(ctx){
 const {$,state,dialog,setup,launch,save,view,redraw,watch}=ctx;
 const book=state.trials=restoreTrials(state.trials);
 const screen=$('trialScreen'),button=$('trialMenu'),entry=$('trNumber');
 let run=null,selection='',pendingConfirm=false,high=false,live=[],notice=null;
 const focus=id=>$(id).focus({preventScroll:true});
 const say=(message='')=>{text($('trNote'),message);$('trNote').hidden=!message};
 function menu(loaded){
   button.disabled=!loaded;
   text(button,book.pending?'继续试炼':'至善试炼');
   button.title=book.pending?titleHero(book.pending)+' · '+stepText(completed(book.pending)):'四场连战 · 每场选一项强化';
   field(null);
 }
 const leave=()=>dialog.close('campus');
 function open(fresh=false){
   if(button.disabled)return;
   high=false;run=book.pending||newRun(state.duel,typeof fresh==='string'?fresh:todayCode());
   show();
 }
 function route(plan,n,done){
   return plan.opponents.map(({id},i)=>{
    const s=getSchool(id);
    const kind=i<n?'win':i===n?done?'loss':'current':'next';
    return `<div data-stage="${kind}" style="--tr:${s.color}">${icon(id)}<div><small>${i<n?'已通过':i===n&&done?'止步':stepText(i)}</small>
     <b>${s.name}</b></div>${kind==='win'?'<i>✓</i>':''}</div>`;
   }).join('');
 }
 function show(){
   const r=run,done=finished(r),n=completed(r),retry=resumeReady(r),plan=course(r.code),saved=book.pending===r;
   const now=plan.opponents[n],last=r.history.at(-1),champ=n===4;
   selection='';pendingConfirm=false;
   say();view('trial');field(null);screen.scrollTop=0;
   $('trConfirm').hidden=true;
   $('trLobby').hidden=done;$('trPlay').hidden=done;$('trResult').hidden=!done;
   $('trSetupOptions').hidden=saved;$('trSaved').hidden=!saved;
   $('trLast').hidden=done||saved||!book.last;
   $('trWatch').hidden=!last?.film;
   $('trBrief').hidden=done;
   $('trPath').innerHTML=route(plan,n,done);
   text($('trTitle'),done?(champ?(losses(r)?'四关通过':'四场全胜'):'试炼结束'):'至善试炼');
   text($('trLabel'),done?titleHero(r)+'　/　挑战码 '+r.code:'九龙湖　/　异能对决　·　四场连战');
   text($('trSetup'),saved?'返回':'选人');
   if(done){
     report(r,n,champ);focus('trReplay');redraw();return;
   }
   const hero=getSchool(r.hero),enemy=getSchool(now.id);
   $('trId').innerHTML=`<span style="color:${hero.color}">${icon(hero.id)}<b>${hero.name}</b></span>
    <small>${ranks[r.rank]} · ${losses(r)?'重试已用':'可重试一次'}</small>`;
   text($('trCode'),'挑战码 '+r.code);
   entry.value=r.code;
   $('trToday').setAttribute('aria-pressed',String(todayCode()===r.code));
   text($('trDanger'),enemy.name+'　/　'+enemy.type);
   text($('trEnemy'),now.loadout.length?now.loadout.map(id=>byId[id].name+' · '+byId[id].detail).join(' '):hint[enemy.id]);
   text($('trPrompt'),retry?(last&&!last.won?'再试一次':'从本场开始'):stepText(n)+' · 选一项强化');
   $('trSwap').hidden=retry;
   $('trSwap').disabled=r.redraw>=0;
   text($('trSwap'),r.redraw<0?'换一组　1/1':'已换过');
   $('trCards').hidden=retry;
   $('trCards').innerHTML=offers(r,plan).map(card).join('');
   const stock=$('trStock');stock.hidden=!r.picks.length;
   if(r.picks.length)stock.innerHTML='<small>已选</small>'+chips(r.picks,retry);
   stock.classList.toggle('tr-detail',retry);
   text($('trLegend'),last?(last.won?stepText(n-1)+'胜利　+'+legScore(last)+' 分':'上一场落败　·　已保留本场强化')+'　/　累计 '+total(r)+' 分':
     '单局决胜，每场回满生命。强化保留到本轮结束。'+(book.best[r.rank]?' 本档最佳 '+book.best[r.rank]+' 分。':''));
   text($('trTips'),retry?'本场从头开始，原来的对手和强化保留。':saved?'退出会保留进度。暂停时能查看每项强化。':
      '和朋友用同一个六位挑战码，会抽到相同的对手和选项。');
   $('trBegin').disabled=!retry;
   text($('trBegin'),retry?'重新开战':'先选强化');
   if(retry)focus('trBegin');else $('trCards').firstElementChild.focus({preventScroll:true});
   redraw();
 }
 function report(r,n,champ){
   $('trTotal').innerHTML=`<div><b>${total(r)}</b><span>本轮得分</span></div><div><b>${n}/4</b><span>过关</span></div>
    <div><b>${r.history.reduce((v,x)=>v+x.triggers,0)}</b><span>强化触发</span></div><div><b>${book.best[r.rank]}</b><span>${high?'本档新高':'本档最佳'}</span></div>`;
   let at=0;
   const list=course(r.code).opponents;
   $('trRows').innerHTML=r.history.map((h,i)=>{
     const s=getSchool(list[at].id);
     const row=`<div><span style="color:${s.color}">${icon(s.id)}${s.name}</span><b>${h.won?'胜':'负'}</b><small>${h.seconds} 秒</small>
      <small>${h.hp} ∶ ${h.enemy}</small><strong>+${legScore(h)}</strong>
      ${h.film?'<button data-tr-watch="'+i+'">回放</button>':'<span></span>'}</div>`;
     if(h.won)at++;
     return row;
   }).join('');
   $('trBuild').innerHTML=chips(r.picks,false);
   text($('trExplain'),(champ&&!losses(r)?'全程未败，额外 100 分。':'')+'每胜一场得 300 分，剩余生命和剩余秒数每点加 2 分。闪身、打断、追击合计最多再加 120 分。');
 }

 function pick(id){
   if(pendingConfirm||!offers(run).includes(id))return;
   if(!book.pending&&entry.value!==run.code){say('挑战码改过了。请先点「使用」查看对应的对手和选项。');return}
   say();selection=id;
   for(const b of $('trCards').children)b.setAttribute('aria-pressed',String(b.dataset.trCard===id));
   $('trBegin').disabled=false;
   text($('trBegin'),'带上「'+byId[id].name+'」开战');
 }
 function launchLeg(){
   if(dialog.dataset.view!=='trial'||pendingConfirm||finished(run))return;
   if(!resumeReady(run)&&!accept(run,selection))return;
   const g=startLeg(run);
   if(!g)return;
   book.pending=run;save();launch(g);
 }
 function field(g){
   const on=!!g?.trial;
   dialog.classList.toggle('tr-battle',on);
   live=[];notice=null;
   $('trRack').hidden=$('trPaused').hidden=!on;$('trCall').hidden=true;
   if(!on)return;
   const [me,enemy]=g.fighters;
   const owned=me.traits.ids;
   $('trRack').innerHTML=chips(owned);
   for(let i=0;i<owned.length;i++){
     const el=$('trRack').children[i];
     live.push({el,label:el.lastElementChild,id:owned[i],count:0,until:-1});
   }
   $('trPaused').innerHTML=`<div>${stepText(g.trial.index)} · ${g.trial.code}　/　当前强化</div>${chips(owned,true)}`+
     (enemy.traits.ids.length?'<div>对手强化</div>'+chips(enemy.traits.ids,true):'');
 }
 function tick(g){
   const me=g.fighters[0];
   for(const item of live){
     const count=me.traits.triggered[item.id]||0;
     if(count!==item.count){item.count=count;item.until=g.clock+37}
     item.el.classList.toggle('hot',item.until>g.clock);
     text(item.label,gauge(g,me,item.id));
   }
   const node=$('trCall');
   let latest;
   for(let j=g.events.length-1;j>=0;j--){
     const ev=g.events[j];
     if(g.clock-ev.t>58)break;
     if(ev.tag==='relic'){latest=ev;break}
   }
   if(canShed(me)&&!me.cd[4]&&g.stage==='live'){
     text(node,'破茧 · 可以闪身解控');node.style.setProperty('--tr','#94e7ff');node.hidden=false;notice=null;return;
   }
   node.hidden=!latest||g.stage!=='live';
   if(!node.hidden&&notice!==latest){
     notice=latest;
     const r=byId[latest.relic];
     text(node,(latest.n?'对手 · ':'')+r.name+(latest.value?'  +'+latest.value:''));
     node.style.setProperty('--tr',paths[r.path].color);
   }
 }
 function settle(g){
   if(!g.stored&&finishLeg(book,run,g)){
     high=!!g.trial.record;save();
   }
   if(g.stage==='done')show();
 }
 function change(code){
   if(book.pending||finished(run))return;
   const offer=newRun(run,code);if(!offer){say('请输入六位数字，例如 '+todayCode());focus('trNumber');return}
   run=offer;show();
 }
 function confirm(on){
   pendingConfirm=on;
   $('trConfirm').hidden=!on;$('trPlay').hidden=on;$('trBrief').hidden=on;
   if(on)focus('trKeep');else focus('trAbandon');
 }
 function key(e){
   if(e.code==='Escape'){
     if(pendingConfirm)confirm(false);else setup();
     return;
   }
   if(e.target===entry){if(e.code==='Enter')change(entry.value);return}
   if(pendingConfirm)return;
   if(/^(Digit|Numpad)[123]$/.test(e.code)){
     const b=$('trCards').children[Number(e.code.at(-1))-1];
     if(b&&!finished(run)){pick(b.dataset.trCard);b.focus({preventScroll:true})}
   }else if(e.code==='Enter'&&!finished(run)){
     if(e.target?.dataset.trCard&&!selection)pick(e.target.dataset.trCard);
     else launchLeg();
   }else if(e.code==='KeyR'&&!finished(run)&&!resumeReady(run))$('trSwap').click();
 }
 $('trCards').onclick=e=>{
   const el=e.target.closest('[data-tr-card]');if(el)pick(el.dataset.trCard);
 };
 $('trBegin').onclick=launchLeg;
 $('trWatch').onclick=()=>watch(run.history.at(-1)?.film);
 $('trLast').onclick=()=>{if(!book.pending&&book.last){run=book.last;high=false;show()}};
 $('trRows').onclick=e=>{
   const b=e.target.closest?.('[data-tr-watch]');if(b)watch(run.history[Number(b.dataset.trWatch)]?.film);
 };
 $('trSwap').onclick=()=>{
   if(replace(run)){
     book.pending=run;save();show();
   }
 };
 $('trAbandon').onclick=()=>confirm(true);
 $('trKeep').onclick=()=>confirm(false);
 $('trDiscard').onclick=()=>{
   if(!pendingConfirm)return;
   book.pending=null;save();open();
 };
 $('trLeave').onclick=leave;$('trSetup').onclick=()=>setup();
 $('trToday').onclick=()=>change(todayCode());
 $('trUse').onclick=()=>change(entry.value);
 $('trMix').onclick=()=>change(rollCode());
 entry.oninput=()=>{
   entry.value=entry.value.replace(/[^0-9]/g,'').slice(0,6);
   const changed=entry.value!==run.code;
   say(changed?'点击「使用」或按回车切换到这组挑战。':'');
   $('trBegin').disabled=changed||!selection;
   $('trSwap').disabled=changed||run.redraw>=0;
 };
 entry.onfocus=()=>entry.select();
 $('trReplay').onclick=()=>{run=newRun(run,run.code);high=false;show()};
 $('trOther').onclick=()=>{run=newRun(run,rollCode());high=false;show()};
 button.onclick=()=>open();
 return {menu,field,tick,settle,key,open,get run(){return run}};
}
