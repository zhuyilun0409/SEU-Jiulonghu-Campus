import {freshInput} from './match.js';
import {courtHands} from './basket-pair.js';

const $=id=>document.getElementById(id);
const clamp=(v,lo=-1,hi=1)=>Math.min(hi,Math.max(lo,v));
const actions={KeyE:1,KeyQ:2,KeyF:3};
const gestures={KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',KeyS:'duck',ArrowDown:'duck',KeyW:'jump',ArrowUp:'jump',Space:'jump',KeyE:'use'};

export function controls({dialog,live,pause,sendRun}){
  const keys=new Set(),pointerButtons=new Map(),stick=$('cupStick'),pad=$('cupLook');
  let finger,drag,action=0,lastDrag=0,racing=false,basket=false,cut=null;
  let rush=false;
  let paired=false,hands=null;
  const moves=[];
  // A LAN gesture is an edge, not a held direction. Send it immediately
  // without waiting for a local frame and then the next room heartbeat.
  const enqueue=action=>{if(rush&&live()&&action&&!sendRun?.(action)&&moves.length<6)moves.push(action)};
  const look={yaw:0,pitch:.38,overview:false},move={x:0,y:0};
  function rest(){
    move.x=move.y=0;finger=null;stick.firstElementChild.style.transform='';
  }
  function reset(){
    hands?.reset();
    moves.length=0;
    keys.clear();pointerButtons.clear();action=0;cut=null;drag=null;rest();
    for(const b of dialog.querySelectorAll('[data-key]'))b.classList.remove('down');
  }
  function mode(race,court=false,runner=false,two=false){
    paired=two;
    if(two)hands??=courtHands(dialog,()=>paired&&live());
    reset();racing=race;basket=court;rush=runner;look.yaw=0;look.pitch=race?0:.37;look.overview=false;
  }
  function switchView(){
    if(!live()||!basket)return;
    look.overview=!look.overview;
    look.yaw=0;look.pitch=.37;
  }
  $('cupCourtView').onclick=switchView;
  function direction(){
    return {x:clamp(pressed('KeyD')-pressed('KeyA')+move.x),
      y:clamp(pressed('KeyW','ArrowUp')-pressed('KeyS','ArrowDown')+move.y)};
  }
  function trigger(act){
    action=act;
    // Keep the direction at the instant F was pressed, even if a quick
    // flick of the stick ends before the next rendered frame.
    cut=basket&&act===3?direction():null;
  }
  function key(e){
    if(!dialog.open)return;
    if(e.metaKey||e.ctrlKey||e.altKey||e.isComposing)return;
    if(e.code==='Escape'||(e.code==='KeyP'&&paired&&(live()||dialog.dataset.view==='break'))){
      e.preventDefault();e.stopImmediatePropagation();
      if(e.type==='keydown'&&!e.repeat)pause();
      return;
    }
    if(!live())return; // Tab and Enter use native buttons in menus.
    e.stopImmediatePropagation();
    if(paired){
      e.preventDefault();
      if(e.repeat)return;
      if(e.code==='KeyV'){if(e.type==='keydown')switchView();return}
      hands.key(e);return;
    }
    if(e.code==='Tab'){e.preventDefault();return}
    e.preventDefault();
    if(e.type==='keyup')keys.delete(e.code);
    else if(!e.repeat){
      if(rush)enqueue(gestures[e.code]);
      else if(basket&&e.code==='KeyV')switchView();
      else if(actions[e.code]){
        if(basket&&e.code==='KeyE')keys.add(e.code);
        trigger(actions[e.code]);
      }
      else keys.add(e.code);
    }
  }
  for(const type of ['keydown','keyup'])addEventListener(type,key,true);
  dialog.oncancel=e=>{e.preventDefault();pause()};
  for(const b of dialog.querySelectorAll('[data-rush]')){
    b.onpointerdown=e=>{if(e.button===0){e.preventDefault();enqueue(b.dataset.rush)}};
    b.onclick=e=>{if(!e.detail)enqueue(b.dataset.rush)};
  }
  for(const b of dialog.querySelectorAll('[data-act]')){
    b.onpointerdown=e=>{
      if(!basket||!live()||b.disabled||e.button!==0)return;
      b.setPointerCapture(e.pointerId);
      if(b.dataset.act==='1')pointerButtons.set(e.pointerId,'KeyE');
      trigger(+b.dataset.act);
    };
    b.onlostpointercapture=b.onpointercancel=b.onpointerup=e=>pointerButtons.delete(e.pointerId);
    b.onclick=e=>{if(live()&&(!basket||!e.detail))trigger(+b.dataset.act)};
  }
  for(const b of dialog.querySelectorAll('[data-key]')){
    b.onpointerdown=e=>{
      if(!live())return;
      e.preventDefault();b.setPointerCapture(e.pointerId);
      pointerButtons.set(e.pointerId,b.dataset.key);b.classList.add('down');
    };
    b.onlostpointercapture=b.onpointercancel=b.onpointerup=e=>{
      pointerButtons.delete(e.pointerId);b.classList.remove('down');
    };
  }
  pad.onpointerdown=e=>{
    if(!live()||drag)return;
    pad.setPointerCapture(e.pointerId);drag=e;lastDrag=performance.now();
  };
  function swipe(e){
    const dx=e.clientX-drag.clientX,dy=e.clientY-drag.clientY;
    if(Math.max(Math.abs(dx),Math.abs(dy))<Math.min(36,Math.max(19,innerWidth*.049)))return;
    enqueue(Math.abs(dx)>Math.abs(dy)?dx<0?'left':'right':dy<0?'jump':'duck');
    drag=null;
  }
  pad.onpointerup=e=>{if(rush&&drag?.pointerId===e.pointerId)swipe(e)};
  pad.onpointermove=e=>{
    if(drag?.pointerId!==e.pointerId)return;
    if(rush){swipe(e);return}
    if(basket&&look.overview)return;
    look.yaw-=(e.clientX-drag.clientX)*.0068;
    look.pitch=clamp(look.pitch+(e.clientY-drag.clientY)*.004,racing?-.37:.09,racing?.81:1.1);
    drag=e;lastDrag=performance.now();
  };
  pad.onlostpointercapture=pad.onpointercancel=e=>{if(drag?.pointerId===e.pointerId)drag=null};
  pad.oncontextmenu=e=>e.preventDefault();
  stick.onpointerdown=e=>{
    if(!live()||finger!=null)return;
    stick.setPointerCapture(e.pointerId);finger=e.pointerId;stick.onpointermove(e);
  };
  stick.onpointermove=e=>{
    if(finger!==e.pointerId)return;
    const r=stick.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;
    const size=r.width*.335,l=Math.max(size,Math.hypot(x,y));
    move.x=x/l;move.y=-y/l;
    stick.firstElementChild.style.transform='translate('+move.x*size+'px,'+(-move.y*size)+'px)';
  };
  stick.onlostpointercapture=rest;
  const pressed=(...list)=>Number(list.some(k=>keys.has(k)||[...pointerButtons.values()].includes(k)));
  function read(dt){
    if(paired)return hands.read(0);
    if(!live())return freshInput();
    if(rush)return {moves:moves.splice(0)};
    const side=pressed('ArrowRight')-pressed('ArrowLeft');
    if(!racing)look.yaw-=side*dt*2.53;
    else if(!drag&&performance.now()-lastDrag>720)look.yaw*=Math.exp(-dt*4.8);
    look.yaw=basket?clamp(look.yaw,-.33,.33):Math.atan2(Math.sin(look.yaw),Math.cos(look.yaw));
    const act=action,dir=cut||direction();action=0;cut=null;
    return {x:clamp(dir.x+(racing?side:0)),y:dir.y,...(basket?{aim:!!pressed('KeyE')}:{}),
      fast:!!pressed('ShiftLeft','ShiftRight')||Math.hypot(move.x,move.y)>.9,
      brake:!!pressed('Space'),yaw:look.yaw,act};
  }
  return {read,reset,mode,look,readSecond:()=>hands.read(1),paint:(g,art)=>hands.draw(g,art)};
}
