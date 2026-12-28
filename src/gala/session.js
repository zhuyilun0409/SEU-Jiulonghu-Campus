import html from './desk.html';
import style from './style.css';
import {clubLink} from '../clubs/link.js';
import * as sim from './model.js';
import {options} from './rules.js';
import {record,keep} from './record.js';
import {controls} from './controls.js';
import {desk} from './desk.js';
import {world} from './world.js';
import {hud} from './hud.js';

export function installGala(){
 const css=document.createElement('style');css.textContent=style;document.head.append(css);
 document.body.insertAdjacentHTML('beforeend',html);
}
export function galaSession(ctx){
 const {$,network,state,sounds,save,redraw,prepare,resetInput}=ctx;
 const book=state.gala=record(state.gala),dialog=$('gaDesk'),panel=$('gaHud');
 let active=null,stage=null,phase='menu',ready=false,side=0,pair=false,opts,acc=0,tally=null,lastIndex=-1,heard={};
 const last=[-1,-1];
 const club=network?clubLink(ctx,'gala','派对','Gala',{
   open,finish,dialog,usePawns:false,
   update:status=>menu.update(status),
   launch(view,i,guests,rules){side=i;opts=rules;pair=false;return start(view.gala)},
   pause(view,end){
     active=view.gala;
     if(stage){stage.draw(active,0);screen.update(active)}
     show(end);
   },
   resume(view){active=view.gala;resume()}
 }):null;
 const screen=hud($),menu=desk(ctx,book,{
   leave:finish,dismiss,fill:()=>club?.fill(),
   start(o,twin){
     if(club){club.enter(o);return}
     opts=options(o);book.prefs=opts;pair=twin;save();solo();
   },
   go(){if(club)club.vote();else if(active?.over)solo();else resume()},
   change(i){
     const dual=pair;
     finish();open(dual);
     if(i!=null&&opts?.rounds===1)$('gaChoices').children[i]?.click();
   }
 });
 const playing=()=>phase==='play'&&!!active;
 const hands=controls($,playing,()=>pair,()=>active,send,pause);
 function modal(){
   if(!dialog.open)dialog.showModal();
   dialog.scrollTop=0;
   ($('gaGo').disabled?$('gaClose'):$('gaGo')).focus({preventScroll:true});
   redraw();
 }
 function open(local=false){
   if(active||dialog.open||!prepare())return;
   resetInput();pair=!club&&local===true;phase='menu';side=0;
   menu.enter(pair,club?.status());modal();
 }
 function clear(){
   hands.clear(false);resetInput();acc=0;last.fill(-1);ready=false;
   if(active&&!club)sim.reset(active);
 }
 function solo(){
   const g=sim.game(opts,Math.floor(Math.random()*4294967296),pair?2:1);
   g.localPair=pair;side=0;start(g);
 }
 function start(g){
   stage?.dispose();stage=null;clear();
   active=g;phase='play';tally=null;heard={};lastIndex=-1;
   if(dialog.open)dialog.close();
   panel.hidden=false;document.body.classList.add('gaPlaying');
   stage=world(ctx,g,side);hands.start(g);
   screen.start(g,side,club?.status().roster);
   screen.update(g);hands.draw(g,side,true);redraw();
   return true;
 }
 function show(over){
   clear();phase=over?'end':'pause';
   menu.show(active,side,tally,club?.status());modal();
 }
 function finish(){
   clear();club?.leave();phase='menu';
   if(dialog.open)dialog.close();
   stage?.dispose();stage=null;active=null;panel.hidden=true;document.body.classList.remove('gaPlaying');
   redraw();
 }
 function pause(){
   if(!playing()||active.over)return;
   if(club)club.pause();else show(false);
 }
 function resume(){
   clear();phase='play';
   if(dialog.open)dialog.close();
   layout();
 }
 function dismiss(){
   if(phase==='pause'&&!club)resume();else finish();
 }
 function layout(){
   if(stage){
     stage.layout();last.fill(-1);hands.repeat();
     if(!playing())stage.draw(active,0);
     redraw();
   }
 }
 function send(i,bits){
   if(!playing()||i&&!pair||bits===last[i])return;
   if(club){if(!club.input({keys:bits}))return}
   else sim.input(active,i,bits);
   last[i]=bits;
 }
 function keydown(e){
   if(dialog.open){
     if(e.code==='Escape'){
       if(!e.repeat&&!menu.closeHelp())dismiss();return true;
     }
     if(phase==='pause'&&e.code==='KeyP'){
       if(!e.repeat&&!menu.closeHelp())menu.primary();return true;
     }
     return false;
   }
   return playing()&&hands.down(e);
 }
 function hide(){
   if(!playing())return;
   hands.clear(true);
   if(!club||document.hidden)pause();
 }
 function sound(e){
   if(e.t-(heard[e.type]??-80)<6)return;
   heard[e.type]=e.t;sounds.gala?.(e);
 }
 function frame(dt,fresh){
   if(!active||!stage)return;
   if(fresh||!playing())dt=0;
   if(playing()){
     if(club){
       const view=club.draw(dt);
       if(!view)return;
       active=view.gala;
     }else{
       acc+=dt*60;
       while(acc>=1&&!active.over){sim.tick(active);acc--}
     }
     const next=(!club||club.live);
     if(next&&(!ready||lastIndex!==active.index)){
       last.fill(-1);hands.repeat();lastIndex=active.index;
     }
     ready=next;
     sounds.frame(dt,ctx.time(),0,false,false);
   }
   stage.draw(active,dt,sound);
   if(!playing())return;
   screen.update(active,sound);hands.draw(active,side);
   if(!club&&active.over){
     tally=keep(book,active);save();show(true);
   }
 }
 $('gaPause').onclick=pause;
 dialog.oncancel=e=>{e.preventDefault();if(!menu.closeHelp())dismiss()};
 addEventListener('resize',layout);
 addEventListener('blur',hide);document.addEventListener('visibilitychange',()=>{if(document.hidden)hide()});
 return {open,frame,finish,dialog,pause,keydown,keyup:e=>hands.up(e),
  get active(){return !!active},get game(){return active},get world(){return stage},get side(){return side},
  get phase(){return phase},get ready(){return ready},get pair(){return pair}};
}
