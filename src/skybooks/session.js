import css from './style.css';
import arenaStyle from './arena/style.css';
import html from './desk.html';
import {today} from './course.js';
import {ledger,record,bookmark,replay,flightTape,track} from './ledger.js';
import {ascent,steer,advance,resetHeld} from './model.js';
import {bookWorld} from './world.js';
import {controls} from './controls.js';
import {display} from './display.js';
import {menu,recap} from './desk.js';
import {clubLink} from '../clubs/link.js';
import {pairRecord} from '../together.js';
import * as arena from './arena/match.js';
import {arenaDesk} from './arena/desk.js';
import {arenaWorld} from './arena/world.js';
import {arenaKeys} from './arena/controls.js';
import {arenaHud} from './arena/hud.js';
import {keep,highlights} from './arena/record.js';

export function installBooks(){
 const style=document.createElement('style');style.textContent=css+'\n'+arenaStyle;document.head.append(style);
 document.body.insertAdjacentHTML('beforeend',html);
}
export function bookSession(ctx){
 const {$,state,sounds,save,resetInput,redraw}=ctx;
 const book=state.ascent=ledger(state.ascent);
 const dialog=$('booksDesk'),hud=$('booksHud');
 let game,world,phase='menu',side=0,options,badge,age=0,opening=0;
 let local=false,live=false,heard={},tape,flight,duel=false,keys,ui;
 const last=[0,0],clip=highlights(),canBattle=!ctx.network||ctx.network.bookfight;
 const club=ctx.network?clubLink(ctx,'ascent','书梯','Books',{
   open,finish,dialog,
   update(s){
     if(phase==='menu'){
       if(s.room&&!!s.room.options.brawl!==duel)select(!!s.room.options.brawl);
       if(duel)lobby.setup(s,local);else desk.setup(s);
     }else if((phase==='pause'||phase==='end')&&game)summary(s);
   },
   launch(pair,index,buddy,opts){side=index;options=opts;return start(pair.ascent,buddy)},
   pause(pair){
     game=pair.ascent;
     if(world){world.draw(game,0);ui.update(game,side,world.rig,0)}
     pausePage();
   },
   resume(pair){game=pair.ascent;resume()}
 }):null;
 const desk=menu(ctx,book,(opts,check)=>{
   options=opts;
   if(club)club.enter(opts);
   else solo(check);
 });
 const lobby=arenaDesk(ctx,book,{
   launch(opts,twin,practice,lesson){
     options=opts;local=twin;
     if(club)club.enter(opts);
     else battle(practice,lesson);
   },
   continue:go,review,dismiss,finish,ready:clip.ready,
   fill:()=>club?.fill(),
   redo:()=>battle(false,game.lesson),
   change:()=>{
     const lesson=game.lesson;
     finish();open(local);
     if(lesson>=0)lobby.course(lesson);
   },
   classic:twin=>{local=twin;configure(false)}
 });
 const active=()=>phase==='play'&&!!game,paired=()=>local;
 const classicUI=display($),battleUI=arenaHud($,switchGun);
 const classicKeys=controls($,paired,input,pause,active),battleKeys=arenaKeys($,paired,input,pause,active,switchGun);
 function select(brawl){
   duel=!!(brawl&&canBattle);
   keys=duel?battleKeys:classicKeys;ui=duel?battleUI:classicUI;
   dialog.dataset.view=duel?'battle':'climb';
   dialog.setAttribute('aria-labelledby',duel?'baTitle':'sbTitle');
   $('baMenu').hidden=!duel;$('sbWrap').hidden=duel;
   $('baOverlay').hidden=!duel;
   hud.classList.toggle('baPlaying',duel);
 }
 function modal(view){
   phase=view;
   if(!dialog.open)dialog.showModal();
   dialog.scrollTop=0;
   const id=duel?'ba':'sb',button=$(id+'Go');
   (button.disabled?$(id+'Close'):button).focus({preventScroll:true});
   redraw();
 }
 function configure(brawl){
   const s=club?.status();
   select(s?.room?s.room.options.brawl:brawl);
   if(duel)lobby.setup(s,local,true);else desk.setup(s,local);
   $('sbBattle').hidden=duel||!canBattle||!!(s?.room||s?.pending);
   modal('menu');
 }
 function open(twin=false,classic=false){
   if(game||dialog.open||!ctx.prepare())return;
   local=!club&&twin===true;
   resetInput();configure(classic!==true);
 }
 function clear(){
   keys?.clear();resetInput();last.fill(0);age=0;live=false;
   if(game&&!club){
     if(duel)arena.reset(game);
     else if(local)resetHeld(game);
     else if(game.seats[0].go){
       // Keep any pre-landing jump in the tape exactly as a released key.
       track(tape,game.t,0);steer(game,0,0);
     }
   }
 }
 function finish(){
   clear();club?.leave();
   if(dialog.open)dialog.close();
   hud.hidden=true;document.body.classList.remove('sbPlaying');
   world?.dispose();world=game=tape=flight=null;phase='menu';clip.clear();
   redraw();
 }
 function layout(){if(world&&!hud.hidden){world.layout();redraw()}}
 function start(g,friend){
   world?.dispose();world=null;clip.clear();select(g.brawl);
   game=g;phase='play';heard={};badge=null;opening=club||g.practice?0:duel?117:74;clear();
   if(!duel&&!g.team)book.mode=g.mode;
   if(dialog.open)dialog.close();
   world=(duel?arenaWorld:bookWorld)(ctx,g,friend,side);
   document.body.classList.add('sbPlaying');
   hud.hidden=false;keys.start(g);ui.start(g,side,duel?club?.status().roster:null);layout();return true;
 }
 function solo(check){
   const mode=options.mode,seed=mode===3?today():1;
   const g=ascent(mode,seed,local,check);
   g.localPair=local;
   tape=local||check?null:[];
   flight=local||check?null:replay(mode,seed,flightTape(book,mode,seed));
   start(g,local?ctx.peer:null);
 }
 function battle(practice=false,lesson=-1){
   const g=arena.match(options,Math.floor(Math.random()*4294967296),local?2:1,practice,lesson);
   g.localPair=local;tape=flight=null;
   start(g,ctx.peer);
 }
 function switchGun(i){
   if(!active()||!game.practice)return;
   if(i===-2)arena.dummyMode(game);
   else arena.practiceGun(game,i<0?(game.seats[0].item+1)%7:i);
   redraw();
 }
 function summary(s,reset=false){
   $('sbBattle').hidden=true;
   if(duel)lobby.recap(game,side,badge,s,reset);else recap($,game,badge,s);
 }
 function pausePage(){
   clear();sounds.frame(0,ctx.time(),0,false,true);
   summary(club?.status(),true);modal(game.over?'end':'pause');
 }
 function stopReview(){
   if(phase!=='review')return;
   world.layout();world.draw(game,0);ui.update(game,side,world.rig,0);
   pausePage();
 }
 function review(){
   if(phase!=='end'||!duel||!clip.begin())return;
   phase='review';dialog.close();layout();
 }
 function pause(){
   if(phase==='review')return stopReview();
   if(!game||game.over||phase!=='play')return;
   if(club)club.pause();else pausePage();
 }
 function resume(){
   clear();phase='play';
   if(dialog.open)dialog.close();layout();
 }
 function go(){
   if(phase==='menu'){if(duel)lobby.submit();else desk.submit()}
   else if(club)club.vote();
   else if(game.over){
     if(duel)battle(false,game.lesson+(game.lesson>=0&&game.winner===0&&lobby.hasNext(game)?1:0));
     else solo();
   }
   else resume();
 }
 function dismiss(){if(!club&&phase==='pause')resume();else finish()}
 function input(i,bits){
   if(!game||phase!=='play'||game.over||opening||i&&!local||bits===last[i])return;
   if(club){if(!club.input({keys:bits}))return}
   else if(duel)arena.input(game,i,bits);
   else {steer(game,i,bits);track(tape,game.t,bits)}
   last[i]=bits;redraw();
 }
 function keydown(e){
   if(phase==='review'){
     if(['Escape','Enter','KeyP','Space'].includes(e.code)&&!e.repeat)stopReview();
     return true;
   }
   if(dialog.open){
     if(e.code==='Escape'){if(!e.repeat&&!(duel&&lobby.closeHelp()))dismiss();return true}
     if(phase==='pause'&&e.code==='KeyP'){if(!e.repeat&&!(duel&&lobby.closeHelp()))go();return true}
     return false;
   }
   return !!game&&phase==='play'&&keys.down(e);
 }
 $('sbClose').onclick=dismiss;$('sbGo').onclick=go;$('sbNew').onclick=()=>desk.submit(true);
 $('sbChange').onclick=()=>{finish();open(local,true)};$('sbExit').onclick=finish;$('sbPause').onclick=pause;
 $('sbBattle').onclick=()=>configure(true);$('baPause').onclick=pause;$('baReturn').onclick=stopReview;
 dialog.oncancel=e=>{e.preventDefault();if(!duel||!lobby.closeHelp())dismiss()};
 function hide(){
   if(phase==='review')return stopReview();
   if(!game||phase!=='play')return;
   keys.clear(true);
   if(!club||document.hidden)pause();
 }
 addEventListener('blur',hide);document.addEventListener('visibilitychange',()=>{if(document.hidden)hide()});
 addEventListener('resize',layout);
 function sound(e){
   const limit=duel?(e.type==='hit'||e.type==='shot'?4:e.type==='ko'?0:8):10;
   if(e.t-(heard[e.type]??-100)<limit)return;
   heard[e.type]=e.t;
   if(duel)sounds.arena?.(e);else sounds.book(e.type);
 }
 function frame(dt,fresh){
   if(!game||!world)return;
   if(fresh)dt=0;
   if(phase==='review'){
     const f=clip.read(dt);
     if(!f)return stopReview();
     world.draw(f,dt,true);ui.update(f,side,world.rig,0,true);return;
   }
   if(phase!=='play')dt=0;
   if(phase==='play'){
     if(club){
       const pair=club.draw(dt);if(!pair)return;
       game=pair.ascent;opening=pair.countdown;
       if(duel)clip.remember(game);
     }else{
       const camp=game.camp;
       age+=dt*60*(duel?ui.speed:1);
       while(age>=1&&!game.over){
         age--;
         if(opening)opening--;
         else if(duel){arena.tick(game);clip.remember(game)}
         else advance(game);
       }
       if(!duel&&game.camp!==camp&&!game.team&&!game.over){bookmark(book,game);save()}
     }
     const ready=(!club||club.live)&&!opening;
     if(ready&&!live)keys.repeat();
     live=ready;sounds.frame(dt,ctx.time(),0,false,false);
   }
   world.draw(game,dt,flight?.(game.t),sound);
   if(phase==='play'){
     keys.draw(game,side);ui.update(game,side,world.rig,opening);
     if(!club&&game.over){
       badge=duel?keep(book.arena,game):local?{best:pairRecord(state,'ascent',game,game.score)}:record(book,game,tape);
       save();pausePage();
     }
   }
 }
 return {open,frame,finish,pause,dialog,keydown,keyup:e=>keys?.up(e),get active(){return !!game},
   get game(){return game},get world(){return world},get side(){return side},get ready(){return live},
   get flight(){return !!flight},get phase(){return phase}};
}
