import html from './session.html';
import css from './duel.css';
import {icon} from './icons.js';
import {arena} from './arena.js';
import {duel,press,recordWin,stepDuel} from './battle.js';
import {hz} from './powers.js';
import {replayFight,versus} from './versus.js';
import {board} from './hud.js';
import {bindings} from './controls.js';

export function installDuel(){
  const style=document.createElement('style');style.textContent=css;document.head.append(style);
  document.body.insertAdjacentHTML('beforeend',html);
}
export function duelSession({$,state,renderer,sounds,save,resize,redraw,network}){
  $('keyOverview').insertAdjacentHTML('afterend',
    '<button class="action" id="duelMenu" aria-haspopup="dialog" aria-keyshortcuts="Z">'+icon('swords')+
    '异能对决 · '+(network?'好友约战':'单机挑战')+'<kbd>Z</kbd></button>');
  const dialog=$('duelSession'),ui=board($);
  let stage,loaded=false,loading,g,acc=0,onLeave,sendKey;
  const focus=id=>$(id).focus({preventScroll:true});
  bindings(dialog,{cast,start,pause,resume});
  function cast(slot,side){
    if(!network)return press(g,slot,side);
    if(g.stage==='live')sendKey?.({round:g.round,slot,side});
  }
  function setup(){
    if(network)return;
    g=duel(state.duel);acc=0;
    ui.setup(state.duel,loaded);redraw();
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
  async function open(leave){
    onLeave=leave;dialog.returnValue='';
    const back=$('duelSetup').querySelector('[data-duel-close]');
    back.setAttribute('aria-label',leave?'返回大乱斗':'返回校园');
    back.textContent=leave?'←':'×';
    setup();dialog.showModal();
    if(loaded){focus('duelStart');return}
    try{
      await prepare();
      if(dialog.open&&dialog.dataset.view==='setup'){setup();focus('duelStart')}
    }catch{
      $('duelStart').textContent='擂台载入失败，请退出后重试';
    }
  }
  function begin(){
    acc=0;ui.play(g);dialog.focus({preventScroll:true});redraw();
  }
  function start(){
    if(!dialog.open||!loaded)return;
    if(network){
      if(g.stage==='done')dialog.close('party');
      return;
    }
    g=duel(state.duel,Math.floor(Math.random()*4294967296));
    begin();save();
  }
  function challenge(t,send,leave){
    if(!loaded||dialog.open)return false;
    g=versus(t.powers,t.index,t.names,t.female);
    sendKey=send;onLeave=leave;
    dialog.returnValue='';dialog.showModal();begin();return true;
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
    g.fighters[0].queue=null;ui.view('pause');focus('duelResume');
  }
  function resume(){
    ui.view('play');dialog.focus({preventScroll:true});redraw();
  }
  function result(){
    if(!network){recordWin(state.duel,g);save()}
    ui.result(g);focus('duelReplay');
  }
  for(const btn of $('duelPowers').children)btn.onclick=()=>{state.duel.hero=btn.dataset.duelPower;setup()};
  for(const btn of $('duelRanks').children)btn.onclick=()=>{state.duel.rank=Number(btn.dataset.duelRank);setup()};
  $('duelEnemy').onchange=e=>{state.duel.rival=e.target.value;setup()};
  $('duelStart').onclick=$('duelReplay').onclick=start;
  $('duelPause').onclick=pause;$('duelResume').onclick=resume;
  if(network){
    $('duelPaused').querySelector('h2').textContent='对决仍在继续';
    $('duelPaused').querySelector('.duelGold').textContent='好友房　/　退出将结束双方对决';
    $('duelPaused').querySelector('[data-duel-close]').textContent='结束对决并返回校园';
    $('duelPause').setAttribute('aria-label','对决菜单，比赛继续计时');
    $('duelReplay').textContent='返回大乱斗';
  }
  for(const b of dialog.querySelectorAll('[data-duel-reset]')){
    b.hidden=!!network;b.onclick=()=>{setup();focus('duelStart')};
  }
  for(const b of dialog.querySelectorAll('[data-duel-close]'))b.onclick=()=>dialog.close(b.closest('#duelSetup')?'party':'campus');
  dialog.addEventListener('close',()=>{
    if(dialog.open)return;
    const leave=onLeave;onLeave=sendKey=null;
    acc=0;resize();redraw();
    leave?.(dialog.returnValue==='party'||dialog.dataset.view==='setup');
  });
  function frame(dt){
    if(!loaded)return;
    const view=dialog.dataset.view;
    if(view==='play'){
      if(!network){
        acc+=dt*hz;
        while(acc>=1){stepDuel(g);acc--}
        if(g.stage==='done')result();
      }
      for(const e of g.events)if(!e.heard){e.heard=true;if(g.clock-e.t<12)sounds.duel(e)}
    }
    stage.render(g,dt,view==='setup');
    if(view==='play'&&g.stage!=='done')ui.frame(g,stage.camera);
  }
  return {open,prepare,challenge,receive,cancel,frame,get active(){return dialog.open},get game(){return g},get scene(){return stage}};
}
