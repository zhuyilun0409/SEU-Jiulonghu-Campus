import {official,inMeet} from '../field-day/model.js';
import css from './style.css';
import markup from './menu.html';
import {fixture,reset,levels,modes} from './model.js';
import {clubLink} from '../clubs/link.js';
import {versusRecord} from '../together.js';
import {stadiumWorld} from './world.js';
import {viewControls} from './hud.js';
import {highlights,rebuild,replayPose} from './tape.js';
import {esc} from '../handset/ui.js';
const $=id=>document.getElementById(id);
const list=(tag,text,values,active,locked)=>`<div class="fcOpt"><b>${text}</b>${values.map((v,n)=>`<button data-fc-${tag}="${n}" aria-pressed="${active===n}" ${locked?'disabled':''}>${v}</button>`).join('')}</div>`;
const row=(a,k,b)=>`<div class="fcStat"><b>${a}</b><span>${k}</span><b>${b}</b></div>`;
const total=n=>Number.isInteger(n)&&n>0&&n<=1e7?n:0;
function record(raw){
 return Object.fromEntries(['played','won','goals','passes','best','pair','pairWins'].map(k=>[k,total(raw?.[k])]));
}
export function installFootball(){
 const node=document.createElement('style');node.textContent=css;document.head.append(node);
 document.body.insertAdjacentHTML('beforeend',markup);
}
export function footballSession(ctx){
 const {state,network,sounds,redraw,resetInput}=ctx;
 const book=state.football=record(state.football),dialog=$('fcDesk'),hud=$('fcHud');
 const go=$('fcGo'),body=$('fcBody'),banner=$('fcSub');
 let game=null,world=null,side=0,local=false,phase='menu',mode=0,level=0,practice=false,opening=0,age=0,last=0;
 let view=0,tape=null,clip=0,frames=null,held=false,rate=1,replayCam=0,clock=0;
 const club=network?clubLink(ctx,'football','足球','Soccer',{
   open,finish,dialog,
   update(status){if(phase==='menu')menu(status);else if(game&&phase!=='play')summary(status)},
   launch(s,index,guest,opts){
     side=index;mode=opts.mode;level=opts.level;
     return start(s.football,guest);
   },
   pause(s){game=s.football;world?.draw(game,0,view);stop()},
   resume(s){game=s.football;resume()}
 }):null;
 const controls=viewControls({send:(i,bits)=>{if(club)club.input({keys:bits});else tape?.key(i,bits)},pause,cycle});
 function show(next){
   phase=next;dialog.dataset.phase=phase;if(!dialog.open)dialog.showModal();
   dialog.scrollTop=0;(go.disabled?$('fcLeaveMenu'):go).focus({preventScroll:true});redraw();
 }
 function menu(status){
   const pending=!!status?.room,match=status?.room?.options;
   if(match){mode=match.mode;level=match.level}
   const v=practice?2:mode;
   banner.textContent=network?'好友房 · 约一场':local?'同屏双人 · 分队或搭档':'单人 · 和队友一起上场';
   $('fcTitle').textContent='桃园三人足球';
   $('fcChange').hidden=$('fcExit').hidden=$('fcReplay').hidden=true;
   const labels=network||local?modes:['抢三球','两分钟','射门练习'];
   body.innerHTML=
    (!network?list('local','人数',['单人','同屏双人'],+local,false):'')+
    list('mode','赛制',labels,v,pending)+list('level','强度',levels,level,pending)+
    `<div class="fcBrief"><b>${practice?'练习场 · 2 人配合破门':v===2?'两人同队，挑战人机':v===1?'120 秒 · 进球多的赢':'90 秒 · 先到三球获胜'}</b>
    <p>${practice?'两名外场队员对一名门将，不限时。':v===2?'一起控制湖蓝队的两名外场球员，先拿三球或领先到终场。':'换边开球，平局加时 45 秒，下一球决胜。'} 沿边挡板可以反弹。</p>
    <p>${local?'1P 用 WASD 移动，空格冲刺，E 射门，Q 传球，F 变向。2P 用方向键移动，I 冲刺，K 射门，J 传球，L 变向。':'WASD 移动，空格冲刺，E 射门或抢断，Q 传球或换人，F 变向。手机用摇杆和右手按钮。'}</p>
    <p>按住射门，方向选角，绿区松手。蓄力时点传球改挑射。松开方向自动接应，接球前点射门直接打。V 换机位。</p></div>`;
   const hint=network?status?.error||(status?.seated?'已发出邀请 · 等待对手加入':pending?'来自 '+esc(status?.name)+' 的邀请':'创建后，好友可从聊天面板加入'):
     local?'本机对战 '+state.together.football.played+' 场 · 搭档获胜 '+book.pairWins+' 场':
     '人机 '+book.won+' 胜 · '+book.goals+' 球 · 传接成功 '+book.passes+' 次';
   $('fcNotice').textContent=hint;go.disabled=!!(status?.seated||status?.pending);
   go.textContent=network?status?.seated?'等待加入':pending?'加入比赛':'发起比赛':practice?'开始练习':'开球';
 }
 function summary(status){
   const g=game,done=g.over;
   $('fcTitle').textContent=!done?'暂停比赛':g.winner<0?'握手言和':g.winner===0?'湖蓝队获胜':'赤橙队获胜';
   banner.textContent=practice?'射门练习':modes[mode]+'　·　'+Math.floor(g.live/60)+' 秒';
   const [a,b]=g.stats,own=Math.round(100*a.possession/Math.max(1,a.possession+b.possession));
   body.innerHTML='<div class="fcFinal"><span>湖蓝</span><b>'+g.score.join('　∶　')+'</b><span>赤橙</span></div>'+
     row(a.shots,'射门',b.shots)+row(a.complete+' / '+a.passes,'传球成功',b.complete+' / '+b.passes)+row(a.steals,'抢断',b.steals)+
     row(a.saves,'扑救',b.saves)+row(a.posts,'门框',b.posts)+row(own+'%','控球',a.possession+b.possession?100-own+'%':'0%');
   $('fcChange').hidden=!!club||inMeet(state.fieldDay,'football');$('fcExit').hidden=false;$('fcReplay').hidden=!tape?.clips.length;
   $('fcNotice').textContent=club?status.yes?'等另一位同学确认':status.requested?'另一位已准备好':'两人都确认后继续':done?'可以再踢一场，交换开球顺序。':practice?'练习不计成绩':'V 切换机位，P 暂停。赛后可看进球回放。';
   go.disabled=!!status?.yes;go.textContent=official(g)?'查看总分':status?.yes?'已准备':done?'再来一场':'继续比赛';
 }
 body.addEventListener('click',e=>{
   const button=e.target.closest('button');if(!button||phase!=='menu')return;
   const {fcLocal,fcMode,fcLevel}=button.dataset;
   if(fcLocal!==undefined){local=!!Number(fcLocal);mode=0;practice=false}
   if(fcMode!==undefined){mode=Number(fcMode);practice=!network&&!local&&mode===2;if(practice)mode=0}
   if(fcLevel!==undefined)level=Number(fcLevel);
   menu(club?.status());
 });
 function open(pair=false){
   if(game||dialog.open||!ctx.prepare())return;
   local=!network&&pair===true;practice=false;mode=0;side=0;resetInput();
   menu(club?.status());show('menu');
 }
 function league(){
   open(true);
   if(!dialog.open||!local||game)return false;
   mode=0;practice=false;const saved=level;level=1;
   try{solo()}finally{level=saved}
   return true;
 }
 function finish(){
   delete hud.dataset.still;frames=tape=null;club?.leave();controls.clear();
   if(dialog.open)dialog.close();
   hud.hidden=true;document.body.classList.remove('fcPlaying');
   world?.dispose();world=game=null;side=age=0;phase='menu';resetInput();redraw();
 }
 function start(g,other){
   world?.dispose();world=null;
   delete hud.dataset.still;game=g;last=age=0;phase='play';opening=club?0:113;resetInput();
   if(dialog.open)dialog.close();
   world=stadiumWorld(ctx,other||ctx.peer,side,g);
   view=0;tape=club?null:highlights(g);controls.setup(g,side);
   document.body.classList.add('fcPlaying');hud.hidden=false;$('fcReview').hidden=true;redraw();return true;
 }
 function solo(){
   const played=local?mode===2?book.pair:state.together.football.played:book.played;
   start(fixture({players:local?2:1,first:practice?0:played%2,level,mode,practice,seed:Math.floor(Math.random()*4294967296)}));
 }
 function stop(){
   if(!game)return;
   resetInput();age=0;controls.clear();
   if(!club){tape?.stop();reset(game)}
   sounds.frame(0,ctx.time(),0,false,true);summary(club?.status());show(game.over?'end':'pause');
 }
 function pause(){
   if(phase==='review'){back();return}
   if(!game||phase!=='play'||game.over)return;
   if(club)club.pause();else stop();
 }
 function resume(){
   phase='play';age=0;resetInput();controls.clear();if(dialog.open)dialog.close();redraw();
 }
 function cycle(){
   if(phase==='review'){replayCam=(replayCam+1)%3;paintReplay();redraw();return}
   view=local?view===2?0:2:innerWidth<innerHeight*1.03?view===1?0:1:(view+1)%3;redraw();
 }
 function action(){
   if(phase==='menu'){if(club)club.enter({mode,level});else solo()}
   else if(club)club.vote();
   else if(official(game))finish();
   else if(game.over)solo();
   else resume();
 }
 function dismiss(){if(phase==='pause'&&!club)resume();else finish()}
 function mark(){
   if(local){
     if(game.team){book.pair++;if(game.winner===0)book.pairWins++}
     else versusRecord(state,'football',game,game.winner);
   }else{
     book.played++;if(game.winner===0)book.won++;
     book.goals+=game.score[0];book.passes+=game.stats[0].complete;
     book.best=Math.max(book.best,game.score[0]);
   }
   ctx.save();
 }

 const speeds=[.25,.5,1,1.5];
 function paintReplay(){
   if(!frames)return;
   if(held)hud.dataset.still='true';else delete hud.dataset.still;
   const g=replayPose(frames,clock);
   world.draw(g,1/60,replayCam,true);controls.update(g,world,0,replayCam,true);
   $('fcSwitch').textContent=['场边','门线','追球'][replayCam];
   $('fcSwitch').setAttribute('aria-label','切换回放机位，当前'+$('fcSwitch').textContent);
   $('fcScrub').value=clock;$('fcRate').textContent=speeds[rate]+' ×　'+(clock/60).toFixed(1)+' s';
   $('fcPlay').textContent=clock>=frames.length-1?'重播':held?'播放':'暂停';
 }
 function review(j){
   const list=tape?.clips;if(!list?.length)return;
   clip=(j+list.length)%list.length;
   const goal=list[clip].goal;
   frames=rebuild(list[clip]);
   clock=0;held=false;phase='review';dialog.close();
   $('fcScrub').max=frames.length-1;$('fcClip').textContent='第 '+(clip+1)+' / '+list.length+' 球　·　'+(goal.team?'赤橙':'湖蓝');
   hud.classList.add('fcViewing');$('fcReview').hidden=false;
   paintReplay();redraw();
 }
 function toggle(){
   if(phase!=='review')return;
   if(clock>=frames.length-1){clock=0;held=false}else held=!held;
   paintReplay();redraw();
 }
 function back(){
   if(phase!=='review')return;
   delete hud.dataset.still;hud.classList.remove('fcViewing');$('fcReview').hidden=true;frames=null;
   world.draw(game,0,view);controls.update(game,world,opening,view);stop();
 }
 function keydown(e){
   if(phase==='review'){
     if(e.repeat)return true;
     if(e.code==='Escape')back();
     if(e.code==='Space')toggle();
     if(e.code==='KeyV')cycle();
     if(e.code==='KeyS')$('fcRateKey').click();
     if(e.code==='ArrowRight'||e.code==='ArrowLeft')review(clip+(e.code==='ArrowRight'?1:-1));
     return true;
   }
   if(dialog.open){
     if(e.code==='Escape'){if(!e.repeat)dismiss();return true}
     if(phase!=='menu'&&e.code==='KeyR'&&!e.repeat&&tape?.clips.length&&!e.ctrlKey&&!e.metaKey){review(tape.clips.length-1);return true}
     if(phase==='pause'&&e.code==='KeyP'){if(!e.repeat)action();return true}
     return false;
   }
   return !!game&&phase==='play'&&controls.key(e,true);
 }
 const keyup=e=>{if(phase==='play')controls.key(e,false)};
 $('fcLeaveMenu').onclick=dismiss;go.onclick=action;$('fcExit').onclick=finish;
 $('fcChange').onclick=()=>{finish();open(local)};
 $('fcReplay').onclick=()=>review(tape.clips.length-1);
 $('fcPrev').onclick=()=>review(clip-1);$('fcNext').onclick=()=>review(clip+1);
 $('fcRateKey').onclick=()=>{rate=(rate+1)%speeds.length;paintReplay()};
 $('fcSwitch').onclick=cycle;$('fcDone').onclick=back;$('fcPlay').onclick=toggle;
 $('fcScrub').oninput=e=>{held=true;clock=Number(e.target.value);paintReplay()};
 dialog.oncancel=e=>{e.preventDefault();dismiss()};
 addEventListener('blur',()=>{if(game&&phase==='play')pause()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&phase==='play')pause()});
 addEventListener('resize',()=>{if(game){controls.commit();redraw()}});
 function frame(dt,fresh){
   if(!game||!world)return;
   if(phase==='review'){
     if(!held&&!fresh){
       const from=Math.floor(clock);
       clock=Math.min(frames.length-1,clock+dt*60*speeds[rate]);
       // Consume every crossed event once, even at 1.5x on a 30 Hz phone.
       // Scrubbing, changing camera and paused redraws remain silent.
       for(let n=from+1;n<=clock;n++)for(const e of frames[n].sounds)sounds.football(e);
       if(clock>=frames.length-1)held=true;
     }
     if(!held||fresh||hud.dataset.still!=='true')paintReplay();
     return;
   }
   if(fresh||phase!=='play')dt=0;
   if(phase==='play'){
     if(club){
       const state=club.draw(dt);if(!state)return;
       game=state.football;opening=state.countdown||(!club.live?1:0);
     }else{
       age+=dt*60;
       while(age>=1&&!game.over){age--;if(opening)opening--;else tape.step()}
     }
     sounds.frame(dt,ctx.time(),0,false,true);
     for(const e of game.events)if(e.id>last){if(game.t-e.t<13)sounds.football(e);last=e.id}
   }
   world.draw(game,dt,view);
   if(phase==='play'){
     controls.update(game,world,opening,view);
     if(!club&&game.over){mark();stop()}
   }
 }
 return {open,league,finish,pause,keydown,keyup,frame,dialog,
   get game(){return game},get world(){return world},get tape(){return tape},get side(){return side},get phase(){return phase},
   get ready(){return !opening&&(!club||club.live)},get active(){return !!game},
   get running(){return phase==='play'||phase==='review'&&!held},get elapsed(){return clock},get view(){return view}};
}
