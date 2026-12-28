import {vec,pi,up} from '../../range/geometry.js';
import {byId,owned} from './relics.js';
const {sin,cos,min,max}=Math,tau=pi*2,white=0xfff9e8;

// Write into the existing arena brush. Scratch vectors never escape a call,
// and no additional lights, render targets or materials are allocated.
export function trialLight({line,ring,dot,crystal}){
 const x=vec(),y=vec(),z=vec(),dir=vec(),home=vec(),normal=vec(),endpoint=vec();
 const style=[0xffaf6e,0x7cddff,0x86ffbf];
 const trail=[0xff4f26,0x3765ff,0x08cc9f];
 function orbit(v,o,a,r,h){
   return v.set(o.x+cos(a)*r,o.y+h,o.z+sin(a)*r);
 }
 function arsenal(f,g,t){
   const tr=f.traits;if(!tr||f.out)return;
   const idle=g.stage==='ready'?1.25:.65;
   const floor=home.set(f.x,.039,f.z),r=.52+.027*sin(t*3);
   for(let i=0;i<tr.ids.length;i++){
     const a=t*.68+i*tau/tr.ids.length,c=style[byId[tr.ids[i]].path];
     ring(floor,r,.014,c,idle*.86,a,.77,up,24);
     orbit(x,floor,a,r,.012);dot(x,.053,c,.8*idle);
   }
   const glow=owned(f,'nova')&&g.tick-tr.launched>=144;
   if(glow||tr.pierce>g.tick||tr.palm>g.tick){
     const c=glow||tr.pierce>g.tick?style[0]:style[1];
     for(let j=0;j<6;j++){
       const a=t*1.54+j*pi/3,h=.34+.16*sin(a*2+t*4.2);
       orbit(x,floor,a,.47,h);dot(x,.103,c,.42);dot(x,.027,white,.99);
       orbit(y,floor,a-.38,.47,h-.112);
       line(x,y,.021,c,.9,.001);
     }
   }
 }
 function burst(e,age){
   if(age>46)return;
   const detail=byId[e.relic],k=detail.path,c=style[k],shade=trail[k],d=e.n?1:-1;
   const f=age/46,a=(1-f)**1.35,jump=1-(1-f)**5,base=home.set(e.x,.07,e.z);
   const r=.22+.67*jump+.32*f;
   ring(base,r,.033,c,.85*a);
   if(k===0){
     // Three curved blades peel away from a rotating aperture.
     const h=1.21-f*.12;
     base.y=h;base.z+=d*.47;
     normal.set(0,.1,d).normalize();
     for(let j=0;j<3;j++){
       const angle=tau*j/3+f*2.8;
       ring(base,r*.86,.046,c,a,angle,1.58,normal,28);
       ring(base,r*.78,.014,white,a,angle-.32,1.12,normal,28);
       for(let m=0;m<5;m++){
         const u=angle+m*.27,q=r*(1+.19*(m%2));
         x.set(base.x+q*cos(u),h+q*sin(u),base.z+d*f*.21);
         y.set(x.x+.154*sin(u),x.y-.154*cos(u),x.z-d*.49*f);
         line(x,y,.024,m%2?c:shade,a,.002);dot(x,.06,c,.72*a);
       }
     }
   }else if(k===1){
     // Split wing tips turn toward the opponent, clear of the aiming reticle.
     for(const sign of [-1,1]){
       for(let j=0;j<5;j++){
         const spread=jump*(1.11-j*.107);
         x.set(base.x+.16*sign,.81-.052*j,base.z);
         y.set(x.x+sign*spread*.37,1.24-.17*j-f*.04,x.z+d*.29);
         z.set(x.x+sign*spread,1.72-.26*j-f*.12,x.z+d*(.66+j*.14+f*.52));
         line(x,y,.13,shade,.71*a,.096);line(y,z,.11,c,.94*a,.006);
         line(x,y,.021,white,a,.027);line(y,z,.026,white,.81*a,.001);
         dot(z,.058,c,a*.91);
       }
     }
   }else{
     // A pair of green helices rises from the water like two stems.
     for(let j=0;j<2;j++){
       for(let m=0;m<18;m++){
         const u=m/18,h=u*1.63*jump+f*.44,b=f*tau+u*4.6+j*pi;
         orbit(x,base,b,.48+.21*u,h);
         orbit(y,base,b+.28,.48+.21*u,h+.092*jump);
         line(x,y,.037,c,a*(1-u*.27));
         if(m%3===0){
           z.copy(x);z.y+=.13;
           line(x,z,.039,white,a,.001);dot(x,.098,c,.56*a);
         }
       }
     }
   }
   for(let j=0;j<10;j++){
     const angle=f+.4+j*2.4;
     x.set(e.x+cos(angle)*r,.36+f*(.62+j*.11),e.z+sin(angle)*r);
     dir.set(cos(angle),.84,sin(angle)).normalize();
     dot(x,.083,c,.79*a);
     if(j%2===0)crystal(x,dir,.036*a,.136*a,c);
   }
 }
 function arrow(g,s,start,end,t){
   const u=min(1,max(0,(g.tick-s.at)/(s.due-s.at))),wind=s.echo==='return',k=wind?1:0;
   const c=style[k],shade=trail[k],hand=(s.from?-1:1)*(wind?1:-1);
   const path=(v,a,bias=0)=>{
     const b=sin(pi*a);
     v.lerpVectors(start,end,a);
     v.x+=hand*b*(1.09+bias*.34);
     v.y+=b*(.72+.17*cos(a*tau+bias)+bias*.26);
     return v;
   };
   path(home,u);
   dir.copy(path(endpoint,u+.012)).sub(home).normalize();
   for(const bias of [-1,0,1]){
     x.copy(home);
     for(let j=1;j<=13;j++){
       const v=j/13;
       path(y,max(0,u-v*.45),bias);
       line(x,y,(bias?.065:.113)*(1-v*.86),shade,(1-v)*.67);
       line(x,y,(bias?.023:.041)*(1-v*.86),bias?c:white,1-v*.83);
       if(j%3===1)dot(y,.059,c,1-v);
       x.copy(y);
     }
   }
   crystal(home,dir,.096,.36,c);dot(home,.335,c,.81);dot(home,.131,white,.97);
   ring(home,.247,.033,c,.9,t*8,5.3,dir,22);
   ring(home,.297,.014,white,.86,-t*7,4.2,dir,22);
   x.copy(end);x.y=.065;
   ring(x,s.move.range*(1-u),.03,c,.72);
 }
 return {arsenal,burst,arrow};
}
