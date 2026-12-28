import css from './style.css';
import markup from './desk.html';
import {dispatch,command,stampDate,service,tick,validJob} from './model.js';
import {readDesk,address,restore,recordDesk} from './record.js';
import {transitChart} from './map.js';
import {pages,manifest,meter,preview,summary,letters,$} from './display.js';
import {clubLink} from '../clubs/link.js';

export function installDispatch(){
 const style=document.createElement('style');style.textContent=css;document.head.append(style);
 document.body.insertAdjacentHTML('beforeend',markup);
 $('takeLine').insertAdjacentHTML('afterend','<button id="dbFromMap" type="button">接驳值班室　·　安排拼车</button>');
}
const seed=m=>m===3?stampDate():Math.floor(Math.random()*4294967296);
export function dispatchSession(ctx){
 const {state,network,save,resetInput,sounds}=ctx;
 const book=state.dispatch=readDesk(state.dispatch);
 const dialog=$('dbDesk'),chart=transitChart($('dbBoard'));
 const focus=[-1,-1];
 function mark(i,scroll=false){
   if(focus[i]<0)return;
   for(const el of $('dbQueue').children){
     const on=Number(el.dataset.dbSlot)===focus[i];
     el.toggleAttribute('data-focus'+i,on);
     if(scroll&&on)el.scrollIntoView({block:'nearest'});
   }
 }
 function pad(i,action){
   if(phase!=='work'||!game||game.stage!=='plan')return;
   const who=local?i:side,n=game.slots.length;
   if(action==='prev'||action==='next'){
     focus[who]=focus[who]<0?(action==='next'?0:n-1):(focus[who]+n+(action==='prev'?-1:1))%n;
     mark(who,true);return;
   }
   if(focus[who]<0)focus[who]=0;
   act(who,action==='go'?9:action==='undo'?10:1+focus[who]);
 }
 let game=null,phase='menu',mode=0,local=false,side=0,last=-1,frozen=false;
 let task=null,elapsed=0,previous=0;
 const club=network?clubLink(ctx,'dispatch','调度','Depot',{
   open,finish,dialog,
   update(status){
     if(phase==='menu')setup(status);
     else if(game&&(phase==='pause'||phase==='end'))summary(game,status);
   },
   launch(table,index,guest,options){
     side=index;mode=options.mode;
     start(table.dispatch);return true;
   },
   packet(table){
     if(!game||phase!=='work')return;
     game=table.dispatch;
     const wait=table.countdown>0;
     if(game.version!==last||wait!==frozen){
       frozen=wait;paint();
     }else if(game.stage==='ride')chart.animate(game);
   },
   pause(table){game=table.dispatch;stop()},
   resume(table){game=table.dispatch;resume()}
 }):null;
 function pane(view){
   phase=view;pages(view);dialog.scrollTop=0;
   dialog.dataset.team=String(!!game?.team);
   $('dbClose').disabled=false;
 }
 function setup(info=club?.status()){
   if(info?.room?.options)mode=info.room.options.mode;
   const v=book.saved[address(mode,local)];
   const pending=club?null:restore(v);
   if(v&&!pending&&!club)book.saved[address(mode,local)]=null;
   const demo=pending||dispatch(mode,stampDate(),local||!!club);
   preview(demo,local,book,info,pending?v:null);
   chart.paint(demo);
 }
 function open(pair=false){
   if(dialog.open||!ctx.prepare())return;
   local=!club&&pair===true;side=0;resetInput();
   if(!club){
     const k=book.saved.findIndex(v=>v&&v.team===local);
     if(!book.saved[address(mode,local)]&&k>=0)mode=k%4;
   }
   pane('menu');setup();dialog.showModal();dialog.scrollTop=0;
   $('dbGo').focus({preventScroll:true});
 }
 function checkpoint(){
   if(!club&&game){recordDesk(state,game);save()}
 }
 function finish(){
   halt();checkpoint();club?.leave();chart.clear();
   game=null;phase='menu';resetInput();
   if(dialog.open)dialog.close();ctx.redraw();
 }
 function paint(){
   if(!game||game.over)return;
   frozen=!!(club&&!club.live);
   last=game.version;
   manifest(game,local,side,frozen?'两辆车正在就位…':'');
   chart.paint(game);
   mark(0);mark(1);
   $('dbWork').inert=frozen;
   if(frozen)$('dbCards').inert=true;else $('dbCards').inert=false;
   $('dbHelp').disabled=game.stage==='ride';
   $('dbClose').disabled=frozen;
   if(game.stage==='ride')sounds.confirm?.();
 }
 function start(g){
   last=-1;game=g;game.localPair=local;elapsed=0;focus.fill(-1);
   chart.clear();resetInput();resume();
 }
 function submit(fresh=false){
   if(club){club.enter({mode});return}
   const key=address(mode,local);
   const pending=!fresh&&restore(book.saved[key]);
   start(pending||dispatch(mode,seed(mode),local));
 }
 function halt(){
   if(task!==null)cancelAnimationFrame(task);
   task=null;previous=0;
 }
 // Only a departing vehicle animates. The desk and the main 3D view are
 // otherwise still while a player considers the next set of passengers.
 function schedule(){
   if(!club&&task===null&&game?.stage==='ride'&&phase==='work')task=requestAnimationFrame(frame);
 }
 function frame(now){
   task=null;
   if(phase!=='work'||!game||game.stage!=='ride'||club)return;
   elapsed+=previous?Math.min(9,(now-previous)*.06):0;
   previous=now;
   while(elapsed>=1&&game.stage==='ride'){tick(game);elapsed--}
   if(game.stage==='ride'){chart.animate(game);schedule();return}
   complete();
 }
 function complete(){
   halt();checkpoint();
   if(game.over){if(game.stars)sounds.success?.();stop()}
   else{paint();sounds.confirm?.()}
 }
 function stop(){
   halt();resetInput();
   pane(game.over?'end':'pause');
   $('dbHelp').disabled=false;
   chart.paint(game);chart.animate(game);
   summary(game,club?.status());
   $('dbStart').focus({preventScroll:true});
 }
 function pause(){
   if(!game||phase!=='work'||game.over)return;
   if(club)club.pause();
   else stop();
 }
 function resume(){
   pane('work');resetInput();paint();schedule();
 }
 function next(){
   if(club)club.vote();
   else if(game.over)submit(true);
   else resume();
 }
 function dismiss(){
   if(!$('dbGuide').hidden){help(false);return}
   if(phase==='work')pause();
   else if(phase==='pause'&&!club)resume();
   else finish();
 }
 function help(active){
   if(active&&$('dbHelp').disabled)return;
   $('dbGuide').hidden=!active;$('dbSheet').hidden=active;
   dialog.scrollTop=0;
   if(active)$('dbKnow').focus({preventScroll:true});
 }
 function act(i,k){
   if(!game||phase!=='work'||game.stage!=='plan'||!$('dbGuide').hidden||frozen)return;
   if(club){
     if(i===side)club.input({keys:k,x:game.turn});
     return;
   }
   if(!command(game,i,k)){
     $('dbHint').textContent=game.buses[i]?.ready?'已确认，按取消确认再调整。':
       k===9?'先选一组同学，超出允许路段时请减少一组。':'每车最多选 3 组，另一辆车已选的乘客不能重复接。';
     return;
   }
   // The existing pagehide / native close save must also see an unfinished
   // assignment. Only the receipt changes here. Disk writes stay per trip.
   recordDesk(state,game);
   paint();
   if(game.stage==='ride'){
     previous=elapsed=0;schedule();
   }
 }


 function keydown(e){
   if(e.isComposing||e.ctrlKey||e.altKey||e.metaKey)return false;
   const k=e.code;
   if(k==='Escape'){if(!e.repeat)dismiss();return true}
   if(!$('dbGuide').hidden)return false;
   if(k==='KeyP'&&['work','pause'].includes(phase)){
     if(!e.repeat)phase==='work'?pause():next();
     return true;
   }
   if(phase!=='work'){
     if(k==='Enter'&&e.target?.tagName!=='BUTTON'){
       if(!e.repeat)phase==='menu'?submit():next();return true;
     }
     return false;
   }
   if(e.repeat)return true;
   if(game.stage==='ride'){
     if(!club&&k==='Space'&&!game.team){service(game);complete()}
     return true;
   }
   if(/^Digit[1-8]$/.test(k))act(side,Number(k.slice(-1)));
   else if(k==='Enter'||k==='NumpadEnter')act(local?1:side,9);
   else if(k==='Space')act(side,9);
   else if(k==='Backspace')act(side,10);
   else if(local&&k==='Delete')act(1,10);
   else if(local&&k.startsWith('Key')&&letters.includes(k.slice(-1)))act(1,letters.indexOf(k.slice(-1))+1);
   else return false;
   return true;
 }
 dialog.oncancel=e=>{e.preventDefault();dismiss()};
 $('dbClose').onclick=dismiss;$('dbExit').onclick=finish;
 $('dbHelp').onclick=()=>help($('dbGuide').hidden);
 $('dbKnow').onclick=()=>help(false);
 $('dbGo').onclick=()=>submit();$('dbNew').onclick=()=>submit(true);
 $('dbStart').onclick=next;
 $('dbChange').onclick=()=>{
   game=null;chart.clear();pane('menu');setup();
 };
 $('dbSheet').addEventListener('click',e=>{
   const b=e.target.closest('button');
   if(!b||b.disabled)return;
   const d=b.dataset;
   if(d.dbMode!==undefined&&validJob(+d.dbMode)){mode=+d.dbMode;setup()}
   if(d.dbPair!==undefined){local=!club&&d.dbPair==='1';setup()}
   if(d.dbKey!==undefined)act(+d.dbI,+d.dbKey);
 });
 $('dbFromMap').onclick=()=>{$('atlas').close();open()};
 addEventListener('blur',()=>{if(!club&&game?.stage==='ride')pause()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&game?.stage==='ride')pause()});
 return {open,finish,pause,dialog,keydown,pad,get active(){return dialog.open},get phase(){return phase},
   get game(){return game},get side(){return side},get ready(){return !!game&&!frozen}};
}
