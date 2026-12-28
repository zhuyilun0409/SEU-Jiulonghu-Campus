import html from './session.html';
import css from './style.css';
import {clubLink} from '../clubs/link.js';
import {watchRound,enquire,stepWatch,timeLeft,samePlace,spot} from './watch.js';
import {hintKey,clearKey} from './zones.js';
import {sites,caption,clue} from './sites.js';
import {logbook,unread,dateSeed,remember,closeShift} from './ledger.js';
import {selection,recap,text} from './desk.js';
import {lens} from './lens.js';

export function installWatch(){
 const style=document.createElement('style');style.textContent=css;document.head.append(style);
 document.body.insertAdjacentHTML('beforeend',html);
}
const pad=n=>String(n).padStart(2,'0');
export function watchSession(ctx){
 const {$,state,sounds,save,redraw,resetInput}=ctx;
 const book=state.nightwatch=logbook(state.nightwatch);
 const hud=$('watchHud'),dialog=$('watchDoor'),counter=$('nwCountdown'),clock=$('nwClock');
 const feedback=$('nwFeedback'),clean=$('nwClean'),hint=$('nwHint'),progress=$('nwProgress');
 let side=0,game=null,view=null,phase='pick',part=0,added=0,record=false,event=0,station=-1,saved=0;
 const club=ctx.network?clubLink(ctx,'nightwatch','夜巡','Watch',{
   open,finish,dialog,
   update(status){
     if(phase==='pick')desk.open(status);
     else if(phase!=='play'&&game)recap($,game,status,false,0);
   },
   launch(pair,index){side=index;return start(pair.watch)},
   pause(pair){game=pair.watch;paint();report()},
   resume(pair){game=pair.watch;resume()}
 }):null;
 const desk=selection($,book,!!club,(mode,focus)=>{
   if(club){club.enter({mode:1});return}
   playSolo(mode,focus);
 },redraw);
 function show(mode){
   phase=mode;$('nwSetup').hidden=mode!=='pick';$('nwResult').hidden=mode==='pick';
   if(!dialog.open)dialog.showModal();
   dialog.scrollTop=0;
   const b=$(mode==='pick'?'nwStart':'nwResume');
   (b.disabled?$('nwClose'):b).focus({preventScroll:true});
   redraw();
 }
 function open(){
   if(game||dialog.open||!ctx.prepare())return;
   resetInput();desk.open(club?.status());show('pick');
 }
 const live=()=>!!game&&phase==='play'&&samePlace(game,game.stage)&&
   (!club||club.live&&samePlace(club.auth.watch,game.stage));
 function playSolo(mode,focus){
   return start(watchRound(mode,mode===2?dateSeed():Math.floor(Math.random()*4294967296),false,focus,unread(book)));
 }
 function start(g){
   resetInput();game=g;phase='play';station=-1;event=part=added=saved=0;record=false;
   if(dialog.open)dialog.close();
   document.body.classList.add('nwPlaying');hud.hidden=false;
   view??=lens(ctx,submit,live);view.restart();
   $('nwMark').hidden=!club;
   progress.replaceChildren(...g.route.map(()=>document.createElement('i')));
   sounds.frame(0,ctx.time(),0,false,true);
   paint();redraw();return true;
 }
 function finish(){
   resetInput();club?.leave();phase='pick';hud.hidden=true;
   if(dialog.open)dialog.close();
   document.body.classList.remove('nwPlaying');
   view?.dispose();view=null;game=null;
   if(!club)save();
   redraw();
 }
 function report(){
   view.release();resetInput();sounds.frame(0,ctx.time(),0,false,true);
   if(!club&&game.over){record=closeShift(book,game);save()}
   recap($,game,club?.status(),record,added);show(game.over?'end':'pause');
 }
 function pause(){
   if(!game||phase!=='play')return;
   if(club)club.pause();else report();
 }
 function resume(){
   resetInput();part=0;phase='play';if(dialog.open)dialog.close();paint();redraw();
 }
 function proceed(){
   if(club){club.vote();return}
   if(game.over)playSolo(game.mode,game.focus);else resume();
 }
 function dismiss(){if(phase==='pause'&&!club)resume();else finish()}
 function submit(keys){
   if(!live()||keys===clearKey&&game.time===-1)return;
   const x=game.stage;
   if(club)club.input({keys,x});
   else{enquire(game,0,keys,x);paint()}
   redraw();
 }
 function readout(s,type=''){
   text(feedback,s);if(feedback.dataset.state!==type)feedback.dataset.state=type;
 }
 function paint(){
   const g=game,t=timeLeft(g),id=spot(g),s=sites[id];
   if(station!==g.stage){
     station=g.stage;
     text($('nwIndex'),pad(station+1));
     text($('nwSpot'),s.name);
     text($('nwFloor'),(s.level?'三楼 B303':'二楼')+'　/　共 '+g.route.length+' 站');
     clean.hidden=g.time<0;
     if(station)sounds.paper();
   }
   view.update(g,side);
   const on=live();
   const count=club?.auth?.countdown;
   counter.hidden=!club||club.live||g.over||phase!=='play';
   if(!counter.hidden)text(counter,count?'一起巡查　'+Math.ceil(count/60):'等待搭档');
   clean.disabled=!on||!!g.found;hint.disabled=!on||g.hint!==-1;
   for(let i=0;i<progress.childElementCount;i++){
     const el=progress.children[i],next=i<g.pass?'done':i===station?'here':'';
     if(el.className!==next)el.className=next;
   }
   text(clock,t==null?'不限时':pad(Math.floor(t/60))+':'+pad(t%60));clock.classList.toggle('low',t!=null&&t<=15);
   text($('nwPoints'),club?'我 '+g.contrib[side]+'　友 '+g.contrib[1-side]:t==null?'已发现 '+g.reports.length:g.points+' 分');
   const a=g.last;
   if(g.events!==event){
     event=g.events;
     if(a?.type==='spot'||a?.type==='clear')sounds.confirm();
     else if(a?.type==='hint')sounds.paper();
   }
   if(!club&&g.reports.length!==saved){
     saved=g.reports.length;
     const fresh=remember(book,g);
     if(fresh){added+=fresh;save()}
   }
   if(a?.type==='miss'&&g.tick-a.at<72){
     readout((club&&a.who!==side?'搭档误报':a.x==null?'还有变化，再找一找':'这里没有变化')+(t==null?'':'　−4 秒'),'bad');
   }else if(a&&['spot','clear'].includes(a.type)&&(g.wait||g.tick-a.at<130)){
     readout((club&&a.who!==side?'搭档发现　':'')+(a.type==='spot'?caption(a.id):'确认正常')+(g.wait?'　✓':'　·　还有一处'),'hit');
   }else if(g.hint>=0){
     readout((t==null?'线索　':'线索 −6 秒　')+(g.hint===32?'这里和交接照一致。':clue(g.hint)),'help');
   }else if(g.found)readout('已找到一处，还有一处变化。');
   else if(view.zoom>1)readout('拖动画面继续查看，点一下报告变化。');
   else if(view.twin)readout(t==null?'上图是交接照，在下图点出一处变化。':'比对上图，在下图点出变化。相同就「确认正常」。');
   else if(t==null)readout('按住「对照」看交接照，松开后点出一处变化。');
   else readout(club?'点变化共同上报，标记后点画面可以提醒搭档。':'点出变化。两张图完全相同就「确认正常」。');
 }
 function keydown(e){
   if(!game||phase!=='play')return false;
   const c=e.code;
   if(e.metaKey||e.altKey||e.ctrlKey)return false;
   if(e.repeat&&!c.startsWith('Arrow'))return true;
   if(c==='Escape'||c==='KeyP')pause();
   else if(c==='KeyH')submit(hintKey);
   else if(c==='Enter'||c==='NumpadEnter')submit(clearKey);
   else return view.keydown(c);
   return true;
 }
 function frame(dt,fresh){
   if(!game||phase!=='play')return;
   if(fresh)dt=0;
   // Never expose the next photo before the host accepts input on it.
   // A predicted clock can change the photo a few ticks too early.
   if(club)game=club.draw(0).watch;
   else{
     part+=dt*60;
     while(part>=1&&!game.over){part--;stepWatch(game)}
   }
   paint();
   if(!club&&game.over)report();
 }
 hint.onclick=()=>submit(hintKey);clean.onclick=()=>submit(clearKey);
 $('nwPause').onclick=pause;$('nwClose').onclick=dismiss;$('nwResume').onclick=proceed;$('nwQuit').onclick=finish;
 $('nwMore').onclick=()=>{finish();open()};
 dialog.oncancel=e=>{e.preventDefault();dismiss()};
 dialog.addEventListener('close',()=>{if(!dialog.open&&phase==='pick')club?.leave()});
 function blur(){
   if(!game||phase!=='play')return;
   view.release();if(!club)pause();
 }
 addEventListener('blur',blur);document.addEventListener('visibilitychange',()=>{if(document.hidden)blur()});
 return {open,finish,dialog,keydown,keyup:e=>view?.keyup(e.code),frame,pause,
   get active(){return !!game},get game(){return game},get side(){return side},get draws(){return view?.draws??0}};
}
