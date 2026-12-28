import {stages,rules,tint,library,supply,ladder,sides} from './rules.js';
import {lessons} from './challenge.js';
import {seatName} from './desk.js';
import {set,checked} from '../desk.js';
const {ceil,max,floor}=Math;
const clock=t=>floor(t/60)+':'+String(t%60).padStart(2,'0');
export function arenaHud($,switchGun){
 const overlay=$('baOverlay'),strip=$('baScores'),cue=$('baCue'),rack=$('baRack'),ticker=$('baTicker');
 const timer=$('baClock'),stamp=timer.children[0],tag=timer.children[1];
 const [ribbon,title,hint]=cue.children;
 let sheets=[],order=[],fast=false,names;
 const target=document.createElement('button');
 target.id='baTarget';target.onclick=()=>switchGun(-2);
 const speed=$('baFast');
 speed.onclick=()=>{fast=!fast;set(speed,fast?'观战　× 3':'观战　× 1')};
 const trialButtons=library.map((w,i)=>{
   const b=document.createElement('button');b.textContent=w.name;
   b.style.setProperty('--loot',w.color);b.setAttribute('aria-label',w.name+' · '+w.brief);
   b.onclick=()=>switchGun(i);rack.append(b);return b;
 });
 rack.append(target);
 function start(g,side,roster){
   names=roster;
   strip.textContent='';strip.classList.toggle('baFour',g.seats.length===4);
   overlay.classList.toggle('baTrial',!!g.practice);overlay.classList.toggle('baPair',!!g.localPair);
   rack.hidden=!g.practice;fast=false;
   speed.hidden=true;set(speed,'观战　× 1');
   overlay.classList.remove('baObserve');
   order=g.mode===1?[0,2,3,1]:g.seats.map(p=>p.id);
   sheets=[];
   for(const i of order){
     const p=g.seats[i],mine=!p.bot&&(g.localPair||p.id===side);
     const sheet=document.createElement('div');sheet.className='baSheet'+(mine?' baMine':'');
     sheet.style.setProperty('--seat',tint(p));
     sheet.innerHTML=`<b>${seatName(g,p)}${mine&&!g.localPair?' · 你':''}</b><strong></strong><i></i><span></span><em></em><div><u></u></div>`;
     const [name,ink,health,gun,bonus,bar]=sheet.children;
     if(names?.[i]&&!mine){
       const nick=document.createElement('small');
       nick.textContent=names[i];
       name.classList.add('baPeer');name.append(nick);name.title=seatName(g,p)+' · '+names[i];
     }
     strip.append(sheet);sheets[i]={sheet,ink,health,gun,bonus,bar:bar.firstElementChild};
   }
   ticker.hidden=true;cue.hidden=true;
   overlay.classList.remove('baViewing');
   $('baReturn').hidden=true;
 }
 function update(g,side,rig,opening,review=false){
   overlay.classList.toggle('baViewing',review);
   // LAN snapshots omit localPair. Passing undefined as the second argument
   // to classList.toggle would switch the controls off every other frame.
   const observer=!review&&!g.finish&&!g.over&&(g.people===1||!!g.localPair)&&g.seats.every(p=>p.bot||p.out);
   speed.hidden=!observer;overlay.classList.toggle('baObserve',observer);
   if(!observer)fast=false;
   $('baReturn').hidden=!review;
   const time=max(0,ceil((g.time-g.t+(g.finish?77-g.finish:0))/60));
   set(stamp,g.practice?'∞':g.overtime?'加时':clock(time));
   timer.classList.toggle('baHurry',!g.practice&&(!!g.overtime||time<=10));
   set(tag,g.practice?'试枪':g.lesson>=0?'第 '+(g.lesson+1)+' 关':rules[g.rule].name);
   const compact=innerWidth<510||innerHeight<520||g.mode!==0&&innerWidth<1180;
   const tight=compact||g.lives===7&&innerWidth<1250;
   const kills=[0,0,0,0];
   if(g.rule===1)for(const p of g.seats)kills[p.team]+=p.kos;
   for(const p of g.seats){
     const {sheet,ink,health,gun,bonus,bar}=sheets[p.id];
     sheet.classList.toggle('baOut',!!p.out);
     sheet.classList.toggle('baHit',p.flash>5);
     set(health,g.practice?p.kos+' 击飞':g.rule===1?(compact?'':'换枪 ')+kills[p.team]+' / '+ladder.length:
       tight?'★ × '+p.lives:
       '★'.repeat(p.lives)+'☆'.repeat(g.lives-p.lives));
     set(ink,p.out?'出局':p.wait?ceil(p.wait/60)+'s':p.ink+'%');
     ink.style.color=p.ink>108?'#ff7972':p.ink>61?'#ffdf6d':'#fffbea';
     const w=library[p.item];
     set(gun,w.name+(p.ammo<0||innerWidth<381?'':' ×'+p.ammo));
     const can=g.cans.some(c=>c.owner===p.id);
     set(bonus,[can?'引爆':p.cans?'汽水 '+p.cans:'汽水 '+ceil(p.fizz/60)+'s',p.dashCd?'冲 '+ceil(p.dashCd/60)+'s':'冲刺'].join(' · '));
     bar.style.transform='scaleX('+Math.min(1,p.ink/170)+')';
   }
   const banner=!review&&(opening||g.finish||g.overtime&&g.overtime<76);
   cue.hidden=!banner;
   if(banner){
     if(opening){
       set(ribbon,stages[g.stage].name+'　/　'+(g.practice?'无限弹药':lessons[g.lesson]?.title||rules[g.rule].name));
       set(title,opening>24?ceil((opening-24)/41):'开战！');
       set(hint,g.practice?'选择下方武器开始练习':g.lesson>=0?lessons[g.lesson].twist.split('。')[0]:g.rule===1?'先完成六次击飞':'瞄准身前的对手，把对手打下书梯');
     }else if(g.finish){
       set(ribbon,'本局结束');set(title,g.winner<0?'平局':g.mode===2?sides[g.winner]+'获胜':seatName(g,g.seats[g.winner])+' 获胜');
       set(hint,g.why==='ladder'?'换枪挑战完成':g.why==='time'?'时间到':'');
     }else{set(ribbon,'双方持平');set(title,'加时');set(hint,'边界收缩，击退增强')}
   }
   const event=g.log.at(-1);
   let line='';
   if(!banner&&!review){
     const p=g.seats[side];
     if(g.practice){
       line=library[p.item].brief;
       set(target,'陪练 · '+['定点','往返','跳跃'][g.dummy]);
     }
     else if(event&&g.t-event.t<112){
       const who=n=>names?.[n]?seatName(g,g.seats[n])+' '+[...names[n]].slice(0,4).join(''):seatName(g,g.seats[n]);
       line=(event.by<0?who(event.id)+' 掉出场外':who(event.by)+' 击飞 '+who(event.id))+(event.streak>1?'　×'+event.streak:'');
     }else if(g.t-p.pickAt<87)line=supply[p.got].name+'　'+supply[p.got].brief;
     else if(!g.localPair&&p.out)line='已出局　·　观战中';
     else if(g.t<166)line='失衡百分比越高，被击退得越远';
     else if(g.t<312)line='空中再跳一次，朝书页冲刺回场';
   }
   ticker.hidden=!line;if(line)set(ticker,line);
   if(g.practice)for(const [i,b] of trialButtons.entries())checked(b,g.seats[0].item===i);
 }
 return {start,update,get speed(){return fast?3:1}};
}
