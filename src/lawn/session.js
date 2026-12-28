import html from './session.html';
import css from './session.css';
import {teamRoom} from './room.js';
import {laneLength} from './tandem.js';
import {limits,advance,begin,canThrow,cancel,newRelay,initializeStats,recordGame,receiving,release,setAim} from './model.js';
import {discPin} from '../library-plan.js';
import {palettes} from './props.js';
import {lawnWorld} from './world.js';

const {abs,max,min}=Math;
const pct=x=>Math.round(x*10000)*.01+'%';
export {initializeStats as restoreDisc};
export function installLawn(){
  const style=document.createElement('style');style.textContent=css;document.head.append(style);
  document.body.insertAdjacentHTML('beforeend',html);
}
export function nearDisc(foot){
  const dx=foot.x-discPin[1],dz=foot.z-discPin[2];
  return foot.y<1.4&&dx*dx+dz*dz<=7.7**2;
}

export function lawnSession(ctx){
  const {$,state,sounds,redraw,save,notify,resetInput}=ctx;
  const stats=state.discStats=initializeStats(state.discStats);
  const dialog=$('lawnHub'),hud=$('discHud'),pad=$('discPad'),launch=$('lfThrow');
  const modes=[...dialog.querySelectorAll('[data-relay]')],skins=[...dialog.querySelectorAll('[data-skin]')];
  const arrows=[...hud.querySelectorAll('[data-dir]')];
  const left=arrows[0],right=arrows[1],tip=$('lfTip'),assist=$('lfAssist'),bar=$('lfGauge');
  const marker=$('lfPointer'),good=$('lfGood'),sweet=$('lfSweet'),response=$('lfResponse');
  const touch=matchMedia('(pointer:coarse)').matches;
  const input={axis:0,fine:false},keys=new Set(),fingers=new Map();
  let world,game,mode='setup',previous=-1,pressed=null,drag=null;
  let team=null;
  const fill=(n,s)=>{if(n.textContent!==String(s))n.textContent=s};
  function skin(index){
    stats.skin=index;
    const p=palettes[index];
    for(const key of ['base','edge','trim'])dialog.style.setProperty('--plate-'+key,p[key]);
    skins.forEach((button,j)=>{
      button.style.setProperty('--tone',palettes[j].base);
      button.setAttribute('aria-pressed',String(stats.skin===j));
    });
    fill($('lfTone'),p.name);
  }
  function choose(){
    skin(stats.skin);
    modes.forEach((button,j)=>button.setAttribute('aria-pressed',String(stats.practice===(j===1))));
    fill($('lfRecord'),stats.games?'最高 '+stats.score+' 分　/　'+stats.chain+' 连击':stats.practice?'自由练习不限时':'首次蓄力开始计时');
    fill($('lfLine'),stats.practice?'和搭档自由传接':'和搭档一起挑战 60 秒');
    fill($('lfHowThrow'),(touch?'按左右键瞄准，长按蓄力':'A / D 瞄准，按住空格蓄力')+'。让虚线落进圆环，在绿色区间松开。');
    fill($('lfHowCatch'),(touch?'按左右键或点落点':'按 A / D 或点击落点')+'跑进地上的光圈，站稳后自动接盘。');
    room?.setup();
  }
  function page(next){
    mode=next;
    const setup=next==='setup';
    $('lfSetup').hidden=!setup;$('lfRecap').hidden=setup;
    $('lfClose').setAttribute('aria-label',setup?'关闭草坪活动':next==='pause'?'继续传接':'回到草坪');
    if(setup){
      fill($('lawnTitle'),'飞盘接力');choose();
    }
    if(!dialog.open)dialog.showModal();
    if(!setup)room?.update();
    dialog.scrollTop=0;
    (setup?$('lfStart'):$('lfContinue')).focus({preventScroll:true});
    redraw();
  }
  function open(){
    if(dialog.open||game||!ctx.prepare())return;
    resetInput();page('setup');
  }
  function clear(){
    if(team)team.clear();else if(game)cancel(game);
    fingers.clear();keys.clear();drag=pressed=null;
    input.axis=0;input.fine=false;input.move=undefined;
    launch.classList.remove('lf-active');
    left.classList.remove('lf-active');right.classList.remove('lf-active');
  }
  function finish(){
    clear();resetInput();room?.leave();team=null;mode='setup';
    if(dialog.open)dialog.close();
    if(game){
      const practice=game.practice;
      world.dispose();world=game=null;hud.hidden=true;
      document.body.classList.remove('lawnPlaying');
      sounds.frame(0,ctx.time(),0,false,true);
      notify(practice?'练习结束 · 已回到中央大草坪':'已回到中央大草坪');
    }
    save();redraw();
  }
  function launchTeam(session,partner,index,side){
    const d=side?laneLength+2*limits.reach:0,yaw=discPin[3];
    if(!world&&!ctx.arrive([discPin[0],discPin[1]-Math.sin(yaw)*d,discPin[2]-Math.cos(yaw)*d,yaw+side*Math.PI]))return false;
    if(dialog.open)dialog.close();
    clear();resetInput();
    if(!world)world=lawnWorld({...ctx,peer:partner},index,d);
    team=session;game=team.g;mode='play';previous=-1;
    document.body.classList.add('lawnPlaying');hud.hidden=false;
    fill($('lfMode'),'双人接力');fill($('lfTimerName'),'剩余');
    response.textContent='';paint();redraw();return true;
  }
  function start(){
    if(room){room.enter(stats.skin);return}
    if(!world&&!ctx.arrive(discPin))return;
    if(dialog.open)dialog.close();
    clear();resetInput();
    if(!world)world=lawnWorld(ctx,stats.skin);
    game=newRelay(stats.practice?'practice':'relay');mode='play';previous=-1;
    document.body.classList.add('lawnPlaying');hud.hidden=false;
    fill($('lfMode'),game.practice?'自由练习':'接力得分');
    fill($('lfTimerName'),game.practice?'往返':'剩余');
    response.textContent='';
    save();paint();redraw();
  }
  function recap(result){
    if(!game||dialog.open)return;
    clear();
    const g=game;
    sounds.frame(0,ctx.time(),0,false,true);
    const record=result&&!team&&recordGame(g,stats);
    if(result&&!team)save();
    fill($('lawnTitle'),result?(record?'新的纪录':'接力结束'):g.practice?'暂停练习':'暂停接力');
    fill($('lfLine'),result?'中央大草坪 · 60 秒传接':g.practice?'自由练习 · 无风':'还剩 '+Math.ceil(g.limit-g.playTime)+' 秒');
    fill($('lfResultScore'),g.score);fill($('lfResultCatch'),g.caught);
    fill($('lfResultChain'),g.best);fill($('lfResultPerfect'),g.perfect);
    const message=g.thrown?('传出 '+g.thrown+' 盘，搭档接住了 '+g.passed+' 盘。'+(g.missed===0?'每一盘都接回来了。':g.passed>g.caught?'接回传时早点向光圈移动，靠近中心还有额外分数。':'风往右吹时，瞄准点稍微靠左。')):'先把虚线末端对准圆环，蓄力指针进绿区就松开。';
    fill($('lfComment'),result?message:g.practice?'练习没有时间限制，退出后不计入挑战纪录。':'暂停时不计时。重新开始会放弃本局得分。');
    fill($('lfAgain'),result?'换个玩法':'重新开始');
    $('discFreeze').hidden=!!room||!!result;
    fill($('lfContinue'),result?'再来一局':g.practice?'继续练习':'继续接力');
    page(result?'result':'pause');
  }
  function resume(){
    if(room){room.vote();return}
    if(mode==='result'){start();return}
    unpause();
  }
  function unpause(){
    if(mode!=='pause')return;
    mode='play';dialog.close();clear();redraw();
  }
  function dismiss(){if(mode==='pause')resume();else finish()}
  for(const [i,b] of modes.entries())b.onclick=()=>{stats.practice=i===1;choose()};
  for(const [i,b] of skins.entries())b.onclick=()=>{stats.skin=i;choose()};
  $('lfFair').hidden=!!ctx.network&&!ctx.network.fair;
  $('lfFair').onclick=()=>{finish();ctx.fair()};
  $('lfPutt').hidden=!!ctx.network&&!ctx.network.putt;
  $('lfPutt').onclick=()=>{finish();ctx.putt()};
  $('lfKite').onclick=()=>{finish();ctx.kite()};
  $('lfStart').onclick=start;
  $('lfPause').onclick=pause;
  $('lfHome').onclick=finish;
  $('lfClose').onclick=dismiss;
  $('lfAgain').onclick=()=>{if(mode==='result'){finish();open()}else start()};
  $('lfContinue').onclick=resume;
  dialog.oncancel=e=>{e.preventDefault();dismiss()};
  // The campus can also dismiss a sheet through its backdrop. A delayed
  // close event from the previous sheet must never stop a new session.
  dialog.addEventListener('close',()=>{
    if(dialog.open)return;
    if(!game&&mode==='setup'){room?.leave();return}
    if(game&&(mode==='pause'||mode==='result')){
      if(team)page(mode);else dismiss();
    }
  });
  // Avoid forwarding held keys to the campus immediately after exit.
  const typing=e=>e.metaKey||e.ctrlKey||e.altKey||e.isComposing;
  function keydown(e){
    if(typing(e))return false;
    if(dialog.open)return false;
    if(!game)return false;
    if(e.code==='Escape'||e.code==='KeyP'){
      if(!e.repeat)pause();return true;
    }
    if(e.code==='Space'){
      if(!e.repeat&&pressed===null&&!team?.ack&&begin(game))pressed='key';
      return true;
    }
    if(['ArrowLeft','ArrowRight','KeyA','KeyD','ShiftLeft','ShiftRight'].includes(e.code)){
      keys.add(e.code);
      if(!e.code.startsWith('Shift'))input.move=undefined;
      return true;
    }
    return /^(Key|Digit|Arrow)/.test(e.code);
  }
  function toss(){if(team)team.commit();else release(game)}
  function keyup(e){
    if(!game)return;
    keys.delete(e.code);
    if(!dialog.open&&e.code==='Space'&&pressed==='key'){toss();pressed=null}
  }
  function hold(e){
    if(!game||dialog.open||e.button!==0)return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    if(e.currentTarget===launch){
      if(pressed===null&&!team?.ack&&begin(game))pressed=e.pointerId;
    }else if(e.currentTarget===pad){
      if(drag!=null)return;
      drag=e.pointerId;
      move(e);
    }else{
      fingers.set(e.pointerId,Number(e.currentTarget.dataset.dir));input.move=undefined;
    }
  }
  function move(e){
    if(e.pointerId!==drag||!game||dialog.open)return;
    const x=world.lane(game,e.clientX);
    if(receiving(game))input.move=x;
    else if(canThrow(game))setAim(game,x);
  }
  function lift(e){
    fingers.delete(e.pointerId);
    if(e.pointerId===pressed){
      if(game){if(e.type==='pointerup')toss();else cancel(game)}
      pressed=null;
    }
    if(e.pointerId===drag)drag=null;
  }
  for(const el of [launch,pad,...arrows]){
    el.onpointerdown=hold;el.onpointerup=el.onlostpointercapture=el.onpointercancel=lift;
  }
  pad.onpointermove=move;hud.oncontextmenu=e=>e.preventDefault();
  function pause(){
    if(mode!=='play'||!game)return;
    if(team)room.requestPause();else recap(false);
  }
  window.addEventListener('blur',pause);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});

  const board=$('lfScore'),chain=$('lfChain'),clock=$('lfClock'),wind=$('lfWind'),arrow=$('lfWindArrow'),distance=$('lfDistance');
  const compact=()=>innerWidth<680||innerHeight<500;
  const room=ctx.network?teamRoom(ctx,{open,finish,clear,skin,mode:()=>mode,launch:launchTeam,pause:recap,resume:unpause}):null;
  function paint(){
    const g=game,receive=receiving(g),ready=canThrow(g)&&!team?.ack;
    fill(board,g.score);fill(chain,'×'+g.chain);
    fill(clock,g.practice?g.caught:Math.ceil(g.limit-g.playTime));
    clock.classList.toggle('urgent',!g.practice&&g.playTime>50);
    fill(distance,g.dist.toFixed(1)+' m');
    fill(arrow,g.wind<0?'←':g.wind>0?'→':'');
    fill(wind,g.wind?abs(g.wind).toFixed(1)+' m/s':'无风');
    if(bar.hidden===ready)bar.hidden=!ready;
    if(launch.disabled===ready)launch.disabled=!ready;
    launch.classList.toggle('lf-active',g.charge);
    fill(launch,g.charge?'松开':ready?'蓄力':receive?'接盘':'传盘');
    if(ready){
      const offset=g.aim+g.bias-g.targetX,locked=abs(offset)<g.radius*.73;
      const guide=locked?(g.charge?'在绿色区间松开':'已对准，按住'+(touch?'蓄力':'空格蓄力')):offset<0?'向右瞄准 →':'← 向左瞄准';
      fill(tip,team&&!g.charge&&locked?(touch?'轮到你了 · 长按蓄力':'轮到你了 · 按住空格传盘'):guide);
      fill(assist,touch?'左右瞄准 · 也可点画面':'A / D 瞄准　·　Shift 微调　·　空格传盘');
      const low=pct(g.lo),width=pct(g.hi-g.lo);
      const zone=min(.038,.4*(g.hi-g.lo));
      if(good.dataset.dist!==String(g.dist)){
        good.style.left=low;good.style.width=width;good.dataset.dist=g.dist;
        sweet.style.left=pct(g.ideal-zone);sweet.style.width=pct(2*zone);
      }
      marker.style.left=pct(g.power);
    }else if(receive){
      const dx=g.receiveX-g.x;
      const center=abs(dx)<.38,inside=abs(dx)<(g.practice?1.12:max(.76,1.01-.029*g.difficulty));
      fill(tip,center?'就站在这里':inside?'进圈了，停稳接盘':dx<0?'← 向左跑进光圈':'向右跑进光圈 →');
      if(g.mateReady)fill(assist,g.mateArmed?'搭档正在蓄力　·　留意光圈移动':'搭档瞄准中　·　左右移动准备接盘');
      else fill(assist,(touch||compact()?'左右移动或点击光圈':'A / D 移动或点击光圈')+'　·　自动接盘');
    }else if(team){
      fill(tip,g.phase==='miss'?'准备下一盘':g.mateCaught?'接住了！':g.phase==='catch'?'轮到你传盘':'飞盘已出手');
      fill(assist,'搭档 '+room.partner+'　·　共同接住 '+g.caught+' 盘');
    }else{
      fill(tip,g.phase==='miss'?'再试一盘':g.phase==='catch'?'漂亮！':g.phase==='recover'?'准备下一盘':'飞盘已出手');
      fill(assist,g.phase==='catch'?'往返 '+g.caught+' 次　·　最佳连击 '+g.best:
        g.phase==='recover'?'留意下一次风向':'返回时跑进光圈，靠近中心有额外分数');
    }
    if(previous!==g.event){
      previous=g.event;
      const ev=g.last;
      if(!ev)return;
      if(ev.tag==='pass'||ev.tag==='catch')sounds.disc?.('catch');
      if(ev.tag==='return'||ev.tag==='throw')sounds.disc?.('throw');
      if(ev.tag==='pass'||ev.tag==='catch'||ev.tag==='miss'){
        input.move=undefined;
        response.toggleAttribute('data-err',ev.tag==='miss');
        response.classList.add('lf-pop');
        fill(response,ev.text+(ev.points?'　+'+ev.points:''));
      }else{
        response.classList.remove('lf-pop');response.textContent='';
      }
    }
    if(g.last&&g.elapsed-g.last.at>.98&&response.textContent){
      response.classList.remove('lf-pop');response.textContent='';
    }
  }
  function frame(step,fresh){
    if(!game)return;
    if(mode!=='play'){
      world.frame(game,0,false);return;
    }
    let l=keys.has('ArrowLeft')||keys.has('KeyA'),r=keys.has('ArrowRight')||keys.has('KeyD');
    for(const dir of fingers.values())if(dir<0)l=true;else r=true;
    left.classList.toggle('lf-active',l);right.classList.toggle('lf-active',r);
    input.axis=+r-+l;input.fine=keys.has('ShiftLeft')||keys.has('ShiftRight');
    if(input.axis)input.move=undefined;
    const reset=game.elapsed===0;
    const dt=fresh?0:step;
    if(team)team.animate(input,dt);else advance(game,input,dt);
    world.frame(game,dt,reset);paint();
    sounds.frame(dt,game.elapsed,0,false,false);
    if(!team&&game.phase==='end')recap(true);
  }
  return {open,dialog,frame,keydown,keyup,finish,get active(){return !!game},get game(){return game},
    get busy(){
      return !!(team||!game?.practice||!canThrow(game)||game.charge||keys.size||fingers.size||drag!==null);
    }};
}
