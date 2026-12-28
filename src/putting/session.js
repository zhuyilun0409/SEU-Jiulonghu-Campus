import html from './session.html';
import css from './style.css';
import {holes} from './course.js';
import {selection,recap,id2,text} from './desk.js';
import {roundOf,stepRound,packet,aimTo,hit,forceTo,raceTime,limit} from './round.js';
import {ledger,resumeTour,recordHole,holeMessage} from './records.js';
import {puttingWorld} from './world.js';
import {clubLink} from '../clubs/link.js';

const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
const codes=new Map([['KeyA',-1],['ArrowLeft',-1],['KeyD',1],['ArrowRight',1],['KeyW',2],['ArrowUp',2],['KeyS',-2],['ArrowDown',-2]]);
export function installPutting(){
 const style=document.createElement('style');style.textContent=css;document.head.append(style);
 document.body.insertAdjacentHTML('beforeend',html);
}
export function puttingSession(ctx){
 const {$,state,sounds,resetInput,redraw,save}=ctx;
 const book=state.putting=ledger(state.putting);
 const dialog=$('puttDoor'),hud=$('puttHud'),surface=$('pgOverlay'),dock=$('pgDock');
 const power=$('pgPower'),strike=$('pgStrike'),ribbon=$('pgRibbon'),drag=$('pgDrag');
 const held=new Map(),aim={angle:0,power:70,long:false};
 let side=0,world,game=null,phase='pick',view=false,part=0,t=0,wait=0,pull=null,stamp='',record=false,help=0;
 const club=ctx.network?clubLink(ctx,'putting','推杆','Putt',{
   open,finish,dialog,
   update(status){
     if(phase==='pick')desk.open(status);
     else if(phase!=='play'&&game)recap($,game,side,false,status);
   },
   launch(pair,index){side=index;return start(pair.putting)},
   pause(pair){game=pair.putting;paint();report()},
   resume(pair){game=pair.putting;resume()}
 }):null;
 const desk=selection({$,book,online:!!club,redraw,start(course,keep){
   if(club){club.enter({course});return}
   start(keep?resumeTour(book):roundOf(course));
 }});
 function show(mode){
   phase=mode;
   $('pgWelcome').hidden=mode!=='pick';$('pgReport').hidden=mode==='pick';
   if(!dialog.open)dialog.showModal();
   dialog.scrollTop=0;
   const b=$(mode==='pick'?'pgEnter':'pgContinue');
   (b.disabled?$('pgClose'):b).focus({preventScroll:true});
   redraw();
 }
 function open(){
   if(game||dialog.open||!ctx.prepare())return;
   resetInput();
   if(book.pending&&!club)desk.choose(3);
   desk.open(club?.status());show('pick');
 }
 function clear(){
   held.clear();resetInput();pull=null;drag.hidden=true;
   wait=0;
 }
 function finish(){
   clear();club?.leave();hud.hidden=true;phase='pick';
   if(dialog.open)dialog.close();
   document.body.classList.remove('pgPlaying');
   if(world)world.dispose();
   world=game=null;
   if(!club)save();
   redraw();
 }
 function layout(){
   if(!world||hud.hidden)return;
   world.layout($('pgTop').getBoundingClientRect().bottom+6,dock.getBoundingClientRect().top-7,view);
   redraw();
 }
 const current=()=>game?.seats[side],live=()=>!!game&&!game.over&&phase==='play'&&(!club||club.live);
 // The displayed ball can settle up to four ticks before the room copy.
 // Arm the button and the keyboard on the same confirmed frame.
 const ready=()=>{
   if(!live()||game.done||current().phase!=='aim'||wait>0)return false;
   if(!club)return true;
   const auth=club.auth?.putting;
   return auth?.id===game.id&&auth.seats[side].phase==='aim'&&auth.seats[side].shots===current().shots;
 };
 function reset(force){
   const s=current(),h=holes[game.id];aim.angle=aimTo(s,h);
   if(force)aim.power=s.shots?forceTo(s,h):h.hint;
 }
 function start(g){
   game=g;clear();stamp='';part=t=0;record=false;phase='play';help=0;
   aim.long=!club&&g.course>=4;
   world??=puttingWorld(ctx);if(dialog.open)dialog.close();
   document.body.classList.add('pgPlaying');hud.hidden=false;
   $('pgPeer').hidden=!club;paint();layout();return true;
 }
 function report(){
   clear();sounds.frame(0,ctx.time(),0,false,true);
   recap($,game,side,record,club?.status());show(game.over?'end':'pause');
 }
 function pause(){
   if(!game||phase!=='play')return;
   if(club)club.pause();else report();
 }
 function resume(){
   clear();part=0;phase='play';dialog.close();paint();layout();
 }
 function proceed(){
   if(club){club.vote();return}
   if(game.over)start(roundOf(game.course));else resume();
 }
 function dismiss(){
   if(!club&&phase==='pause')resume();else finish();
 }
 function contact(key,i){
   if(!club||i===side||key==='cup')sounds.putt(key);
 }
 function message(head,below){
   ribbon.hidden=!head;
   if(head){text($('pgFlash'),head);text($('pgDetail'),below)}
 }
 function paint(){
   const s=current(),h=holes[game.id],o=game.seats[1-side];
   const mode=[game.index,s.shots,s.phase==='aim'].join('/');
   if(stamp!==mode){
     if(s.phase==='aim'){
       reset(true);held.clear();wait=0;pull=null;drag.hidden=true;
       help=t;
     }
     stamp=mode;
   }
   text($('pgIndex'),id2(game.id));
   text($('pgName'),h.name);
   text($('pgSub'),(game.course>=4?'练习':(game.index+1)+' / '+game.order.length)+'　标准杆 '+h.par);
   text($('pgMine'),(s.leaf?'◆ ':'')+s.shots+' 杆');
   const ok=ready();
   if(club){
     text($('pgClock'),Math.ceil(Math.max(0,raceTime-game.age)/60)+' 秒');
     text($('pgTheir'),'同学　'+o.shots+' 杆'+(o.result?.made?' · 进洞':''));
   }
   const control=ok?'推杆':wait>0?'已出杆':s.phase==='aim'?'等待':s.phase==='water'?'落水':s.result?s.result.made?'进洞':'结束':'滚动中';
   text(strike,control);
   if(strike.disabled===ok){
     for(const b of [strike,power,$('pgReset'),$('pgLeft'),$('pgRight')])b.disabled=!ok;
   }
   if(Number(power.value)!==aim.power)power.value=String(aim.power);
   const v=aim.power+'%';
   if($('pgForce').textContent!==v){
     text($('pgForce'),v);power.style.setProperty('--fill',(aim.power-6)/.94+'%');
   }
   let info=h.tip;
   if(pull?.dragging)info='松开推杆，拖回起点取消';
   else if(!s.shots&&game.index===0&&t-help<4.6)info='轻点瞄准 · 向后拖动蓄力，松开推杆';
   else if(s.shots===limit-1&&!s.result)info='这是本洞最后一杆，未进洞记 10 杆';
   else if(s.phase==='water')info='落水后回到上一杆起点，不额外罚杆';
   else if(s.result)info=s.leaf&&s.result.made?'捡到了这洞的银杏叶':'第 '+(game.index+1)+' 洞 · '+holeMessage(s);
   text($('pgHint'),info);
   const countdown=club?.auth?.countdown;
   if(countdown)message(club.status().room?.state==='load'?'准备球场':String(Math.ceil(countdown/60)),'同时开球　·　每洞 55 秒');
   else if(s.result&&(game.done>26||!game.done&&s.age>34)){
     message(holeMessage(s),game.done?
       (game.index===game.order.length-1?'本场结束':'下一洞　'+holes[game.order[game.index+1]].name):
       '同学还在推杆，可以继续观战');
   }else message('');
 }

 function commit(){
   if(!ready())return;
   if(club){
     if(club.input(packet(game,side,aim.angle,aim.power)))wait=.85;
   }else hit(game,side,aim.angle,aim.power);
   held.clear();pull=null;drag.hidden=true;paint();redraw();
 }
 function rotate(v){
   if(!ready())return;
   if(Math.abs(v)===2)aim.power=clamp(aim.power+v*.5,6,100);
   else aim.angle=(aim.angle+3600+v*5)%3600;
   paint();redraw();
 }
 function hold(code,v){
   if(!ready()||held.has(code))return;
   held.set(code,{v,age:0,due:.216});rotate(v);
 }
 function keys(dt){
   for(const key of held.values()){
     key.age+=dt;
     while(key.age>=key.due){
       const speed=key.age>1.2?3:1;
       for(let i=0;i<speed;i++)rotate(key.v);
       key.due+=Math.abs(key.v)===2?.042:.023;
     }
   }
 }
 function changeView(){
   view=!view;text($('pgView'),view?'斜视':'俯视');layout();
 }
 function keydown(e){
   if(dialog.open){
     if(e.code==='Escape'){if(!e.repeat)dismiss();return true}
     if(e.code==='KeyP'&&phase==='pause'){if(!e.repeat)proceed();return true}
     return false;
   }
   if(!game||phase!=='play'||e.metaKey||e.ctrlKey||e.altKey)return false;
   if(e.repeat)return true;
   if(observe(e.code))return true;
   const delta=codes.get(e.code);
   if(delta)hold(e.code,delta);
   else if(e.code==='KeyR'&&ready()){reset(true);paint();redraw()}
   else if(['Space','Enter'].includes(e.code))commit();
   return true;
 }
 function observe(code){
   if(code==='Escape'||code==='KeyP'){pause();return true}
   if(code==='KeyV'){changeView();return true}
   return false;
 }
 function stepPull(e){
   if(pull?.id!==e.pointerId||!ready())return;
   const dx=e.clientX-pull.x,dy=e.clientY-pull.y,d=Math.hypot(dx,dy);
   if(d>11)pull.dragging=true;
   if(!pull.dragging)return;
   const length=clamp(Math.min(innerWidth,innerHeight)*.28,84,216);
   if(d>9){
     aim.angle=world.direction(-dx,-dy);
     aim.power=clamp(Math.round(d*100/length),6,100);
   }
   drag.hidden=false;
   drag.style.cssText='left:'+pull.x+'px;top:'+pull.y+'px;width:'+d+'px;transform:rotate('+Math.atan2(dy,dx)+'rad)';
   paint();redraw();
 }
 function cancel(e){
   if(e&&pull?.id!==e.pointerId)return;
   if(pull)Object.assign(aim,pull.before);
   pull=null;drag.hidden=true;redraw();
 }
 surface.onpointerdown=e=>{
   if(!ready()||pull||e.button!==0)return;
   e.preventDefault();surface.setPointerCapture(e.pointerId);
   pull={id:e.pointerId,x:e.clientX,y:e.clientY,before:{...aim},dragging:false};
 };
 surface.onpointermove=stepPull;
 surface.onpointerup=e=>{
   if(pull?.id!==e.pointerId)return;
   if(!ready()){cancel(e);return}
   stepPull(e);
   if(!pull)return;
   if(pull.dragging&&Math.hypot(e.clientX-pull.x,e.clientY-pull.y)<11){cancel(e);return}
   const fire=pull.dragging;
   if(!fire){
     const s=current(),[x,y]=world.screen(s.x,s.z),dx=e.clientX-x,dy=e.clientY-y;
     if(Math.hypot(dx,dy)>7)aim.angle=world.direction(dx,dy);
   }
   pull=null;drag.hidden=true;
   if(fire)commit();else{paint();redraw()}
 };
 surface.onpointercancel=surface.onlostpointercapture=cancel;
 for(const [el,v] of [[$('pgLeft'),-1],[$('pgRight'),1]]){
   el.onpointerdown=e=>{if(e.button!==0)return;e.preventDefault();el.setPointerCapture(e.pointerId);hold(el.id,v)};
   el.onpointerup=el.onpointercancel=el.onlostpointercapture=()=>held.delete(el.id);
   el.onclick=e=>{if(!e.detail)rotate(v)};
 }
 power.oninput=()=>{
   if(ready()){aim.power=+power.value;paint();redraw()}
 };
 strike.onclick=commit;$('pgPause').onclick=pause;$('pgClose').onclick=dismiss;
 $('pgView').onclick=changeView;$('pgReset').onclick=()=>{if(ready()){reset(true);paint();redraw()}};
 $('pgContinue').onclick=proceed;$('pgHome').onclick=finish;
 $('pgOther').onclick=()=>{
   if(!game.over&&game.course>=4){start(roundOf(game.course));return}
   const course=game.course;finish();desk.choose(course);open();
 };
 dialog.oncancel=e=>{e.preventDefault();dismiss()};
 dialog.addEventListener('close',()=>{if(!dialog.open&&phase==='pick')club?.leave()});
 const blur=()=>{if(!game)return;cancel();held.clear();if(!club)pause()};
 addEventListener('blur',blur);document.addEventListener('visibilitychange',()=>{if(document.hidden)blur()});
 addEventListener('resize',layout);
 const observer=new ResizeObserver(layout);observer.observe($('pgTop'));observer.observe(dock);
 function frame(dt,fresh){
   if(!game)return;
   if(phase==='play'){
     if(fresh)dt=0;
     t+=dt;part+=dt*60;wait=Math.max(0,wait-dt);
     keys(dt);
     if(club){game=club.draw(dt).putting;part=0}
     else{
       while(part>=1&&!game.over){
         part--;stepRound(game);
         if(game.done&&game.bank!==game.index){
           const reward=recordHole(book,game);
           record=reward?.win||game.course>=4&&reward?.improved;
           save();
         }
       }
     }
     paint();sounds.frame(dt,ctx.time(),0,false,false);
   }
   world.frame(game,side,aim,t,contact);
   if(!club&&game.over&&phase==='play')report();
 }
 return {open,dialog,frame,finish,pause,keydown,keyup:e=>held.delete(e.code),get game(){return game},get active(){return !!game},
   get busy(){return !!club||current()?.phase!=='aim'||held.size>0||!!pull},get side(){return side},get aim(){return aim},get scene(){return world}};
}
