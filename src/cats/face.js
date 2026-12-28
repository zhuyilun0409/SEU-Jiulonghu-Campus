import {group,sculpt} from './shape.js';
import {ivory} from './guide.js';
const {sin,cos,PI}=Math;
const ink=0x271d2c;
function ear(root,side,color,skin){
 const e=group(root,'耳尖',side*8.41,6.1,-.08),part=sculpt();
 part.net(18,10,(u,v)=>{
   const a=u*2*PI,r=(1-v)**.69*(.67+.33*Math.min(1,4*v));
   return [side*(3.3*v-.88*(1-v))+r*6.1*sin(a),10.84*v+.91*sin(v*PI)-2.1*(1-v),r*4.3*cos(a)+1.84*v,color];
 });
 part.net(10,7,(u,v)=>{
   const t=.14+.632*v,w=2*u-1,r=(1-t)**.69;
   const x=w*.75;
   return [side*(3.3*t-.88*(1-t))+r*5.9*x,10.84*t+.91*sin(t*PI)+w*w*.95*(1-v)-1.47*(1-t),r*4.3*Math.sqrt(1-x*x)+1.84*t+.17,v>.62?0xeb9696:0xffb7aa];
 });
 part.mesh(e,skin,true);return e;
}
export function face(parent,cat,{fur,skin,trim}){
 const root=group(parent,'猫头'),eyes=group(root,'双眼');
 const [base,bands,,iris]=cat.colors,id=cat.pattern;
 const ears=[-1,1].map(side=>ear(root,side,id==='tri'?(side===1?bands:cat.colors[2]):id==='mocha'?bands:base,skin));
 const face=sculpt();
 face.net(42,27,(u,v)=>{
  const a=(u-.5)*2*PI,l=(v-.5)*PI,y=sin(l),r=cos(l);
  return [13.86*r*sin(a)*(1-.132*y),11.86*y,11.28*r*cos(a),0xffffff,u,.5+.5*v];
 });
 face.mesh(root,fur,true);

 const marks=sculpt(),detail=sculpt(),closed=group(root,'眯眼'),lids=sculpt(),shine=sculpt();
 const muzzle=id==='mocha'?0x99736a:id==='black'?0x444759:id==='mottle'?0xf0ba85:ivory(cat);
 for(const s of [-1,1]){
   const rot=[-.032,s*.42,0],x=s*6.14;
   const gaze=(col,dx,dy,out,rx,ry,rz)=>shine.oval(col,[x+s*out*.4+dx,.02+dy,10.18+out*.91-s*dx*.39],[rx,ry,rz],rot,20,12);
   gaze(ink,0,0,0,3.47,3.62,1.13);
   gaze(id==='snow'&&s===1?0xe1ac51:iris,0,-.21,.205,3.12,3.14,1.04);
   gaze(0x18202f,-s*.25,.13,.71,2.27,2.83,.88);
   gaze(0x0c1420,-s*.25,.44,.84,1.85,2.32,.84);
   gaze(0xfffcf4,-.76,1.19,1.78,.75,.71,.22);
   gaze(0xffffff,1.04,-.67,1.71,.31,.315,.16);
   const arc=[[-3.1,-.38],[-1,.37],[1.1,.39],[3.42,-.36]].map(([u,v])=>[x+s*u,v,10.29-u*.47-.045*u*u]);
   lids.rod(ink,arc,t=>.13+.28*sin(t*PI),9);
   detail.oval(muzzle,[2.37*s,-3.72,10.37],[3.63,2.56,1.67],[0,0,.1*s],17,10);
   for(let i=0;i<3;i++)marks.oval(0x9c6d65,[s*(3.39+1.23*cos(i*2.1)),-3.73+1.08*sin(i*2.1),11.89-(i===0?.2:0)],[.18,.18,.16],null,6,4);
   marks.rod(0x673936,[[0,-3.63,12.15],[.26*s,-4.2,12.24],[1.67*s,-4.89,12.04],[2.72*s,-4.46,12.03]],.165,10);
   for(let i=0;i<3;i++){
     const y=-3.04-i*1.02;
     marks.rod(id==='snow'?0xaa9782:0xfce0c5,[[s*5.1,y,10.78],[s*10.1,y+.92-i*.64,11.83],[s*(18.24-i),y+1.62-i*1.55,9.86]],
       t=>.124-.091*t,7,4);
   }
 }
 detail.oval(muzzle,[0,-5.67,9.66],[3.39,1.65,1.36]);
 detail.oval(0x8b4c4d,[0,-2.71,12.02],[1.56,1.04,.81]);
 marks.oval(0xf59394,[0,-2.45,12.34],[1.41,.77,.63]);
 marks.oval(0xffc7be,[-.4,-2.23,12.91],[.42,.165,.12]);
 detail.mesh(root,skin);marks.mesh(root,trim);shine.mesh(eyes,trim);
 lids.mesh(closed,trim);
 return {root,animate(t,blink,alert){
  eyes.scale.y=Math.max(.037,1-blink);eyes.visible=blink<.92;closed.visible=!eyes.visible;
  ears[0].rotation.z=.024+.035*sin(2.6*t)-alert*.13;
  ears[1].rotation.z=-.043-.27*Math.pow((sin(4.58*t)+1)/2,28)+alert*.12;
  ears[0].rotation.x=ears[1].rotation.x=blink*.093-.08*alert;
 }};
}
