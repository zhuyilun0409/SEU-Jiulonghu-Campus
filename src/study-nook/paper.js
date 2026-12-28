import * as T from 'three';
import {paint,mesh} from '../range/geometry.js';

// All print in the diorama is drawn at final aspect ratio.
export function skyline(g,w,h,style=0,display=false){
 const k=style===2,autumn=style===1;
 const sky=g.createLinearGradient(0,0,0,h);
 sky.addColorStop(0,['#5a9eba','#b17783','#13254f'][style]);
 sky.addColorStop(.65,['#f9dfb5','#ffbe74','#5d7194'][style]);
 sky.addColorStop(1,k?'#8d8690':'#edefae');
 g.fillStyle=sky;g.fillRect(0,0,w,h);
 const circle=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()};
 circle(w*.72,h*.215,h*.102,k?'#eff7fc':'#ffefb6');
 for(let i=0;i<63;i++){
   if(k)circle(w*(i*771%641)/641,h*(i*47%157)/305,i%6?1.36:2.36,'#d5e0fcce');
   else{
     const t=i%21,a=i/21|0;
     circle(w*([.12,.64,.79][a]+t*.009),h*([.12,.31,.23][a]-.011*Math.sin(t*4)),h*(.014+Math.sin(t*.15)*.011),'#fff2d89a');
   }
 }
 for(let i=0;i<2;i++){
   g.fillStyle=[k?'#435e7d':autumn?'#bea080':'#a0b6a4',k?'#31546b':autumn?'#8f816b':'#729591'][i];
   g.beginPath();g.moveTo(0,h);
   for(let j=0;j<=120;j++)g.lineTo(w*j/120,(.4+i*.116+.045*Math.sin(j*.18+i)+.03*Math.cos(j*.24+1)+.005*Math.cos(j*1.6))*h);
   g.lineTo(w,h);g.fill();
 }
 function rect(x,y,a,b,c){g.fillStyle=c;g.fillRect(w*x,h*y,w*a,h*b)}
 for(const [x,y,a] of [[.12,.527,.76],[.29,.448,.42],[.42,.389,.16]]){
   rect(x,y,a,.29,k?'#455270':autumn?'#c49578':'#d4b595');
   rect(x-.008,y-.018,a+.016,.031,k?'#252b43':'#655661');
   for(let i=0;i<(a*50|0);i++){
     rect(x+.01+i*.02,y+.026,.01,.245,k?(i%3?'#fac574':'#b99463'):'#53656a');
     rect(x+.007+i*.02,y+.021,.004,.27,k?'#aa9688':'#ece3c1');
   }
 }
 for(let i=0;i<116;i++){
   const t=i/115,y=.726-.064*Math.cos(t*8.7)+.067*Math.sin(i*6.61);
   circle(w*t,h*y,h*(.066+.048*Math.sin(i*29.2)),k?['#192e46','#24374d','#284358'][i%3]:autumn?['#b05e38','#d89042','#f8b544'][i%3]:['#466f58','#5a8260','#97a35a'][i%3]);
 }
 rect(0,.745,1,.255,k?'#244e62':autumn?'#ab8582':'#6599a0');
 for(let i=0;i<165;i++){
   rect((.121*i)%1,.75+(i*253%127)/500,.008+.062*(i%9/9),.004,k?'#ebbd8470':'#fff3d085');
 }
 if(display){
   g.fillStyle='#14282f46';g.fillRect(0,0,w,h);
   g.fillStyle='white';g.textAlign='center';g.font='500 '+Math.round(h*.21)+'px system-ui';g.fillText(['08:15','17:40','22:05'][style],w*.5,h*.34);
   g.font='600 '+Math.round(h*.063)+'px system-ui';g.fillText('J I U L O N G H U',w*.5,h*.44);
 }
}
export function face(parent,x,y,z,w,h,tex,rx=0,lit=false){
 const card=mesh(parent,new T.PlaneGeometry(w,h),new (lit?T.MeshBasicMaterial:T.MeshStandardMaterial)({map:tex}),x,y,z);
 card.rotation.x=rx;return card;
}
export function photoPrint(photo,style,refresh){
 const tex=paint(600,400,(g,w,h)=>skyline(g,w,h,style));
 if(photo){
   const img=new Image();
   img.onload=()=>{
     const w=img.width,h=img.height,s=Math.max(600/w,400/h);
     tex.image.getContext('2d').drawImage(img,(600-w*s)*.5,(400-h*s)*.5,w*s,h*s);
     tex.needsUpdate=true;refresh?.();img.onload=null;
   };
   img.src=photo.url;
   tex.addEventListener('dispose',()=>{img.onload=null});
 }
 return tex;
}
export function clockFace(style){
 return paint(224,224,(g,w,h)=>{
   g.fillStyle='#ffeed0';g.fillRect(0,0,w,h);
   g.translate(112,112);
   for(let i=0;i<60;i++){
     g.fillStyle=i%5?'#947767':'#2d4143';
     g.fillRect(i%5?-1:-4,-97,i%5?2:8,i%5?6:16);g.rotate(Math.PI/30);
   }
   for(const [i,p] of [[8,15],[17,40],[22,5]].slice(style,style+1)){
     for(const [a,w,r,col] of [[(i+p/60)/6,11,59,'#1a383c'],[p/30,7,80,'#ad4d37']]){
       g.save();g.fillStyle=col;g.rotate(a*Math.PI);g.fillRect(-w*.5,-r,w,r+10);g.restore();
     }
   }
 });
}
