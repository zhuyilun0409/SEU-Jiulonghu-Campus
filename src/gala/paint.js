import * as T from 'three';
import {paint,mesh} from '../range/geometry.js';
import {colors,track,lap,stars,raceBoosts,raceBarriers,vertical} from './rules.js';
const {PI,cos,sin,abs}=Math;
export const hues=[
 ['#0d6377','#1188a0','#88f4ec','#ffd34d'],
 ['#92543c','#bd7551','#ffde97','#ffcf56'],
 ['#292b51','#453882','#c997ff','#f6d951'],
 ['#383b43','#524a46','#ffe796','#fdbf49'],
 ['#164e64','#15738a','#b0fff4','#ffae64'],
 ['#113946','#125050','#71ebca','#ffdf72']
];
export function polygon(c,p,fill,line=null,l=.02){
 c.beginPath();for(const [x,z] of p)c.lineTo(x,z);c.closePath();
 if(fill){c.fillStyle=fill;c.fill()}
 if(line){c.strokeStyle=line;c.lineWidth=l;c.stroke()}
}
export function circle(c,x,z,r,fill,line=null,w=.02){
 c.beginPath();c.arc(x,z,r,0,PI*2);
 if(fill){c.fillStyle=fill;c.fill()}
 if(line){c.strokeStyle=line;c.lineWidth=w;c.stroke()}
}
export function star(c,r=1){
 polygon(c,Array.from({length:10},(_,j)=>{
   const a=j*PI/5-PI/2,t=(j&1?.49:1)*r;
   return [cos(a)*t,sin(a)*t];
 }),'#fffbe6');
}
export function bolt(c,x=0,z=0){
 c.save();c.translate(x,z);
 polygon(c,[[-.06,-.43],[.22,-.43],[.08,-.11],[.34,-.11],[-.16,.46],[-.05,.1],[-.31,.1]],'#ffdc49','#713f19',.043);
 c.restore();
}
export function line(c,d,col,w){
 c.beginPath();for(const [x,z] of d)c.lineTo(x,z);c.lineWidth=w;c.strokeStyle=col;c.stroke();
}
function box(c,x,z,w,h,r,col,b,width=.025){
 c.beginPath();c.roundRect(x-w/2,z-h/2,w,h,r);
 if(col){c.fillStyle=col;c.fill()}
 if(b){c.lineWidth=width;c.strokeStyle=b;c.stroke()}
}
function print(c,x,z,value,s,col){
 c.save();c.translate(x,z);if(vertical(innerWidth,innerHeight))c.rotate(-PI*.5);c.scale(.01,.01);
 c.fillStyle=col;c.textAlign='center';c.textBaseline='middle';
 c.font='900 '+s*100+'px -apple-system,"PingFang SC","Microsoft YaHei",sans-serif';c.fillText(value,0,0);c.restore();
}
function markers(c,col,tint){
 for(const side of [-1,1]){
   c.save();c.scale(1,side);
   for(let j=-19;j<=19;j++)line(c,[[j*.395,4.92],[j*.395,4.91-(j%5?.08:.21)]],col,.032);
   for(let i=-10;i<10;i++)line(c,[[7.93,i*.44],[7.77,i*.44]],col,.028);
   c.restore();
 }
 for(const x of [-1,1])for(const z of [-1,1]){
   c.save();c.scale(x,z);line(c,[[7.61,3.77],[7.61,4.59],[6.75,4.59]],tint,.083);c.restore();
 }
}
function dial(c,r,num,col){
 c.save();
 for(let i=0;i<num;i++){
   c.rotate(PI*2/num);
   const major=i%5===0;
   line(c,[[r-(major?.26:.12),0],[r,0]],col,major?.072:.035);
 }
 c.restore();
}
function lake(c){
 for(let j=0;j<27;j++){
   const z=-4.9+.38*j;
   c.beginPath();
   for(let i=-85;i<=85;i++)c.lineTo(i*.1,z+sin(i*.27+j*.9)*.035);
   c.strokeStyle='#9bf8ff1f';c.lineWidth=.017;c.stroke();
 }
}
function road(c){
 lake(c);
 const path=(d,n=180)=>Array.from({length:n},(_,i)=>{
   const a=track(lap*i/n,d);return [a.x*.001,a.z*.001];
 });
 const stripe=(d,w,color)=>{
   const k=path(d);line(c,k.concat([k[0]]),color,w);
 };
 polygon(c,path(1520).concat(path(-1520).reverse()),'#293649');
 stripe(0,3.07,'#364758');stripe(0,2.66,'#46596c');
 for(const d of [-1,1]){
   stripe(d*1520,.168,'#ff8761');stripe(d*1386,.049,'#fff4bb');
   c.setLineDash([.52,.42]);stripe(d*1520,.16,'#fffbce');c.setLineDash([.4,.36]);
   stripe(d*469,.048,'#c4daea85');c.setLineDash([]);
 }
 for(let i=0;i<40;i++){
   const p=track(lap*i/40,-1175),q=track(lap*i/40+250,-1175);
   line(c,[[p.x*.001,p.z*.001],[q.x*.001,q.z*.001]],'#121e3426',.08);
 }
 for(let i=-6;i<6;i++)for(let j=-1;j<=1;j++)box(c,j*.238,3.22+i*.233+.116,.238,.233,0,(i+j)%2===0?'#0c172c':'#fff9db');
 for(const k of raceBoosts){
   const p=track(k.s,k.d*965),b=track(k.s+270,k.d*965);
   c.save();c.translate(p.x*.001,p.z*.001);c.rotate(Math.atan2(b.z-p.z,b.x-p.x));
   box(c,0,0,1.46,1.17,.15,'#076658','#50ffce',.05);
   for(let j=-1;j<=1;j++){
     const x=j*.4;line(c,[[x-.16,-.414],[x+.135,0],[x-.16,.414]],'#96ffb7',.18);
   }
   c.restore();
 }
 for(const k of raceBarriers){
   const p=track(k.s,k.d*965);
   circle(c,p.x*.001,p.z*.001,.59,'#fb812c2a');
 }
}
export function surface(root,g,lite){
 const pair=hues[g.id];
 const texture=paint(lite?1024:1536,lite?640:960,(c,w,h)=>{
   c.setTransform(w/16,0,0,h/10,w*.5,h*.5);c.lineCap='round';c.lineJoin='round';
   const grad=c.createRadialGradient(-1,-1.5,.4,0,0,9);
   grad.addColorStop(0,pair[1]);grad.addColorStop(1,pair[0]);
   c.fillStyle=grad;c.fillRect(-8,-5,16,10);
   const lineTint=pair[2]+'41';
   for(let i=-7;i<=7;i++)line(c,[[i,-5],[i,5]],lineTint,.008);
   for(let i=-4;i<=4;i++)line(c,[[-8,i],[8,i]],lineTint,.008);
   for(let x=-7;x<=7;x+=2)for(let z=-4;z<=4;z+=2){
     line(c,[[x-.078,z],[x+.078,z]],lineTint,.022);line(c,[[x,z-.078],[x,z+.078]],lineTint,.022);
   }
   if(g.id!==4&&g.id!==5){
     markers(c,pair[2]+'83',pair[2]+'98');
     box(c,0,0,15.23,9.19,.47,null,pair[2]+'77',.025);
   }
   if(g.id===0){
     lake(c);
     for(let i=0;i<6;i++){
       const a=stars[i+1],b=stars[(i+1)%6+1];
       line(c,[[0,0],[a.x*.001,a.z*.001],[b.x*.001,b.z*.001]],'#b9f6fe44',.076);
       for(const x of [-1,1])for(const z of [-1,1]){
         circle(c,x*(6.91-i*.032),z*4.2,.16+i*.117,null,'#84fdf129',.02);
       }
     }
     for(const a of stars){
       const x=a.x*.001,z=a.z*.001;
       circle(c,x,z,1.53,'#093b5a80','#7bf5edaa',.053);
       circle(c,x,z,1.4,'#064462','#097e9e',.11);
     }
   }else if(g.id===1){
     for(const a of g.docks){
       const i=g.docks.indexOf(a),x=a.x*.001,z=a.z*.001;
       c.setLineDash([.21,.14]);line(c,[[x,z],[x*.59,z],[0,0]],'#fbe4a890',.066);c.setLineDash([]);
       box(c,x,z,2.9,2.81,.44,'#2b2039',colors[i],.1);
       box(c,x,z,2.52,2.43,.32,colors[i],null);
       box(c,x,z,2.24,2.15,.23,'#141e32af',null);
       const vert=vertical(innerWidth,innerHeight);
       print(c,x-(vert?.17:0),z-(vert?0:.17),(i+1)+'P',.88,'#ffffff');
       print(c,x+(vert?.5:0),z+(vert?0:.5),'签收',.344,'#fff8d8');
     }
     box(c,0,0,9.08,1.47,.24,'#383a47','#ffbd64',.082);
     for(let i=-16;i<=16;i++)box(c,i*.265,0,.195,1.23,.058,'#61677b','#767c89');
     for(const x of [-1,1]){
       print(c,x*2.38,1.19,'EXPRESS',.278,'#ffdfa9af');
       for(let i=0;i<3;i++)line(c,[[x*(i*.41+1.83),-.35],[x*(i*.41+2.12),0],[x*(i*.41+1.83),.35]],'#ffe398',.15);
     }
     box(c,0,0,1.37,1.33,.21,'#112135','#ffd377',.082);print(c,0,0,'✚',.77,'#ffdf6e');
   }else if(g.id===2){
     for(const d of [-1,1])for(const t of [-1,1]){
       c.save();c.scale(d,t);
       for(let i=0;i<8;i++){
         const k=i*.248;
         const path=[[1.3+k,.16+k],[3.2+k,.16+k],[3.9+k,.86+k],[6.68,.86+k]];
         line(c,path,i%2?'#f680ff64':'#50cfe36d',.045);
         circle(c,6.68,.86+k,.074,'#e9d7fe94');
       }
       c.restore();
     }
     for(const k of [1.1,1.29,1.51,2.96,3.25])circle(c,0,0,k,null,'#d6acffa1',.046);
     dial(c,3.17,68,'#bebbffcb');circle(c,0,0,1.02,'#1d244e');
     c.save();c.scale(1.85,1.85);bolt(c);c.restore();
   }else if(g.id===3){
     for(const x of [-6.03,6.03]){
       c.save();c.translate(x,0);dial(c,1.59,45,'#ffc26d61');
       circle(c,0,0,1.32,'#141c317e','#f0be7675',.062);circle(c,0,0,.53,null,'#f0be7675',.04);c.restore();
     }
     circle(c,0,0,4.46,'#283442','#eaa65d',.19);
     circle(c,0,0,4.24,'#151f2c','#e4cc8c',.055);dial(c,4.1,60,'#f7e1a2');
     for(let i=1;i<=12;i++)print(c,3.33*sin(i*PI/6),-3.33*cos(i*PI/6),''+i,.525,'#f8dfb5');
     circle(c,0,0,2.81,null,'#e4cc8c83',.03);circle(c,0,0,2.7,null,'#e4cc8c83',.03);
     print(c,0,1.66,'19   02',.39,'#ffca8d');
   }else if(g.id===4)road(c);
   else{
     for(let i=-41;i<=41;i+=2)line(c,[[i*.2,-5],[i*.2,-4.79]],'#f4b963',.09);
   }
   const shade=c.createLinearGradient(0,-5,0,5);
   for(const [p,a] of [[0,.46],[.115,0],[.89,0],[1,.17]])shade.addColorStop(p,'rgba(7,15,32,'+a+')');
   c.fillStyle=shade;c.fillRect(-8,-5,16,10);
   let seed=98;
   for(let i=0;i<6900;i++){
     seed=(Math.imul(seed,1664525)+1013904223)>>>0;
     c.fillStyle=i%3?'#ffebc613':'#24202b12';c.fillRect((seed&65535)/4096-8,(seed>>>16)/6553.6-5,.013,.016);
   }
 });
 return mesh(root,new T.PlaneGeometry(16,10).rotateX(-PI/2),new T.MeshBasicMaterial({map:texture}),0,0,0);
}
export function panel(root,text,x,y,z,w,h,bg='#1a2a42',fg='#fff1bd'){
 const map=paint(640,128,(c,w,h)=>{
   c.fillStyle=bg;c.fillRect(0,0,w,h);c.strokeStyle=fg;c.lineWidth=4;c.strokeRect(10,10,w-20,h-20);
   c.fillStyle=fg;c.font='900 80px -apple-system,"PingFang SC",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(text,w/2,h*.517,590);
 });
 return mesh(root,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}),x,y,z);
}
