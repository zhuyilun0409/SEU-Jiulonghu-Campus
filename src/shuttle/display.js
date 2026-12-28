import {sweet,shots,modes,pointLimit,pointNames,windowNow} from './model.js';
import {limit} from './flight.js';
import {alias} from './menu.js';

const labels=[['Q','W','E','A','空格'],['U','I','O','J','回车']];
const hot=[['KeyQ','KeyW','KeyE','KeyA','Space'],['KeyU','KeyI','KeyO','KeyJ','Enter']];
const names=['高远','吊球','扣杀','斜线','扑救'];
const paths=['M4 25 Q25 -18 46 20','M4 25 Q26 1 32 25','M4 4 L39 25','M4 22 L40 9 M34 4 L43 8 37 16','M6 23 L21 23 M12 17 L26 17 M19 11 L32 11 M32 5 L43 12 35 22'];
const write=(el,s)=>{if(el.textContent!==s)el.textContent=s};
function toggle(el,key,v){if(el.classList.contains(key)!==v)el.classList.toggle(key,v)}
export function display({$,network},press,pause){
 const hud=$('birdHud'),notice=$('bfNotice'),call=$('bfCall'),pads=$('bfInputs');
 let local,me=0;
 const controls=labels.map((keys,i)=>{
   const unit=document.createElement('section');unit.className='bfControls';unit.dataset.bfUnit=i;
   unit.innerHTML=`<div class="bfSignal"><b></b><span></span><div><i></i><u></u></div></div>`+
     keys.map((k,j)=>`<button data-bf-key="${j+1}"><svg viewBox="0 0 50 29" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[j]}"/></svg><span>${names[j]}</span><kbd>${k}</kbd></button>`).join('');
   pads.append(unit);
   const buttons=[...unit.querySelectorAll('button')];
   buttons.forEach((b,j)=>{
     const send=()=>press(local?i:me,j+1);
     b.onpointerdown=e=>{if(e.button===0){e.preventDefault();send()}};
     b.onclick=e=>{if(e.detail===0)send()};
     b.oncontextmenu=e=>e.preventDefault();
   });
   return {unit,buttons,text:unit.querySelector('span'),name:unit.querySelector('b'),timing:unit.querySelector('i'),pin:unit.querySelector('u')};
 });
 const seats=[0,1].map(i=>{
   const panel=$('bfSeat'+i),pin=$('bfMark'+i);
   return {panel,pin,energy:panel.querySelector('i'),score:panel.querySelector('strong'),name:panel.querySelector('b')};
 });
 const name=i=>alias(i,local,network,me);
 function start(pair,side){
   local=pair;me=side;
   hud.classList.toggle('bfTwin',local);
   controls[1].unit.hidden=!local;
   controls[0].unit.dataset.bfColor=local?0:me;
   for(const [i,s] of seats.entries()){
     write(s.name,name(i));write(s.pin,name(i));
   }
   for(let j=0;j<2;j++)write(controls[j].name,name(local?j:me));
 }
 function down(e){
   if(e.altKey||e.metaKey||e.ctrlKey||e.isComposing)return false;
   if(e.repeat)return true;
   if(e.code==='Escape'||e.code==='KeyP'){pause();return true}
   const k=e.code==='NumpadEnter'?'Enter':e.code;
   for(const [i,row] of hot.entries()){
     const action=row.indexOf(k);
     if(action<0)continue;
     if(local||!i)press(local?i:me,action+1);
     return true;
   }
   return false;
 }
 $('bfPause').onclick=pause;
 function setPad(c,g,i,opening){
   const p=g.seats[i],ours=g.receiver===i,serve=g.stage==='serve',play=g.stage==='play';
   const live=ours&&!opening&&(serve||play);
   const left=play?windowNow(g):0,good=live&&play&&sweet(g);
   const plan=p.plan,locked=!!plan;
   const go=live&&play;
   const message=opening?'准备':g.stage==='point'?'回合结束':!ours?'等待来球':
     serve?'发球 '+Math.ceil((pointLimit-g.age)/60):plan?names[plan.kind]+' · 已预备':
     good?'精准出拍':left<=2?'快接球！':'选择回球';
   write(c.text,message);
   toggle(c.unit,'bfMyTurn',live);toggle(c.unit,'bfNice',!!(good||live&&plan?.clean));
   toggle(c.unit,'bfTime',go);
   const max=g.cpu&&g.rank===0?24:18;
   c.timing.style.width=(max-3)/64*100+'%';
   c.pin.style.left=limit(1-left/64,.01,1)*100+'%';
   for(const [j,b] of c.buttons.entries()){
     const chosen=j===3?p.cross:j===4?p.pulse>0:plan?.kind===j;
     toggle(b,'bfPicked',chosen);
     const off=!live||(j<3?locked:!play||j===4&&(p.cool>0||p.stamina<19));
     toggle(b,'bfOff',off&&!chosen);
     const title=j===4&&p.cool>0&&!p.pulse?(p.cool/60).toFixed(1):j===3&&p.cross?'斜线 ✓':
       j===2?(serve?'平高':play&&g.ball.cy<1.88?'平抽':p.stamina<21?'平抽':'扣杀'):names[j];
     write(b.children[1],title);
   }
 }
 function layout(rig){
   const header=$('bfLine').getBoundingClientRect().bottom;
   const pad=controls[0].unit.getBoundingClientRect();
   rig.resize(header+5,innerHeight-pad.top+5);
 }
 function update(g,side,rig,opening){
   const pts=g.stage==='point'||g.stage==='end';
   write($('bfCount'),g.relay?g.total+' / '+g.target+' 拍　·　余 '+g.lives:
     modes[g.mode]+'　·　'+(g.count?g.count+' 拍':name(g.serve)+' 发球'));
   for(let i=0;i<2;i++){
     const p=g.seats[i],c=seats[i];
     write(c.score,''+(g.relay?p.stats.returns:g.score[i]));
     c.energy.style.transform='scaleX('+p.stamina*.01+')';
     toggle(c.panel,'bfServe',g.receiver===i);
     const pos=rig.screen(p.x,2.08,p.z);
     const x=limit(pos.x,31,innerWidth-31),y=Math.max(56,pos.y);
     c.pin.style.transform=`translate3d(${Math.round(x)}px,${Math.round(y)}px,0) translate(-50%,-100%)`;
     c.pin.hidden=!!(p.swing&&g.t-p.swing.at<19||p.plan&&windowNow(g)<19||pts||opening);
   }
   for(let i=0;i<(local?2:1);i++)setPad(controls[i],g,local?i:me,opening);
   const hit=g.events.findLast(e=>e.kind==='hit');
   const show=hit&&g.t-hit.t<32;
   const text=show?name(hit.i)+' · '+(hit.clean?'精准 ':'')+(hit.crossed?'斜线':'')+shots[hit.shot]:'';
   notice.hidden=!!(opening||pts||!text);
   if(!notice.hidden){write(notice,text);toggle(notice,'bfGold',hit.clean)}
   call.hidden=!opening&&!pts;
   if(!call.hidden){
     const title=opening?'准备　'+Math.ceil(opening/60):g.relay?(g.winner===2?'默契接力完成':'还差 '+(g.target-g.total)+' 拍'):name(g.point)+' 得分';
     write(call.firstElementChild,title);
     write(call.lastElementChild,opening?name(g.serve)+' 发球　·　自动追球，按一下即可出拍':
       (pointNames[g.reason]||'得分')+'　/　'+g.count+' 拍'+(g.winner===-1?'　·　'+name(g.serve)+' 发球':''));
   }
 }
 return {start,down,layout,update};
}
