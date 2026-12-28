import * as T from 'three';
import {group,mesh,paint,batch} from '../range/geometry.js';
import {panel} from './paint.js';
const {PI,sin,cos}=Math;
export const navy=0x182b43,black=0x111e31,teal=0x288485,plum=0x47436b,cream=0xffecd4,gold=0xffb130,red=0xf25537,steel=0x7798ac;
export function cylinder(b,c,x,y,z,r,h,n=28,r2=r){
 b.rod(c,[x,y-h/2,z],[x,y+h/2,z],r,r2,n);
}
export function hoop(b,c,x,y,z,r,w,n=42){
 b.add(new T.TorusGeometry(r,w,6,n),c,[x,y,z],[PI*.5,0,0]);
}
export function cog(b,x,z,r,c=gold){
 cylinder(b,black,x,.047,z,r,.12);cylinder(b,c,x,.15,z,r,.12);
 const k=r>.69?14:10;
 for(let i=0;i<k;i++){
   const a=i*PI*2/k;
   b.box(c,x+r*sin(a),.124,z+r*cos(a),r*(k===10?.374:.257),.17,r*.364,0,[0,a,0]);
 }
 cylinder(b,black,x,.22,z,r*.665,.04);
 cylinder(b,c,x,.246,z,r*.438,.04,6);
 cylinder(b,navy,x,.26,z,r*.227,.06,10);
}
function shopFloor(scene){
 const map=paint(768,768,(c,w,h)=>{
   const d=c.createLinearGradient(0,0,w,h);
   d.addColorStop(0,'#203854');d.addColorStop(.59,'#11253c');d.addColorStop(1,'#392941');
   c.fillStyle=d;c.fillRect(0,0,w,h);
   for(let j=0;j<17;j++){
     c.fillStyle=j%4?'#7299aa22':'#83c4bb40';
     c.fillRect(0,j*48,w,2);c.fillRect(j*48,0,2,h);
     for(let k=0;k<17;k++)if(!(j%2)&&!(k%2))c.fillRect(j*48-2,k*48-2,6,6);
   }
 });
 map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(6,6);
 mesh(scene,new T.PlaneGeometry(66,68).rotateX(-PI/2),new T.MeshBasicMaterial({map}),0,-1.42,0);
}
function trees(b,x,z,y,h,style=0){
 const col=[0x58a790,0xffaf43,0x4d87a1,0xfc8251][style];
 cylinder(b,0x875135,x,y+h*.27,z,h*.062,h*.54,6);
 if(style%2){
   b.ball(col,x,y+h*.68,z,h*.354,h*.419,h*.335);
   b.ball(col,x+h*.215,y+h*.531,z+.05,h*.212,h*.278,h*.222);
 }else{
   cylinder(b,col,x,y+h*.52,z,h*.333,h*.693,9,h*.046);
   cylinder(b,col,x,y+h*.799,z,h*.282,h*.673,9,.001);
 }
}
function college(b){
 const y=-.51,z=-8.34;
 b.box(0xa14c43,0,y+.72,z,9.95,1.47,1.54,.05);
 for(const j of [-1,1]){
   b.box(0x88453c,4.73*j,y+.831,z+.04,1.05,1.78,1.93,.045);
   b.box(0x384457,4.73*j,y+1.79,z+.04,1.18,.25,2.12,.052);
 }
 for(let i=-15;i<=15;i++){
   if(Math.abs(i)<=3||Math.abs(i)>13)continue;
   b.box(i%4===1?0xfeae50:0x38405a,i*.31,y+.76,z+.797,.195,1,.096);
 }
 b.box(0x333d5d,0,y+1.55,z,9.73,.212,1.72,.042);
 b.box(0xf6a050,0,y+1.41,z+.887,9.73,.049,.071);
 b.box(0x743e36,0,y+1.23,z,2.39,2.51,2.12,.065);
 b.box(0x23314b,0,y+1.07,z+1.117,1.88,1.95,.13);
 for(let i=-2;i<=2;i++)b.box(0xffca70,i*.366,y+1.041,z+1.19,.081,1.772,.11);
 b.box(0xf49957,0,y+2.37,z,2.66,.17,2.47,.035);
 b.box(navy,0,y+2.526,z,2.77,.18,2.55,.052);
 for(let i=0;i<3;i++)b.box(0xddad73,0,y+.07+i*.075,z+1.56-i*.118,2.49-i*.15,.154,.83-i*.19,.033);
}
export function modelLake(b){
 b.box(0x1b4e5e,0,.013,0,7.55,.077,1.36,.034);
 b.box(0x4b9672,0,.072,0,6.27,.074,1.44,.032);
 for(const d of [-1,1]){
   for(let j=0;j<4;j++)trees(b,d*(1+j*.59),.18*(j%2?1:-1),.11,.59+.17*(j%3),(j+(d<0?0:2))%4);
 }
 cylinder(b,0xe3653b,0,.4,0,.46,.64,8);
 for(const x of [-.22,.22])b.box(gold,x,.4,.407,.092,.31,.12);
 cylinder(b,0x203f55,0,.84,0,.88,.36,8,.22);
 cylinder(b,0x246478,0,1.07,0,.516,.29,8,.081);
 cylinder(b,gold,0,1.28,0,.09,.191,8);
 for(let i=0;i<2;i++){
   const z=(i?1:-1)*1.21;
   b.box(0xbee7d7,-.4,.046,z,.91,.06,.043);
   b.box(0xbee7d7,.25,.045,z+.121,.8,.06,.032);
 }
}
function campus(b){
 college(b);
 for(const d of [-1,1]){
   const x=d*7.13;
   b.box(0x324861,x,-.2,-8.126,3.63,1.86,1.47,.071);
   b.box(0x213046,x,.77,-8.126,3.97,.161,1.71,.036);
   for(let i=0;i<8;i++)for(let j=0;j<2;j++)
     b.box((i+j)%3===0?steel:0xffb45d,x-1.47+.419*i,-.25+.48*j,-7.36,.205,.285,.06);
   b.box(0x1c5054,d*9.21,-.66,-1.07,.96,1.12,7.28,.074);
   for(let j=0;j<6;j++){
     trees(b,d*(9.19+.142*cos(j*2)),-4.15+j*1.26,-.07,.87+(j%3)*.29,(j+(d===1?2:0))%4);
     trees(b,d*(9.19+.142*sin(j*2)),-7.36-j*1.3,-1.33,1.51+(j%3)*.19,j%3);
   }
   for(let j=0;j<4;j++)trees(b,d*(5.46+j*.94),-6.531,-1.27,1.33+(j%2)*.244,(j+1)%4);
   for(let i=0;i<3;i++){
     const s=d*(10.61-.4*i),z=3.7+i*.97;
     b.box(0x995d45,s,-.951,z,1.12,1.04,1.05,.06);
     b.box(0xeca654,s,-.391,z,.291,.043,1.033);
     b.box(0xffe5b0,s-.282,-.387,z-.16,.21,.048,.326);
   }
 }
}
export function workshop(scene,lite){
 shopFloor(scene);const b=batch();
 b.box(black,0,-.925,0,17.41,.915,11.46,.153);
 b.box(teal,0,-.597,0,17.28,.66,11.32,.119);
 b.box(navy,0,-.304,0,16.83,.575,10.75,.112);
 b.box(gold,0,-.077,0,16.31,.096,10.31,.043);
 b.box(0x152e41,0,-.043,0,16.17,.076,10.17);
 for(const d of [-1,1]){
   b.box(0x2a6278,8.276*d,-.018,0,.404,.327,10.377,.057);
   b.box(0x467f91,0,-.035,5.368*d,16.21,.254,.377,.052);
   for(let i=-5;i<=5;i++){
     if(i)b.box(i%3?gold:cream,i*1.373,.093,d*5.36,1.18,.035,.091);
     if(i%2)b.box(black,8.283*d,.164,i*.896,.19,.051,1.263,.021);
   }
   for(let i=-2;i<=2;i++){
     b.box(cream,d*8.284,.192,i*2.021,.075,.045,.73);
     for(let j=0;j<3;j++)b.box(gold,d*8.284,.194,i*2.021-.675+.14*j,.272,.056,.061,0,[0,.42,0]);
   }
   for(const a of [-1,1]){
     const x=d*8.14,z=a*5.08;
     b.box(navy,x,0,z,.81,.586,.79,.103);
     cylinder(b,gold,x,.279,z,.261,.077,8);cylinder(b,steel,x,.324,z,.176,.064,6);
     b.box(black,x,.36,z,.17,.041,.047);
     b.box(0x1a3b53,d*5.93,-.91,a*6.43,2.92,.92,1.387,.116);
     for(let j=0;j<5;j++)b.box(j%2?navy:teal,d*(4.88+.53*j),-.4,a*6.388,.32,.126,.733,.055);
   }
   b.bend(0x783e44,[[d*7.4,-1,5],[d*7.62,-.87,6.9],[d*7.072,-1.15,7.42],[d*5,-1.24,8.89],[d*4.2,-1.19,13]],.146);
   b.bend(0x1a6b71,[[d*7.8,-.73,4],[d*8.54,-.91,7.488],[d*7.167,-1,8.07],[d*6.07,-1.17,9.5],[d*6.6,-1.23,12]],.112);
 }
 if(!lite)campus(b);else college(b);
 const face=b.finish(scene,.104,.655);
 const wheels=[];
 for(const d of [-1,1]){
   for(let j=0;j<(lite?1:2);j++){
     const a=batch(),h=j?1.326:.721;
     cog(a,0,0,h,j?0x536887:0xa26939);
     const m=a.finish(scene,.21,.61);
     m.position.set((10.52+j*.36)*d,-.99,-4.49-j*2.198);
     wheels.push(m);
   }
 }
 const tag=panel(scene,'九龙湖   ·   机巧派对',0,-.268,5.748,3.851,.623,'#152640','#ffda7c');
 tag.rotation.x=-.69;
 return t=>{wheels.forEach((m,i)=>{m.rotation.y=t*(i%2?-.35:.676)})};
}
