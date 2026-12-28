import * as T from 'three';
import {alive,clamp} from './rules.js';
const {min,max,atan,sin,cos,PI}=Math,{damp}=T.MathUtils;
// Keeping the arena in a single plane makes a gun line legible. Only widen
// for someone flying out or climbing high, never whip-pan after a projectile.
export function lens(camera){
 const v=new T.Vector3(),depth=29,angle=.155;
 const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let w,h,area,offset,scale=1,cx=0,cy=3,shake=0,reset=true,last=-1;
 function layout(){
   w=innerWidth;h=innerHeight;camera.aspect=w/h;reset=true;
   const short=h<520,portrait=w<h*.93;
   const before=short?45:portrait?131:77;
   const after=short?35:portrait?205:89;
   area=max(176,h-before-after);
   offset=(before-after)/2;
 }
 function track(g,dt,close=false){
   let x0=20,x1=-20,y0=10,y1=-5,n=0,sx=0,sy=0;
   const k=min(.066,dt);
   for(const p of g.seats){
     if(!alive(p))continue;
     const x=clamp((p.x+p.dx*2)/1000,-11.4,11.4),y=clamp(p.y*.001,-3.25,14.2);
     x0=min(x0,x);x1=max(x1,x);
     y0=min(y0,y);y1=max(y1,y);
     sx+=x;sy+=y;n++;
   }
   if(n&&!g.finish||reset||close){
     const solo=g.mode===0&&n===2,portrait=w<h*.93;
     if(!n){x0=-7;x1=7;y0=0;y1=5}
     const zoom=close&&!calm;
     const width=zoom?12.9:solo&&!calm?18.75:20.45;
     const minHeight=zoom?6.6:solo&&!calm?8.79:9.57;
     const high=max(y1+(y1>7?3.18:2.59),zoom?5.45:7.3);
     const low=min(y0-.96,g.stage===1&&!zoom?-2.05:-1.17);
     const desired=min(w/max(width,x1-x0+3.5),area/max(minHeight,high-low));
     const now=reset||last>g.t||last<0;
     scale=now?desired:min(desired*1.041,damp(scale,desired,desired<scale?9:2.6,k));
     const halfW=w*.5/scale,halfH=area*.5/scale;
     const tx=zoom?(x0+x1)*.5:clamp(sx/max(1,n)*.153,-1.09,1.09);
     const ty=(low+high)*.5+(portrait?.45:0);
     cx=now?tx:damp(cx,tx,4.7,k);cy=now?ty:damp(cy,ty,4.3,k);
     cx=clamp(cx,x1-halfW+.8,x0+halfW-.8);
     cy=clamp(cy,high-halfH-.25,low+halfH+.33);
   }
   last=g.t;reset=false;
   if(!calm){
     shake*=Math.exp(-k*16);
     for(let i=g.fx.length-1;i>=0;i--){
       const e=g.fx[i],age=g.t-e.t;if(age>=10)break;
       const a=e.type==='ko'?.12:e.type==='pop'?.066:e.type==='burst'?.045:e.type==='hit'&&e.dy>290?.028:0;
       shake=max(shake,a*(1-age/10));
     }
   }
   camera.position.set(cx+shake*sin(g.t*1.54),cy+sin(angle)*depth+shake*cos(g.t*1.15),cos(angle)*depth);
   camera.rotation.set(-angle,0,0);camera.fov=360/PI*atan(h/(2*depth*scale));
   camera.updateProjectionMatrix();
   camera.projectionMatrix.elements[9]=2*offset/h;
   camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
   camera.updateMatrixWorld();
 }
 function screen(x,y,z=.24){
   v.set(x,y,z).project(camera);
   return [w*.5*(1+v.x),h*.5*(1-v.y)];
 }
 layout();
 return {layout,track,screen,get x(){return cx},get y(){return cy},get unit(){return scale}};
}
