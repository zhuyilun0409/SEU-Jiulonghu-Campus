import {routes,majors,courses,pairs,two,clock} from './curriculum.js';
import {cooldown} from './combat.js';
import {icon} from './marks.js';
import {text,lessons} from './desk.js';
function strip(el,value){
 const v=Math.min(100,Math.max(0,Math.round(100*value)))+'%';
 if(el.style.width!==v)el.style.width=v;
}
function fill(el,value){
 const v=Math.floor(Math.min(1,Math.max(0,value))*360)+'deg';
 if(el._ll!==v){el.style.setProperty('--ll-fill',v);el._ll=v}
}
function position(el,x,y){
 el.style.transform='translate3d('+Math.round(x)+'px,'+Math.round(y)+'px,0) translate(-50%,-100%)';
}
export function display($,choose){
 const hud=$('lanternHud'),root=$('llStudy'),cards=$('llCards'),alert=$('llAlert'),down=$('llDown'),bag=$('llBag');
 const cast=$('llSkill'),step=$('llStep');
 $('llPause').innerHTML=icon('pause');
 step.firstElementChild.innerHTML=icon('dash');
 $('llStep2').firstElementChild.innerHTML=icon('dash');
 cards.onclick=e=>{const b=e.target.closest('button');if(b&&!b.disabled)choose(+b.dataset.llCard,Number(b.dataset.seat||0))};
 let stamp='',stage='',name='',touch=-1;
 const seat=($id,p,title)=>{
   const holder=$($id);
   if(!p){holder.hidden=true;return null}
   holder.hidden=false;
   holder.innerHTML=`<i>${icon(majors[p.major].icon)}</i><div><b>${title}</b><em></em><div class="llBar"><i></i></div></div>`;
   const life=holder.querySelector('em'),bar=holder.querySelector('.llBar i');
   return a=>{text(life,a.hp>0?a.hp+' / '+a.max:'等救援');strip(bar,a.hp/a.max)};
 };
 let me,peer;
 function start(g,side){
   const p=g.seats[side],m=majors[p.major];
   me=seat('llSelf',p,g.localPair?'1P':m.name);peer=seat('llOther',g.seats[1-side],g.localPair?'2P':'搭档');
   hud.classList.toggle('llDual',!!g.localPair);$('llSpells2').hidden=!g.localPair;
   if(g.localPair){
     const n=majors[g.seats[1].major];
     $('llSkill2').firstElementChild.innerHTML=icon(n.icon);
     $('llSkill2').style.setProperty('--ll-tint',n.color);
   }
   name=m.skill;cast.firstElementChild.innerHTML=icon(m.icon);
   cast.style.setProperty('--ll-tint',m.color);
   stamp=stage='';root.hidden=down.hidden=alert.hidden=bag.hidden=true;
   hud.hidden=false;
 }
 function stop(){
   stamp=stage='';root.hidden=alert.hidden=down.hidden=bag.hidden=hud.hidden=true;
   cards.replaceChildren();
 }
 function coursesFor(p,dual=false){
   return p.offers.map((id,i)=>{
     const c=courses[id],mate=courses[id^1],pair=pairs[id>>1],link=!!p.c[id^1];
     return `<button data-seat="${dual?p.side:0}" data-ll-card="${i}" class="${link?'linked':''}">
       <span><kbd>${i+1+(dual?6*p.side:0)}</kbd>${dual?(p.side+1)+'P · ':''}${c.dept}</span><i>${icon(c.icon)}</i>
       <b>${c.name}</b><p>${c.text}</p>
       <small>${link?'<strong>◆ 激活 · '+pair[0]+'</strong> '+pair[1]:'搭配「'+mate.name+'」解锁'+pair[0]}</small></button>`;
   }).join('');
 }
 function study(g,p,locked){
   if(root.hidden){
     text($('llStepName'),'第 '+g.wave+' 盏灯　／　已点亮');
     text($('llStudyTip'),g.team?'各选一门，超时默认第一项':touch?'点选一门 · 思考时不计时':'按 1、2、3 或点选 · 思考时不计时');
     cards.innerHTML=g.localPair?g.seats.map(s=>coursesFor(s,true)).join(''):coursesFor(p);root.hidden=false;root.scrollTop=0;
     if(g.localPair)text($('llStudyTip'),'1P 按 1 / 2 / 3　·　2P 按 7 / 8 / 9　·　都选好后继续');
   }
   if(g.localPair){
     text($('llWait'),g.seats.map(s=>(s.side+1)+'P '+(s.picked<0?'选课中':'已选 '+courses[s.offers[s.picked]].name)).join('　　'));
     for(const b of cards.children){
       const s=g.seats[+b.dataset.seat];
       b.disabled=s.picked>=0;b.classList.toggle('picked',s.picked===+b.dataset.llCard);
     }
   }else if(g.team){
     const other=g.seats[1-p.side],said=p.picked>=0||locked;
     text($('llWait'),(said?'等搭档确认':other.picked>=0?'搭档已选好':'共同选课')+'　·　'+Math.ceil(g.wait/60)+' 秒');
     for(const [i,b] of [...cards.children].entries()){
       if(b.disabled!==said)b.disabled=said;
       b.classList.toggle('picked',i===p.picked);
     }
   }else $('llWait').textContent='';
 }
 function actions(step,cast,p,label){
   text(step.children[1],p.cd?(p.cd/60).toFixed(1):'冲刺');
   text(cast.children[1],p.charge<100?p.charge+'%':label);
   fill(step,1-p.cd/cooldown(p));fill(cast,p.charge/100);
   step.classList.toggle('llReady',p.cd===0&&!!p.hp);
   cast.classList.toggle('llReady',p.charge===100&&!!p.hp);
 }
 function pairBags(g,world,opening){
   const nodes=[bag,down];
   let x0,y0;
   for(const s of g.seats){
     const node=nodes[s.side];
     node.hidden=opening>0;if(opening)continue;
     let [x,y]=world.screen(s,s.hp?world.unit<23?2.86:2.36:1.21);
     const msg=s.hp?s.bag?' ◆ '+s.bag:'':s.revive?' 救援 '+Math.ceil(s.revive*100/60)+'%':' 等救援';
     if(s.side&&Math.abs(x0-x)<63&&Math.abs(y0-y)<26)y=y0-25;
     text(node,(s.side+1)+'P'+msg);position(node,x,y-3);
     x0=x;y0=y;
   }
 }
 function update(g,side,world,opening,locked){
   const p=g.seats[side],q=g.seats[1-side],m=routes[g.mode],boss=g.phase==='boss',b=g.foes[0];
   const coarse=matchMedia('(any-pointer:coarse)').matches;
   if(coarse!==touch){touch=coarse;text($('llMove'),touch?'拖动移动':'WASD　移动')}
   const key=g.wave+'/'+boss;
   if(stamp!==key){
     stamp=key;
     let dots=lessons(p).map(i=>`<i title="${courses[i].name}">${icon(courses[i].icon)}</i>`).join('');
     $('llLessons').innerHTML=dots;
     $('llTrack').classList.toggle('llBoss',boss);
   }
   me(p);if(q)peer(q);
   const fraction=boss?b.hp/b.max:g.light/g.target;
   text($('llTime'),clock(Math.ceil(g.remaining/60)*60));
   $('llTime').classList.toggle('urgent',g.remaining<600);
   text($('llWave'),boss?'决战':'灯 '+Math.min(m.lamps.length,g.wave+1)+' / '+m.lamps.length);
   text($('llTitle'),boss?'玄纸鳐　'+Math.ceil(100*fraction)+'%':'已送回　'+g.light+' / '+g.target);
   strip($('llProgress'),fraction);
   actions(step,cast,p,name);
   if(g.localPair)actions($('llStep2'),$('llSkill2'),q,majors[q.major].skill);
   if(g.phase==='study'&&!g.over){study(g,p,locked);return}
   if(!root.hidden){root.hidden=true;cards.replaceChildren()}
   if(g.localPair)pairBags(g,world,opening);
   else{
     bag.hidden=!p.hp||opening>0;
     down.hidden=!q||!!q.hp;
   }
   if(!g.localPair&&!bag.hidden){
     const [x,y]=world.screen(p,world.unit<23?2.86:2.36);
     const s=p.bag?'◆ '+p.bag:q?'我':'';
     text(bag,s);position(bag,x,y-3);
   }
   if(!g.localPair&&!down.hidden){
     const [x,y]=world.screen(q,1.21);
     text(down,q.revive?'救援 '+Math.ceil(q.revive*100/60)+'%':'靠近救援');position(down,x,y);
   }
   let tip=p.bag?'跟随金色箭头，送回中央灯台':boss?'避开红线，靠近纸鳐自动攻击':'拾取金色灯火，送回中央灯台';
   if(!p.hp)tip='停在原地，等待搭档救援';
   else if(q&&!q.hp)tip='到搭档的光圈里停留 1 秒';
   else if(p.charge===100&&(!p.bag||boss))tip=(touch?'点亮起的绝技':'按 E 释放「'+name+'」');
   else if(g.wave===0&&g.age<165&&!p.bag)tip='靠近纸灵，自动攻击';
   else if(g.marks.length&&!p.cd)tip=touch?'冲刺穿过红色预警区':'空格冲刺，穿过红色预警区';
   if(g.localPair)tip=(!p.hp||!q.hp)?'在倒下的搭档身边停留 1 秒':g.t<260?(touch?'分别拖动左半屏、右半屏':'1P  WASD　·　2P  方向键'):boss?'避开红线，靠近纸鳐':'拾取灯火，一起送回中央';
   text($('llHelp'),tip);
   const note=opening>0?'准备':g.age<69&&g.wave>0?boss?'玄纸鳐':'第 '+(g.wave+1)+' 盏灯':'';
   const code=note+'/'+Math.ceil(opening/60);
   if(code!==stage){
     stage=code;alert.hidden=!note;
     if(note){
       text(alert.firstElementChild,opening?String(Math.ceil(opening/60)):note);
       text(alert.lastElementChild,opening?'捡灯火，送回中央':boss?'小心扫射与落点':'带回 '+g.target+' 枚灯火');
     }
   }
 }
 return {start,stop,update};
}
