import deskCSS from './desk.css';
import css from './style.css';
import html from './desk.html';
import {campusMail} from './props.js';
import {mailStops} from './stations.js';
import {postWorld} from './world.js';
import {restorePost,savePost} from './book.js';
import {routeGame,toss,postStep,releaseInputs} from './model.js';
import {localDay} from './course.js';
import {postDesk,report} from './desk.js';
import {panel} from './hud.js';
import {clubLink} from '../clubs/link.js';
import {pairRecord} from '../together.js';

export function installPost(){
 const style=document.createElement('style');style.textContent=deskCSS+css;document.head.append(style);
 document.body.insertAdjacentHTML('beforeend',html);
}
export function postSession(ctx){
 const {$,state,sounds,save,resetInput,redraw}=ctx;
 const stops=campusMail(ctx,mailStops);
 const dialog=$('postDesk'),hud=$('postHud'),ui=panel($,sounds);
 const book=state.post=restorePost(state.post);
 let world,game,options,phase='menu',side=0,opening=0,lag=0,badge=null,live=false,local=false;
 const club=ctx.network?clubLink(ctx,'post','邮差','Post',{
   open,finish,dialog,
   update(status){if(phase==='menu')menu.setup(status);else if(phase!=='play')report($,game,side,book,badge,status)},
   launch(pair,i,friend,opts){side=i;options=opts;return start(pair.post,friend)},
   pause(pair){game=pair.post;display(0);pausePage()},
   resume(pair){game=pair.post;resume()}
 }):null;
 const menu=postDesk($,book,!!club,choice=>{options=choice;if(club)club.enter(choice);else solo()});
 function modal(next){
   phase=next;
   if(!dialog.open)dialog.showModal();
   dialog.scrollTop=0;($('pmGo').disabled?$('pmClose'):$('pmGo')).focus({preventScroll:true});
   redraw();
 }
 function open(chosen,twin=false){
   if(game||dialog.open||!ctx.prepare())return;
   local=!club&&twin===true;
   resetInput();menu.setup(club?.status(),chosen,local);modal('menu');
 }
 function clear(){
   pressed.fill(null);resetInput();live=false;lag=0;
   if(!club&&game)releaseInputs(game);
 }
 function finish(){
   clear();club?.leave();
   if(dialog.open)dialog.close();
   hud.hidden=true;document.body.classList.remove('pmPlaying');
   if(world){world.dispose();sounds.frame(0,ctx.time(),0,false,true)}
   stops.visible=true;world=game=null;phase='menu';redraw();
 }
 function start(g,friend){
   game=g;phase='play';badge=null;opening=club?144:104;clear();
   if(dialog.open)dialog.close();
   if(!club&&!local){book.mode=g.mode;book.leg=g.leg}
   if(world){world.dispose();world=null}
   ctx.arrive();stops.visible=false;
   world=postWorld(ctx,friend,side);
   document.body.classList.add('pmPlaying');ui.start(game);redraw();return true;
 }
 function solo(){
   const g=routeGame(options.leg,options.mode,localDay(),options.team);
   g.localPair=local;start(g,local?ctx.peer:null);
 }
 function pausePage(){
   clear();sounds.frame(0,ctx.time(),0,false,true);
   report($,game,side,book,badge,club?.status());modal(game.over?'end':'pause');
 }
 function pause(){
   if(!game||phase!=='play'||game.over)return;
   if(club)club.pause();else pausePage();
 }
 function resume(){
   clear();phase='play';live=!opening&&(!club||club.live);
   if(dialog.open)dialog.close();redraw();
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
 function action(k,seat){
   if(!live||!game||phase!=='play'||game.over)return;
   if(club)club.input({keys:k});else toss(game,seat,k);
   redraw();
 }
 const pressed=[null,null];
 function take(key,id,seat=0){
   if(!live||phase!=='play')return;
   if(key===3){action(3,seat);return}
   if(pressed[seat]==null){pressed[seat]=id;action(key,seat)}
 }
 function release(id,cancel){
   const i=pressed.indexOf(id);
   if(id!=null&&i>=0){pressed[i]=null;action(cancel?4:0,i)}
 }
 const codes={ArrowLeft:1,KeyA:1,ArrowRight:2,KeyD:2,Space:3};
 const dual={...codes,ArrowUp:3,KeyW:3};
 function keydown(e){
   const c=e.code;
   if(e.metaKey||e.ctrlKey||e.altKey||e.isComposing)return false;
   if(dialog.open){
     if(c==='Escape'){if(!e.repeat)dismiss();return true}
     if(phase==='pause'&&c==='KeyP'){if(!e.repeat)go();return true}
     return false;
   }
   if(!game)return false;
   const k=(local?dual:codes)[c];
   if(!e.repeat){
     if(c==='Escape'||c==='KeyP')pause();
     else if(k)take(k,c,local&&c.startsWith('Arrow')?1:0);
   }
   return !!k||c==='KeyP'||c==='Escape'||e.key?.length===1;
 }
 function keyup(e){if(dual[e.code])release(e.code,false)}
 function bind(button,k,seat=0){
   button.onpointerdown=e=>{
     if(e.button!==0)return;
     e.preventDefault();button.setPointerCapture(e.pointerId);take(k,e.pointerId,seat);
   };
   button.onpointerup=e=>release(e.pointerId,false);
   button.onlostpointercapture=e=>release(e.pointerId,true);
   button.onclick=e=>{if(!e.detail){take(k,'touch',seat);release('touch',false)}};
 }
 ['pmLeft','pmRight','pmWind'].forEach((name,i)=>bind($(name),i+1));
 for(const b of $('pmPair').querySelectorAll('button'))bind(b,Number(b.dataset.toss),Number(b.dataset.seat));
 $('pmGo').onclick=go;$('pmClose').onclick=dismiss;$('pmPause').onclick=pause;
 $('pmChoose').onclick=()=>{finish();open(undefined,local)};$('pmCampus').onclick=finish;
 dialog.oncancel=e=>{e.preventDefault();dismiss()};
 dialog.addEventListener('close',()=>{if(!dialog.open&&phase==='menu')club?.leave()});
 function hide(){
   if(!game||phase!=='play')return;
   for(const id of pressed)if(id!=null)release(id,true);
   if(!club||document.hidden)pause();
 }
 addEventListener('blur',hide);document.addEventListener('visibilitychange',()=>{if(document.hidden)hide()});
 function display(dt){
   const stats=world.draw(game,dt,club?0:lag);
   ui.draw(game,side,opening,live,stats);
 }
 function frame(dt,fresh){
   if(!world||!game||phase!=='play')return;
   if(fresh)dt=0;
   if(club){
     const pair=club.draw(dt);if(!pair)return;
     game=pair.post;opening=pair.countdown;
   }else{
     lag+=dt*60;
     while(lag>=1&&!game.over){
       lag--;
       if(opening)opening--;else postStep(game);
     }
   }
   live=(!club||club.live)&&!opening;
   display(dt);
   if(game.over&&!club){
     if(local)pairRecord(state,'mailRide',game,game.team===1?game.score:Math.max(...game.seats.map(s=>s.score)));
     else badge=savePost(book,game);
     save();pausePage();
   }
 }
 return {open,frame,finish,pause,dialog,keydown,keyup,get game(){return game},get active(){return !!game},get side(){return side},
   get ready(){return live},get world(){return world},get phase(){return phase}};
}
