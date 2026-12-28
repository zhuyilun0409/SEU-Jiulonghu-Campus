import {canPlay,choices} from './table.js';

// Click/tap to select is always available. Dragging is an optional shortcut
// and uses the same validated target list as the click path.
export function attachDrag(root,layer,v,{play,zoom}){
 let hold=null,blockUntil=0;
 function reset(){
   if(!hold)return;
   const h=hold;hold=null;
   clearTimeout(h.delay);h.ghost?.remove();
   root.querySelectorAll('.frDrop,.frHover').forEach(el=>el.classList.remove('frDrop','frHover'));
   if(h.el.hasPointerCapture(h.id))h.el.releasePointerCapture(h.id);
 }
 function aim(e){
   const h=hold;
   if(!h?.ghost)return;
   h.ghost.style.transform='translate('+(e.clientX-h.width/2)+'px,'+(e.clientY-h.height*.8)+'px)';
   const cell=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-f="cell"]');
   h.target?.classList.remove('frHover');
   h.choice=cell&&h.moves.find(m=>m.to===Number(cell.dataset.i));
   h.target=h.choice?cell:null;h.target?.classList.add('frHover');
 }
 root.addEventListener('pointerdown',e=>{
   blockUntil=0;
   if(!e.isPrimary||e.button!==0||v.overlay||v.page!=='game'||v.pass||v.g?.phase!=='live')return;
   const el=e.target.closest('[data-f="hand"],[data-f="cell"]');
   if(!el)return;
   const i=Number(el.dataset.i),hand=el.dataset.f==='hand';
   if(!hand&&!v.g.board[i])return;
   const sel=hand?{type:'play',i}:{type:'token',from:i};
   const moves=canPlay(v)?choices(v,sel):[];
   hold={el,id:e.pointerId,x:e.clientX,y:e.clientY,moves,delay:setTimeout(()=>{
     if(!hold||hold.ghost)return;
     reset();blockUntil=performance.now()+450;v.sel=sel;v.advice=null;zoom();
   },540)};
 });
 root.addEventListener('pointermove',e=>{
   const h=hold;
   if(!h||e.pointerId!==h.id)return;
   if(!h.ghost){
     if(Math.hypot(e.clientX-h.x,e.clientY-h.y)<8)return;
     clearTimeout(h.delay);
     if(!h.moves.length){reset();return}
     h.el.setPointerCapture(h.id);
     const r=h.el.getBoundingClientRect();h.width=r.width;h.height=r.height;
     h.ghost=h.el.cloneNode(true);h.ghost.removeAttribute('data-f');h.ghost.setAttribute('tabindex','-1');
     h.ghost.classList.add('frGhost');
     h.ghost.style.width=r.width+'px';h.ghost.style.height=r.height+'px';
     layer.append(h.ghost);
     for(const m of h.moves)root.querySelector('[data-f="cell"][data-i="'+m.to+'"]')?.classList.add('frDrop');
   }
   aim(e);
 });
 root.addEventListener('pointerup',e=>{
   const h=hold;
   if(!h||h.id!==e.pointerId)return;
   if(h.ghost){aim(e);blockUntil=performance.now()+400}
   reset();if(h.choice)play(h.choice);
 });
 root.addEventListener('contextmenu',e=>{if(v.page==='game')e.preventDefault()});
 for(const name of ['pointercancel','lostpointercapture'])root.addEventListener(name,reset);
 return {reset,consumed:e=>!!e.detail&&performance.now()<blockUntil};
}
