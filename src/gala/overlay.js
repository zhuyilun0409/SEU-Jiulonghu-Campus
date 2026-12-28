import {colors,partsList,clamp,stars,beatLeft,premium,center,d2,sweepAt,radial} from './rules.js';
import {height} from './model.js';
import {bolt,circle,line,polygon} from './paint.js';
const {PI,cos,sin,max,min,abs,round}=Math,turn=PI*2;
const dark='#0a182d',white='#fffbe5',lemon='#ffe15f';
function caption(c,s,x,y,size,col,stroke=dark){
 c.textAlign='center';c.textBaseline='middle';c.font='900 '+round(size)+'px -apple-system,"PingFang SC","Microsoft YaHei",sans-serif';
 if(stroke){c.lineWidth=max(2.5,size*.214);c.strokeStyle=stroke;c.strokeText(s,x,y)}
 c.fillStyle=col;c.fillText(s,x,y);
}
function sparkle(c,x,y,r,col,n=4,rot=.15){
 c.beginPath();
 for(let j=0;j<2*n;j++){
   const k=j%2?r*.312:r;c.lineTo(x+k*cos(rot+PI*j/n),y+k*sin(rot+PI*j/n));
 }
 c.closePath();c.fillStyle=col;c.fill();
}
function ellipse(c,x,y,r,col,w){
 c.beginPath();c.ellipse(x,y,r,r*.791,0,0,turn);
 c.lineWidth=w;c.strokeStyle=col;c.stroke();
}
function splash(c,x,y,u,k,dye,lite){
 c.globalAlpha=min(.88,(1-k)*2.41);
 ellipse(c,x,y,u*(.361+k*1.254),dye,.047*u);
 for(let i=0;i<(lite?9:17);i++){
   const a=i*2.57,v=.68+.33*sin(i*1.48),m=1.1+k;
   const dx=u*cos(a)*m*k,dy=u*(sin(a)*.44*k*m-2.32*v*4*k*(1-k));
   const r=.032*u*(2-k);
   line(c,[[x+dx*.86,y+dy+.191*u],[x+dx,y+dy]],i%3===1?white:dye,r);
   circle(c,x+dx,y+dy,r,i%3===1?white:dye);
 }
}
function trace(c,a,b,u,n,dye){
 const path=[];
 for(let j=0;j<=10;j++){
   const v=j/10,r=j&&j<10?sin(n*5.71+j*31.66)*u*.183:0;
   path.push([a[0]*(1-v)+b[0]*v+r,a[1]*(1-v)+b[1]*v+r*.853]);
 }
 line(c,path,dye,max(3,u*.111));line(c,path,white,max(1,u*.04));
}
function burst(c,x,y,u,k,dye,lite){
 if(k<.33){
   c.globalAlpha=(1-3*k)*.92;
   sparkle(c,x,y,u*(.39+k*3.23),dye,9,k*.43);
   sparkle(c,x,y,u*(.53+k*1.1),white,6,k);
 }
 c.globalAlpha=(1-k)**.685;
 for(let j=0;j<(lite?7:13);j++){
   const a=j*2.3999,r=u*(.417+k*(.856+sin(7*j)*.45));
   const col=j%3?dye:white;
   line(c,[[x+r*cos(a)*(.61+k*.39),y+r*sin(a)*(.61+k*.39)],[x+r*cos(a),y+r*sin(a)]],col,u*(.052+.028*(1-k)));
 }
}
function flashes(c,s,point,u,lite){
 for(const e of s.fx){
   const age=s.t-e.t;
   if(age<0||age>=54)continue;
   const [x,y]=point(e.x,345,e.z),dye=colors[e.id]||lemon,t=e.type;
   c.save();
   if(t==='score'&&age<49){
     const v=age/49;c.globalAlpha=min(1,3*(1-v));
     caption(c,(e.v>0?'+':'')+e.v,x+u*.679,y-u*(.88+v*1.2),clamp(u*.41,14,33)*(1+.34*(1-v)**7),e.v>0?lemon:'#ff9b7e');
   }else if(t==='popGum'&&age<27){
     const v=age/27;
     c.globalAlpha=1-v;
     for(let j=0;j<8;j++){
       const a=j*PI/4+v*.67,r=u*(.73+v*1.056);
       circle(c,x+r*cos(a),y+r*sin(a)*.77,u*(.141+.061*(j%2)),'#ffa3cdad','#ffe0fb',1.5);
     }
   }else if(t==='part'&&age<33){
     const v=age/33,shade=partsList[e.v].color;
     if(e.v===0){
       c.globalAlpha=1-v;
       ellipse(c,x,y,u*(.81+4.07*(1-(1-v)**2)),shade,max(2,u*.138*(1-v)));
     }else if(e.v===2&&e.aux>=0&&age<21){
       const q=s.seats[e.aux],dest=point(q.x,864,q.z);
       trace(c,[x,y],dest,u,age,shade);
       const jump=age/21;
       circle(c,x+(dest[0]-x)*jump,y+(dest[1]-y)*jump-u*sin(jump*PI),u*.3,shade,white,1.53);
     }
     burst(c,x,y,u*1.32,v,shade,lite);
   }else if(t==='jet'&&age<38){
     splash(c,x,y,u,age/38,'#5ce1ff',lite);
   }else if(['pass','shock','blast','bump','dock','paint','swipe','coin','catch'].includes(t)&&age<23){
     if(t==='pass'&&age<15){
       const q=s.seats[e.v];
       trace(c,[x,y],point(q.x,1190,q.z),u,age,'#ff913a');
     }
     const r=t==='blast'?1.8:t==='paint'?1.83:t==='coin'||t==='catch'?.5:1.02;
     burst(c,x,y-u*.279,u*r,age/23,t==='blast'||t==='shock'||t==='coin'?lemon:t==='swipe'?'#ff7048':dye,lite);
   }else if(t==='field'||t==='pull'||t==='brace'||t==='jump'||t==='boost'){
     if(age<21){
       const k=age/21;c.globalAlpha=1-k;
       ellipse(c,x,y,u*(t==='field'?2.78*k:t==='pull'?2.75-k*1.641:.39+1.154*k),t==='field'?lemon:dye,u*.08);
     }
   }else if(t==='round'){
     for(let j=0;j<(lite?24:53);j++){
       const k=age/54,dx=sin(j*47),dy=cos(j*35),w=u*.114;
       c.save();c.translate(x+dx*u*k*10,y+u*k*(6*dy+5*k-3));c.rotate(j+age*.242);
       c.globalAlpha=min(1,(1-k)*4);c.fillStyle=[white,lemon,...colors][j%6];c.fillRect(-w*.5,-w,w,2*w);c.restore();
     }
   }
   c.restore();
 }
}
function landmarks(c,s,point,u,time){
 if(s.part){
   const a=s.part,v=partsList[a.kind],left=clamp((a.at-s.at)/46,0,1);
   const [x,y]=point(a.x,1590+1800*left*left,a.z);
   c.save();
   const size=clamp(u*.228,10,18);
   caption(c,v.name,x,y-size*.556,size,v.color);
   if(left)line(c,[[x,y+size*1.86],[x,point(a.x,80,a.z)[1]]],v.color,2);
   c.restore();
 }
 if(s.id===0){
   for(const i of s.lit){
     const a=stars[i],[x,y]=point(a.x,70,a.z),left=beatLeft(s);
     if(left<87){
       c.globalAlpha=.68+.29*sin(time*18);
       const w=u*(1.28+left/87*.49);ellipse(c,x,y,w,white,.066*u);
       c.globalAlpha=1;
     }
     const near=s.seats.filter(p=>d2(a,p)<=1260**2).sort((p,q)=>d2(p,a)-d2(q,a));
     if(near.length){
       const col=colors[near[0].id];
       ellipse(c,x,y,1.31*u,dark,.098*u);ellipse(c,x,y,1.31*u,col,.062*u);
     }
   }
 }else if(s.id===1){
   for(const p of s.seats){
     const a=point(p.x,435,p.z);
     if(p.bag){
       const d=s.docks[p.id],b=point(d.x,60,d.z);
       c.save();c.globalAlpha=.84;c.setLineDash([u*.136,u*.164]);c.lineDashOffset=-time*u;
       line(c,[a,b],colors[p.id],max(1.5,u*.043));c.restore();
     }
     if(p.magnet)for(const b of s.boxes)if(d2(b,p)<2800**2)trace(c,a,point(b.x,506,b.z),u*.478,s.at,colors[p.id]);
   }
   for(const b of s.boxes)if(b.v===3){
     const [x,y]=point(b.x,1100,b.z);sparkle(c,x+u*.42,y-u*.25,u*(.107+.044*sin(time*10)),lemon);
   }
 }else if(s.id===2){
   const p=s.seats[s.hot],[x,y]=point(p.x,2360,p.z);
   const r=clamp(u*.42,10,29),t=s.at;
   circle(c,x,y,r,'#ff8939d6',lemon,2);
   c.save();c.translate(x,y);c.scale(r*1.64,r*1.64);bolt(c);c.restore();
   for(let i=0;i<3;i++){
     const a=i*turn/3+time*1.7;
     trace(c,[x+cos(a)*r,y+sin(a)*r],[x+cos(a)*r*1.8,y+sin(a)*r*1.8],u*.52,t+i,'#ffc254');
   }
   const [rx,ry]=point(p.x,138,p.z);
   ellipse(c,rx,ry,1.12*u,s.noPass?'#ffffff59':'#ffcd42',u*.035);
 }else if(s.id===3){
   for(const a of s.coins){const [x,y]=point(a.x,486,a.z);sparkle(c,x+.28*u,y-.311*u,u*(.107+.055*sin(time*7+a.uid)),lemon)}
   if(s.at>=660&&s.at<780){
     const [x,z]=radial(sweepAt(s.at,true)),m=min(7.8/abs(x),4.8/abs(z))*1000;
     c.save();c.setLineDash([7,6]);line(c,[point(0,239,0),point(x*m,239,z*m)],'#ffab42',max(2,u*.055));c.restore();
   }
 }else if(s.id===5){
   for(const i of premium){
     const a=center(i);if(s.seats.some(p=>d2(p,a)<611**2))continue;
     const [x,y]=point(a.x,182,a.z);
     c.save();c.translate(x,y);c.scale(u*.79,u*.73);bolt(c);c.restore();
   }
 }
}
export function overlay(canvas,point,lite){
 let w,h,short;
 const c=canvas.getContext('2d');
 const trails=[];
 function layout(){
   const d=min(devicePixelRatio||1,lite?1:1.65,1920/innerWidth,1412/innerHeight);
   w=innerWidth;h=innerHeight;short=h<=515||w<670;
   canvas.width=max(1,round(w*d));canvas.height=max(1,round(h*d));
   c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);c.lineCap=c.lineJoin='round';
 }
 function draw(g,u,side,t){
   c.clearRect(0,0,w,h);
   const font=round(clamp(u*.198,short?10:12,16));
   const marks=[];
   for(const p of g.seats){
     if(p.done)continue;
     const mine=p.id===side||g.localPair&&p.id===1;
     const trail=trails[p.id]??=[];
     if(trail.length&&(trail[0].n!==g.index||g.t<trail[0].t))trail.length=0;
     if(trail[0]?.t!==g.t)trail.unshift({n:g.index,t:g.t,x:p.x,z:p.z,y:height(p)});
     if(trail.length>15)trail.pop();
     if((p.dash||p.charge||p.boost||p.stun||g.id===4&&!p.done)&&trail.length>2){
       const ps=trail.map(v=>point(v.x,v.y+120,v.z));
       const col=p.charge?'#bcff65':p.stun?'#ff895b':colors[p.id];
       c.save();
       for(let j=1;j<ps.length;j++){
         const k=1-j/ps.length;
         c.globalAlpha=k*(p.dash||p.charge||p.boost?.68:.31);
         line(c,[ps[j-1],ps[j]],col,u*(.125+.28*k));
       }
       c.restore();
     }
     const [x,y]=point(p.x,height(p)+1350,p.z);
     if(p.gum){
       const ty=y+u*.537;
       circle(c,x,ty,u*.991,'#ff66b537','#ff93dc',clamp(u*.055,1,4));
       for(let j=0;j<3;j++){
         const k=j*.71+g.t*.033;
         circle(c,x+u*.97*cos(k),ty+u*.94*sin(k),u*(.168+.041*j),'#ff81bfcb',white,1);
       }
     }
     const tx=clamp(x,18,w-18),ty=clamp(y-u*(g.hot===p.id&&g.id===2||p.bag?.811:.379)-font*1.01,short?53:79,h-39);
     marks.push({tx,ty,x,y,mine,p});
     if(p.stun)for(let j=0;j<3;j++)sparkle(c,x+.533*u*cos(j*2.09+t*10),y-u*.221+sin(j*2.09+t*10)*u*.226,.121*u,lemon,5);
   }
   landmarks(c,g,point,u,t);
   flashes(c,g,point,u,lite);
   for(const [i,m] of marks.entries()){
     for(let j=0;j<i;j++){
       const a=marks[j];
       if(abs(m.ty-a.ty)<font+6&&abs(m.tx-a.tx)<font*2.55){
         const d=font*1.4;m.tx=clamp(a.tx+(m.x<a.x?-2:2)*d,19,w-19);
       }
     }
     const {p,tx,ty,mine}=m,col=colors[p.id],bw=font*2.22,bh=font+5;
     polygon(c,[[tx-4,ty+bh*.46],[tx+4,ty+bh*.46],[clamp(m.x,tx-13,tx+13),ty+bh*.52+5]],mine?col:dark,dark,2);
     c.beginPath();c.roundRect(tx-bw/2,ty-bh/2,bw,bh,5);
     c.strokeStyle=mine?white:col;c.lineWidth=mine?2.34:1.55;c.stroke();
     c.fillStyle=mine?col:dark;c.fill();
     caption(c,(p.id+1)+'P',tx,ty+.42,font,mine?dark:col,null);
   }
 }
 function award(g,labels,t,quiet){
   c.clearRect(0,0,w,h);
   for(const {x,y,i,win,lose,pts,unit:a} of labels){
     const dye=colors[i],bw=a*2.502,bh=max(21,a*.556);
     c.fillStyle=dark;c.beginPath();c.roundRect(x-bw*.5,y-bh*.5,bw,bh,6);c.fill();
     c.strokeStyle=dye;c.lineWidth=max(1.2,a*.03);c.stroke();
     const size=clamp(a*.296,10,28);
     caption(c,(i+1)+'P',x-bw*.307,y+1,size,dye,null);
     caption(c,'+'+pts,x+bw*.264,y+1,size,win?lemon:white,null);
     if(win){
       const cy=y-a*(3.321+.074*sin(t*5));
       c.save();c.translate(x,cy);c.scale(a,a);
       polygon(c,[[-.415,-.21],[-.218,-.009],[0,-.327],[.218,-.009],[.415,-.21],[.338,.176],[-.338,.176]],lemon,dark,.036);
       line(c,[[-.34,.188],[.34,.188]],'#ff9925',.088);
       sparkle(c,.482,-.205,.104+.042*cos(t*7),white);c.restore();
       if(!quiet)for(let j=0;j<(lite?17:36);j++){
         const f=(t*.61+j*.39215)%1;
         const dx=a*(.478+((j*11)%23)*.036)*(j%2?-1:1);
         c.save();c.translate(x+dx*(.55+f*.716),y-a*(3.96-3.807*f));
         c.rotate(f*8.62+j*.3);c.fillStyle=[lemon,dye,white,'#f27b46'][j%4];
         c.fillRect(0,0,max(1.9,a*.049),a*.115);c.restore();
       }
     }
     if(lose&&t>.52){
       const v=min(1,(t-.52)/.51);
       const center=y-a*.979;
       for(let j=0;j<7&&v<1;j++){
         const r=a*(.67+v*.635),k=j*.524;
         sparkle(c,x+cos(k)*r,center-sin(k)*r,a*.123*(1-v),lemon);
       }
       if(t>.98)caption(c,'检 修 中',x,center-.11*a,clamp(a*.245,9,21),'#ffd76a');
     }
   }
 }
 return {layout,draw,award,dispose(){canvas.width=canvas.height=1;trails.length=0}};
}
