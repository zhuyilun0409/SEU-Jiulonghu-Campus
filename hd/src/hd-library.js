import {signboard} from './hd-sites.js';
import {title,brush,fan,roman,sans} from './lettering.js';
const paper='#efeacc',ink='#163f3b',gold='#b1915e';
function readingPoster(g,w,h){
 const grad=g.createLinearGradient(0,0,w,h);
 grad.addColorStop(0,'#fbf9e9');grad.addColorStop(1,'#d4d9ba');
 g.fillStyle=grad;g.fillRect(0,0,w,h);
 g.strokeStyle=gold; g.lineWidth=2; g.strokeRect(24,23,w-48,h-46);
 g.textAlign='center';g.fillStyle=ink;g.font='600 19px '+sans;
 g.fillText('S O U T H E A S T     /     L I B R A R Y',w*.5,84);
 title(g,'春日书展',w*.5,214,w*.79,109,7);
 g.fillStyle='#977348';g.font='italic 37px '+roman;g.fillText('Between the pages',w*.5,324);
 for(let j=0;j<4;j++){
   const y=457+j*113;
   g.fillStyle=['#c4d0b8','#849d89','#477a72','#22574f'][j];
   g.beginPath();g.moveTo(0,h);g.lineTo(0,y+51);
   for(let i=0;i<=121;i++){
     const x=i*w/121;
     g.lineTo(x,y+42*Math.sin(i*.089+j*2.13)+28*Math.cos(i*.175+j*3.99)+14*Math.cos(i*.241)+2*Math.sin(i*.739));
   }
   g.lineTo(w,h);g.closePath();g.fill();
 }
 g.save();g.fillStyle='#c68b52';g.beginPath();g.arc(w*.75,432,41,0,Math.PI*2);g.fill();g.restore();
 g.lineWidth=4;
 for(let i=0;i<9;i++)for(const d of [-1,1]){
   g.strokeStyle=i===0?'#fff5cf':'#cdd4b3';g.beginPath();g.moveTo(w/2,863+i*16);
   g.quadraticCurveTo(w*.5+d*(85+i*5),777+i*14,w*.5+d*(121+i*17),721+i*25);g.stroke();
 }
 g.fillStyle=paper;title(g,'李文正图书馆',w*.5,h-151,w*.65,44,8);
 g.font='500 21px '+sans;g.fillText('九 龙 湖 校 区    ·    东 南 大 学',w*.5,h-76);
}
function returns(g,w,h){
 g.fillStyle='#263b38';g.fillRect(0,0,w,h);
 g.fillStyle=paper;title(g,'图 书 归 还',w/2,h*.375,w*.813,83,5);
 g.fillStyle='#c7b387';g.textAlign='center';g.font='600 27px '+sans;
 g.fillText('B O O K    R E T U R N',w/2,h*.79);
}
export function libraryDetails(ctx){
 const {frame,put,solid}=ctx, f=frame(0,0,.063);
 for(let j=-7;j<=7;j++){
  const x=j*7.28;
  if(Math.abs(j)>1)put('windowBay',f,x,0,0,0,175);
  if(j!==7)put('pillars',f,x+3.64,0,0,0,182);
 }
 put('canopy',f,0,0,0,0,172);
 put('librarySteps',f,0,0,0,0,135);
 for(const x of [-7.344,0,7.344])put('libraryGlass',f,x,0,0,0,121);
 for(const d of [-1,1]){
  for(const [x,y,z,s] of [[9.36,6.38,55.82,.929],[15.68,2.572,73.72,.961],[19.713,1.35,78.632,1.068]]){
   put('camellia',f,d*x,y,z,0,90,s);
   solid(f,x*d,y+.55*s,z,1.48*s,1.061*s,1.48*s);
  }
 }
 put('reading',f,-9.64,6.38,51.997,0,102);
 signboard(ctx,'李文正图书馆 · 书展',f,-9.64,7.639,52.09,1.024,1.86,640,readingPoster);
 solid(f,-9.64,7.48,51.997,1.23,2.211,.377);
 put('bookdrop',f,9.61,6.38,52.41,0,92);
 solid(f,9.61,7.074,52.41,1.273,1.419,.61);
 signboard(ctx,'李文正图书馆 · 还书',f,9.61,7.017,52.716,.899,.43,512,returns);
}
