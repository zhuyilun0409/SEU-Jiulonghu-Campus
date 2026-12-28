import {cards,inkColors} from './cards.js';
import {widths} from './rules.js';
export const paperColor='#fffcf3';
const measured=new Map();
function guide(id){
 if(measured.has(id))return measured.get(id);
 const el=document.createElementNS('http://www.w3.org/2000/svg','path');
 let length=0;
 const lines=cards[id].strokes.map(([color,path])=>{
   el.setAttribute('d',path);
   const count=Math.max(1,Math.ceil(el.getTotalLength()*.82)),xy=[];
   for(let i=0;i<=count;i++){const pt=el.getPointAtLength(i/.82);xy.push(pt.x*3,pt.y*3)}
   length+=count+19;
   return {color,xy,count};
 });
 const item={lines,length};
 measured.set(id,item);return item;
}
function base(canvas){
 const c=canvas.getContext('2d');
 c.setTransform(canvas.width/900,0,0,canvas.height/600,0,0);
 c.clearRect(0,0,900,600);
 c.lineCap='round';c.lineJoin='round';
 return c;
}
export function drawCard(canvas,id,fraction=1,pen=false){
 const c=base(canvas),{lines,length}=guide(id);let left=length*fraction,tip;
 for(const {color,xy,count} of lines){
   if(left<0)break;
   c.strokeStyle=inkColors[color];c.lineWidth=color===9?6:8.5;
   c.beginPath();c.moveTo(xy[0],xy[1]);
   const end=Math.min(count,Math.ceil(left))*2;
   for(let i=2;i<=end;i+=2)c.lineTo(xy[i],xy[i+1]);
   tip=[xy[end],xy[end+1],color];
   c.stroke();left-=count+19;
 }
 if(pen&&tip&&fraction<1){
   c.save();c.translate(tip[0],tip[1]);c.rotate(.64);
   c.fillStyle=inkColors[tip[2]];c.strokeStyle='#fff';c.lineWidth=4;
   c.beginPath();c.moveTo(0,4);c.lineTo(-12,-19);c.lineTo(-12,-82);c.lineTo(12,-82);c.lineTo(12,-19);c.closePath();
   c.fill();c.stroke();c.fillStyle='#ffd67c';c.fillRect(-11,-73,22,9);c.restore();
 }
}
export function drawSheet(canvas,paper){
 const c=base(canvas);
 for(const [color,size,...p] of paper.lines){
   c.globalCompositeOperation=color===10?'destination-out':'source-over';
   c.lineWidth=widths[size]*(color===10?2.7:1);
   c.strokeStyle=inkColors[color]||'#000';
   c.beginPath();c.moveTo(p[0],p[1]);
   if(p.length===2)c.lineTo(p[0]+.02,p[1]);
   for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
   c.stroke();
 }
 c.globalCompositeOperation='source-over';
}
export function printSheet(canvas){
 const img=document.createElement('canvas');img.width=1536;img.height=1024;
 const c=img.getContext('2d');c.fillStyle=paperColor;c.fillRect(0,0,img.width,img.height);
 c.drawImage(canvas,0,0,img.width,img.height);
 return img.toDataURL('image/jpeg',.94);
}
