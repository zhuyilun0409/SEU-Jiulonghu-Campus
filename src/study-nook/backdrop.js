import * as T from 'three';
import {batch,paint,mesh,pi,group} from '../range/geometry.js';
import {skyline,face} from './paper.js';
import {styles,W,D} from './catalog.js';
const {cos,sin}=Math;
const cream=0xffeed2,brass=0xefb25d,rust=0xc55436,cyan=0x45847a,ink=0x273e45;

function mat(style,lit,low){
 const c=styles[style],n=low?768:1536;
 return paint(n,n/2,(g,w,h)=>{
   const k=w/W;
   g.scale(k,k);
   const gradient=g.createLinearGradient(-1,0,W,D);
   for(const [t,l] of [[0,.073],[.36,.01],[1,-.056]])
    gradient.addColorStop(t,new T.Color(c.mat).offsetHSL(0,0,l).getStyle());
   g.fillStyle=gradient;g.fillRect(0,0,W,D);
   g.strokeStyle='rgba(255,243,215,.47)';g.setLineDash([.073,.07]);g.lineWidth=.018;
   g.beginPath();g.roundRect(.1,.1,W-.2,D-.2,.16);g.stroke();g.setLineDash([]);
   if(lit){
     for(let j=1;j<W;j++){
       g.fillStyle='#ffefd966';g.fillRect(j-.008,0,.016,D);g.fillRect(0,j-.008,W,.016);
     }
     for(let i=0;i<W;i++)for(let j=0;j<D;j++){
       g.beginPath();g.arc(i+.5,j+.5,.025,0,2*pi);g.fillStyle='#fffad997';g.fill();
     }
   }else{
     for(let x=1;x<W;x++){
       g.fillStyle='#fff4d35c';g.fillRect(x-.008,.13,.016,.122);g.fillRect(x-.008,D-.25,.016,.122);
     }
   }
 });
}
function schedule(g,w,h){
 g.fillStyle='#fff4d9';g.fillRect(0,0,w,h);
 g.textAlign='left';g.font='bold 51px system-ui';g.fillStyle='#294944';g.fillText('C310',34,76);
 g.font='500 23px system-ui';g.fillText('本周课表',296,70);
 g.strokeStyle='#315b5a';g.lineWidth=4;g.beginPath();g.moveTo(34,98);g.lineTo(w-30,98);g.stroke();
 for(let i=0;i<5;i++)for(let j=0;j<4;j++){
  g.fillStyle=['#f6bd7b','#c1dacd','#ece6d3','#eb997e','#a3c5d3','#ece6d3'][(i*3+j+j*i*2)%6];
  g.fillRect(34+i*81,125+j*42,71,32);
 }
}
function plant(b,x,y,z,stem=4){
 const {box,rod,ball,bend}=b;
 rod(rust,[x,y,z],[x,y+.77,z],.415,.588,17);
 rod(cream,[x,y+.58,z],[x,y+.716,z],.61,.609,17);
 for(let j=0;j<8;j++){
   const a=j*2.4,h=1.19+.143*(j%4),u=x+.354*cos(a),v=z+.35*sin(a);
   rod(0x447856,[x,y+.62,z],[u,y+h,v],.028);
   ball(j%3?0x579750:0xa0ba65,u,y+h,v,.237,.547,.192,[.54,a,.23]);
 }
 for(let k=0;k<2;k++){
  const p=[];
  for(let j=0;j<=stem;j++){
    const u=x+k*.51-.32+.35*sin(j*.72),v=z+.312+.332*Math.min(1,j),h=y+.69-.294*j;
    p.push([u,h,v]);
    ball(j%2?0x46864e:0x69994c,u+.11*(j%2?1:-1),h,v,.181,.27,.103,[0,.3,(j%2?.65:-.61)]);
  }
  bend(0x3e7650,p,.029);
 }
}
export function studioBackdrop(parent,style,low){
 const base=group(parent),s=styles[style],night=style===2;
 const b=batch(),{ball,rod,box:q,bend}=b;
 const pale=night?0xd4bfa8:cream;
 // Rounded wooden top, two drawers, inset leg posts and brass pulls.
 q(s.dark,0,-.41,0,16.01,.44,8.73,.181);
 q(s.maple,0,-.241,0,16.21,.361,8.86,.167);
 q(s.weave,0,-.064,0,14.16,.112,7.16,.055);
 for(const x of [-6.98,6.98])for(const z of [-3.63,3.63]){
   q(s.dark,x,-1.94,z,.718,2.928,.669,.084);
   q(brass,x,-3.237,z,.729,.199,.685,.061);
 }
 q(s.dark,0,-1.176,.09,14.511,1.32,7.929,.098);
 for(const x of [-3.54,3.54]){
   q(s.maple,x,-1.18,4.109,6.985,1.069,.297,.118);
   for(const k of [-1,1])rod(brass,[x+k*.75,-1.17,4.24],[x+k*.75,-1.17,4.483],.066);
   rod(brass,[x-.82,-1.17,4.48],[x+.82,-1.17,4.48],.087);
 }
 for(let j=0;j<8;j++){
   const x=-7.864+j*.048;
   q(j%2?s.dark:s.frame,x,-.058,.477,.013,.01,6.835);
 }
 // Backboard and a deep window reveal. Keep the entire front of the desk open.
 q(s.wall,0,3.245,-4.65,16.091,7.28,.537,.217);
 q(s.maple,0,6.799,-4.635,16.104,.337,.729,.12);
 for(const k of [-1,1])q(s.maple,k*7.894,3.291,-4.51,.297,6.995,.772,.105);
 const winX=-3.639,wy=3.679;
 q(pale,winX,wy,-4.327,7.284,5.174,.349,.074);
 face(base,winX,wy,-4.12,6.867,4.743,paint(840,580,(...a)=>skyline(...a,style)),0,true);
 q(s.frame,winX+.07,wy,-4.064,.131,4.93,.139,.023);
 q(s.frame,winX,wy+1.092,-4.064,6.95,.132,.139,.025);
 q(s.frame,winX,1.144,-3.963,7.68,.23,.772,.083);
 for(const k of [-1,1]){
   for(let j=0;j<6;j++){
     const x=winX+k*(3.394-.118*j),z=-3.923+.06*sin(j*3);
     rod(j%2?pale:0xead6ad,[x,1.354,z],[x-k*.055*j,6.228,z],.149,.198,9);
   }
   q(brass,winX+k*3.034,2.3,-3.935,1.004,.193,.342,.081);
 }
 plant(b,-6.427,1.275,-3.948,5);
 // Pegboard with timetable and swatches.
 q(s.dark,3.823,3.456,-4.245,6.844,5.652,.26,.127);
 q(s.maple,3.823,3.473,-4.138,6.705,5.535,.209,.092);
 for(let i=0;i<14;i++)for(let j=0;j<11;j++)
   q(s.dark,.878+i*.451,1.168+.454*j,-4.028,.097,.097,.027);
 q(s.dark,3.631,4.859,-3.795,6.092,.189,.919,.051);
 const title=face(base,2.445,3.251,-3.969,3.162,2.15,paint(472,321,schedule));title.rotation.z=.041;
 rod(rust,[2.49,4.217,-4],[2.49,4.217,-3.821],.09);
 for(let j=0;j<2;j++){
   const x=4.976+j*1.32,y=3.198+.298*j;
   q(pale,x,y,-3.88,1.19,1.504,.067,0,[0,0,j?-.12:.133]);
   const a=face(base,x,y+.1,-3.831,1.018,1.063,paint(192,198,(g,w,h)=>skyline(g,w,h,(j+1)%3)),0,true);
   a.rotation.z=j?-.12:.133;
   rod(j?cyan:rust,[x,y+.711,-4],[x,y+.711,-3.711],.075);
 }
 for(let j=0;j<7;j++){
   const h=.91+(j*7%4)*.182;
   q([rust,cyan,ink,cream,brass][j%5],1.261+j*.247,4.95+h*.5,-3.838,.229,h,.516,.023);
   q(pale,1.261+j*.247,5.133,-3.569,.181,.048,.027);
 }
 plant(b,6.11,4.96,-3.77,9);
 const cable=[];
 for(let i=0;i<17;i++){
  const x=-7.917+i*.9894,y=6.696-.587*sin(i*pi/16);
  cable.push([x,y,-3.904]);
  if(i%2){
    rod(s.dark,[x,y,-3.904],[x,y-.158,-3.904],.061);
    ball(0xffdd85,x,y-.27,-3.904,.132,.188,.132);
  }
 }
 bend(s.dark,cable,.026);
 b.finish(base,.035,.867,true);
 const tidy=mat(style,false,low),lines=mat(style,true,low);
 const cloth=face(base,0,-.002,0,W,D,tidy,-pi/2);
 cloth.receiveShadow=true;
 const floor=mesh(base,new T.PlaneGeometry(230,230),new T.MeshStandardMaterial({color:[0x9db2ac,0xcfaa91,0x56556a][style]}),0,-3.445,0);
 floor.rotation.x=-pi/2;floor.receiveShadow=true;
 return {base,grid(on){
   cloth.material.map=on?lines:tidy;
 },dispose(){lines.dispose();tidy.dispose()}};
}
