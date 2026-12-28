import * as T from 'three';
import {ivory} from './guide.js';

const rgb=x=>'#'+x.toString(16).padStart(6,'0'),{sin,cos,PI}=Math;
const dark=0x322838;
// Hand-drawn UV markings. Each coat wraps once around the head (top half)
// and once around the flanks (lower half). No external textures.
export function paintCoat(cat){
 const atlas=document.createElement('canvas');
 atlas.width=atlas.height=1024;
 const g=atlas.getContext('2d'),[base,stripe,patch]=cat.colors,bib=ivory(cat);
 let n=base;
 const rand=()=>(n=Math.imul(1664525,n)+1013904223>>>0)/4294967296;
 function oval(c,x,y,w,h,r=0){
   g.fillStyle=rgb(c);g.beginPath();g.ellipse(x,y,w,h,r,0,PI*2);g.fill();
 }
 const path=(c,s)=>{g.fillStyle=rgb(c);g.fill(new Path2D(s))};
 const sides=f=>{for(const side of [-1,1]){g.save();g.scale(side,1);f(side);g.restore()}};
 function fleck(c,x,y,w,h){
   oval(c,x,y,w,h);
   for(let i=0;i<15;i++){
     const a=i*1.82,r=.06+.24*rand();
     oval(c,x+cos(a)*w*.92,y+sin(a)*h*.92,w*r,h*r);
   }
 }
 const {pattern:id}=cat;
 const tabby=id==='sun'||id==='ash'||id==='black';
 g.fillStyle=rgb(base);g.fillRect(0,0,1024,1024);
 g.save();g.beginPath();g.rect(0,0,1024,512);g.clip();g.translate(512,256);
 if(id==='tri'){
   fleck(patch,-179,-155,197,214);
   fleck(stripe,165,-147,135,175);
   fleck(patch,143,-38,83,65);fleck(stripe,-194,-80,45,47);
   oval(patch,34,47,10,12);
 }
 if(id==='mottle'){
   fleck(stripe,-92,-161,124,217);fleck(patch,-113,-87,58,57);
   fleck(stripe,155,76,45,88);fleck(stripe,94,-108,69,24);
   fleck(stripe,312,-44,62,126);fleck(patch,205,-201,86,44);
   fleck(patch,-36,49,28,45);oval(stripe,7,111,30,36);
 }
 if(id==='mocha'){
   const f=g.createRadialGradient(0,40,13,0,42,194);
   f.addColorStop(0,'#4f3b3d');f.addColorStop(.47,'#755750');
   f.addColorStop(.82,'#aa877076');f.addColorStop(1,'#b5988000');
   g.fillStyle=f;g.fillRect(-250,-176,500,497);
 }
 if(tabby){
   sides(()=>{
     path(stripe,'M 7 -257 Q 14 -60 32 -54 Q 24 -112 41 -131 L 57 -90 L 64 -146 L 93 -107 L 81 -257 Z');
     path(stripe,'M 94 -219 Q 124 -132 106 -71 Q 148 -128 159 -207 Z');
     path(stripe,'M 254 -33 Q 184 0 134 -4 Q 174 21 253 12 Z');
     path(stripe,'M 269 29 Q 180 48 133 24 Q 185 73 267 79 Z');
     path(stripe,'M 292 106 Q 210 86 169 59 Q 190 100 281 143 Z');
     for(let i=0;i<3;i++)oval(stripe,299+i*78,-132,23,125,-.14);
   });
 }
 if(['tux','sun','ash'].includes(id)){
   const tux=id==='tux',ash=id==='ash';
   sides(()=>{
     path(bib,ash?'M-2 38 Q42 46 98 98 Q160 147 258 135 L314 270 L-2 270 Z':
       'M-2 -75 C16 -67 13 -19 36 13 C58 50 108 87 151 75 Q197 72 209 112 L262 259 L-2 259 Z');
     if(tux)oval(base,130,123,25,16,.5);
   });
   if(tux)oval(dark,-26,48,13,9,-.36);
 }
 sides(()=>{
   oval(0xffefd1,69,-45,17,6,.2);
   g.globalAlpha=id==='black'||id==='tux'?.19:.38;
   oval(0xed8181,109,42,23,9,-.17);
   for(let i=0;i<3;i++)oval(0xffad99,89+i*12,42,2.3,7,.31);
   g.globalAlpha=1;
 });
 g.restore();
 g.save();g.beginPath();g.rect(0,512,1024,512);g.clip();g.translate(512,768);
 if(id!=='mocha'&&id!=='mottle'){
   sides(()=>{path(bib,'M170 -257 L520 -257 L520 256 L336 256 C275 65 318 -86 170 -257 Z')});
 }
 if(tabby)for(let i=0;i<9;i++){
   g.save();g.translate(0,-153+i*50);
   g.globalAlpha=.65+rand()*.35;
   sides(()=>{
     const len=136+rand()*160,w=8+rand()*14;
     path(stripe,`M-1 -${w} Q${len*.44} -14 ${len} -58 Q${len*.72} 6 -1 ${w} Z`);
   });g.restore();
 }
 if(id==='tri'||id==='mottle'){
   for(const [c,x,y,w,h] of [[patch,103,-126,146,90],[stripe,-71,-19,128,119],[patch,-197,145,131,95],
      [stripe,215,117,94,110],[stripe,-183,-187,111,74],[patch,21,207,76,83]])fleck(c,x,y,w,h);
 }
 // Fine short hairs with a slight directional bias. Bake once.
 g.restore();
 g.globalAlpha=.061;
 for(let i=0;i<11200;i++){
   const x=rand()*1024,y=rand()*1024;
   oval(i%3?0xfff8e0:0x281b25,x,y,.56+rand()*.51,rand()*4.4+.67,(x-512)*-.003+rand()*.5);
 }
 const t=new T.CanvasTexture(atlas);t.name='猫咪 · '+cat.name;t.colorSpace=T.SRGBColorSpace;t.anisotropy=2;
 return t;
}
