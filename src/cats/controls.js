import {pan,zoom,clamp} from './model.js';
export function controls($,current){
 const drag=$('ctTouch'),held=new Set(),points=new Map();
 const distance=()=>{
   const [a,b]=points.values();
   return b?Math.max(12,Math.hypot(a.x-b.x,a.y-b.y)):0;
 };
 function move(g,dx,dy){
   const focus=g.focus;
   if(!focus)return;
   const unit=.525/focus.h/innerHeight;
   pan(g,dx*unit,dy*unit);
 }
 drag.onpointerdown=e=>{
    if(!current()||e.button!==0)return;
    e.preventDefault();
    drag.setPointerCapture(e.pointerId);
    points.set(e.pointerId,{x:e.clientX,y:e.clientY});
 };
 drag.onpointermove=e=>{
   const p=points.get(e.pointerId),g=current();if(!g||!p)return;
   const d=distance(),dx=e.clientX-p.x,dy=e.clientY-p.y;
   p.x=e.clientX;p.y=e.clientY;
   if(!d)move(g,-dx,dy);
   else zoom(g,clamp(distance()/d,.66,1.46));
 };
 drag.onlostpointercapture=drag.onpointercancel=drag.onpointerup=e=>points.delete(e.pointerId);
 drag.addEventListener('wheel',e=>{
   if(!current())return;
   e.preventDefault();zoom(current(),Math.exp(-clamp(e.deltaY,-110,110)*.0024));
 },{passive:false});
 for(const button of $('ctFinder').querySelectorAll('[data-ct-hold]')){
   const name=button.dataset.ctHold;
   button.onpointerdown=e=>{
     e.preventDefault();button.setPointerCapture(e.pointerId);
     held.add(name);const g=current();
     if(g)frame(g,.065);
   };
   button.onlostpointercapture=button.onpointercancel=button.onpointerup=()=>held.delete(name);
 }
 const any=(a,b)=>Number(held.has(a)||held.has(b));
 function frame(g,dt){
  if(!held.size||!dt)return;
  const plus=any('Equal','NumpadAdd'),minus=any('Minus','NumpadSubtract');
  const dx=any('KeyD','ArrowRight')-any('KeyA','ArrowLeft');
  const dy=any('KeyW','ArrowUp')-any('KeyS','ArrowDown');
  if(dx||dy)move(g,dx*innerHeight*dt*.91,dy*innerHeight*dt*.65);
  if(plus||minus)zoom(g,Math.exp(dt*1.32*(plus-minus)));
  if(held.has('KeyQ')||held.has('KeyR'))g.eye=clamp(g.eye+dt*2*(any('KeyR')-any('KeyQ')),-1.65,1.65);
 }
 return {frame,up:code=>held.delete(code),down:code=>held.add(code),clear(){held.clear();points.clear()}};
}
