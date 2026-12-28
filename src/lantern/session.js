import css from './style.css';
import html from './session.html';
import {today} from './curriculum.js';
import {ledger,record} from './ledger.js';
import {vigil,steer,advance,resetHeld} from './model.js';
import {lakeStage} from './world.js';
import {controls} from './controls.js';
import {display} from './display.js';
import {desk,report} from './desk.js';
import {pickIndex} from './input.js';
import {clubLink} from '../clubs/link.js';
import {pairRecord} from '../together.js';

export function installLantern(){
 const style=document.createElement('style');style.textContent=css;document.head.append(style);
 document.body.insertAdjacentHTML('beforeend',html);
}
export function lanternSession(ctx){
 const {$,state,sounds,save,resetInput,redraw}=ctx;
 const book=state.lantern=ledger(state.lantern);
 const dialog=$('lanternDoor'),hud=$('lanternHud');
 let game,world,phase='menu',side=0,options,badge,clock=0,age=0,opening=0,locked=false;
 let local=false,previous='',wasLive=false,heard={},readyMask=0;
 const lastDirection=[0,0];
 const club=ctx.network?clubLink(ctx,'lantern','守灯','Lantern',{
   open,finish,dialog,
   update(s){
     if(phase==='menu')menu.setup(s);
     else if(phase==='pause'||phase==='end')report($,game,side,badge,s);
   },
   launch(pair,index,buddy,opts){side=index;options=opts;return start(pair.vigil,buddy)},
   pause(pair){game=pair.vigil;world.draw(game,clock);pausePage()},
   resume(pair){game=pair.vigil;resume()}
 }):null;
 const menu=desk($,book,!!club,opts=>{
   options=opts;
   if(club)club.enter(opts);
   else solo();
 });
 const hudUI=display($,choose),keys=controls($,input,choose,pause,()=>phase==='play'&&game?.phase!=='study',()=>local);
 function modal(view){
   phase=view;
   $('llStart').hidden=view!=='menu';$('llEnd').hidden=view==='menu';
   if(!dialog.open)dialog.showModal();
   dialog.scrollTop=0;
   ($('llGo').disabled?$('llClose'):$('llGo')).focus({preventScroll:true});
   redraw();
 }
 function open(twin=false){
   if(game||dialog.open||!ctx.prepare())return;
   local=!club&&twin===true;
   resetInput();menu.setup(club?.status(),local);modal('menu');
 }
 function clear(){
   keys.stop();resetInput();lastDirection.fill(0);age=0;locked=false;wasLive=false;readyMask=0;
   if(!club&&game)resetHeld(game);
 }
 function finish(){
   clear();club?.leave();
   if(dialog.open)dialog.close();
   hudUI.stop();delete hud.dataset.still;
   document.body.classList.remove('llPlaying');
   world?.dispose();world=game=null;phase='menu';
   redraw();
 }
 function layout(){
   if(!world||hud.hidden)return;
   const low=innerHeight<=515&&innerWidth>640;
   world.layout(low?36:Math.max(72,$('llTrack').getBoundingClientRect().bottom)+4,
     low?innerHeight-21:Math.min(innerHeight-40,$('llFooter').getBoundingClientRect().top)-5);
   redraw();
 }
 function start(g,friend){
   game=g;phase='play';previous='';heard={};badge=null;clock=0;opening=club?0:96;clear();
   if(!club&&!local){
     book.major=options.major;book.mode=options.mode;
   }
   if(dialog.open)dialog.close();
   if(world&&friend){world.dispose();world=null}
   world??=lakeStage(ctx,friend,side);world.reset();
   document.body.classList.add('llPlaying');
   hudUI.start(g,side);layout();return true;
 }
 function solo(){
   const seed=options.mode===3?today():Math.floor(Math.random()*4294967296);
   const g=vigil(options.mode,seed,local?[options.major,options.buddy]:[options.major]);
   g.localPair=local;
   start(g,local?ctx.peer:null);
 }
 function pausePage(){
   clear();sounds.frame(0,ctx.time(),0,false,true);
   report($,game,side,badge,club?.status());modal(game.over?'end':'pause');
 }
 function pause(){
   if(!game||game.over||phase!=='play')return;
   if(club)club.pause();else pausePage();
 }
 function resume(){
   clear();phase='play';
   if(dialog.open)dialog.close();layout();
 }
 function go(){
   if(phase==='menu')menu.submit();
   else if(club)club.vote();
   else if(game.over)solo();
   else resume();
 }
 function dismiss(){
   if(!club&&phase==='pause')resume();else finish();
 }
 function choose(id,i=0){
   if(phase!=='play'||game.phase!=='study'||locked)return;
   if(i&&!local||local&&game.seats[i]?.picked!==-1)return;
   const x=pickIndex(game,id);
   if(club){
     const auth=club.auth?.vigil;
     if(auth?.phase!=='study'||auth.wave!==game.wave||!club.input({keys:256,x}))return;
     locked=true;
   }else{
     steer(game,i,256,x);advance(game);age=0;
     delete hud.dataset.still;
   }
   sounds.lantern('select');redraw();
 }
 function input(bits,i=0){
   if(!game||phase!=='play'||game.phase==='study'||game.over||!game.seats[local?i:side].hp||opening||i&&!local)return;
   if(bits===lastDirection[i])return;
   if(club){if(!club.input({keys:bits}))return}
   else steer(game,i,bits);
   lastDirection[i]=bits&63;redraw();
 }
 function keydown(e){
   if(dialog.open){
     if(e.code==='Escape'){if(!e.repeat)dismiss();return true}
     if(phase==='pause'&&e.code==='KeyP'){if(!e.repeat)go();return true}
     return false;
   }
   return !!game&&phase==='play'&&keys.down(e);
 }
 $('llClose').onclick=dismiss;$('llGo').onclick=go;
 $('llMenu').onclick=()=>{finish();open(local)};$('llReturn').onclick=finish;
 dialog.oncancel=e=>{e.preventDefault();dismiss()};
 dialog.addEventListener('close',()=>{if(!dialog.open&&phase==='menu')club?.leave()});
 function hide(){
   if(!game||phase!=='play')return;
   keys.stop(true);
   if(!club||document.hidden)pause();
 }
 addEventListener('blur',hide);document.addEventListener('visibilitychange',()=>{if(document.hidden)hide()});
 addEventListener('resize',layout);
 const observer=new ResizeObserver(layout);
 observer.observe($('llTrack'));observer.observe($('llFooter'));
 function sound(e){
   const key=e.type;
   if(!local&&e.side!==side&&!['impact','rise','beam','deposit','burst','down'].includes(key))return;
   if(e.start-(heard[key]??-100)<(key==='pick'?6:11))return;
   heard[key]=e.start;sounds.lantern(key);
 }
 function frame(dt,fresh){
   if(!game||!world)return;
   if(phase==='play'){
     if(fresh)dt=0;
     if(club){
       const pair=club.draw(dt);if(!pair)return;
       game=pair.vigil;opening=pair.countdown;
     }else{
       age+=dt*60;
       while(age>=1&&!game.over){
         age--;
         if(opening)opening--;
         else advance(game);
       }
     }
     const studying=game.phase==='study';
     const playing=(!club||club.live)&&!opening&&!studying;
     const mask=playing?(game.seats[side].hp?1:0)+(local&&game.seats[1].hp?2:0):0;
     if(previous!==game.phase){
       locked=false;keys.stop();lastDirection.fill(0);previous=game.phase;
     }
     if(!(mask&1))lastDirection[0]=0;
     if(!(mask&2))lastDirection[1]=0;
     if(mask&~readyMask)keys.repeat();
     readyMask=mask;wasLive=!!mask;
     if(!studying)clock+=dt;
     if(!club&&studying)hud.dataset.still='true';
     hudUI.update(game,side,world,opening,locked);
     sounds.frame(dt,ctx.time(),0,false,false);
   }
   world.draw(game,clock,sound);
   if(!club&&phase==='play'&&game.over){
     badge=local?{best:pairRecord(state,'lantern',game,game.score)}:record(book,game);save();
     if(game.reason==='clear')sounds.lantern('clear');
     pausePage();
   }
 }
 return {open,frame,finish,pause,dialog,keydown,keyup:keys.up,get active(){return !!game},
   get game(){return game},get world(){return world},get side(){return side},get ready(){return wasLive},get phase(){return phase}};
}
