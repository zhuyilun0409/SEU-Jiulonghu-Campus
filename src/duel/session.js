import html from './session.html';
import css from './duel.css';
import {icon} from './icons.js';
import {arena} from './arena.js';
import {duel,press,recordWin,stepDuel} from './battle.js';
import {hz} from './powers.js';
import {board} from './hud.js';
import {bindings} from './controls.js';

export function installDuel(){
  const style=document.createElement('style');style.textContent=css;document.head.append(style);
  document.body.insertAdjacentHTML('beforeend',html);
}
export function duelSession({$,state,renderer,sounds,save,resize,redraw}){
  $('keyOverview').insertAdjacentHTML('afterend',
    '<button class="action" id="duelMenu" aria-haspopup="dialog" aria-keyshortcuts="Z">'+icon('swords')+'异能对决 · 单机挑战<kbd>Z</kbd></button>');
  const dialog=$('duelSession'),ui=board($);
  let stage,loaded=false,loading=false,g,acc=0;
  const focus=id=>$(id).focus({preventScroll:true});
  bindings(dialog,{cast:(i,side)=>press(g,i,side),start,pause,resume});
  function setup(){
    g=duel(state.duel);acc=0;
    ui.setup(state.duel,loaded);redraw();
  }
  async function open(){
    setup();dialog.showModal();
    if(loaded){focus('duelStart');return}
    if(loading)return;
    loading=true;
    try{
      // The two private rigs and their arena are created only on first use.
      // Campus transforms, IK, gear, light probes and weather stay untouched.
      stage=arena(renderer,state);
      await stage.ready;
      loaded=true;
      if(dialog.open){setup();focus('duelStart')}
    }catch(err){
      console.error('异能对决载入失败',err);
      $('duelStart').textContent='擂台载入失败，请退出后重试';
    }finally{loading=false}
  }
  function start(){
    if(!dialog.open||!loaded)return;
    acc=0;
    g=duel(state.duel,Math.floor(Math.random()*4294967296));
    ui.play(g);dialog.focus({preventScroll:true});save();redraw();
  }
  function pause(){
    if(dialog.dataset.view!=='play')return;
    g.queue=null;ui.view('pause');focus('duelResume');
  }
  function resume(){
    ui.view('play');dialog.focus({preventScroll:true});redraw();
  }
  for(const btn of $('duelPowers').children)btn.onclick=()=>{state.duel.hero=btn.dataset.duelPower;setup()};
  for(const btn of $('duelRanks').children)btn.onclick=()=>{state.duel.rank=Number(btn.dataset.duelRank);setup()};
  $('duelEnemy').onchange=e=>{state.duel.rival=e.target.value;setup()};
  $('duelStart').onclick=$('duelReplay').onclick=start;
  $('duelPause').onclick=pause;$('duelResume').onclick=resume;
  for(const b of dialog.querySelectorAll('[data-duel-reset]'))b.onclick=()=>{setup();focus('duelStart')};
  for(const b of dialog.querySelectorAll('[data-duel-close]'))b.onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>{acc=0;resize();redraw()});
  function frame(dt){
    if(!loaded)return;
    const view=dialog.dataset.view;
    if(view==='play'){
      acc+=dt*hz;
      while(acc>=1){stepDuel(g);acc--}
      for(const e of g.events)if(!e.heard){e.heard=true;sounds.duel(e)}
      if(g.stage==='done'){
        recordWin(state.duel,g);ui.result(g);save();focus('duelReplay');
      }
    }
    stage.render(g,dt,view==='setup');
    if(view==='play'&&g.stage!=='done')ui.frame(g,stage.camera);
  }
  return {open,frame,get active(){return dialog.open},get game(){return g},get scene(){return stage}};
}
