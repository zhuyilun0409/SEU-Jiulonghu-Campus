import {alive,tint,library,supply,wall,clamp} from './rules.js';
const {max,min,sin,cos,PI,abs}=Math,tau=PI*2;
const outline='#102442',ivory='#fffcdd',gold='#ffca43';
const path=(c,points)=>{
 c.beginPath();c.moveTo(points[0],points[1]);
 for(let n=2;n<points.length;n+=2)c.lineTo(points[n],points[n+1]);
};
function line(c,x,y,u,v,color,b){
 c.strokeStyle=color;c.lineWidth=b;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
}
function fill(c,color,b=0,edge=outline){
 c.closePath();if(b){c.strokeStyle=edge;c.lineWidth=b;c.stroke()}
 c.fillStyle=color;c.fill();
}
function circ(c,x,y,r,color,b=0,edge=outline){
 c.beginPath();c.arc(x,y,r,0,tau);fill(c,color,b,edge);
}
function ring(c,x,y,r,h,edge,b){
 c.beginPath();c.ellipse(x,y,r,h,0,0,tau);c.lineWidth=b;c.strokeStyle=edge;c.stroke();
}
function star(c,x,y,r,color,blades=4,rot=0,b=0){
 c.beginPath();
 for(let i=0;i<blades*2;i++){
   const a=rot+PI*i/blades,d=i%2===0?r:r*.34;
   c.lineTo(x+d*cos(a),y+d*sin(a));
 }
 fill(c,color,b);
}
function text(c,value,x,y,size,color=ivory,edge=outline,weight=850){
 c.font=weight+' '+size+'px -apple-system,"PingFang SC","Microsoft YaHei",sans-serif';
 c.textAlign='center';c.textBaseline='middle';
 if(edge){c.strokeStyle=edge;c.lineWidth=3.55;c.strokeText(value,x,y)}
 c.fillStyle=color;c.fillText(value,x,y);
}
function badge(c,x,y,value,color,size,light=false){
 c.font='800 '+size+'px -apple-system,"PingFang SC","Microsoft YaHei",sans-serif';
 const h=size+6,w=c.measureText(value).width+13;
 c.beginPath();c.roundRect(x-w/2,y-h/2,w,h,5);
 fill(c,light?color:outline+'f2',2.35,light?outline:color);
 text(c,value,x,y+.5,size,light?outline:color,null);
}
function plane(c,r){
 path(c,[-r,-r*.64,r*1.27,0,-r*.68,r*.55,-r*.46,0]);
 fill(c,'#fff9db',max(1.6,r*.26));
 path(c,[-r*.46,0,r*1.24,0,-r*.68,r*.55]);fill(c,'#ff7859');
 line(c,-r*.975,-r*.6,r*.094,0,'#ff6749',r*.127);
}
function shots(c,g,lens,unit){
 for(const b of g.shots){
   const [x,y]=lens.screen(.001*b.x,.001*b.y,.368);
   const k=b.item,s=unit,r=max(3.25,s*(k===4?.275:k===2?.087:k===5?.136:k===6?.199:k===3?.104:.094));
   const col=library[k].color,edge=tint(g.seats[b.owner]);
   c.save();c.translate(x,y);c.rotate(Math.atan2(-b.vy,b.vx));
   const d=k===3?min(21*s,abs(b.first-b.x)*s/1000):min(abs(b.vx)*b.at*.001, k===4?2.35:k===5?.75:k===6?1.53:k===2?.674:1.43)*s;
   if(k===3){
     c.globalAlpha=.32;line(c,-d,0,0,0,col,r*6);c.globalAlpha=1;
     line(c,-d,0,0,0,col,r*2.4);line(c,-d,0,0,0,ivory,r);
     star(c,0,0,r*3,ivory);
   }else{
     c.globalAlpha=.55;
     path(c,[0,-r*.82,-d,0,0,r*.82]);fill(c,edge);
     c.globalAlpha=1;line(c,-d*.71,0,0,0,col,max(1.53,r*.45));
     if(k===4){
       if(b.at%6<3)star(c,-r,0,r,ivory,4,b.at*.03);
       plane(c,r);
     }else if(k===6){
       c.rotate(b.at*.43);
       path(c,[-r,-.44*r,0,-r,r,-.42*r,0,-.11*r]);fill(c,col,1.7);
       line(c,-r*.48,-r*.53,r*.25,-r*.66,ivory,r*.21);
     }else if(k===5){
       circ(c,0,0,r,col,1.8);circ(c,-.12*r,-.29*r,r*.53,ivory);
     }else{
       line(c,-r,0,r*.59,0,outline,r*1.96+1.7);line(c,-r,0,r*.59,0,col,r*1.9);
       line(c,-r,0,r*.59,0,ivory,r*.82);
     }
   }
   c.restore();
 }
}
function explode(c,e,t,u,primary,soda,lite){
 const k=1-(1-t)**3,r=u*k;
 c.globalAlpha=1-t*t;ring(c,0,0,r,r,soda?'#ffefbb':'#ffad39',max(1.5,6*(1-t)));
 if(t<.38){
   const flash=1-t/.38;
   c.globalAlpha*=.72;
   star(c,0,0,r*1.04,'#ff6854',10,e.x,3);
   star(c,0,0,r*.98,primary,8,e.x+.194);
   star(c,0,0,flash*r*1.21,ivory,6,e.id);c.globalAlpha=1-t*t;
 }
 for(let i=0;i<(lite?9:21);i++){
   const a=e.id+i*2.391,d=r*(.707+sin(i*927)*.311),x=cos(a)*d,y=sin(a)*d-t*u*.21;
   const size=max(.03*u,.117*u*(1-t))*(.97+.41*cos(i*16));
   if(i%3===0)star(c,x,y,size*1.72,i%2?ivory:gold,4,t*4);
   else if(soda){
     circ(c,x,y,size,'#ff6c5833',max(.85,size*.214),ivory);
     circ(c,x-size*.3,y-size*.36,size*.269,'#ffffff');
   }else{
     c.save();c.translate(x,y);c.rotate(a+t*4);
     c.fillStyle=i%3===1?primary:ivory;
     c.fillRect(-size*.5,-size*.51,size*.78,size*1.15);c.restore();
   }
 }
}
function effects(c,g,lens,u,lite){
 const first=lite?max(0,g.fx.length-32):0;
 for(let i=first;i<g.fx.length;i++){
   const e=g.fx[i],v=e.type,age=g.t-e.t;
   if(age<0||age>=58)continue;
   const life=({hit:16,shot:7,land:11,jump:13,double:22,dash:15,ko:43,skip:13,pop:31,burst:25,pick:48,
     spawn:32,block:23,save:46,fold:24,ready:33,reload:32,drop:11,clink:15,landBox:15})[v];
   if(!life||age>=life)continue;
   const t=age/life,f=1-t,k=1-f*f;
   const pos=g.seats[e.owner],color=pos?tint(pos):ivory;
   const [xx,yy]=lens.screen(e.x*.001,e.y*.001,.261);
   const x=v==='ko'?clamp(xx,13,innerWidth-13):xx,y=v==='ko'?clamp(yy,52,innerHeight-26):yy;
   c.save();c.translate(x,y);c.globalAlpha=min(1,f*1.72);
   if(v==='pop'||v==='burst')explode(c,e,t,u*(v==='pop'?3.66:2.52),v==='pop'?'#ff9655':gold,v==='pop',lite);
   else if(v==='shot'){
     c.rotate(e.dx<0?PI:0);
     const r=u*(e.item===2||e.item===4?.52:.356)*(.43+.67*f);
     star(c,r*.4,0,r,library[e.item].color,5,t*.23,1);
     star(c,r*.36,0,r*.64,ivory,5,t*.23);
     for(let j=0;j<3;j++)circ(c,-u*(.21+.15*j*k),-u*(.19+k*(.286+.1*j)),max(1,u*.044*f),gold);
   }else if(v==='hit'){
     const r=max(u*.438,9)*(1+min(.55,e.dy*.0011));
     star(c,0,0,r*f,color,7,.11*t+e.t,1.8);star(c,0,0,r*f*.87,ivory,5,.2*t+e.t);
     for(let j=0;j<7;j++){
       const a=e.id+j*.897,d=r*(.87+.59*k);
       line(c,cos(a)*d,sin(a)*d,cos(a)*(d+.41*r*f),sin(a)*(d+.41*r*f),j%2?ivory:gold,2.35*f);
     }
   }else if(v==='ko'){
     explode(c,e,t,min(128,u*2.1),color,false,lite);
     const dir=e.dx;
     c.translate(clamp(x-dir*max(51,u*1.23),52,innerWidth-52)-x,
       clamp(y-(dir?.1:1.42)*u-t*u*.64,63,innerHeight-65)-y);
     c.rotate(dir*.052-.1);
     text(c,e.dy>1?e.dy+' 连击':'出界！',0,0,clamp(u*.433,16,33)*(.88+.28*sin(k*PI)),gold);
   }else if(v==='jump'||v==='land'||v==='drop'||v==='double'||v==='skip'||v==='clink'||v==='landBox'){
     const r=u*(v==='double'?.86:.533)*(.474+k);
     ring(c,0,-u*.088*k,r,r*.189,v==='double'?color:ivory,max(1,f*3));
     if(v==='double'){
       for(let i=0;i<7;i++){
         const a=i*2.41;
         star(c,r*cos(a),r*sin(a)*.4+u*.06,max(1,u*.148*f),i%3?ivory:gold,4,t*4);
       }
     }
   }else if(v==='dash'){
     for(let i=0;i<6;i++){
       const y=(i-2.5)*u*.181,d=e.dx*u*(1.14+.36*sin(i));
       line(c,d*(k-.71),y,d*(k+1.36),y,i%2?ivory:color,max(.91,f*(i%2?2:3)));
     }
   }else if(v==='spawn'||v==='block'||v==='fold'){
     const r=u*(.382+.842*k);
     ring(c,0,0,r,v==='fold'?r*.21:r,v==='fold'?'#ff6d56':ivory,max(1,4*f));
     for(let j=0;j<6;j++)star(c,r*sin(j*1.047),r*cos(j*1.047),u*.153*f,gold,4,t*3);
   }else{
     const msg=v==='save'?'极限回场':v==='ready'?'汽水 +1':supply[e.item]?.name;
     if(msg)text(c,msg,0,-u*(.501+.93*k),clamp(u*.214,10,16),v==='save'?gold:ivory);
   }
   c.restore();
 }
}


function mark(c,g,lens,u,side){
 const w=innerWidth,h=innerHeight,small=w<665||h<515;
 const font=clamp(u*.198,small?10:12,15),queue=[];
 for(const b of g.crates){
   const a=g.pages[b.page],color=supply[b.item].color;
   const [x,y]=lens.screen(b.x/1000,b.y/1000);
   if(!b.live){
     const [,yp]=lens.screen(b.x/1000,a.y/1000);
     ring(c,x,yp,u*.59,u*.146,color,2.5);
     if(y<61){path(c,[x-7,yp-24,x+7,yp-24,x,yp-15]);fill(c,color,2)}
   }else{
     const r=u*.057;
     for(let i=0;i<3;i++)star(c,x+cos(i*2.51+g.t*.02)*u*.58,y+sin(i*2.51+g.t*.02)*u*.48,r*(1+.49*sin(g.t*.19+i)),ivory,4);
     const crowded=g.seats.some(p=>alive(p)&&abs(p.x-b.x)<1360&&abs(p.y+900-b.y)<1930);
     if(!crowded)badge(c,x,y-max(19,u*.624),supply[b.item].name,color,font*.91);
   }
 }
 for(const a of g.pages){
   if(a.warn||a.away){
     const [x,y]=lens.screen(a.x*.001,a.y*.001);
     const d=a.half*.001*u;
     if(a.warn){
       const k=a.warn/95;
       line(c,x-d,y-1,x+d,y-1,outline,6);
       line(c,x-d,y-1,x-d+d*2*k,y-1,'#ff5137',4);
       if(!small||a.warn<39)text(c,'合页 '+(a.warn/60).toFixed(1),x,y+max(21,u*.451),font,'#ffcf72');
     }else{
       c.setLineDash([6,7]);line(c,x-d,y,x+d,y,'#e2ebff9c',2);c.setLineDash([]);
     }
   }
 }
 for(const b of g.cans){
   const [x,y]=lens.screen(b.x/1000,b.y/1000,.45);
   const radius=max(9,u*.346);
   c.beginPath();c.arc(x,y,radius,-PI/2,tau*b.fuse/78-PI/2);c.strokeStyle=outline;c.lineWidth=5.6;c.stroke();
   c.strokeStyle=b.fuse<=22?'#ff5134':ivory;c.lineWidth=3.5;c.stroke();
   if(b.fuse<22){
     const fade=1-b.fuse/22;
     c.save();c.globalAlpha=.2+.38*fade;
     ring(c,x,y,u*3.66,u*3.62,'#ff5835',2.5);c.restore();
   }
 }
 for(const p of g.seats){
   if(!alive(p))continue;
   const [x,y]=lens.screen(.001*p.x,p.y/1000+.928,[.211,-.189,.07,-.336][p.id]);
   const col=tint(p),mine=p.id===side||g.localPair&&!p.bot;
   if(p.shield||p.safe){
     c.save();c.globalAlpha=p.shield?.69:.37+.23*sin(g.t*.19);
     ring(c,x,y,.831*u,1.13*u,p.shield?gold:ivory,2.9);
     if(p.shield)for(let i=0;i<3;i++)star(c,x+u*.84*cos(i*2.09+g.t*.045),y+1.13*u*sin(i*2.09+g.t*.045),u*.141,gold,4,g.t*.1,1);
     c.restore();
   }
   if(p.charge){
     const d=u*p.face;
     c.save();c.globalAlpha=.5;c.setLineDash([10,7]);
     line(c,x+d*.6,y-u*.268,x+d*21,y-u*.268,'#fba9ef',2.37);c.restore();
     const r=(1-p.charge/16)*.414*u;
     star(c,x+d,y-u*.268,r,'#ff96fe',6,p.charge*.381);circ(c,x+d,y-u*.268,r*.36,ivory);
   }
   if(p.dash){
     c.save();c.globalAlpha=.16+p.dash*.023;
     for(let i=-1;i<=1;i++){
       const len=u*(1.362+i*.281)*p.face;
       line(c,x+.156*len,y+i*u*.232,x-len,y+i*u*.232,i===0?ivory:col,max(2.245,u*.115));
     }
     c.restore();
   }
   if(p.gliding)ring(c,x,y+u*.811,u*.74,u*.12,ivory,1.77);
   let label=p.bot?g.practice?'陪练':'AI'+(p.id+1-g.people):p.id+1+'P';
   const tagY=y-u*(u<32?1.25:1.111);
   const lx=clamp(x,22,w-22),ly=clamp(tagY-max(13,font),small?49:75,h-36);
   queue.push({p,x,y,lx,ly,col,mine,label});
 }
 return queue;
}
function tags(c,queue,u){
 const w=innerWidth,small=w<665||innerHeight<515;
 const font=clamp(u*.198,small?10:12,15);
 queue.sort((a,b)=>a.ly-b.ly);
 for(const [i,a] of queue.entries()){
   for(let j=0;j<i;j++){
     const b=queue[j];
     if(abs(a.lx-b.lx)<font*3.15&&abs(a.ly-b.ly)<font+7){
       const gap=font*3.17;
       a.lx=clamp(b.lx+(b.lx>w-67?-1:a.lx>=b.lx||b.lx<67?1:-1)*gap,22,w-22);
       if(queue.slice(0,i).some(q=>abs(a.lx-q.lx)<gap*.97&&abs(a.ly-q.ly)<font+7))a.ly=b.ly+font+9;
     }
   }
   const {x,y,lx,ly,col,mine,label,p}=a;
   const angle=ly+font*.59+2;
   path(c,[lx-5,angle,lx+5,angle,clamp(x,lx-18,lx+18),angle+6]);fill(c,col,2);
   badge(c,lx,ly,label,col,font,mine);
   if((p.skates||p.wings||p.shield)&&!small){
     const t=p.wings||p.shield||p.skates;
     const dest=lx+(lx>w-77?-1:1)*font*2.63;
     if(!queue.some(q=>q!==a&&abs(q.lx-dest)<font*2.45&&abs(q.ly-ly)<font+5)){
       text(c,(p.wings?'翼':p.shield?'盾':'鞋')+(t>720?'∞':Math.ceil(t/60)),dest,ly,font*.94,ivory);
     }
   }
   if(mine&&!p.wait&&!p.out&&p.on<0&&p.jumps<(p.wings?3:2)){
     for(let j=0;j<(p.wings?3:2)-p.jumps;j++)star(c,x+u*(.23*j-.1),y+1.1*u,max(3,u*.096),gold,4,0,1.5);
   }
 }
}
export function effectsLayer(canvas,lite){
 const c=canvas.getContext('2d');
 let w=0,h=0;
 function size(){
   const d=min(devicePixelRatio||1,lite?1:1.64,1890/innerWidth,1350/innerHeight);
   w=innerWidth;h=innerHeight;
   canvas.width=max(1,Math.round(w*d));canvas.height=max(1,Math.round(h*d));
   c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
   c.lineJoin=c.lineCap='round';
 }
 function draw(g,lens,side){
   if(w!==innerWidth||h!==innerHeight)size();
   const u=lens.unit;
   c.clearRect(0,0,w,h);
   if(g.overtime){
     const edge=(wall-min(6740,g.overtime*5))/1000;
     for(const d of [-1,1]){
       const [x]=lens.screen(edge*d,3);
       c.fillStyle='#ff4e461c';c.fillRect(x,0,d*w,h);
       c.setLineDash([11,7]);line(c,x,0,x,h,'#ff6154',3.1);c.setLineDash([]);
     }
   }
   const names=mark(c,g,lens,u,side);
   shots(c,g,lens,u);effects(c,g,lens,u,lite);
   tags(c,names,u);
 }
 return {draw,dispose(){canvas.width=canvas.height=1}};
}
