import {heading} from './input.js';
const directions={
 KeyW:0,ArrowUp:0,KeyD:1,ArrowRight:1,KeyS:2,ArrowDown:2,KeyA:3,ArrowLeft:3
};
const digit=/^(?:Digit|Numpad)([123789])$/;
export function controls($,input,choose,pause,permitted,shared){
 const touch=$('llTouch');
 const hands=['llJoystick','llStick2'].map(id=>{
   const stick=$(id);
   return {keys:new Set(),stick,nub:stick.firstElementChild,pad:null};
 });
 function update(i,bit=0){
   const {keys,pad}=hands[i];
   let x=0,z=0;
   for(const code of keys){
     const d=directions[code];
     if(d===0)z--;else if(d===2)z++;else x+=d===1?1:-1;
   }
   input((pad?pad.h:heading(x,z))+bit,i);
 }
 function stop(signal=false){
   for(const h of hands){h.keys.clear();h.pad=null;h.stick.hidden=true}
   if(signal){input(0,0);if(shared())input(0,1)}
 }
 function down(e){
   if(e.metaKey||e.ctrlKey||e.altKey)return false;
   const c=e.code;
   if(e.repeat)return true;
   if(c==='Escape'||c==='KeyP')pause();
   else if(digit.test(c)){
     const n=Number(c.slice(-1));
     if(n<=3)choose(n-1,0);
     else if(shared())choose(n-7,1);
   }else if(c in directions){
     const i=shared()&&c.startsWith('Arrow')?1:0;
     hands[i].keys.add(c);update(i);
   }else if(shared()&&(c==='Enter'||c==='NumpadEnter'||c==='ShiftRight'))update(1,64);
   else if(shared()&&c==='KeyM')update(1,128);
   else if(c==='Space'||c==='ShiftLeft'||c==='ShiftRight')update(0,64);
   else if(c==='KeyE'||c==='KeyQ')update(0,128);
   return true;
 }
 function up(e){for(let i=0;i<2;i++)if(hands[i].keys.delete(e.code))update(i)}
 const hand=e=>hands.findIndex(h=>e.pointerId===h.pad?.id);
 function gesture(e){
   const i=hand(e);if(i<0)return;
   const {pad,nub}=hands[i];
   const u=e.clientX-pad.x,v=e.clientY-pad.y,d=Math.hypot(u,v);
   const h=d<10?0:heading(u,v),f=Math.min(1,31/(d||1));
   nub.style.transform='translate('+Math.round(f*u)+'px,'+Math.round(f*v)+'px)';
   if(h!==pad.h){pad.h=h;update(i)}
 }
 touch.onpointerdown=e=>{
   const x=e.clientX,y=e.clientY,i=shared()&&x>=innerWidth/2?1:0;
   const h=hands[i];
   if(!permitted()||h.pad||e.button!==0)return;
   e.preventDefault();touch.setPointerCapture(e.pointerId);
   h.pad={id:e.pointerId,h:-1,x,y};
   h.stick.hidden=false;h.stick.style.transform='translate('+x+'px,'+y+'px) translate(-50%,-50%)';
   gesture(e);
 };
 touch.onpointermove=gesture;
 touch.onpointercancel=touch.onpointerup=touch.onlostpointercapture=e=>{
   const i=hand(e);if(i<0)return;
   const h=hands[i];h.pad=null;h.stick.hidden=true;update(i);
 };
 for(const [id,b,i] of [['llStep',64,0],['llSkill',128,0],['llStep2',64,1],['llSkill2',128,1]]){
   const el=$(id);
   el.onpointerdown=e=>{
     if(e.button!==0||!permitted())return;
     e.preventDefault();update(i,b);
   };
   el.onclick=e=>{if(!e.detail&&permitted())update(i,b)};
 }
 $('llPause').onclick=pause;
 return {stop,down,up,repeat:()=>{update(0);if(shared())update(1)}};
}
