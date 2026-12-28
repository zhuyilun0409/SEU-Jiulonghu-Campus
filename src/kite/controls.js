const codes=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight','Space'];

// The drag origin stays under the first finger. Another finger can hold
// either lift control without releasing steering or sharing its pointer ID.
export function kiteControls(pad,boost,reel,stick){
  const abort=new AbortController(),keys=new Set(),holds=new Map();
  const on=(node,type,handler)=>node.addEventListener(type,handler,{signal:abort.signal});
  let drag;
  const clamp=v=>Math.max(-1,Math.min(1,v));
  function move(e){
    if(!drag||e.pointerId!==drag.id)return;
    drag.x=clamp((e.clientX-drag.left)/46);drag.y=clamp((drag.top-e.clientY)/46);
    stick.firstElementChild.style.transform='translate('+drag.x*24+'px,'+(-drag.y*24)+'px)';
  }
  on(pad,'pointerdown',e=>{
    if(e.button!==0||drag)return;
    e.preventDefault();pad.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,left:e.clientX,top:e.clientY,x:0,y:0};
    const box=pad.getBoundingClientRect();
    stick.style.left=drag.left-box.left+'px';stick.style.top=drag.top-box.top+'px';stick.hidden=false;move(e);
  });
  on(pad,'pointermove',move);
  for(const button of [boost,reel]){
    on(button,'pointerdown',e=>{
      if(e.button!==0)return;
      e.preventDefault();button.setPointerCapture(e.pointerId);holds.set(e.pointerId,button);button.classList.add('held');
    });
  }
  function release(e){
    if(drag?.id===e.pointerId){drag=null;stick.hidden=true}
    const button=holds.get(e.pointerId);
    holds.delete(e.pointerId);
    if(button&&![...holds.values()].includes(button))button.classList.remove('held');
  }
  for(const node of [pad,boost,reel])for(const type of ['pointerup','pointercancel','lostpointercapture'])on(node,type,release);
  function clear(){
    drag=null;keys.clear();holds.clear();stick.hidden=true;
    for(const b of [boost,reel])b.classList.remove('held');
  }
  on(window,'blur',clear);
  on(document,'visibilitychange',clear);
  function key(event,down){
    if(!codes.includes(event.code))return false;
    if(down){keys.add(event.code);event.preventDefault()}else keys.delete(event.code);
    return true;
  }
  const sample={x:0,y:0,boost:false,reel:false};
  function input(){
    sample.x=drag?drag.x:+(keys.has('KeyD')||keys.has('ArrowRight'))-+(keys.has('KeyA')||keys.has('ArrowLeft'));
    sample.y=drag?drag.y:+(keys.has('KeyW')||keys.has('ArrowUp'))-+(keys.has('KeyS')||keys.has('ArrowDown'));
    sample.boost=keys.has('ShiftLeft')||keys.has('ShiftRight');
    sample.reel=keys.has('Space');
    for(const held of holds.values()){if(held===boost)sample.boost=true;else sample.reel=true}
    return sample;
  }
  return {input,key,clear,get steering(){return !!(keys.size||drag||holds.size)},dispose(){clear();abort.abort()}};
}
