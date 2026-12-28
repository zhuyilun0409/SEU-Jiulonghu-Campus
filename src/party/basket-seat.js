const codes=[
 {KeyA:'left',KeyD:'right',KeyW:'up',KeyS:'down',KeyE:1,KeyQ:2,KeyF:3,ShiftLeft:'fast',Space:'stop'},
 {ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',KeyK:1,KeyJ:2,KeyL:3,KeyU:'fast',ShiftRight:'fast',KeyI:'stop'}
];
// A short tap is an edge and a timed jumper is a hold. Retain the last
// movement vector until the cut is consumed even when a finger lifts.
export function hoopInput(seat){
 const held=new Map(),keys=codes[seat];
 let x=0,y=0,act=0,vector=null;
 function has(k){for(const n of held.values())if(n===k)return true;return false}
 function direction(){
   const limit=v=>Math.max(-1,Math.min(1,v));
   return {x:limit(x+has('right')-has('left')),y:limit(y+has('up')-has('down'))};
 }
 function hold(id,kind){
   if(held.has(id)||!kind)return;
   const down=has(kind);
   held.set(id,kind);
   if(!down&&typeof kind==='number'){act=kind;vector=kind===3?direction():null}
 }
 return {hold,release:id=>held.delete(id),
   key(code,on){if(on)hold(code,keys[code]);else held.delete(code)},
   steer(u,v){x=u;y=v},
   reset(){x=y=act=0;held.clear();vector=null},
   read(){
     const out={...(vector||direction()),yaw:0,act,aim:has(1),fast:has('fast')||Math.hypot(x,y)>.9,brake:has('stop')};
     act=0;vector=null;return out;
   }
 };
}
