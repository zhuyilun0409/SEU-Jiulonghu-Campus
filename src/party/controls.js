import {freshInput} from './match.js';

const $=id=>document.getElementById(id);
const clamp=(v,lo=-1,hi=1)=>Math.min(hi,Math.max(lo,v));
const actions={KeyE:1,KeyQ:2,KeyF:3};

export function controls({dialog,live,pause}){
  const keys=new Set(),pointerButtons=new Map(),stick=$('cupStick'),pad=$('cupLook');
  let finger,drag,action=0,lastDrag=0,racing=false;
  const look={yaw:0,pitch:.38},move={x:0,y:0};
  function rest(){
    move.x=move.y=0;finger=null;stick.firstElementChild.style.transform='';
  }
  function reset(){
    keys.clear();pointerButtons.clear();action=0;drag=null;rest();
    for(const b of dialog.querySelectorAll('[data-key]'))b.classList.remove('down');
  }
  function mode(race){
    reset();racing=race;look.yaw=0;look.pitch=race?0:.37;
  }
  function key(e){
    if(!dialog.open)return;
    if(e.metaKey||e.ctrlKey||e.altKey||e.isComposing)return;
    if(e.code==='Escape'){
      e.preventDefault();e.stopImmediatePropagation();
      if(e.type==='keydown'&&!e.repeat)pause();
      return;
    }
    if(!live())return; // Tab and Enter use native buttons in menus.
    e.stopImmediatePropagation();
    if(e.code==='Tab'){e.preventDefault();return}
    e.preventDefault();
    if(e.type==='keyup')keys.delete(e.code);
    else if(!e.repeat){
      if(actions[e.code])action=actions[e.code];
      else keys.add(e.code);
    }
  }
  for(const type of ['keydown','keyup'])addEventListener(type,key,true);
  dialog.oncancel=e=>{e.preventDefault();pause()};
  for(const b of dialog.querySelectorAll('[data-act]'))b.onclick=()=>{if(live())action=+b.dataset.act};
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
  pad.onpointermove=e=>{
    if(drag?.pointerId!==e.pointerId)return;
    look.yaw-=(e.clientX-drag.clientX)*.0068;
    look.pitch=clamp(look.pitch+(e.clientY-drag.clientY)*.004,racing?-.37:.09,racing?.81:1.1);
    drag=e;lastDrag=performance.now();
  };
  pad.onlostpointercapture=()=>drag=null;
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
    if(!live())return freshInput();
    const side=pressed('ArrowRight')-pressed('ArrowLeft');
    if(!racing)look.yaw-=side*dt*2.53;
    else if(!drag&&performance.now()-lastDrag>720)look.yaw*=Math.exp(-dt*4.8);
    look.yaw=Math.atan2(Math.sin(look.yaw),Math.cos(look.yaw));
    const act=action;action=0;
    return {x:clamp(pressed('KeyD')-pressed('KeyA')+move.x+(racing?side:0)),
      y:clamp(pressed('KeyW','ArrowUp')-pressed('KeyS','ArrowDown')+move.y),
      fast:!!pressed('ShiftLeft','ShiftRight')||Math.hypot(move.x,move.y)>.9,
      brake:!!pressed('Space'),yaw:look.yaw,act};
  }
  return {read,reset,mode,look};
}
