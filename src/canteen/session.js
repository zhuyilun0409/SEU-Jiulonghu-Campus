import html from './counter.html';
import css from './counter.css';
import door from './desk.css';
import {restoreKitchen,recordShift} from './menu-data.js';
import {newShift,stepShift,cook,action,status,period} from './shift.js';
import {counterWorld} from './world.js';
import {kitchenDesk} from './desk.js';
import {counterView} from './display.js';
import {clubLink} from '../clubs/link.js';
import {pairRecord} from '../together.js';

export const rightKeys='YUIHJK';

export function installKitchen(){
 const style=document.createElement('style');style.textContent=door+css;document.head.append(style);
 document.body.insertAdjacentHTML('beforeend',html);
}

export function kitchenSession(ctx){
 const {$,state,sounds,save,resetInput,redraw}=ctx;
 const dialog=$('kitchenDoor'),hud=$('kitchenHud');
 const stats=state.kitchen=restoreKitchen(state.kitchen);
 const indoors={interior:true,hour:12,season:0,yaw:0,cycle:false,weather:0};
 const desk=kitchenDesk(ctx,stats,options=>club?club.enter(options):start(options),()=>{finish();ctx.visit()});
 let world,game,view,side=0,focus=0,phase='setup',options,elapsed=0,previous=0;
 const club=ctx.network?clubLink(ctx,'canteen','掌勺','Kitchen',{
   open,dialog,finish,
   update(peer){
     if(phase==='setup')desk.setup(peer);
     else if(game)desk.recap(game,false,peer);
   },
   launch(pair,index,_track,opts){side=index;return start(opts,pair.kitchen)},
   pause(pair){game=pair.kitchen;paint();recap()},
   resume(pair){game=pair.kitchen;resume()}
 }):null;
 function page(mode){
   phase=mode;
   if(!dialog.open)dialog.showModal();
   dialog.scrollTop=0;
   $(mode==='setup'?'ktStart':'ktReturn').focus({preventScroll:true});
   redraw();
 }
 let local=false;
 function open(twin=false){
   if(game||dialog.open||!ctx.prepare())return;
   local=!club&&twin===true;
   resetInput();desk.setup(club?.status(),local);page('setup');
 }
 function finish(){
   club?.leave();resetInput();
   if(dialog.open)dialog.close();
   document.body.classList.remove('kt-shift');
   hud.hidden=true;phase='setup';
   if(world){world.dispose();game=world=null}
   if(!club)save();
   redraw();
 }
 function resize(){
   if(!world||hud.hidden)return;
   view.resize(world);redraw();
 }
 function start(choices,round){
   options=choices;game=round||newShift({...choices,team:local});
   if(local){game.localPair=true;game.live=false}
   focus=side;elapsed=previous=0;
   world??=counterWorld(ctx);
   view??=counterView(ctx,{order,press,add:(i,p)=>command(i,undefined,p),rush:()=>command(action.rush),side:()=>side,rightKeys});
   resetInput();view.reset(local);phase='play';
   dialog.close();hud.hidden=false;
   document.body.classList.add('kt-shift');paint();resize();
   return true;
 }
 function recap(best=false){
   resetInput();sounds.frame(0,ctx.time(),0,false,true);
   desk.recap(game,best,club?.status());page(game.over?'end':'pause');
 }
 function pause(){
   if(!game||phase!=='play')return;
   if(club){club.pause();return}
   recap();
 }
 function resume(){
   resetInput();elapsed=0;phase='play';dialog.close();redraw();
 }
 function proceed(){
   if(club)club.vote();
   else if(game.over)start(options);
   else resume();
 }
 function dismiss(){
   if(phase==='pause')proceed();else finish();
 }
 $('ktClose').onclick=dismiss;$('ktQuit').onclick=finish;
 $('ktPause').onclick=pause;$('ktReturn').onclick=proceed;
 $('ktAgain').onclick=()=>{finish();open(local)};
 dialog.addEventListener('cancel',e=>{e.preventDefault();dismiss()});
 dialog.addEventListener('close',()=>{if(!dialog.open&&phase==='setup')club?.leave()});
 if(!club){
   addEventListener('blur',pause);
   document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
 }
 addEventListener('resize',resize);
 new ResizeObserver(resize).observe($('ktStage'));
 function sound(g){
   if(g.event!==previous){previous=g.event;sounds.kitchen(g.last?.key)}
 }
 function paint(){
   view.draw(game,focus,club?{name:club.status().name,live:club.live,countdown:club.auth.countdown}:null);
 }
 function choose(i){focus=i;paint();redraw()}
 function command(code,id,pan=focus){
   if(!game||game.over||phase!=='play')return;
   id??=game.pans[pan].ticket;
   if(club){
     if(club.live)club.input({keys:code,x:id*2+focus});
   }else{
     cook(game,local?pan:side,code,pan,id);sound(game);paint();
   }
   redraw();
 }
 function order(i){
   if(local)return;
   const o=game.orders[i];
   if(!o)return;
   const j=game.pans.findIndex(p=>p.ticket===o.id);
   if(j>=0)choose(j);
   else command(action.switch,o.id);
 }
 function press(i){
   if(!game||game.over||phase!=='play')return;
   if(local){command(action.toss,undefined,i);return}
   const q=status(game,game.pans[i]),same=focus===i;
   choose(i);
   if(q==='gold'||q==='serve'||q==='flip'||same)command(action.toss);
 }
 function keydown(e){
   if(!game||phase!=='play'||e.ctrlKey||e.metaKey||e.altKey)return false;
   const k=e.code;
   if(e.repeat)return true;
   if(k==='Escape'||k==='KeyP')pause();
   else if(local){
     if(k==='KeyF')command(action.rush);
     else if(k==='Space')command(action.toss,undefined,0);
     else if(k==='Enter'||k==='NumpadEnter')command(action.toss,undefined,1);
     else if(/^(?:Digit|Numpad)[1-6]$/.test(k))command(Number(k.at(-1))-1,undefined,k.startsWith('Digit')?0:1);
     else if(k.startsWith('Key')&&rightKeys.includes(k.slice(3)))command(rightKeys.indexOf(k.slice(3)),undefined,1);
     else return false;
   }
   else if(k==='KeyA'||k==='ArrowLeft')choose(0);
   else if(k==='KeyD'||k==='ArrowRight')choose(1);
   else if(k==='Space'||k==='Enter')command(action.toss);
   else if(k==='KeyF')command(action.rush);
   else if(/^(?:Digit|Numpad)[1-6]$/.test(k))command(Number(k.at(-1))-1);
   else if(['KeyQ','KeyW','KeyE'].includes(k))order(['KeyQ','KeyW','KeyE'].indexOf(k));
   else return false;
   return true;
 }
 function frame(step,fresh){
   if(!game)return;
   if(phase!=='play'){world.frame(game,focus,0);return}
   const dt=fresh?0:step;
   if(club){
     game=club.draw(dt).kitchen;sound(club.auth.kitchen);
   }else{
     elapsed+=dt*60;
     while(elapsed>=1&&!game.over){stepShift(game);elapsed--}
     sound(game);
   }
   world.frame(game,focus,dt);paint();
   sounds.frame(dt,game.tick/60,0,false,false,false,false,0,null,indoors);
   if(!club&&game.over){recap(local?pairRecord(state,'canteenRush',game,game.score):recordShift(stats,game));save()}
 }
 return {dialog,open,frame,pause,finish,keydown,get active(){return !!game},get game(){return game},
   get busy(){
     if(phase!=='play'||!game?.live)return false;
     if(!game.study)return true;
     // A practice wok stays warm indefinitely. There is no timer to keep
     // running at full refresh once the serving windows have settled.
     return game.pans.some(p=>p.lock||p.phase==='cook'&&p.elapsed<period(game,p).stop*.92);
   },get focus(){return focus}};
}
