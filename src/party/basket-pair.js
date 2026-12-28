import {freshBasketInput,basketMove,basketShot,canDunk} from './basket.js';
import {duration,dribbleMoves,moveName,jumpHeight} from './basket-moves.js';
import {hoopInput} from './basket-seat.js';

export const courtID='party:basket';
export function courtHands(dialog,available){
 const root=document.createElement('div');root.id='pairCourt';
 root.innerHTML=[['E','Q','F','空格'],['K','J','L','I']].map((caps,i)=>`<div class="bcSide" data-bc-side="${i}">
   <div class="bcHead"><strong>${i+1}P</strong><span></span><small>${i?'方向键　U 冲刺':'WASD　左 Shift 冲刺'}</small><i><u></u></i></div>
   <div class="bcFloor">
     <div class="bcStick" role="group" aria-label="${i+1}P 移动"><b></b></div>
     <div class="bcMoves">${caps.map((k,j)=>`<button data-bc-move="${j+1}"><span></span><kbd>${k}</kbd></button>`).join('')}</div>
   </div></div>
   <div class="bcTag" id="bcTag${i}">${i+1}P</div>`).join('');
 dialog.querySelector('#cupPlay').append(root);
 const sides=[...root.querySelectorAll('.bcSide')].map((el,i)=>{
   const stick=el.querySelector('.bcStick'),grip=stick.firstElementChild;
   const buttons=[...el.querySelectorAll('[data-bc-move]')],port=hoopInput(i);
   let finger=null;
   stick.onpointermove=e=>{
     if(finger!==e.pointerId||!available())return;
     const r=stick.getBoundingClientRect(),size=r.width*.343;
     const x=e.clientX-r.x-r.width*.5,y=e.clientY-r.y-r.height*.5;
     const k=Math.max(size,Math.hypot(x,y)),dx=x/k,dy=y/k;
     port.steer(dx,-dy);grip.style.transform='translate('+dx*size+'px,'+dy*size+'px)';
     stick.classList.toggle('bcFast',Math.hypot(dx,dy)>.9);
   };
   stick.onpointerdown=e=>{
     if(!available()||finger!==null||e.button!==0)return;
     e.preventDefault();finger=e.pointerId;stick.setPointerCapture(finger);stick.onpointermove(e);
   };
   const rest=()=>{
     finger=null;port.steer(0,0);grip.style.transform='';stick.classList.remove('bcFast');
   };
   stick.onpointercancel=stick.onpointerup=stick.onlostpointercapture=e=>{if(finger===e.pointerId)rest()};
   for(const [j,b] of buttons.entries()){
     b.onpointerdown=e=>{
       if(!available()||e.button!==0)return;
       e.preventDefault();b.setPointerCapture(e.pointerId);
       port.hold(e.pointerId,j===3?'stop':j+1);
     };
     b.onpointerup=b.onpointercancel=b.onlostpointercapture=e=>port.release(e.pointerId);
     b.onclick=e=>{
       if(!available()||e.detail||j===3)return;
       port.hold('once',j+1);port.release('once');
     };
   }
   return {port,rest,buttons,el,head:el.querySelector('.bcHead span'),bar:el.querySelector('u'),
     tag:root.querySelector('#bcTag'+i)};
 });
 root.oncontextmenu=e=>e.preventDefault();
 return {key(e){for(const s of sides)s.port.key(e.code,e.type==='keydown'&&!e.repeat)},
   read:i=>available()?sides[i].port.read():freshBasketInput(),
   reset(){for(const s of sides){s.port.reset();s.rest()}},
   draw:(g,angles)=>draw(sides,g,angles)};
}
const label=(el,v)=>{if(el.textContent!==v)el.textContent=v};
function draw(sides,g,art){
 const b=g.ball,live=g.phase==='live';
 const screens=art.tags;
 const near=screens.every(Boolean)&&Math.abs(screens[0].x-screens[1].x)*innerWidth<152&&Math.abs(screens[0].y-screens[1].y)*innerHeight<208;
 for(const [i,seat] of sides.entries()){
   const p=g.players[i],c=g.inputs[i],screen=screens[i],own=p.hasBall;
   const loose=b.mode==='loose',shot=b.mode==='shot',shooting=shot&&b.owner===i;
   const attack=own||shooting;
   const setting=p.motion==='set',dunk=own&&canDunk(p);
   const queued=dribbleMoves.includes(p.motion)&&duration[p.motion]-p.mt<=.23;
   const kind=basketShot(p),skill=basketMove(p,c);
   const action=setting?'松手':loose?'篮板':!attack?'封盖':kind==='layup'?'上篮':kind==='float'?'抛投':'投篮';
   const status=setting?'绿区松手':p.stun?'失衡':loose?'抢板':shooting?'出手':own?'进攻':'防守';
   label(seat.head,p.tired?'回气':p.boost?'冲刺':status);
   seat.el.classList.toggle('bcBall',own);
   seat.el.classList.toggle('bcLow',p.tired||p.energy<20);
   seat.bar.style.transform='scaleX('+p.energy*.01+')';
   if(screen){
     const dir=near?(screens[0].x<=screens[1].x?!i:i)?-1:1:screen.x<0?-1:1;
     // Slide the tag out of the ball path while the shooter is airborne.
     const jump=Math.min(1,jumpHeight(p.motion,p.mt)*3);
     const shift=dir*Math.max(near?22:0,jump*Math.min(58,innerHeight*.088));
     const dt=g.elapsed-seat.previous;
     const mix=dt>=0&&dt<.12?1-Math.exp(-dt*24):1;
     seat.offset=(seat.offset||0)*(1-mix)+shift*mix;
     seat.previous=g.elapsed;
     const x=Math.round(Math.max(23,Math.min(innerWidth-23,(1+screen.x)*innerWidth*.5+seat.offset)));
     const y=Math.round(Math.max(29,(1-screen.y)*innerHeight*.5));
     seat.tag.hidden=false;seat.tag.style.transform=`translate3d(${x}px,${y}px,0) translate(-50%,-100%)`;
     seat.tag.classList.toggle('bcPossess',own);
   }else seat.tag.hidden=true;
   function mark(index,text,active,ready,hot=false){
     const button=seat.buttons[index];
     label(button.firstElementChild,text);
     button.classList.toggle('bcHeld',!!active);
     button.classList.toggle('bcMuted',!live||!ready||!!p.stun);
     button.classList.toggle('bcHot',hot&&ready&&live);
   }
   mark(0,action,c.aim,!p.cooldown&&(own?(!p.motion||setting||queued):!p.motion&&!shooting&&!b.scored&&p.energy>=(loose?8:16)),setting||own&&kind!=='jump'||loose||shot&&!shooting);
   mark(1,dunk?'扣篮':attack?'假投':'抢断',p.motion==='fake'||p.motion==='steal',dunk||!p.motion&&!p.skill&&b.mode==='held',dunk);
   mark(2,attack?(own?moveName[skill.key]:'变招'):'滑步',!!p.motion&&p.motion!=='fake'&&dribbleMoves.includes(p.motion),!p.motion&&b.mode==='held'&&!p.skill&&p.energy>=skill.cost);
   mark(3,'急停',c.brake,true);
 }
}
