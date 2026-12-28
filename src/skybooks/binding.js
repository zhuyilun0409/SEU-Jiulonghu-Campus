import * as T from 'three';
import {paint,batch,mesh,group} from '../range/geometry.js';
import {ink as mark} from '../calligraphy.js';
import {random} from '../lantern/quill.js';
import {vanish,reopen} from './model.js';
const {min,max,abs,sin,cos,PI}=Math,tau=2*PI;
const leather=[0x1b606b,0x22456e,0x87433b,0x0c5a57,0x7c425c];
const covers={spring:0xb36320,glide:0x116b7a,slide:0x365893,fold:0x8e354e};
const gold=0xf7be5a,ivory=0xffebb7,shade=0x9f6838;
function skin(c,w,h){
 const rng=random(702),margin=22;
 c.clearRect(0,0,w,h);c.strokeStyle='#f4cf81';c.fillStyle='#ffedbb';
 c.lineWidth=3;
 for(const i of [0,9])c.strokeRect(margin+i,margin+i,w-2*(margin+i),h-2*(margin+i));
 for(let i=0;i<4;i++){
   c.save();c.translate(i%2?w-margin:margin,i>1?h-margin:margin);c.scale(i%2?-1:1,i>1?-1:1);
   c.beginPath();c.moveTo(0,71);c.lineTo(71,0);c.arc(0,0,71,0,PI*.5);c.stroke();
   for(let q=0;q<3;q++){
     c.save();c.rotate((q+1)*PI*.125);c.beginPath();c.ellipse(52,0,15,4,0,0,tau);c.fill();c.restore();
   }
   c.restore();
 }
 for(let i=0;i<2400;i++){
   c.globalAlpha=rng()*.15;c.fillRect(rng()*w,rng()*h,1+rng()*6,1+rng());
 }
 c.globalAlpha=.92;mark(c,'东南大学校标',w/2,h/2,273,273);
 c.lineWidth=2.3;
 for(let j=0;j<36;j++){
   c.save();c.translate(w/2,h/2);c.rotate(j*PI/18);
   c.fillRect(155,-1,j%3?9:18,2);c.restore();
 }
}
function print(c,w,h){
 const rand=random(135);
 c.fillStyle='#fff3d4';c.fillRect(0,0,w,h);
 const grad=c.createLinearGradient(0,0,w,0);
 ['#f6dfaa','#fff3cf','#fff7df','#e3c699','#967044','#ecc488','#fff7df','#fff2c8','#e5bc78'].forEach((v,i)=>grad.addColorStop([0,.23,.44,.49,.5,.51,.57,.86,1][i],v));
 c.fillStyle=grad;c.fillRect(0,0,w,h);
 c.fillStyle='#87633e';mark(c,'东南大学校标',w*.23,h*.47,h*.42,h*.42);
 c.fillStyle='#8e4a30';mark(c,'止于至善',w*.23,h*.8,w*.26,h*.11);
 c.fillStyle='#9d7045';mark(c,'东南大学',w*.747,h*.18,w*.27,h*.13);
 for(let i=0;i<13;i++){
   c.fillStyle=i%4?'#95734499':'#8d5434b0';c.fillRect(w*.59,h*(.32+.045*i),w*(i%4===3?.12+rand()*.15:.286+rand()*.04),4);
 }
}
function pageTexture(c,w,h){
 const rng=random(77);
 c.fillStyle='#f9dc9e';c.fillRect(0,0,w,h);
 for(let i=0;i<95;i++){
   c.globalAlpha=.13+.6*rng();c.fillStyle=i%3?'#fff9d1':'#9a6238';
   c.fillRect(-w*rng(),h*rng(),w*1.76,1+rng()*2);
 }
 const grad=c.createLinearGradient(0,0,0,h);
 for(const [at,col] of [[0,'#6c4437bc'],[.41,'#efd4a500'],[.8,'#fff4bc3d'],[1,'#96653f99']])grad.addColorStop(at,col);
 c.globalAlpha=1;c.fillStyle=grad;c.fillRect(0,0,w,h);
}
function ribbon(b,c,x){
 b.box(c,x,-.291,1.034,.244,.731,.019);
 b.box(0xffcc75,x,-.529,1.048,.19,.019,.01);
 b.box(c,x,-.665,1.036,.152,.152,.019,0,[0,0,PI/4]);
 b.box(gold,x,-.592,1.052,.062,.062,.012,0,[0,0,PI/4]);
}
function shape(root,a,top,open,paper,lite){
 const whole=group(root),width=a.w*.001,half=width/2;
 const kind=a.kind,album=['home','win','safe'].includes(kind);
 const color=album?0x223a54:covers[kind]||leather[a.i%leather.length];
 const b=batch();
 for(const h of [-.064,-.474])b.box(color,0,h,0,width,.093,2.04,.032);
 b.box(ivory,0,-.261,-.012,width-.126,.329,1.89,.047);
 const gutter=mesh(whole,new T.PlaneGeometry(width-.167,.325),paper,0,-.265,.937);
 gutter.name='书梯 · 纸边';
 if(!album){
   const art=mesh(whole,new T.PlaneGeometry(width,2.024).rotateX(-PI/2),top,0,-.014,0);
   art.name='书梯 · 烫印';
 }else{
   const geo=new T.PlaneGeometry(width-.114,1.975,26,1);
   geo.rotateX(-PI/2);
   const attr=geo.attributes.position;
   for(let i=0;i<attr.count;i++){
     const x=attr.getX(i)/(half-.057);
     attr.setY(i,.042*sin(abs(x)*PI)+.039*abs(x)-.016);
   }
   geo.computeVertexNormals();
   mesh(whole,geo,open,0,.015,0).name='书梯 · 章扉';
   b.box(shade,0,-.59,0,width*.62,.12,1.33,.032);
 }
 for(const d of [-1,1]){
   const x=d*(half-.102);
   b.box(gold,x,-.056,0,.046,.1,2.06);
   b.box(gold,x,-.479,0,.046,.095,2.06);
   b.box(color,d*(half-.049),-.263,0,.13,.48,1.974,.03);
   b.box(gold,d*(half-.04),-.26,1.009,.08,.488,.027);
   for(const z of [-1,1])b.box(ivory,x,-.238,z*.96,.109,.049,.12,.01);
   if(!lite)for(let j=0;j<2;j++)b.box(gold,d*(half-.31-.08*j),-.084,1.013,.024,.063,.031);
 }
 ribbon(b,album?0xb12e43:color,album?0:width*.27*(a.i%2?-1:1));
 if(kind==='spring'){
   for(const k of [-1,1]){
     const x=width*.294*k;
     b.rod(shade,[x,-.84,0],[x,-.476,0],.057);
     for(let i=0;i<3;i++)b.add(new T.TorusGeometry(.195,.033,4,13),gold,[x,-.76+.101*i,0],[PI*.53,0,0]);
   }
   b.box(0x424159,0,-.889,0,width*.79,.124,1.198,.037);
 }else if(kind==='slide'){
   for(const d of [-1,1])for(let i=0;i<3;i++){
     const x=d*(half+.127-i*.071);
     b.box(i%2===0?ivory:gold,x,-.15-i*.132,-.13,.774-i*.116,.076,.552,.026,[0,0,.21*d]);
   }
 }else if(kind==='glide'){
   for(const s of [-1,1])b.rod(gold,[s*.28,-.74,.42],[0,-.51,.42],.045);
 }
 const part=b.finish(whole,.055,.64);part.name='书梯 · '+kind;
 whole.name='书梯 · 第 '+a.i+' 阶';whole.position.set(a.x/1000,a.y/1000,0);
 return whole;
}
export function library(root,g,lite){
 const tex=(w,h,draw,cut=false)=>{
   const map=paint(lite?w/2:w,lite?h/2:h,(c,s)=>{c.scale(s/w,s/w);draw(c,w,h)});
   return new T.MeshBasicMaterial({map,transparent:cut,depthWrite:!cut,alphaTest:cut?.12:0});
 };
 const top=tex(896,512,skin,true),open=tex(1024,512,print),paper=tex(512,144,pageTexture);
 const shelves=g.pages.map(a=>shape(root,a,top,open,paper,lite));
 const update=(g,bottom,height,time)=>{
   const limit=g.camp+4;
   for(const a of g.pages){
     const v=shelves[a.i],y=a.y/1000,dy=y-bottom;
     v.visible=a.i<=limit&&a.i>=g.camp-2&&dy>-1.8&&dy<height+2.5;
     if(!v.visible)continue;
     const f=a.pressed===-1?0:max(0,g.t-a.pressed-vanish+35);
     const turn=a.opens?min(1,min(reopen-(a.opens-g.t),a.opens-g.t)/13):0;
     v.position.set(a.x/1000,y,-.06);
     v.rotation.z=turn*1.38+sin(.68*g.t)*min(f/36,1)*.025;
     v.scale.y=1;v.scale.x=v.scale.z=1-turn*.975;
     if(a.kind==='spring'){
       const p=g.seats.find(p=>p.book===a.i&&p.air&&p.air<21);
       if(p)v.scale.y+=sin(PI*p.air/20)*.18;
     }
   }
 };
 return {update,shelves};
}
