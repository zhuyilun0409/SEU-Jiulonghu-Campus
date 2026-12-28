import {ink} from '../lantern/quill.js';
import {vanish,reopen,landing} from './model.js';
import {at} from './course.js';
const {max,min,cos,sin,PI,abs,sqrt}=Math,turn=PI*2;
const metal=0xffd26c,cream=0xfff4c8,silver=0x99e5fd;
export const tones=[0x21eade,0xff9157];
const light=[0x9bfff4,0xffdd89];

// Screen-facing glints and ribbons share a single small set of vertex buffers.
function line(b,x,y,x2,y2,z,width,c,a=1,w2=width){
 const u=x2-x,v=y2-y,f=.5/max(.0001,sqrt(u*u+v*v)),m=f*v,n=-f*u;
 b.at(x+m*width,y+n*width,z,c,a);b.at(x-m*width,y-n*width,z,c,a);b.at(x2+m*w2,y2+n*w2,z,c,a);
 b.at(x-m*width,y-n*width,z,c,a);b.at(x2-m*w2,y2-n*w2,z,c,a);b.at(x2+m*w2,y2+n*w2,z,c,a);
}
function shine(b,x,y,z,r,k,alpha=1){
 line(b,x,y,x,y+r*1.63,z,.39*r,k,alpha,0);
 line(b,x,y,x,y-r*1.63,z,.39*r,k,alpha,0);
 line(b,x,y,x-r,y,z,.36*r,k,alpha,0);
 line(b,x,y,x+r,y,z,.36*r,k,alpha,0);
}
function arc(b,x,y,z,r,w,k,a=1,t=0,m=turn){
 const n=30;
 let u=x+cos(t)*r,v=y+sin(t)*r;
 for(let j=1;j<=n;j++){
   const phi=t+j*m/n,h=x+r*cos(phi),l=y+r*sin(phi);
   line(b,u,v,h,l,z,w,k,a);
   u=h;v=l;
 }
}
function feather(b,l,x,y,z,t){
 l.spot(x,y,z-.05,.68,metal,.36,0,0,.75);
 const u=.39*sin(2.6*t),c=cos(u);
 arc(l,x,y,z-.04,.42,.022,metal,.7,t);
 arc(b,x,y,z-.044,.48,.017,0xb96122,.79,t*1.1,turn*.61);
 const p=(dx,dy)=>[x+.86*dx*c+.54*dy,y-.58*dx+.9*dy,z-u*dx];
 const bottom=p(0,-.31),spine=p(0,.163),tip=p(0,.39);
 b.tri(bottom,p(-.175,-.04),spine,0xde6c19);
 b.tri(spine,p(-.175,-.04),tip,metal);
 b.tri(bottom,p(.177,-.08),spine,0xfab327);
 b.tri(spine,p(.177,-.08),tip,0xffea9c);
 line(b,x-.24,y-.39,x+.195,y+.34,z+.07,.032,0xfffbe3,1,.015);
 for(let i=0;i<3;i++){
   const a=t*.87+2.084*i;
   shine(l,x+cos(a)*.48,y+.48*sin(a),z+.05,.071,cream,.94);
 }
}
function paperPlane(q,l,x,y,z,d,t){
 // Ghost of the fastest attempt, deliberately smaller than either player.
 const tip=[x+d*.58,y+.037,z],rear=[x-.48*d,y+.024,z];
 for(const a of [-1,1]){
   const wing=[x-.6*d,y+.145,z+.53*a];
   q.tri(tip,wing,rear,a<0?0x7adacb:0xdffff8,.83);
   q.tri(tip,rear,[x-.28*d,y-.24,z],0x4cb6ac,.9);
 }
 l.spot(x,y,z,.73,0xa0feff,.36,0,0,.65);
 for(let i=0;i<4;i++){
   const v=(t*1.82+i*.26)%1;
   shine(l,x-d*(.43+v*.89),y+.154*sin(t*9+i),z,.042,0xc5ffff,1-v);
 }
}
function wing(b,l,x,y,z,size,side,t,dx){
 if(size<=.015)return;
 const gold=side?0xffbd69:0xffdf7d,blue=side?0xff947b:0x5fdadf;
 const point=(u,v,d)=>[x+u*size,y+(v+.104*sin(t*9)*abs(u)-u*dx*.11)*size,z+d*size];
 const foot=point(0,-.36,0),nose=point(0,.07,.45),ridge=point(0,.32,-.38);
 for(const s of [-1,1]){
   const shoulder=point(.46*s,.24,.09),crease=point(.92*s,.24,-.23);
   const tip=point(1.76*s,.69,-.45);
   b.tri(foot,shoulder,nose,blue);
   b.tri(nose,shoulder,ridge,0xfff9e4);
   b.tri(ridge,shoulder,crease,0xd3e9ec);
   b.tri(shoulder,tip,crease,0xfff8d8);
   b.tri(foot,tip,shoulder,0xf7de9c);
   b.tri(shoulder,tip,point(1.09*s,-.111,-.247),blue);
   b.tri(shoulder,tip,point(1.02*s,-.025,-.11),0xfff8e9);
   b.tri(foot,point(1.08*s,-.114,-.24),point(.57*s,-.012,.12),gold);
   l.spot(...tip,.38,light[side],.55,0,0,.4);
   shine(l,...tip,.119,cream,.83);
   let u=tip[0],v=tip[1];
   for(let j=1;j<=7;j++){
     const n=j/7,x2=tip[0]-dx*n*1.51,y2=tip[1]+n*.37+n*.19*sin(t*7-j*.55);
     line(l,u,v,x2,y2,tip[2],.076*(1-n),light[side],.81*(1-n));
     u=x2;v=y2;
   }
 }
}


function halo(g,a,t,b,q,l){
 const x=a.x*.001,y=a.y*.001,z=1.01;
 if(a.opens){
   const amt=1-(a.opens-g.t)/reopen;
   for(let j=0;j<10;j++){
     const h=(j-4.5)*a.w/10000;
     line(q,x+h-.104,y,x+h+.104,y,z,.045,0xffeed6,.21+amt*.56);
   }
   return;
 }
 if(a.stamp&&!a.taken)feather(b,l,x+a.stamp*.001,y+1+.089*sin(3*t),.34,t);
 if(a.kind==='fold'){
   const f=a.pressed===-1?1:max(0,1-(g.t-a.pressed)/vanish);
   const start=x-a.w/2000+.173;
   line(b,start,y-.25,2*x-start,y-.25,z+.06,.152,0x562735);
   line(b,start,y-.25,start+f*(a.w*.001-.346),y-.25,z+.066,.097,0xff8562);
   if(f<.49)l.spot(x,y-.08,.74,2,0xff4a16,sin(33*t)*.16+.27,0,0,.65);
 }
 if(a.kind==='slide'){
   const u=a.base*.001,left=u-(a.w*.5+a.amp)*.001,right=2*u-left;
   line(q,left,y-.29,right,y-.29,-.625,.025,0xffffff,.79);
   for(const d of [-1,1]){
     const end=d<0?left:right;
     for(const k of [-1,1])line(b,end,y-.29,end-d*.129,y-.29+.14*k,-.49,.062,silver);
   }
 }
 if(a.kind==='spring'||a.kind==='glide'){
   const spring=a.kind==='spring',dir=(!spring&&g.pages[a.i+1].x<a.x)?-1:1;
   for(let i=0;i<3;i++){
     const f=(t*.83+i/3)%1,s=.47*(f-.5);
     const u=x+(spring?0:s*dir),v=y-.26+(spring?s*.69:0);
     for(const d of [-1,1]){
       line(b,u,v,u+(spring?d*.168:-.124*dir),v+(spring?-.075:d*.143),z+.064,.045,spring?0xbc591c:0x0d725f);
     }
   }
   if(spring)for(const d of [-1,1]){
     l.spot(x+a.w*.00031*d,y+.04,0,.27,metal,.48,.3,0,.76);
   }
 }
 if(a.i>0&&a.i%4===0){
   const final=a.i===g.last;
   const done=a.i<=g.camp;
   const rate=done?.63:.89,col=final?metal:0x9cffee;
   const h=y+(final?1.36:1.24),r=final?1.52:1.05;
   for(const s of [-1,1]){
     const d=x+s*r;
     line(b,d,y+.01,d,h,-.76,.074,0xb07c30);
     line(b,d,y+.01,d,h,-.72,.031,cream);
     shine(l,d,h,-.69,.215,col,.99);
   }
   arc(b,x,h,-.75,r,.084,0x945f32,1,0,PI);
   arc(l,x,h,-.66,r,.055,col,1,0,PI);
   arc(l,x,h,-.69,r+.12,.022,col,.86,0,PI);
   for(let j=0;j<13;j++){
     const f=j*PI/12;
     shine(l,x+(r+.127)*cos(f),h+(r+.127)*sin(f),-.639,j%3===0?.087:.043,col,rate);
   }
   const tip=h+r+.16;
   shine(b,x,tip,-.56,.223,0xc48a32);
   shine(l,x,tip,-.52,.16,col);
   l.spot(x,y+.62,-.74,r*1.19,col,.31,0,0,2.17);
   if(!done)for(let j=0;j<12;j++){
     const v=(t*.41+j*.135)%1;
     shine(l,x+r*.92*sin(j*37.21+t*.41),y+2*v,-.39,.043,col,sin(v*PI));
   }
 }
}
function ripple(g,e,q,l){
 const age=(g.t-e.t)/60;
 if(age<0)return;
 const x=e.x/1000,y=e.y/1000+.053;
 const on=e.type;
 if(on==='land'||on==='jump'||on==='spring'||on==='resume'){
   if(age>.32)return;
   const k=age/.32;
   const col=on==='spring'?metal:light[e.side];
   l.band(x,.13,k*.741+.18,.075*(1-k),col,.9*(1-k),y);
   for(let j=0;j<8;j++)shine(l,x+sin(j*1.6)*(.23+k*.68),y+.142+k*.41*sin(j),.68,.06*(1-k),col);
 }else if(['feather','camp','top','back','rope'].includes(on)){
   const big=on==='camp'||on==='top';
   const k=age/(big?1.22:.76);if(k>1)return;
   const clr=on==='back'?silver:metal;
   for(let i=0;i<(big?39:15);i++){
     const u=x+(big?3.83:1.48)*k*cos(i*2.038);
     const v=y+.73+sin(i*3.959)*k+(big?4.9:2.36)*k-3*k*k;
     shine(l,u,v,.95,.15*(1-k),i%2?cream:clr,1-k);
     if(big&&i%2)line(q,u,v,u+.106*cos(i+k*16),v+.166*sin(i+k*15),1,.102,[0xffcf5c,0x47cbbb,0xe35b46][i%3],1-k*k);
   }
 }
}
function thread(g,p,q,l,t){
 const a=p.haul?g.pages[p.line]:g.pages[p.on];
 if(!a||(!p.haul&&!p.link))return;
 const sx=a.x*.001,sy=a.y*.001+.16;
 const target=g.seats[1-p.side];
 const tx=p.haul?p.x*.001:target.x*.001,ty=(p.haul?p.y:target.y)*.001+.98;
 if(!p.haul&&sy<=ty-.5)return;
 const z=.93;
 let x=sx,y=sy;
 for(let j=1;j<=15;j++){
   const k=j/15;
   const dx=sx+(tx-sx)*k+.116*sin(k*8+t*6)*sin(PI*k);
   const dy=sy+(ty-sy)*k-(p.haul?.31:1.07)*sin(PI*k);
   line(q,x,y,dx,dy,z,.082,p.haul?0xde592f:0x125078,.93);
   line(l,x,y,dx,dy,z+.01,.021,metal,.85);
   x=dx;y=dy;
 }
 shine(l,tx,ty,z,.226,cream,.9);
}
export function paperEffects(scene,lite){
 const b=ink(scene,2,8100,true),q=ink(scene,4,9900),l=ink(scene,6,20100,false,true);
 const batches=[b,q,l];
 for(const [i,buf] of batches.entries())buf.mesh.name='书梯 · 纸光 '+i;
 function draw(g,models,rig,shelves,t,ghost){
   if(ghost)paperPlane(q,l,ghost.x/1000,ghost.y/1000+.896,-.18,ghost.face,t);
   for(const a of g.pages)if(shelves[a.i].visible)halo(g,a,t,b,q,l);
   for(const s of models){
     const p=g.seats[s.i],{x,y,z}=s.root.position;
     if(!s.root.visible)continue;
     const a=g.pages[p.on];
     if(a){
       q.spot(x,y+.054,z,.593,0x302138,.63,.294);
       if(g.team)l.band(x,z,.38,.045,tones[p.side],.9,y+.077);
     }
     const hit=landing(g,p);
     if(hit?.fits){
       const u=hit.x*.001,v=hit.y*.001+.081;
       const tint=g.team?tones[p.side]:0x6dffbd;
       l.spot(u,v,0,.52,light[p.side],.84,.338);
       l.band(u,0,.33+.033*sin(t*11),.051,tint,1,v);
       q.band(u,0,.399,.029,0x134957,.69,v-.009);
       const opacity=min(1,(y-v)*2);
       if(opacity>0)for(let k=0;k<4;k++){
         const f=((t*1.12+.25*k)%1);
         l.spot(u+(x-u)*f,v+(y-v)*f,0,.074,tint,opacity*(1-f),0,0,.85);
       }
     }
     wing(b,l,x,y+1.23,z-.25,s.spread,p.side,t,p.dx*.01);
     if(g.team)thread(g,p,q,l,t);
   }
   for(const e of g.fx)ripple(g,e,q,l);
   for(let j=0;j<(lite?18:42);j++){
     const x=rig.x+sin(j*31.946)*12+sin(t*.77+j*1.31)*.44;
     const y=rig.y+(23+j*8.312+t*.31-rig.y*.23)%23-11.5;
     shine(l,x,y,-2-j%4,.031+.014*sin(j*4),cream,.39+.33*sin(t*1.31+j));
   }
   for(const buf of batches)buf.flush();
 }
 return {draw,get peaks(){return batches.map(b=>b.peak)}};
}
