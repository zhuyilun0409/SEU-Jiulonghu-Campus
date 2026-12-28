import {official,inMeet} from '../field-day/model.js';
import css from './style.css';
import markup from './menu.html';
import {courtWorld} from './world.js';
import {display} from './display.js';
import {match} from './model.js';
import {pointBook} from './tape.js';
import {pointReview} from './review.js';
import {record,saveRound} from './record.js';
import {menus,recap} from './menu.js';
import {clubLink} from '../clubs/link.js';
import {versusRecord} from '../together.js';

export function installShuttle(){
 const node=document.createElement('style');node.textContent=css;document.head.append(node);
 document.body.insertAdjacentHTML('beforeend',markup);
}
export function shuttleSession(ctx){
 const {$,state,network,sounds,resetInput,save,redraw}=ctx;
 const book=state.shuttle=record(state.shuttle);
 const dialog=$('birdDesk'),hud=$('birdHud');
 let game=null,world=null,local=false,phase='menu',side=0,opts,age=0,opening=0,heard=0;
 const club=network?clubLink(ctx,'shuttle','羽球','Flight',{
   open,finish,dialog,
   update(status){
     if(phase==='menu')menu.setup(status);
     else if(game&&phase!=='play')recap(ctx,game,status,side);
   },
   launch(state,index,guest,options){
     side=index;opts=options;
     return start(state.rally,guest);
   },
   pause(pair){game=pair.rally;world?.draw(game,0);stop()},
   resume(pair){game=pair.rally;resume()}
 }):null;
 const menu=menus(ctx,book,(v,twin)=>{
   opts=v;local=twin&&!network;
   if(club)club.enter({mode:v.mode});else solo();
 });
 const ui=display(ctx,input,pause);
 let tape;
 const review=pointReview(ctx,()=>{ui.layout(world.rig);stop()});
 function show(key){
   phase=key;
   if(!dialog.open)dialog.showModal();
   dialog.scrollTop=0;
   ($('bfGo').disabled?$('bfClose'):$('bfGo')).focus({preventScroll:true});
   redraw();
 }
 function open(twin=false){
   if(game||dialog.open||!ctx.prepare())return;
   local=!network&&twin===true;
   resetInput();menu.setup(club?.status(),local);show('menu');
 }
 function league(){
   open(true);if(!dialog.open||!local||game)return false;
   opts={mode:0,rank:1};solo();return true;
 }
 function finish(){
   review.reset();tape=null;
   club?.leave();
   if(dialog.open)dialog.close();
   hud.hidden=true;document.body.classList.remove('bfPlaying');
   world?.dispose();world=game=null;age=side=0;
   phase='menu';resetInput();redraw();
 }
 function layout(){
   if(!world||hud.hidden)return;
   if(phase==='review'){review.layout();return}
   ui.layout(world.rig);redraw();
 }
 function start(g,other){
   world?.dispose();world=null;
   game=g;age=heard=0;phase='play';opening=club?0:77;resetInput();
   if(dialog.open)dialog.close();
   world=courtWorld(ctx,other||ctx.peer,side);
   tape=club?null:pointBook(g);
   document.body.classList.add('bfPlaying');hud.hidden=false;
   ui.start(local,side);layout();return true;
 }
 function solo(){
   const played=local?opts.mode===2?book.duo:state.together.shuttle.played:book.played;
   start(match({...opts,first:played%2,players:local?2:1,seed:Math.floor(Math.random()*4294967296)}));
 }
 function stop(){
   resetInput();age=0;sounds.frame(0,ctx.time(),0,false,true);
   $('bfView').hidden=!tape?.list.length;
   recap(ctx,game,club?.status(),side);
   if(inMeet(state.fieldDay,'shuttle'))$('bfChange').hidden=true;
   if(official(game))$('bfGo').textContent='查看总分';
   show(game.over?'end':'pause');
 }
 function pause(){
   if(phase==='review'){review.hold();return}
   if(!game||game.over||phase!=='play')return;
   if(club)club.pause();
   else stop();
 }
 function resume(){
   phase='play';age=0;resetInput();
   if(dialog.open)dialog.close();
   layout();
 }
 function go(){
   if(phase==='menu')menu.submit();
   else if(official(game))finish();
   else if(club)club.vote();
   else if(game.over)solo();
   else resume();
 }
 function dismiss(){if(phase==='pause'&&!club)resume();else finish()}
 function input(i,key){
   if(!game||game.over||opening||phase!=='play'||(!local&&side!==i))return;
   if(club)club.input({keys:key});
   else tape.key(i,key);
   redraw();
 }


 function keydown(e){
   if(phase==='review')return review.key(e);
   if(dialog.open){
     if(e.code==='Escape'){if(!e.repeat)dismiss();return true}
     if(e.code==='KeyV'&&game&&tape?.list.length&&!e.repeat&&!e.ctrlKey&&!e.metaKey){watch();return true}
     if(phase==='pause'&&e.code==='KeyP'){if(!e.repeat)go();return true}
     return false;
   }
   return !!game&&phase==='play'&&ui.down(e);
 }
 function watch(){
   if(!tape?.list.length||!dialog.open||!world)return;
   phase='review';dialog.close();review.open(tape,world);
 }
 $('bfView').onclick=watch;
 $('bfClose').onclick=dismiss;$('bfGo').onclick=go;
 $('bfChange').onclick=()=>{finish();open(local)};$('bfExit').onclick=finish;
 dialog.oncancel=e=>{e.preventDefault();dismiss()};
 addEventListener('blur',()=>{if(!network)pause()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
 addEventListener('resize',layout);
 function frame(dt,fresh){
   if(!game||!world)return;
   if(phase==='review'){review.frame(fresh?0:dt);return}
   if(fresh||phase!=='play')dt=0;
   if(phase==='play'){
     if(club){
       const state=club.draw(dt);if(!state)return;
       game=state.rally;opening=state.countdown;
     }else{
       age+=dt*60;
       while(age>=1&&!game.over){
         age--;if(opening)opening--;else tape.step();
       }
     }
     sounds.frame(dt,ctx.time(),0,false,true);
     for(const event of game.events)if(event.id>heard){
       if(game.t-event.t<12)sounds.shuttle(event);
       heard=event.id;
     }
   }
   world.draw(game,dt);
   if(phase==='play'){
     ui.update(game,side,world.rig,opening);
     if(!club&&game.over){
       saveRound(book,game);
       if(local&&!game.relay)versusRecord(state,'shuttle',game,game.winner);
       save();stop();
     }
   }
 }
 return {open,league,finish,pause,keydown,frame,dialog,
   get game(){return game},get world(){return world},get side(){return side},get phase(){return phase},
   get ready(){return !opening&&(!club||club.live)},get active(){return !!game}};
}
