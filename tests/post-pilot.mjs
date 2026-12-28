// Keyboard-only rider. The same helper can drive a room guest or the
// local solo game without assigning position, time or any scoring fields.
export function pilot(p,miss=false){
 return p.evaluate(miss=>{
   let k=-1,down='',last=-1;
   const trigger=(code,held)=>window.dispatchEvent(new KeyboardEvent(held?'keydown':'keyup',{code,bubbles:true,cancelable:true}));
   function input(){
     const m=qa.post,g=m.game;
     if(!m.active||!g||m.phase==='end')return;
     if(m.ready){
       // Local actions can advance the cursor synchronously on release.
       // Only ever act on the envelope we saw at the start of the frame.
       const s=g.seats[m.side],index=s.index,e=g.mail[index];
       if(e){
         const d=e.time-g.t,key=e.side===1?'KeyA':'KeyD';
         if(down&&k===index&&d<=1){trigger(down,false);down=''}
         if(index>k&&d<=(e.seal?35:1)){
           k=index;
           if(!miss||index%4){
             trigger(key,true);
             if(e.seal)down=key;
             else trigger(key,false);
           }
         }
         if(s.stamps>=3&&index!==last){last=index;trigger('Space',true);trigger('Space',false)}
       }
     }
     requestAnimationFrame(input);
   }
   requestAnimationFrame(input);
 },miss);
}
