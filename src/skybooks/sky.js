import * as T from 'three';
import {batch,mesh,paint,group} from '../range/geometry.js';
import {random} from '../lantern/quill.js';

const {sin,cos,PI,max,min}=Math,tau=2*PI;
const palettes=[
 {sky:['#3c88c2','#84cce8','#ffe8bf','#fff3d6'],mist:'#a1c6d3',cloud:['#90bdcb','#d1e4e2','#fff8dc','#fffff2'],
  hills:['#dbbba6','#8eabb1','#518aa2'],light:0xfff1c6,night:false,water:0x66b8bd},
 {sky:['#454f96','#cd8e9f','#ffcb89','#ffe5ae'],mist:'#d78e91',cloud:['#967ea4','#d59098','#ffc082','#ffe3ad'],
  hills:['#e6a487','#a8838f','#746d94'],light:0xffd597,night:false,water:0xe89b78},
 {sky:['#0d193e','#293e87','#8368a4','#b999b9'],mist:'#504f88',cloud:['#24295f','#45488d','#836aac','#adb7eb'],
  hills:['#62598a','#514878','#373c68'],light:0xffcf9c,night:true,water:0x32437b}
];

function glow(c,x,y,r,rgb,alpha){
 const gradient=c.createRadialGradient(x,y,0,x,y,r);
 [0,.18,.45,.7,1].forEach((f,i)=>gradient.addColorStop(f,'rgba('+rgb+','+alpha*[1,.78,.34,.12,0][i]+')'));
 c.fillStyle=gradient;c.fillRect(x-r,y-r,2*r,2*r);
}
function ellipse(c,x,y,w,h,fill){
 c.fillStyle=fill;c.beginPath();c.ellipse(x,y,w,h,0,0,tau);c.fill();
}
// Four layers per cloud, with a bright leading edge that faces the sun.
function cumulus(c,rng,colors,x,y,w,h,opacity=1){
 const lumps=[];
 for(let i=0;i<12;i++){
   const u=2*i/11-1,f=.22+.78*(1-u*u),s=(.63+.37*rng())*f;
   lumps.push([x+u*w*.45,y-h*f*.27,w*(.08+.15*rng())*s,h*s*(.48+.49*rng())]);
 }
 c.save();c.globalAlpha=opacity;
 for(let i=3;i>=0;i--){
   for(const [u,v,r,k] of lumps){
     const a=i/3;
     ellipse(c,u-w*.015*a,v+(1-a)*h*.157,r*(.82+.18*a),k*(.52+.48*a),colors[i]);
   }
   ellipse(c,x,y+h*(.06+(3-i)*.03),w*(.44+.023*i),h*.145,colors[i]);
 }
 for(let i=0;i<14;i++){
   const u=rng()-.5;
   ellipse(c,x+u*w,y+h*(rng()*.45-.02),(.06+.23*rng())*w,h*(.019+.06*rng()),colors[i%3]);
 }
 c.restore();
}
function horizon(c,w,h,p,index){
 const rng=random(871+index);
 c.save();c.scale(w/1920,h/1280);
 const grad=c.createLinearGradient(0,0,0,1240);
 p.sky.forEach((v,i)=>grad.addColorStop([0,.31,.6,1][i],v));
 c.fillStyle=grad;c.fillRect(0,0,1920,1280);
 const x=index===1?1380:529,y=index===1?416:317;
 const rgb=p.night?'173,208,255':'255,222,149';
 if(p.night){
   for(let i=0;i<530;i++){
     const u=rng()*1920,v=rng()*645,s=rng()**4*2.31+.47;
     c.globalAlpha=(.14+.75*rng())*(1-v*.0009);ellipse(c,u,v,s,s,'#e7f3ff');
   }
   c.globalAlpha=1;glow(c,1090,125,490,'82,158,250',.25);
 }else{
   for(let i=0;i<40;i++){
     c.globalAlpha=.03+.13*rng();
     ellipse(c,rng()*1920,rng()*600,27+340*rng(),1+7*rng(),'#fff5de');
   }
   c.globalAlpha=1;
 }
 glow(c,x,y,p.night?320:580,rgb,p.night?.58:.91);
 glow(c,x,y,173,'255,251,205',.69);
 ellipse(c,x,y,65,65,p.night?'#f3e9d9':'#fffde0');
 c.strokeStyle=p.night?'#c4e9ff61':'#fff9d863';c.lineWidth=1.4;
 for(const r of [84,97,152]){
   c.beginPath();c.arc(x,y,r,0,tau);c.stroke();
 }
 for(let i=0;i<29;i++){
   const u=rng()*2080-100,v=175+rng()*447;
   if(Math.abs(x-u)<140&&v<y+66)continue;
   cumulus(c,rng,p.cloud,u,v,97+290*rng(),9+44*rng(),.12+.25*rng());
 }
 for(let j=0;j<3;j++){
   c.fillStyle=p.hills[j];c.beginPath();c.moveTo(-10,1200);
   for(let u=-10;u<=1930;u+=5){
     const q=u+j*500;
     const z=656+78*j-Math.abs(132*sin(q*.0096)+30*sin(q*.0194)+25*sin(q*.039))-
       36*sin(q*.0081)+9*sin(q*.079)+4*rng();
     c.lineTo(u,z);
   }
   c.lineTo(1930,1300);c.lineTo(-10,1300);c.closePath();c.fill();
   for(let i=0;i<13;i++)cumulus(c,rng,p.cloud,rng()*2200-140,685+j*90+rng()*98,300+450*rng(),20+rng()*46,.16);
 }
 c.restore();
}
function skyPlane(scene,camera,theme,lite){
 const p=palettes[theme],tex=paint(lite?1200:1920,lite?800:1280,(c,w,h)=>horizon(c,w,h,p,theme));
 const plane=mesh(camera,new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:tex,depthTest:false,depthWrite:false,toneMapped:false,fog:false}));
 plane.name='书梯 · 云岫';plane.renderOrder=-1000;plane.frustumCulled=false;
 const rng=random(471);
 const floaters=[0,1].map(j=>{
   const map=paint(1440,400,(c,w,h)=>{
     for(let i=0;i<9;i++)cumulus(c,rng,p.cloud,65+i*w/8,200+rng()*80,250+210*rng(),50+rng()*113,.88);
   });
   const part=mesh(camera,new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
      map,transparent:true,toneMapped:false,opacity:j?.56:.41,depthWrite:false,fog:false
   }));
   part.name='书梯 · 层云';part.renderOrder=-800+j;
   return part;
 });
 return (cx,progress,t)=>{
   const ratio=camera.aspect,d=117,h=2*d*Math.tan(camera.fov*PI/360),w=ratio*h;
   const wide=max(w*1.13,h*2.18);
   const focus=theme===1?.718:.276;
   const pan=(.5-focus)*(wide*1.03-w)*.94;
   plane.position.set(pan-cx*w*.003,-h*(.065+.147*progress),-d);
   plane.scale.set(wide*1.03,wide*1.03/1.5,1);
   for(const [i,b] of floaters.entries()){
     const y=(i?-.15:.06)+progress*(.33+i*.17);
     b.position.set((sin(t*.035+i*2)*.094-cx*(.008+i*.003))*w,-y*h,-d*.87);
     const scale=max(w*1.42,h*1.19);b.scale.set(scale,scale*(i?.211:.173),1);
   }
 };
}


function vista(scene,camera,theme,lite,arena){
 const p=palettes[theme],rng=random(1285),distant=group(scene),b=batch();
 const cladding=p.night?0x9386a0:0xd59e73,stone=p.night?0x515682:0xba8462;
 const leaf=p.night?[0x363e67,0x4b5666,0x705684]:[0x709771,0xc68757,0x659782,0xe2b659];
 const glass=p.night?0xf9b573:0x204960;
 const eave=p.night?0x313865:0x715650;
 const rows=(x,y,z,w,h,tiers)=>{
   b.box(stone,x,y+h/2,z,w,h,3.65);
   b.box(cladding,x,y+h,z,w+.37,.19,3.94);
   b.box(eave,x,y+h-.14,z+1.84,w+.23,.094,.24);
   for(let i=0;i<tiers;i++){
     b.box(glass,x,y+h*(i+.63)/tiers,z+1.845,w-.47,h/tiers*.51,.075);
   }
   for(let t=0;t<=w;t+=1.11)b.box(stone,x-w/2+t,y+h*.5,z+1.91,.14,h,.2);
 };
 for(let i=0;i<33;i++){
   const x=(i-16)*4.5;
   rows(x,-13,-21-rng()*4,3.77+3.5*rng(),4+rng()*5,4);
 }
 // A small portico, paired stair towers, long window wings and the lake.
 // The campus forms the bottom layer of the climb and drifts out of frame.
 const ivory=p.night?0xd2afa0:0xf5cf95;
 for(const sign of [-1,1]){
   rows(sign*10,-10,-6.2,9.6,4.25,4);
   rows(sign*15.08,-10,-4.83,1.81,4.6,4);
   b.box(stone,sign*5.36,-6.8,-5.18,1.65,5.75,5.11);
   b.box(ivory,sign*5.36,-3.88,-5.18,1.8,.17,5.28);
   b.box(glass,sign*5.36,-6.9,-2.59,.86,4.7,.042);
 }
 b.box(cladding,0,-6.75,-5.14,9.18,6,4.5);
 b.box(glass,0,-7.02,-2.86,8.5,5.66,.16);
 for(let i=0;i<5;i++)b.box(eave,0,-8.65+i,-2.75,8.5,.083,.08);
 for(let i=-4;i<=4;i++)b.box(eave,(i+.5)*.845,-6.72,-2.75,.065,5.24,.077);
 for(let i=-5;i<=5;i++){
   b.box(ivory,.845*i,-6.72,-2.54,.23,5.34,.6);
   b.box(stone,.845*i,-4.11,-2.63,.35,.32,.83);
 }
 b.box(stone,0,-4,-2.63,9.47,.4,.65);
 b.box(eave,0,-4.23,-2.27,9.52,.125,.26);
 b.box(eave,0,-3.82,-2.25,9.84,.09,.34);
 for(let i=0;i<3;i++)b.box(ivory,0,-3.68+i*.14,-5.18,10.82-i*.43,.15,5.74-i*.17);
 b.box(eave,0,-3.22,-5.18,10.04,.17,5.41);
 b.box(stone,0,-2.91,-5.1,8.4,.58,4.28);
 b.box(glass,0,-2.94,-2.91,7.81,.39,.11);
 b.box(ivory,0,-2.57,-5.1,8.69,.14,4.55);
 for(const sign of [-1,1]){
   for(let i=0;i<11;i++){
     const x=sign*(4.42+i*1.17),h=i===0?1.23:.72;
     b.box(stone,x,-9.91+h*.5,.46,.108,h,.108);
     b.box(ivory,x,-9.91+h,.46,.147,.054,.147);
     if(i===0||i%4===0){
       b.rod(eave,[x,-9.91+h,.46],[x,-9.36+h,.46],.064,.042,6);
       b.add(new T.OctahedronGeometry(.182),p.night?0xffbd47:0xfff2be,[x,-9.28+h,.46]);
     }
   }
   b.box(eave,sign*10.2,-9.37,.46,11.7,.074,.126);
 }
 for(let i=0;i<7;i++)b.box(ivory,0,-9.19-i*.106,-2.52+i*.222,9.49+i*.44,.17,1.3);
 b.box(p.night?0x506982:0x8fa97b,0,-10.11,-12,120,.34,31);
 b.box(p.water,0,-10.23,28,131,.36,52);
 const ripple=random(48269);
 for(let i=0;i<40;i++){
   const span=27-i*.25;
   const d=3.59+i*.223;
   b.box(p.night?0x28365e:theme?0xc3897d:0x518a94,ripple()-.5,-10.04,d,span*(.69+ripple()*.36),.01,.08+ripple()*.12);
   for(let j=-4;j<=4;j++){
     if(ripple()>.67-i*.009)continue;
     b.box(p.night?0xf0a765:theme?0xf3b576:0x8ab7ab,j*.86+(ripple()-.5)*.44,-10.026,d,.17+ripple()*.39,.01,.094);
   }
 }
 for(let j=0;j<2;j++){
   const n=lite?62:110;
   for(let i=0;i<n;i++){
     const x=(rng()-.5)*82;
     if(!j&&Math.abs(x)<4.3)continue;
     const y=-10.12,z=j?-9-rng()*11:rng()*4-1.6;
     const h=.75+rng()*(j?5:2.5);
     b.rod(0x5b5350,[x,y,z],[x,y+h*.66,z],.076,.052,5);
     b.add(new T.IcosahedronGeometry(1,0).scale(h*.37,h*.49,h*.38),leaf[Math.floor(rng()*leaf.length)],[x,y+h*.72,z]);
   }
 }
 for(let i=0;i<74;i++)b.box(p.night?0x93b3c4:0xffebc0,(rng()-.5)*56,-10.043,3.72+rng()*16,.35+1.7*rng(),.01,.035);
 const campus=b.finish(distant,0,.97);campus.name='书梯 · 书院远景';
 // Keep the distant geometry inexpensive and hazy even on the high preset.
 campus.material.dispose();campus.material=new T.MeshLambertMaterial({vertexColors:true});
 return (cx,cy,progress)=>{
   distant.position.set((arena?[6.9,-5.3,-1.7][theme]:5.82)+cx*.48,cy-1.21+(arena&&theme===1?1.37:0)-26*progress,-25);
   const half=35*Math.tan(camera.fov*PI/360);
   distant.visible=progress*26<half*2.53+8;
 };
}
function balloons(scene){
 const shapes=[];
 for(let i=0;i<3;i++){
   const host=group(scene),b=batch(),accent=[0xdc514f,0x39788c,0x96749b][i];
   for(let k=0;k<12;k++){
     b.add(new T.SphereGeometry(1,3,13,tau*k/12,tau/12).scale(1.16,1.41,1.16),k%2?0xffdfb0:accent,[0,.2,0]);
   }
   b.rod(0xaf784f,[0,-2,0],[0,-1.71,0],.24,.31,8);
   b.rod(accent,[0,-1.26,0],[0,-.86,0],.25,.72,12);
   for(let j=0;j<4;j++){
     const dx=sin(j*PI*.5),dz=cos(j*PI*.5);
     b.rod(0x815644,[dx*.28,-1.71,dz*.28],[dx*.46,-1,dz*.46],.016,.016,4);
   }
   b.finish(host,.02,.9);host.scale.setScalar([.62,.87,.49][i]);shapes.push(host);
 }
 return (cx,cy,progress,t)=>{
   for(const [j,s] of shapes.entries()){
     s.position.set([11.8,-13.6,-8.86][j]+cx*.31+.95*sin(.14*t+j),cy+[1.09,-.94,2.19][j]-progress*7+sin(t*.43+j)*.43,[-23,-29,-25][j]);
     s.rotation.set(0,t*.04+j,.05*sin(t*.35+j));
   }
 };
}
export function atmosphere(scene,camera,theme,lite,arena=false){
 const p=palettes[theme],night=p.night;
 const light=new T.HemisphereLight(0xfff4e7,night?0xa1a6ef:0xa0c6ef,night?1.98:1.9);
 const sun=new T.DirectionalLight(p.light,night?1.48:1.93);
 const rim=new T.DirectionalLight(night?0x87baff:0xffd0b6,2.02);
 sun.position.set(-5,8,4);rim.position.set(3,5,-6);
 scene.add(light,sun,rim);
 scene.background=new T.Color(p.mist);
 scene.fog=new T.Fog(p.mist,38,night?97:101);
 const sky=skyPlane(scene,camera,theme,lite);
 const city=vista(scene,camera,theme,lite,arena),balloon=arena&&theme===2?null:balloons(scene);
 return (cx,cy,progress,t)=>{
   sky(cx,progress,t);city(cx,cy,progress);balloon?.(cx,cy,progress,t);
 };
}
