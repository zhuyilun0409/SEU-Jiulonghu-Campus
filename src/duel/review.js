import html from './review.html';
import css from './review.css';
import {unpack,playback} from './playback.js';
import {getSchool,hz} from './powers.js';
const rates=[.25,.5,1,1.5,2],lenses=['我方','侧场','对手'];
const time=n=>Math.floor(n/3600)+':'+String(Math.floor(n/60)%60).padStart(2,'0');
const set=(el,s)=>{if(el.textContent!==s)el.textContent=s};
export function reviewRoom({$,state,dialog,ui,trial,redraw,sounds,arena,notify}){
 state.lastDuel=state.lastDuel?.v===1?unpack(state.lastDuel):null;
 state.lastPairDuel=state.lastPairDuel?.v===2?unpack(state.lastPairDuel):null;
 const style=document.createElement('style');style.textContent=css;document.head.append(style);
 $('duelPlay').insertAdjacentHTML('afterend',html);
 $('duelReplay').insertAdjacentHTML('beforebegin','<button id="duelWatch" hidden>本场回放</button>');
 const host=$('duelViewer'),bar=$('dfBar'),button=$('dfGo'),marker=$('dfCue');
 const count=$('dfInfo'),top=$('dfTitle');
 let player,view,active=false,hide=false,rate=2,lens=0,part=0,back='',origin;
 const focus=()=>dialog.focus({preventScroll:true});
 function menu(){
   $('duelLast')?.remove();
   const clip=state.lastDuel;
   if(!clip)return;
   const launch=document.createElement('button');
   launch.id='duelLast';launch.textContent='上场回放';
   launch.onclick=()=>start(clip);
   $('duelHistory').append(launch);
 }
 function clean(flag=false){
   hide=flag;dialog.classList.toggle('df-clean',hide);focus();
 }
 function run(flag){
   if(!player)return;
   if(flag&&view.clock>=player.end)seek(0,false);
   active=flag;
   dialog.dataset.moving=String(flag);
   set(button,flag?'暂停':view.clock>=player.end?'重播':'播放');redraw();
 }
 function speed(){
   set($('dfSpeed'),rates[rate]+'×');
   $('dfSpeed').setAttribute('aria-label','切换倍速，目前 '+rates[rate]+' 倍');
 }
 function camera(){
   set($('dfLens'),'机位 · '+(view?.localPair?['1P','侧场','2P']:lenses)[lens]);redraw();
 }
 function start(clip){
   if(!dialog.open||player||!clip)return;
   const tape=playback(clip);
   if(!tape){notify('旧回放和当前招式规则不一致');return}
   player=tape;back=dialog.dataset.view;origin=document.activeElement;
   view=tape.state;part=0;lens=view.localPair?1:0;rate=2;
   host.hidden=false;
   ui.play(view);trial.field(view);ui.view('film');clean();speed();camera();
   set(top,(view.localPair?'同屏回放':clip.build?'试炼 '+(clip.leg+1)+'/4':'异能回放')+'　'+getSchool(clip.hero).name+' 对 '+getSchool(clip.rival).name);
   bar.max=String(tape.end);
   $('dfMarks').innerHTML=tape.marks.map(m=>
     `<i data-tone="${m.weight}" style="left:${(100*m.tick/tape.end).toFixed(3)}%"></i>`).join('');
   run(true);refresh();
 }
 function quit(){
   if(!player)return;
   player=view=null;active=false;host.hidden=true;hide=false;
   dialog.classList.remove('df-clean');delete dialog.dataset.moving;
   $('dfMarks').replaceChildren();
   trial.field(null);ui.view(back);
   if(dialog.open&&origin?.isConnected)origin.focus({preventScroll:true});
   origin=null;redraw();
 }
 function seek(target,stop=true){
   if(!player)return;
   view=player.seek(target);part=0;
   for(const e of view.events)e.heard=true;
   if(stop)run(false);
   refresh();redraw();
 }
 function refresh(){
   const tick=view.clock;
   if(+bar.value!==tick)bar.value=String(tick);
   if(tick>=player.end&&active){run(false);if(hide)clean()}
   set(count,time(tick)+' / '+time(player.end));
   let previous;
   for(const m of player.marks){if(m.tick>tick)break;previous=m}
   const cue=previous&&tick-previous.tick<73?previous.caption:'';
   set(marker,tick===player.end?'回放结束':(view.trial?'至善试炼':'第 '+view.round+' 局')+
    (cue?'　·　'+cue:'')+(active?'':'　·　'+(tick/hz).toFixed(2)+'s'));
   bar.style.setProperty('--seek',100*tick/player.end+'%');
 }
 function frame(dt){
   const step=active?dt*rates[rate]:0;
   if(step){
     part+=step*hz;const whole=Math.floor(part);part-=whole;
     if(whole){
       view=player.seek(view.clock+whole);
       for(const e of view.events){
         if(!e.heard&&view.clock-e.t<12&&rates[rate]<=1.5)sounds.duel(e);
         e.heard=true;
       }
     }
   }
   const stage=arena();
   stage.render(view,step,false,lens);ui.frame(view,stage.camera,lens);
   if(view.trial)trial.tick(view);
   refresh();
 }
 function jump(side){
   if(!player)return;
   seek(player.jump(side));
 }
 const actions={
  Space:()=>run(!active),KeyP:()=>run(!active),KeyR:()=>{seek(0);run(true)},
  ArrowLeft:()=>jump(-1),ArrowRight:()=>jump(1),
  Comma:()=>seek(view.clock-1),Period:()=>seek(view.clock+1),
  KeyH:()=>clean(!hide),KeyV:()=>{lens=(lens+1)%lenses.length;camera()},
  KeyF:()=>$('duelFreeze').click(),KeyX:()=>{rate=(rate+1)%rates.length;speed()},
  Escape:()=>{if(hide)clean();else quit()}
 };
 function key(e){
   if(!player)return;
   const fn=actions[e.code];if(!fn)return;
   e.preventDefault();
   if(!e.repeat||e.code==='Comma'||e.code==='Period')fn();
 }
 const blur=()=>{if(player&&active)run(false)};
 addEventListener('blur',blur);document.addEventListener('visibilitychange',()=>{if(document.hidden)blur()});
 $('dfExit').onclick=quit;
 button.onclick=actions.Space;
 $('dfPrev').onclick=actions.ArrowLeft;$('dfNext').onclick=actions.ArrowRight;
 $('dfClean').onclick=actions.KeyH;$('dfLens').onclick=actions.KeyV;
 $('dfSpeed').onclick=actions.KeyX;$('dfFreeze').onclick=actions.KeyF;
 $('duelWatch').onclick=()=>start(dialog.classList.contains('sdActive')?state.lastPairDuel:state.lastDuel);
 bar.onpointerdown=()=>run(false);bar.oninput=()=>seek(+bar.value);
 host.addEventListener('click',e=>{if(hide&&e.target===host)clean()});
 return {start,quit,menu,frame,key,run,get state(){return view},get showing(){return !!player},get active(){return active}};
}
