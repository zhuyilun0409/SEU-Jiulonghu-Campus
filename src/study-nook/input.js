import {byId,size,W,D} from './catalog.js';

export function actions(ui){
 const {$,show,inform}=ui,field=$('nkField');
 let drag=null,source=null;
 function disconnect(){
   if(drag&&field.hasPointerCapture(drag.pointer))field.releasePointerCapture(drag.pointer);
   drag=source=null;
 }
 function choose(id){
   const g=ui.game;
   if(!g.choose(id)){inform(byId[id].tip);return}
   show();field.focus({preventScroll:true});
 }
 function drop(){
   const g=ui.game;
   if(!g.drop()){inform(g.error());return}
   ui.commit();
 }
 function remove(){
   const g=ui.game;
   if(g.remove())ui.commit();
   else show();
 }
 function turn(by=1){
   if(!ui.game.selected)return;
   ui.game.rotate(by);show();
 }
 function aim(e){
   const {game:g,world}=ui;
   const a=world.xy(e.clientX,e.clientY);
   const p=g.selected;
   if(!p||!a)return;
   const x=p.x,z=p.z;
   g.aim(a.x+drag.ox,a.z+drag.oz);
   if(x!==p.x||z!==p.z)show(true);
   return a;
 }
 const rack=$('nkRack');
 rack.addEventListener('pointerdown',e=>{
   const b=e.target.closest('[data-nk-id]');
   if(!b||b.dataset.lock==='true'||e.button!==0||!ui.game)return;
   source={pointer:e.pointerId,x:e.clientX,y:e.clientY,id:b.dataset.nkId};
 });
 rack.addEventListener('pointermove',e=>{
   if(!source||source.pointer!==e.pointerId||!e.buttons||drag)return;
   const dx=e.clientX-source.x,dy=e.clientY-source.y;
   if(e.pointerType==='touch'&&Math.abs(dy)>Math.abs(dx))return;
   if(Math.hypot(dx,dy)<6)return;
   const id=source.id;source=null;
   field.setPointerCapture(e.pointerId);choose(id);
   drag={pointer:e.pointerId,down:[e.clientX,e.clientY],ox:0,oz:0,move:true,was:true,start:{...ui.game.selected}};
   aim(e);
 });
 rack.onpointerup=rack.onpointercancel=()=>{source=null};
 field.onpointerdown=e=>{
   if(!ui.game||drag||e.button!==0)return;
   e.preventDefault();field.setPointerCapture(e.pointerId);field.focus({preventScroll:true});
   const {game:g,world}=ui;
   const a=world.xy(e.clientX,e.clientY);if(!a)return;
   const id=world.pick(e.clientX,e.clientY),was=!!g.selected;
   let offset=[0,0];
   // Higher surfaces project away from the floor. Preserve the grab offset
   // instead of snapping tall lamps to the pointer's plane intersection.
   if(!was&&id)choose(id);
   if(!g.selected)return;
   if(id===g.selected.id&&!e.shiftKey){
     const [w,d]=size(g.selected);
     offset=[g.selected.x+w*.5-a.x,g.selected.z+d*.5-a.z];
   }
   drag={pointer:e.pointerId,down:[e.clientX,e.clientY],ox:offset[0],oz:offset[1],was,move:false,
     placed:!!g.placed(g.selected.id),start:{...g.selected}};
 };
 field.onpointermove=e=>{
   if(!drag||e.pointerId!==drag.pointer)return;
   if(!drag.move&&Math.hypot(e.clientX-drag.down[0],e.clientY-drag.down[1])<4)return;
   drag.move=true;aim(e);
 };
 field.onpointerup=e=>{
   if(!drag||e.pointerId!==drag.pointer)return;
   const done=drag.move||drag.was;
   if(!done){disconnect();return}
   const a=aim(e),r=field.getBoundingClientRect();
   const outside=!a||a.x< -1.6||a.x>W+1.6||a.z< -2.1||a.z>D+1.9||
       e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom;
   const start=drag.start;
   disconnect();
   if(outside){
     if(ui.game.selected)Object.assign(ui.game.selected,start);
     show();return;
   }
   drop();
 };
 field.onpointercancel=field.onlostpointercapture=e=>{if(drag?.pointer===e.pointerId)drag=null};
 field.oncontextmenu=e=>{e.preventDefault();if(ui.game?.selected)turn()};
 field.addEventListener('wheel',e=>{
   if(!ui.game)return;
   e.preventDefault();
   if(Math.abs(e.deltaY)<.01)return;
   ui.zoomBy(Math.exp(-Math.max(-100,Math.min(e.deltaY,100))*.0028));
 },{passive:false});
 const directions={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1],
   KeyA:[-1,0],KeyD:[1,0],KeyW:[0,-1],KeyS:[0,1]};
 function escape(){
   if(ui.overlay)return ui.back();
   if(ui.game?.selected){ui.game.cancel();show();return}
   ui.close();
 }
 function keydown(e){
   if(!ui.game||e.altKey||e.isComposing)return false;
   const key=e.code,g=ui.game,primary=e.metaKey||e.ctrlKey;
   if(key==='Escape'||key==='Backspace'&&ui.overlay){if(!e.repeat)escape();return true}
   if(ui.overlay||key==='Tab'||(primary&&!['KeyZ','KeyY'].includes(key)))return false;
   if(directions[key]){
     if(g.selected){g.nudge(...directions[key]);show(true);return true}
     return false;
   }
   if((key==='Space'||key==='Enter')&&e.target?.closest?.('button'))return !!e.repeat;
   if(e.repeat)return true;
   if(key==='KeyR')turn(e.shiftKey?-1:1);
   else if(key==='KeyV')$('nkAngle').click();
   else if(key==='KeyG')$('nkGrid').click();
   else if(key==='KeyP')$('nkShot').click();
   else if(key==='KeyT')$('nkStyle').click();
   else if(key==='KeyZ')$(e.shiftKey?'nkRedo':'nkUndo').click();
   else if(key==='KeyY')$('nkRedo').click();
   else if(key==='Delete'||key==='Backspace')remove();
   else if(key==='Space'||key==='Enter'){if(g.selected)drop();else $('nkNext').click()}
   else if(key==='Minus')ui.zoomBy(.85);
   else if(key==='Equal')ui.zoomBy(1.18);
   else if(key==='Slash')$('nkExplain').click();
   return true;
 }
 field.onblur=()=>{if(drag)disconnect()};
 return {keydown,escape,choose,drop,remove,turn,disconnect};
}
