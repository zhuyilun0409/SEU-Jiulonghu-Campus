import {official,inMeet} from '../field-day/model.js';
import html from './session.html';
import css from './duel.css';
import {icon} from './icons.js';
import {arena} from './arena.js';
import {duel,recordWin,stepDuel} from './battle.js';
import {hz,campusSchools,schools} from './powers.js';
import {replayFight,versus} from './versus.js';
import {board} from './hud.js';
import {bindings} from './controls.js';
import {drill,stepDrill} from './drill.js';
import {installTrials,dojo} from './trials/screen.js';
import {beginTape,command,clearBuffer,pack} from './playback.js';
import {reviewRoom} from './review.js';
import {dualRoster} from './seating.js';
import {pairID,twoDuel,twoKey} from './shared.js';
import {versusRecord} from '../together.js';

export function installDuel(){
  const style=document.createElement('style');style.textContent=css;document.head.append(style);
  document.body.insertAdjacentHTML('beforeend',html);
}
export function duelSession({$,state,renderer,sounds,save,resize,redraw,network,notify}){
  $('keyOverview').insertAdjacentHTML('afterend',
    '<button class="action" id="duelMenu" aria-haspopup="dialog" aria-keyshortcuts="Z">'+icon('swords')+
    '异能对决 · '+(network?'好友约战':'单机挑战')+'<kbd>Z</kbd></button>');
  const dialog=$('duelSession'),ui=board($,state);
  let stage,loaded=false,loading,g,acc=0,onLeave,sendKey;
  const focus=id=>$(id).focus({preventScroll:true});
  if(!network)installTrials($);
  const trial=network?null:dojo({$,dialog,state,save,view:ui.view,redraw,setup(){setup();focus('trialMenu')},
    launch(fight){g=fight;begin()},watch:source=>review.start(source)});
  const review=network?null:reviewRoom({$,state,dialog,ui,trial,redraw,sounds,notify,arena:()=>stage});
  let local=false;
  const roster=network?null:dualRoster({$,state,show:ui.view,start,watch:clip=>review.start(clip)});
  bindings(dialog,{cast,start,pause,resume,retry,trial,review,roster,shared:code=>twoKey(g,code)});
  function cast(slot,side,index=0){
    if(g.drill?.result)return;
    if(!network)return command(g,slot,side,local?index:0);
    if(g.stage==='live')sendKey?.({round:g.round,slot,side});
  }
  function setup(){
    if(network)return;
    if(local){
      g=null;acc=0;roster.open(loaded);redraw();return;
    }
    dialog.dataset.category=state.duel.category==='campus'?'campus':'classic';
    g=duel(state.duel);acc=0;
    ui.setup(state.duel,loaded);trial.menu(loaded);if(loaded)review.menu();redraw();
  }
  // Both peers finish loading their rigs before claiming a seat. A slow
  // device therefore never misses the start or joins a match mid-round.
  async function prepare(){
    if(loaded)return;
    if(!loading)loading=(async()=>{
      stage=arena(renderer,state);
      await stage.ready;
      loaded=true;
    })();
    try{await loading}finally{loading=null}
  }
  async function open(leave,course=false,two=false){
    local=!network&&two===true;
    dialog.classList.toggle('sdActive',local);
    const ready=local?'sdStart':'duelStart';
    onLeave=leave;dialog.returnValue='';
    const back=$('duelSetup').querySelector('[data-duel-close]');
    back.setAttribute('aria-label',leave?'返回大乱斗':'返回校园');
    back.textContent=leave?'←':'×';
    setup();dialog.showModal();
    if(loaded){if(course)trial.open();else focus(ready);return}
    try{
      await prepare();
      if(dialog.open&&dialog.dataset.view===(local?'pairs':'setup')){
        setup();if(course)trial.open();else focus(local?'sdStart':'duelStart');
      }
    }catch{
      $(ready).textContent='擂台载入失败，请退出后重试';
    }
  }
  function begin(){
    acc=0;beginTape(g);ui.play(g);trial?.field(g);dialog.focus({preventScroll:true});redraw();
  }
  function start(){
    if(!dialog.open||!loaded)return;
    if(network){
      if(g.stage==='done')dialog.close('party');
      return;
    }
    if(official(g)){dialog.close('campus');return}
    const seed=Math.floor(Math.random()*4294967296);
    g=local?twoDuel(roster.picked,seed):duel(state.duel,seed);
    begin();save();
  }
  function practice(kind){
    if(network||!dialog.open||!loaded)return;
    g=drill(state.duel,kind,g.drill);begin();
  }
  function retry(){if(g.drill)practice(g.drill.kind)}
  function challenge(t,send,leave){
    if(!loaded||dialog.open&&(!t.rematchOf||g?.stage!=='done'))return false;
    g=versus(t.powers,t.index,t.names,t.female);
    sendKey=send;onLeave=leave;
    dialog.returnValue='';if(!dialog.open)dialog.showModal();begin();return true;
  }
  function receive(packet){
    if(!dialog.open||!g.peer||!replayFight(g,packet))return false;
    if(g.stage==='done'){result();redraw()}
    return true;
  }
  function cancel(){
    onLeave=sendKey=null;
    if(dialog.open)dialog.close();
  }
  function pause(){
    if(dialog.dataset.view!=='play')return;
    clearBuffer(g);ui.view('pause');focus('duelResume');
  }
  function resume(){
    ui.view('play');dialog.focus({preventScroll:true});redraw();
  }
  function result(){
    if(!network){
      const tape=pack(g);
      if(local){
        if(tape)state.lastPairDuel=tape;
        versusRecord(state,pairID,g,g.winner);
      }else if(tape)state.lastDuel=tape;
      $('duelWatch').hidden=!tape;
      recordWin(state.duel,g);save();
    }
    ui.result(g);
    if(!network){
      $('duelReplay').textContent=official(g)?'查看总分':'再战一场';
      for(const b of dialog.querySelectorAll('[data-duel-reset]'))b.hidden=inMeet(state.fieldDay,pairID);
    }
    focus('duelReplay');
  }
  for(const btn of $('duelCategories').children)btn.onclick=()=>{
    const category=btn.dataset.duelCategory;
    const list=category==='campus'?campusSchools:schools;
    state.duel.category=category;state.duel.hero=list[0].id;state.duel.rival=list[1].id;
    setup();
  };
  dialog.addEventListener('click',e=>{
    const btn=e.target.closest?.('[data-duel-power]');
    if(btn){state.duel.hero=btn.dataset.duelPower;setup()}
  });
  for(const btn of $('duelRanks').children)btn.onclick=()=>{state.duel.rank=Number(btn.dataset.duelRank);setup()};
  $('duelEnemy').onchange=e=>{state.duel.rival=e.target.value;setup()};
  $('duelStart').onclick=$('duelReplay').onclick=start;
  $('duelLearn').onclick=()=>practice('chain');
  $('duelRetry').onclick=retry;
  for(const btn of dialog.querySelectorAll('[data-drill]'))btn.onclick=()=>practice(btn.dataset.drill);
  $('duelPause').onclick=pause;$('duelResume').onclick=resume;
  if(network){
    $('duelPaused').querySelector('h2').textContent='对决仍在继续';
    $('duelPaused').querySelector('.duelGold').textContent='好友房　/　退出将结束双方对决';
    $('duelPaused').querySelector('[data-duel-close]').textContent='结束对决并返回校园';
    $('duelPause').setAttribute('aria-label','对决菜单，比赛继续计时');
    $('duelReplay').textContent='返回大乱斗';
  }
  for(const b of dialog.querySelectorAll('[data-duel-reset]')){
    b.hidden=!!network;b.onclick=()=>{setup();focus(local?'sdStart':'duelStart')};
  }
  for(const b of dialog.querySelectorAll('[data-duel-close]'))b.onclick=()=>dialog.close(b.closest('#duelSetup')?'party':'campus');
  dialog.addEventListener('close',()=>{
    if(dialog.open)return;
    review?.quit();
    local=false;dialog.classList.remove('sdActive');
    if(!network)for(const b of dialog.querySelectorAll('[data-duel-reset]'))b.hidden=false;
    const leave=onLeave;onLeave=sendKey=null;
    acc=0;resize();redraw();
    leave?.(dialog.returnValue==='party'||dialog.dataset.view==='setup');
  });
  function frame(dt){
    if(!loaded)return;
    if(review?.showing){review.frame(dt);return}
    const view=dialog.dataset.view;
    if(view==='pairs'||!g)return;
    if(view==='play'){
      if(!network){
        acc+=dt*hz;
        while(acc>=1){
          acc--;
          if(g.drill){
            if(stepDrill(g)){g=drill(state.duel,g.drill.kind,g.drill);break}
          }else stepDuel(g);
        }
        if(g.trial&&(g.stage==='break'||g.stage==='done'))trial.settle(g);
        else if(!g.drill&&g.stage==='done')result();
      }
      for(const e of g.events)if(!e.heard){e.heard=true;if(g.clock-e.t<12)sounds.duel(e)}
    }
    const lens=g.localPair&&g.stage!=='done'?1:undefined;
    stage.render(g,dt,view==='setup'||view==='trial',lens);
    if(view==='play'&&g.stage!=='done'){
      ui.frame(g,stage.camera,lens);
      if(g.trial)trial.tick(g);
    }
  }
  return {open,prepare,challenge,receive,cancel,frame,review,get active(){return dialog.open},get game(){return review?.state??g},get scene(){return stage}};
}
