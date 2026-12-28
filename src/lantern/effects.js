import {wings} from './combat.js';
import {ring} from './rules.js';
import {routes} from './curriculum.js';
const {sin,cos,PI,sqrt,min,max,abs}=Math,tau=PI*2;
const palette=[0x3ee8ff,0xffc24f,0xff87ce];
export const selfColor=0x55ffdc,otherColor=0x8bb6ff;
function gem(d,x,y,z,width,h,k,m){
 const a=[x,y+h,z],b=[x,y-h,z],f=[x,y,z+width],q=[x,y,z-width],l=[x-width,y,z],r=[x+width,y,z];
 d.tri(l,a,q,m);d.tri(q,a,r,k);d.tri(l,a,f,k);d.tri(f,a,r,0xfff7df);
 d.tri(l,b,q,k);d.tri(q,b,r,m);d.tri(l,b,f,m);d.tri(f,b,r,k);
}
export function beacons(g,side,t,d,a,l,small){
 const p=g.localPair&&g.seats[1].c[4]&&!g.seats[0].c[4]?g.seats[1]:g.seats[side];
 const ratio=g.phase==='boss'?1:min(1,g.light/max(1,g.target));
 const heat=(g.localPair?g.seats.some(s=>s.bag>0):p.bag>0)?.94:.36;
 if(p.c[4]){
   a.band(0,0,ring(p)/1000,.054,0x8cffe4,.86,.018);
   l.band(0,0,ring(p)/1000-.21,.39,0x62ffdf,0,.024,1,t,48,.26);
 }
 if(g.phase!=='boss'){
   l.spot(0,.027,0,2.27,0xf7ae36,heat*.61);
   l.band(0,0,1.87,.035,0xffed9b,heat,.029,1,0,58);
   if(ratio)l.band(0,0,2.08,.141,0xffdd54,.97,.04,ratio,-PI/2,68);
   for(let i=0;i<routes[g.mode].lamps.length;i++){
     const theta=t*1.15+tau*i/routes[g.mode].lamps.length,x=sin(theta)*.79,z=cos(theta)*.79;
     if(i<g.wave){
       l.spark(x,.47,z,.13,0xffde6e,1);
       l.spot(x,.54,z,.55,0xffaf25,.56);
     }
   }
   const occupied=g.seats.some(q=>q.x*q.x+(q.z+350)**2<1350**2);
   const y=occupied?.45:.85+sin(t*2)*.08;
   const paper=occupied?a:d,alpha=occupied?.24:1;
   // A suspended six-sided palace lantern with a warm paper core.
   for(let i=0;i<6;i++){
     const theta=t*.6+PI*i/3,phi=theta+PI/3;
     const v=(k,h,r)=>[r*cos(k),y+h,r*sin(k)];
     const e=v(theta,.28,.42),b=v(phi,.28,.42);
     paper.facet(e,b,v(phi,-.32,.34),v(theta,-.32,.34),i%2?0xffb52f:0xffd444,alpha);
     paper.tri(v(theta,.32,.51),v(phi,.32,.51),[0,y+.56,0],i%2?0x812e19:0xb74919,alpha);
     paper.facet(v(theta,.33,.51),v(phi,.33,.51),b,e,0xffdf77,alpha);
     paper.facet(v(theta,-.32,.37),v(phi,-.32,.37),v(phi,-.38,.29),v(theta,-.38,.29),0x643028,alpha);
   }
   if(!occupied)gem(d,0,y+.62,0,.114,.136,0xffef99,0xf09332);
   l.spot(0,y,.24,1.12,0xffae24,.73*alpha,.96,0,.89);
   l.spot(0,y+.05,.23,.55,0xffeca4,.95*alpha,.41,0,.51);
   for(const rider of g.seats)if(rider.bag&&(g.localPair||rider.side===side)){
     const x=rider.x*.001,z=rider.z*.001,n=sqrt(x*x+z*z),c=x/(n||1),s=z/(n||1);
     for(let i=0;i<3;i++){
       const u=i*.43+2.41-(t*1.3%1)*.43;
       if(u>n-.62)continue;
       for(const j of [-1,1])l.strip(c*u,s*u,c*(u+.24)-j*s*.18,s*(u+.24)+j*c*.18,.15,.093,0xffeb88,.93-i*.19);
     }
   }
 }
 for(const b of g.lights){
   const x=.001*b.x,z=.001*b.z,s=(b.value===1?1:1.24)*(small?1.36:1);
   const y=.36+.109*sin(3.6*t+b.id*1.874);
   a.spot(x,.022,z,.51,0x533922,.64);
   l.spot(x,y,z,.71*s,0xffaf15,.71);
   l.band(x,z,.327*s,.035,0xffd94f,.82,.072,1,0,14);
   gem(d,x,y,z,.194*s,.328*s,0xffdb49,0xff9123);
   l.spark(x,y+.1,z,.244*s,0xffffaf,.96);
   if(b.value>1)l.spark(x+.24*s,y+.26,z-.14,.082,0xfffee5,.93);
 }
}
export function dangers(g,a,l){
 for(const m of g.marks){
   const x=m.x*.001,z=m.z*.001,r=m.r*.001,f=1-m.left/m.time;
   const tone=m.left<15?0xff263e:0xf13756;
   if(m.dx||m.dz){
     const u=.0109*m.dx,v=.0109*m.dz,d=.001*m.dx*r,b=.001*m.dz*r;
     a.strip(-u,-v,u,v,.033,r*2,tone,.26+.28*f);
     for(const j of [-1,1]){
       a.strip(-u+b*j,-v-d*j,u+b*j,v-d*j,.038,.054,0xff6d79,1);
       l.strip(-u+b*j*f,-v-d*j*f,u+b*j*f,v-d*j*f,.041,.096,0xff829e,f);
     }
   }else{
     a.spot(x,.034,z,r,tone,.31+.2*f,r,.24+.23*f,0,30);
     a.band(x,z,r,.072,0xff546e,.96,.04);
     l.band(x,z,r*f,.078,0xff9589,.94,.042);
     for(let i=0;i<4;i++){
       const u=cos(Math.PI*.5*i),v=sin(Math.PI*.5*i);
       a.strip(x+u*.21,z+v*.21,x+u*.45,z+v*.45,.045,.052,0xffd8cb,.97);
     }
   }
 }
 for(const m of g.ink){
   const x=m.x/1000,z=m.z/1000,r=m.r/1000;
   a.spot(x,.021,z,r,0x431c69,.95,r,.26);
   l.band(x,z,r*.94,.106,0xaf82fa,.72,.039,.91,m.age*.04);
   l.band(x,z,r*.65,.056,0xb257ff,.5,.041,.77,-m.age*.05);
 }
}
export function couriers(g,side,t,d,a,l){
 for(const p of g.seats){
   const x=p.x*.001,z=p.z*.001,k=p.side===side?selfColor:otherColor;
   a.spot(x,.035,z,1.05,0x060e25,.88,.89);
   if(!p.hp){
     a.band(x,z,1.97,.078,k,.66,.049);
     a.band(x,z,1.97,.095,0xe3ffee,1,.055,p.revive/60,-PI/2);
     l.strip(x-.3,z,x+.3,z,.58,.16,k,1);
     l.strip(x,z-.31,x,z+.31,.58,.16,k,1);
     continue;
   }
   a.band(x,z,.732,.165,0x062532,.97,.047,.99,0,28);
   l.band(x,z,.733,.093,k,.94,.053,.98,0,28);
   l.spot(x,.06,z,.97,k,.48);
   const u=p.faceX*.001,v=p.faceZ*.001;
   a.tri([x+u*1.21,.04,z+v*1.21],[x+u*.86-v*.2,.04,z+v*.86+u*.2],[x+u*.86+v*.2,.04,z+v*.86-u*.2],k);
   if(p.shield>0)l.band(x,z,.93,.06,0xd6ffeb,.72,.48,.7,t*8,25);
   if(p.c[3])for(let i=0;i<2;i++){
     const b=wings(g,p,i),u=b.x*.001,v=b.z*.001;
     l.band(x,z,sqrt(u*u+v*v),.11,k,.43,.47,.29,Math.atan2(v,u)-1.8,30);
     d.band(x+u,z+v,.34,.14,0xf8d292,1,.47,1,0,12);
     l.spot(x+u,.48,z+v,.67,k,.78);
   }
   if(p.burst){
     const r=1+sin(t*17)*.17;
     l.band(x,z,r+.13,.068,palette[p.major],.87,.28,.77,t*5);
     l.spot(x,.37,z,1.77,palette[p.major],.58);
   }
   if(p.bag){
     for(let j=0;j<min(p.bag,4);j++){
       const u=x+cos(t*3+tau*j/min(p.bag,4))*.79,v=z+sin(t*3+tau*j/min(p.bag,4))*.79;
       gem(d,u,.66,v,.082,.14,0xffe286,0xff9841);
       l.spot(u,.66,v,.27,0xffcb4e,.87);
     }
   }
 }
}


export function flashes(g,l,a,lite,still){
 let dust=lite?52:136;
 for(let j=g.fx.length-1;j>=0;j--){
   const e=g.fx[j],name=e.type;
   const f=(g.t-e.start)/e.ttl,h=1-f,k=1-h*h;
   const x=e.x*.001,z=e.z*.001,u=e.tx*.001,v=e.tz*.001,r=e.size/1000;
   const c=palette[g.seats[e.side].major];
   if(name==='arc'||name==='bolt'){
     const n=name==='arc'?7:5,amp=f<.66?.32:.16;
     let bx=x,bz=z,by=name==='arc'?.92:3.94;
     for(let i=1;i<=n;i++){
       const m=i/n,q=i===n?0:amp*sin((e.id+i)*117.25);
       const ex=x+(u-x)*m+q,ez=z+(v-z)*m+.72*q*cos(e.id+i*1.5),ey=name==='arc'?.92-.29*m:3.94-3.47*m;
       l.strip(bx,bz,ex,ez,by,.29*h,c,.41*h,.29*h,ey);
       l.strip(bx,bz,ex,ez,by,.088*h+.03,0xcffcff,h,.09*h+.02,ey);
       bx=ex;bz=ez;by=ey;
     }
     l.spot(u,.65,v,.94*k+.21,c,h);
   }else if(name==='ray'||name==='chord'||name==='beam'||name==='warn'||name==='dash'){
     const danger=name==='beam'||name==='warn',red=danger?0xff515e:c;
     const width=name==='beam'?r*1.84:name==='dash'?.97:name==='warn'?.17:.31;
     if(name==='warn'){
       a.strip(x,z,u,v,.058,width,0xfc5340,.6);
       for(let j=0;j<6;j++){
         const f=j*.15;
         l.strip(x+(u-x)*f,z+(v-z)*f,x+(u-x)*(f+.08),z+(v-z)*(f+.08),.06,.048,0xffcb72,.78);
       }
       continue;
     }
     const y=danger?.25:name==='dash'?.41:.73;
     l.strip(x,z,u,v,y,width*2*h,red,.46*h,width*1.6*h);
     l.strip(x,z,u,v,y,width*h*.46+.024,danger?0xffc0aa:0xfff4de,.96*h,width*.25*h);
     if(name==='dash')l.band(x,z,.75+.57*f,.083,red,h,.33);
   }else if(name==='seed'||name==='slice'||name==='pick'){
     l.strip(x,z,u,v,.84,.085*h,c,.87*h,.018,.48);
   }else if(name==='flower'||name==='boom'||name==='impact'||name==='burst'||name==='gravity'||name==='wave'||name==='rise'||name==='deposit'){
     const impact=name==='impact'||name==='boom',flower=name==='flower',charge=name==='deposit',pull=name==='gravity';
     const tint=impact?0xff513f:charge?0xffc544:c;
     const size=(charge?2.1:name==='burst'?3.1:r)*(pull?h:k);
     l.band(x,z,max(.02,size),.054+h*.1,tint,.86*h,.24,1,0,32);
     l.spot(x,.38,z,size,tint,(still?.21:.45)*h);
     if(flower||charge){
       const n=lite?5:8;
       for(let i=0;i<n;i++){
         const theta=i*tau/n+f*.73,dx=cos(theta),dz=sin(theta);
         const m=x+dx*size*.51,w=z+dz*size*.51;
         l.facet([x,.35,z],[m-dz*.13*size,.31,w+dx*.13*size],[x+dx*size,.57,z+dz*size],
           [m+dz*.13*size,.31,w-dx*.13*size],tint,.54*h);
       }
     }
   }
   if(name==='hurt'||name==='fold'||name==='deposit'||name==='pick'||name==='burst'||name==='down'||name==='rise'){
     const heat=name==='hurt'||name==='down'?0xff6249:name==='pick'||name==='deposit'?0xffdf58:c;
     const n=min(dust,name==='pick'?3:name==='burst'?17:7);
     dust-=n;
     for(let i=0;i<n;i++){
       const a=2.39996*(i+e.id),r=(.9+abs(sin(a*5.6)))*(name==='burst'?2.6:name==='pick'?.42:1);
       const dx=x+cos(a)*k*r,dz=z+sin(a)*k*r,y=.5+sin(f*PI)*r*.72;
       l.spark(dx,y,dz,h*.17,heat,.91*h);
     }
   }
 }
}
