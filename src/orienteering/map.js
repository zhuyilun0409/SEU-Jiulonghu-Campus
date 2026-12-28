import {bounds,limit,inside,sites} from './course.js';
const navy='#102f3e',coral='#bf3d28',ink='#04625f',gold='#ffdc7e',paper='#fffcef';
const toRad=Math.PI/180;
export function focus(width,height,k=1,x=140,z=90){
 const s=Math.min(width/bounds.w,height/bounds.h)*k;
 const w=width/s,h=height/s;
 const u=w>=bounds.w?140:limit(x,bounds.x+w/2,bounds.x+bounds.w-w/2);
 const v=h>=bounds.h?90:limit(z,bounds.z+h/2,bounds.z+bounds.h-h/2);
 return {s,k,x:u,z:v,width,height,pixel:p=>[width/2+s*(p.x-u),height/2+s*(p.z-v)],
    world:(a,b)=>({x:u+(a-width/2)/s,z:v+(b-height/2)/s})};
}
function line(g,a,b,color,dash=false,size=2){
 g.save();g.lineCap='round';g.strokeStyle=color;g.lineWidth=size;
 if(dash)g.setLineDash([4,5]);
 g.beginPath();g.moveTo(...a);g.lineTo(...b);g.stroke();g.restore();
}
export function dot(g,[u,v],c,n,letter='',edge=paper){
 g.save();g.translate(u,v);g.fillStyle=c;g.strokeStyle=edge;g.lineWidth=2;
 g.beginPath();g.arc(0,0,n,0,Math.PI*2);g.fill();g.stroke();
 if(letter){
   g.fillStyle=paper;g.textAlign='center';g.textBaseline='middle';
   g.font='bold '+Math.floor(n*1.17)+'px system-ui';g.fillText(letter,0,0);
 }
 g.restore();
}
function label(g,[x,y],s,c,w,h,top=false,size=12){
 g.save();g.textAlign='center';g.textBaseline='middle';g.font='bold '+size+'px system-ui,"PingFang SC"';
 const r=Math.ceil(g.measureText(s).width/2+6),dy=.5*size+4;
 x=limit(x,r+4,w-4-r);y=limit(y+(top?-1:1)*(dy+13),dy+3,h-dy-3);
 g.fillStyle=c;g.beginPath();
 if(g.roundRect)g.roundRect(x-r,y-dy,r*2,dy*2,5);else g.rect(x-r,y-dy,r*2,dy*2);
 g.fill();g.fillStyle=paper;g.fillText(s,x,y+.6);g.restore();
}
function direction(g,[u,v],heading,tone,len,show=true){
 g.save();g.translate(u,v);g.rotate(heading*toRad);
 if(show){
   const grad=g.createLinearGradient(0,0,0,-len*1.3);
   grad.addColorStop(0,'#0d556dbb');grad.addColorStop(1,'#12718420');
   g.fillStyle=grad;g.beginPath();g.moveTo(0,0);g.lineTo(-len*.54,-len*1.3);
   g.lineTo(len*.54,-len*1.3);g.closePath();g.fill();
 }
 line(g,[0,0],[0,-len],paper,false,5);line(g,[0,0],[0,-len],tone,false,2.6);
 g.fillStyle=tone;g.strokeStyle=paper;g.lineWidth=1.5;g.beginPath();
 g.moveTo(0,-len-6);g.lineTo(6,-len+7);g.lineTo(-6,-len+7);g.closePath();g.fill();g.stroke();
 g.restore();
}
export function base(g,sheet,view){
 const {width,height,s}=view;
 g.fillStyle='#d4dfcf';g.fillRect(0,0,width,height);
 const [x,y]=view.pixel(bounds);
 g.drawImage(sheet,x,y,bounds.w*s,bounds.h*s);
 g.strokeStyle='#406a5b36';g.lineWidth=.75;g.beginPath();
 const step=view.k>2?100:250;
 for(let i=-750;i<1220;i+=step){
   const [u,v]=view.pixel({x:i,z:i});
   g.moveTo(u,0);g.lineTo(u,height);g.moveTo(0,v);g.lineTo(width,v);
 }
 g.stroke();
}
export function marks(g,view,{task,pin,heading,result,labels}){
 const {width:w,height:h,pixel}=view;
 const to=pixel(task.goal),from=pixel(task.start),guess=pin?pixel(pin):null;
 const marked=[to,...guess?[guess]:[],...result?[from]:[]];
 const seen=marked.slice();
 if(labels){
   for(const i of [15,0,6,2,7,22,20,3,1,19,17,12,9,5,10,8,11,18,21,13,23]){
     const [x,y]=pixel(sites[i]);
     if(x<19||y<17||x>w-19||y>h-10||seen.some(([a,b])=>Math.abs(a-x)<70&&Math.abs(b-y)<36))continue;
     seen.push([x,y]);
     g.save();g.font='600 11px "PingFang SC",system-ui';g.fillStyle='#294746';g.strokeStyle='#fdf9e7';
     g.lineWidth=3;g.lineJoin='round';g.textAlign='center';
     g.strokeText(sites[i].name,x,y);g.fillText(sites[i].name,x,y);g.restore();
   }
 }
 if(result){
   line(g,from,to,ink,true,3);
   if(guess)line(g,from,guess,coral,true,2);
 }
 if(guess)direction(g,guess,heading,navy,limit(.14*w,36,65),!result);
 if(result)direction(g,from,result.answer,ink,limit(.1*w,26,52),false);
 const x=limit(to[0],14,w-14),y=limit(to[1],14,h-14);
 const outside=x!==to[0]||y!==to[1];
 dot(g,[x,y],coral,10,outside?'标':'终');
 label(g,[x,y],task.goal.name,coral,w,h,y>h*.5);
 if(guess){
   dot(g,guess,navy,8,'猜',gold);
   if(!result||Math.hypot(from[0]-guess[0],from[1]-guess[1])>39)label(g,guess,'落针',navy,w,h,guess[1]>h-43);
 }
 if(result){
   dot(g,from,ink,9,'实');label(g,from,task.start.name,ink,w,h,from[1]>54);
 }
 const metres=view.k<1.8?200:100,n=metres*view.s;
 g.save();g.fillStyle='#153134';g.font='600 11px system-ui';g.lineWidth=2;g.strokeStyle=paper;
 line(g,[13,h-10],[13+n,h-10],paper,false,4);line(g,[13,h-10],[13+n,h-10],navy,false,2);
 g.strokeText(metres+' m',13,h-15);g.fillText(metres+' m',13,h-15);g.restore();
}
export function mapper(canvas,sheet,place){
 let view=focus(1,1),drag=null,data,animation=0;
 const g=canvas.getContext('2d',{alpha:false});
 function paint(){
   animation=0;
   const {width:w,height:h}=canvas.getBoundingClientRect();if(w<8||h<8||!data)return;
   const d=Math.min(2,Math.max(1,devicePixelRatio));
   if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){
     canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
   }
   view=focus(w,h,view.k,view.x,view.z);
   g.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
   base(g,sheet,view);marks(g,view,data);
 }
 const draw=()=>{if(!animation)animation=requestAnimationFrame(paint)};
 function zoom(ratio,centre=data.pin){
   const k=limit(view.k*ratio,1,5),p=centre||view;
   view=focus(view.width,view.height,k,p.x,p.z);draw();
 }
 function local(e){
   const r=canvas.getBoundingClientRect();return view.world(e.clientX-r.left,e.clientY-r.top);
 }
 canvas.onwheel=e=>{
   e.preventDefault();zoom(e.deltaY<0?1.38:1/1.38,local(e));
 };
 canvas.onpointerdown=e=>{
   if(drag||e.button!==0)return;
   canvas.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY,view};
 };
 canvas.onpointermove=e=>{
   if(drag?.id!==e.pointerId)return;
   const a=e.clientX-drag.x,b=e.clientY-drag.y;
   if(!drag.moved&&Math.hypot(a,b)<6)return;
   drag.moved=true;const v=drag.view;
   view=focus(v.width,v.height,v.k,v.x-a/v.s,v.z-b/v.s);draw();
 };
 canvas.onpointerup=e=>{
   if(drag?.id!==e.pointerId)return;
   if(!drag.moved&&!data.result){
     const p=local(e);if(inside(p))place(p);
   }
   drag=null;
 };
 canvas.onlostpointercapture=canvas.onpointercancel=e=>{if(e.pointerId===drag?.id)drag=null};
 return {zoom,draw,show(next,reset=false){
   data=next;if(reset)view=focus(1,1);draw();
 },get view(){return view},release(){
   if(animation)cancelAnimationFrame(animation);
   animation=0;data=drag=null;view=focus(1,1);canvas.width=canvas.height=1;
 }};
}
