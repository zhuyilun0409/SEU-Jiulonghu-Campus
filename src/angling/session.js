import html from './session.html';
import css from './session.css';
import {restoreAngling,banks,enterCatch,finishContest} from './guide.js';
import {stepCast,newCast,setBearing,retackle,stepSeconds} from './model.js';
import {clubLink} from '../clubs/link.js';
import {journalMenu} from './menu.js';
import {fishHUD} from './hud.js';
import {lakeWorld} from './world.js';
export {nearBank} from './guide.js';

export function installAngling(){
 const style=document.createElement('style');style.textContent=css;document.head.append(style);
 document.body.insertAdjacentHTML('beforeend',html);
}
export function anglingSession(ctx){
 const {$,state,resetInput,sounds,save,redraw}=ctx;
 const stats=state.angling=restoreAngling(state.angling);
 const dialog=$('fishClub'),hud=$('fishHud');
 const album=journalMenu(ctx,stats,options=>club?club.enter(options):start(options)),paint=fishHUD($);
 const keys=new Map(),queue=[],inputs=[[$('afLeft'),1],[$('afRight'),2],[$('afPress'),4]];
 const codes={KeyA:1,ArrowLeft:1,KeyD:2,ArrowRight:2,Space:4,KeyR:8};
 let world=null,game=null,mode='setup',lastOptions,accum=0,mask=0,drag=null;
 let side=0,rival=null,previous=0,sent=0,angle=null,stamp=0,friend='';
 const club=ctx.network?clubLink(ctx,'angling','钓鱼赛','Angling',{
   open,dialog,finish,update:refresh,
   launch(pair,i,partner,options){
     side=i;rival=pair.seats[1-i];previous=0;
     friend=club.status().name;
     if(!start(options,pair.seats[i],partner))return false;
     world.frame(game,0,rival);paint(game,world);
     return true;
   },
   pause(pair,done){
     game=pair.seats[side];rival=pair.seats[1-side];
     recap(false,done);
   },
   resume(pair){
     game=pair.seats[side];rival=pair.seats[1-side];
     clear();if(dialog.open)dialog.close();mode='play';redraw();
   }
 }):null;
 function refresh(status){
   if(mode==='setup')album.lobby(status);
   else if(game&&rival)album.onlineRecap(game,rival,status,mode==='result');
 }

 function change(id,value){
   if(value)keys.set(id,value);else keys.delete(id);
   const prev=mask;mask=0;
   for(const k of keys.values())mask|=k;
   // Record edges rather than sampling only at draw time. A very fast tap
   // at 15 fps must produce a strike and a release on two different ticks.
   if(((mask^prev)&(club?15:12))!==0&&queue.length<12)queue.push(mask);
   for(const [b,k] of inputs)b.classList.toggle('af-hold',!!(mask&k));
 }
 function clear(){
   keys.clear();sent=stamp=mask=0;angle=null;queue.length=0;drag=null;accum=0;resetInput();
   for(const [b] of inputs)b.classList.remove('af-hold');
 }
 function page(name){
   mode=name;
   if(club)refresh(club.status());
   if(!dialog.open)dialog.showModal();
   dialog.scrollTop=0;
   const target=name==='setup'?$('afLaunch'):$('afContinue');
   $('afClose').setAttribute('aria-label',name==='pause'?'继续垂钓':'关闭');
   target.focus({preventScroll:true});redraw();
 }
 function open(book=false){
   if(game||dialog.open||!ctx.prepare())return;
   clear();album.setup(true,book===true);page('setup');
 }
 function finish(){
   clear();club?.leave();rival=null;friend='';
   if(dialog.open)dialog.close();
   if(game){
     document.body.classList.remove('fishing');hud.hidden=true;
     game=null;world.dispose();world=null;
   }
   save();redraw();mode='setup';
 }
 function start(options,round,partner){
   const at=banks[options.bank].pin.slice();
   if(partner){
     const offset=side?.915:-.915;
     at[1]+=offset*Math.cos(at[3]);at[2]-=offset*Math.sin(at[3]);
   }
   if(!ctx.arrive(at))return false;
   if(world)world.dispose();
   clear();lastOptions=options;
   stats.bank=options.bank;stats.bait=options.bait;
   game=round||newCast(options);
   world=lakeWorld({...ctx,point:at},game,partner,side);hud.dataset.phase='';
   mode='play';dialog.close();hud.hidden=false;
   document.body.classList.add('fishing');redraw();
   return true;
 }
 function recap(best=false,result=game.over){
   clear();sounds.frame(0,ctx.time(),0,false,true);
   if(game.phase==='load'){
     game.phase='ready';game.button=false;game.power=0;game.age=0;
   }
   album.recap(game,best);page(result?'result':'pause');
 }
 function pause(){
   if(!game||mode!=='play')return;
   if(club){club.pause();return}
   recap();
 }
 function resume(){
   if(club){club.vote();return}
   if(mode==='result'){start(lastOptions);return}
   if(mode!=='pause')return;
   clear();dialog.close();mode='play';redraw();
 }
 function dismiss(){
   if(mode==='pause'){
     if(club&&!dialog.open)page(mode);
     resume();
   }else finish();
 }
 function choose(){
   if(!game)return;
   finish();album.setup(false);page('setup');
 }
 $('afAgain').onclick=choose;$('afPause').onclick=pause;
 $('afQuit').onclick=finish;$('afContinue').onclick=resume;$('afClose').onclick=dismiss;
 dialog.oncancel=e=>{e.preventDefault();dismiss()};
 dialog.addEventListener('close',()=>{
   if(!dialog.open&&(mode==='pause'||mode==='result'))dismiss();
   if(!dialog.open&&mode==='setup')club?.leave();
 });
 function bait(i){
   if(!game||!retackle(game,i))return;
   stats.bait=i;if(lastOptions){lastOptions.bait=i;lastOptions.focus=game.focus}
   redraw();
 }
 $('afLure').onclick=()=>bait((game.bait+1)%3);
 for(const [i,b] of [$('afNear'),$('afFar')].entries()){
   b.onclick=()=>{if(game)aim(game.shoals[i].a)};
 }
 function aim(a){
   if(club&&game&&(game.phase==='load'||game.phase==='ready'))angle=Math.round(1000*a);
   if(game)setBearing(game,a);
 }
 function keydown(e){
   if(e.metaKey||e.ctrlKey||e.altKey||e.isComposing||!game||dialog.open)return false;
   if(e.code==='Escape'||e.code==='KeyP'){if(!e.repeat)pause();return true}
   if(codes[e.code]){if(!e.repeat)change(e.code,codes[e.code]);return true}
   if(/^Digit[123]$/.test(e.code)&&!e.repeat)bait(Number(e.code[5])-1);
   return e.key.length===1||e.code.startsWith('Arrow');
 }
 function keyup(e){if(keys.has(e.code))change(e.code,0)}
 for(const [button,key] of inputs){
   button.onpointerdown=e=>{
     if(!game||dialog.open||e.button!==0)return;
     e.preventDefault();button.setPointerCapture(e.pointerId);change(e.pointerId,key);
   };
   button.onpointerup=button.onpointercancel=button.onlostpointercapture=e=>{
     if(keys.has(e.pointerId))change(e.pointerId,0);
   };
 }
 function updateBearing(e){
   if(e.pointerId===drag&&game&&!dialog.open)aim(world.bearing(e.clientX,e.clientY));
 }
 hud.onpointerdown=e=>{
   if(!game||dialog.open||e.button!==0||e.target.closest('button')||drag!==null)return;
   e.preventDefault();drag=e.pointerId;hud.setPointerCapture(drag);updateBearing(e);
 };
 hud.onpointermove=updateBearing;
 hud.onpointerup=hud.onpointercancel=hud.onlostpointercapture=e=>{if(e.pointerId===drag)drag=null};
 hud.oncontextmenu=e=>e.preventDefault();
 if(!club)addEventListener('blur',pause);
 else addEventListener('blur',()=>{if(game&&mode==='play'){clear();club.input({keys:0})}});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
 function paired(dt){
   const pair=club.draw(dt);
   if(!pair)return;
   const ready=club.live,auth=club.auth;
   game=pair.seats[side];rival=pair.seats[1-side];
   if(!ready){if(mask||queue.length||angle!=null)clear()}
   else if((stamp-=dt)<=0&&(queue.length||angle!=null||sent!==mask)){
     const keys=queue[0]??mask;
     if(club.input({keys,x:angle})){queue.shift();sent=keys;angle=null;stamp=.046}
   }
   if(angle!=null)setBearing(game,angle/1000);
   world.frame(game,dt,rival);paint(game,world);
   const other=auth.seats[1-side],me=auth.seats[side];
   hud.dataset.counting=String(!ready);
   const live=$('afLive'),note=friend+'\n'+other.count+' 尾 · '+other.score+' 分';
   live.hidden=false;
   if(note!==live.textContent)live.textContent=note;
   if(!ready)$('afSignal').textContent=auth.countdown===144?'等待双方就位':'倒数 '+Math.ceil(auth.countdown/60)+' 秒';
   if(me.over&&!auth.over)$('afSignal').textContent='等待好友放流';
   if(me.event!==previous){previous=me.event;sounds.angling?.(me.tip)}
   sounds.frame(dt,game.elapsed,0,false,false);
 }
 function frame(step,fresh){
   if(!game)return;
   if(mode!=='play'){world.frame(game,0,rival);return}
   const dt=fresh?0:step;
   if(club){paired(dt);return}
   accum+=dt;
   while(accum>=stepSeconds&&!game.over){
     accum-=stepSeconds;
     const event=game.event;
     stepCast(game,queue.length?queue.shift():mask);
     if(game.event!==event){
       sounds.angling?.(game.tip);
       if(game.tip==='land'){
         game.record=enterCatch(stats,game.lastCatch);save();
       }
     }
   }
   world.frame(game,dt);paint(game,world);
   sounds.frame(dt,game.elapsed,0,false,false);
   if(game.over){recap(finishContest(stats,game));save()}
 }
 return {open,dialog,frame,keydown,keyup,finish,pause,get active(){return !!game},get game(){return game},get opponent(){return rival},
   get busy(){return !!(club||mask||queue.length||drag!==null||game?.race&&game.live||!['ready','catch'].includes(game?.phase))}};
}
