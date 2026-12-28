import {padDesk} from './desk.js';
import {deviceOrder,reader} from './reader.js';
import {places} from './places.js';
export {installPads} from './desk.js';
const unsupported='当前页面无法读取手柄。可以继续使用键盘或触屏。';
export function connectPads(ctx){
 let pads=[],task=null,offline=false,stamp=-1,error='';
 const desk=padDesk(()=>{input.release();schedule()});
 const router=places(ctx,desk),input=reader(router,desk.config);
 function schedule(){
   if(task===null&&!document.hidden&&!offline)task=requestAnimationFrame(frame);
 }
 function lost(mode){
   if(mode&&!mode.ui){
     if(mode.kind==='campus')ctx.cancel();
     else if(!ctx.network&&mode.kind!=='review'){
       const command=router.map(mode,0)?.[9];
       if(command){router.send(command,true);router.send(command,false)}
     }
   }
   input.release();
 }
 function scan(){
   let list=[],message='';
   try{
     if(typeof navigator.getGamepads==='function')list=navigator.getGamepads()||[];
     else message=unsupported;
   }catch{message=unsupported}
   const next=deviceOrder(pads,list);
   const arrived=next.some(p=>!pads.some(o=>o.index===p.index&&o.id===p.id));
   const gone=pads.some(p=>!next.some(o=>o.index===p.index&&o.id===p.id));
   if(gone)lost(router.where());
   else if(arrived)input.release();
   pads=next;
   if(!message&&!pads.length&&Array.from(list).some(p=>p?.connected!==false&&p))message='检测到了设备，但它没有提供标准手柄布局。请在系统里切换到标准模式。';
   if(arrived||gone||message!==error){
     desk.attach(pads,message);error=message;
     if(!desk.dialog.open&&desk.config.enabled&&!ctx.blocked()){
       if(gone)ctx.notify('手柄已断开　·　输入已松开');
       else if(arrived)ctx.notify(pads.length===2?'两只手柄已连接':'手柄已连接　·　按方向键 → 查看设置');
     }
   }
 }
 function frame(now){
   task=null;
   if(document.hidden||offline)return;
   if(stamp>=0&&now-stamp<8){schedule();return}
   stamp=now;
   scan();
   if(desk.dialog.open)desk.paint(pads);
   if(!pads.length){input.release();return}
   input.update(pads,desk.config.enabled?router.where():null,now);
   if(desk.config.enabled||desk.dialog.open)schedule();
 }
 function suspend(){
   offline=true;
   if(task!==null)cancelAnimationFrame(task);
   task=null;stamp=-1;
   input.release();
 }
 function resume(){
   offline=false;schedule();
 }
 addEventListener('gamepadconnected',schedule);
 addEventListener('gamepaddisconnected',schedule);
 addEventListener('pagehide',suspend);addEventListener('pageshow',resume);
 addEventListener('blur',suspend);addEventListener('focus',resume);
 document.addEventListener('visibilitychange',()=>document.hidden?suspend():resume());
 scan();
 if(pads.length)schedule();
 return input.move;
}
