import {applyInk,restorePaper,maxPts,maxLines,chunk} from './rules.js';
import {drawSheet} from './render.js';

// Work in a fixed 900 x 600 space. Capture the initiating pointer only;
// a second finger can rest on the tablet without adding extra strokes.
export function sketchPad(canvas,{net,edit,write,changed,warn}){
 let paper=restorePaper(),redo=[],queue=[],timer=0,rev=0,held=null,last=null,frame=0;
 const point=e=>{
   const r=canvas.getBoundingClientRect();
   return [Math.max(0,Math.min(900,Math.round((e.clientX-r.left)/r.width*900))),
     Math.max(0,Math.min(600,Math.round((e.clientY-r.top)/r.height*600)))];
 };
 function show(){cancelAnimationFrame(frame);frame=0;drawSheet(canvas,paper)}
 function request(){if(!frame)frame=requestAnimationFrame(show)}
 function process(){
   timer=0;
   if(!queue.length)return;
   let length=0,n=0;
   while(n<queue.length&&n<80&&length+queue[n].length<=360)length+=queue[n++].length;
   if(write(queue.slice(0,n),rev)){queue.splice(0,n);rev++}
   if(queue.length)timer=setTimeout(process,110);
 }
 function paint(part){
   if(!applyInk(paper,part))return false;
   if(net){
     const prior=queue.at(-1);
     if(part[0]===1&&prior&&prior[0]<2&&prior.length<chunk*2)prior.push(...part.slice(1));
     else queue.push(part);
     if(!timer)timer=setTimeout(process,110);
   }
   request();return true;
 }
 function release(e){
   if(held===null||e&&e.pointerId!==held)return;
   const old=held;held=null;last=null;
   if(canvas.hasPointerCapture(old))canvas.releasePointerCapture(old);
   changed();
 }
 function move(e){
   if(held!==e.pointerId||!edit())return;
   const [x,y]=point(e);
   if((x-last[0])**2+(y-last[1])**2<12)return;
   if(!paint([1,x,y])){release();warn('这一页画满了，撤销几笔再继续');return}
   last=[x,y];
 }
 const brush={color:0,size:1};
 canvas.onpointerdown=e=>{
   if(held!==null||!edit()||e.button!==0)return;
   e.preventDefault();const xy=point(e);
   if(!paint([0,brush.color,brush.size,...xy])){warn('这一页画满了，撤销几笔再继续');return}
   held=e.pointerId;last=xy;redo.length=0;
   canvas.setPointerCapture(e.pointerId);
 };
 canvas.onpointermove=move;
 canvas.onpointerup=e=>{move(e);release(e)};
 canvas.onpointercancel=canvas.onlostpointercapture=release;
 function reset(lines){
   release();clearTimeout(timer);timer=0;cancelAnimationFrame(frame);frame=0;
   rev=0;queue=[];redo=[];paper=restorePaper(lines);brush.color=0;brush.size=1;
 }
 function command(act){
   if(!edit())return;
   release();
   if(act==='undo'&&paper.lines.length){
     const line=paper.lines.at(-1);
     if(paint([2])&&!net)redo.push(line);
   }
   if(act==='redo'&&!net&&redo.length)paint([0,...redo.pop()]);
   if(act==='clear'&&paint([3]))redo=[];
   changed();
 }
 function remote(m){
   if(m.rev!==rev||!Array.isArray(m.parts)||m.parts.some(p=>!applyInk(paper,p)))return false;
   rev++;request();return true;
 }
 return {get paper(){return paper},get redo(){return redo.length},brush,command,remote,show,reset,release,
    get usage(){return Math.round(100*Math.max(paper.points/maxPts,paper.lines.length/maxLines))}};
}
