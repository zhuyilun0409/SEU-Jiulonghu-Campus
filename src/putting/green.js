import * as T from 'three';
import {panelTexture} from '../party/art.js';
import {batch,mesh} from '../range/geometry.js';
import {rail,cup,width,length} from './course.js';

const {PI,sin,cos,hypot}=Math;
export function random(seed=617){
 return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
}
export function lawn(h,night,low){
 const k=low?66:110;
 const dice=random(830);
 return panelTexture(9*k,14*k,c=>{
   c.setTransform(k,0,0,k,width*k,length*k);
   const rect=(col,x,z,w,d)=>{c.fillStyle=col;c.fillRect(x,z,w,d)};
   const dot=(col,x,z,r,ry=r)=>{
     c.fillStyle=col;c.beginPath();c.ellipse(x,z,r,ry,0,0,PI*2);c.fill();
   };
   const path=(col,pts,s)=>{
     c.strokeStyle=col;c.lineCap='round';c.lineJoin='round';c.lineWidth=s;
     c.beginPath();for(const [x,z] of pts)c.lineTo(x,z);c.stroke();
   };
   const ring=(col,x,z,r,s)=>{
     c.strokeStyle=col;c.lineWidth=s;c.beginPath();c.arc(x,z,r,0,PI*2);c.stroke();
   };
   function shadow(x,z,r,depth=r,color='#041e2e72'){
     c.save();c.translate(x,z);c.scale(r,depth);
     const g=c.createRadialGradient(0,0,.1,0,0,1);
     g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');dot(g,0,0,1);c.restore();
   }
   const turf=c.createLinearGradient(-5,-7,5,7);
   turf.addColorStop(0,night?'#347e71':'#84ce73');
   turf.addColorStop(.46,night?'#2d8e88':'#66c37c');
   turf.addColorStop(1,night?'#32657b':'#399b77');
   rect(turf,-width,-length,9,14);
   c.save();c.rotate(-.39);
   for(let i=-10;i<11;i++){
     rect('#143c470d',i*1.86-.33,-14,.93,28);
     rect('#fffaa30c',-14,i*1.86,28,.93);
   }
   c.restore();
   for(let i=0;i<(low?9500:19700);i++){
     const x=dice()*9-width,z=dice()*14-length;
     rect(i%4?'#15593722':'#f1ffa24a',x,z,.008+dice()*.024,.008+dice()*.032);
   }
   for(const [x,z,w,d] of h.sand||[]){
     dot('#2c725d',x,z,w+.027,d+.027);
     const g=c.createLinearGradient(x,z-d,x,z+d);
     g.addColorStop(0,'#b38155');g.addColorStop(.19,'#ebbe7f');g.addColorStop(1,'#ffdf99');
     dot(g,x,z,w,d);
     c.save();c.clip();
     for(let i=0;i<800;i++){
       const a=x+(dice()*2-1)*w,b=z+(dice()*2-1)*d;
       rect(i%2?'#95572442':'#fff9cd96',a,b,.012+dice()*.051,.018);
     }
     for(let j=-7;j<=7;j++){
       c.beginPath();c.ellipse(x,z,w*(.97+.073*j),d*(.97+.073*j),0,.39,1.73);
       c.lineWidth=.014;c.strokeStyle='#b3764455';c.stroke();
     }
     c.restore();
   }
   function pond(x,z,r,b){
     const g=c.createLinearGradient(x,z,r,b);
     g.addColorStop(0,night?'#123669':'#167c98');g.addColorStop(.6,night?'#244c96':'#3cb7bf');g.addColorStop(1,night?'#226079':'#50d7ca');
     rect(g,x,z,r-x,b-z);
     c.save();c.beginPath();c.rect(x,z,r-x,b-z);c.clip();
     for(let i=0;i<Math.floor((r-x)*(b-z)*12);i++){
       const u=x+(r-x)*dice(),v=z+(b-z)*dice();
       path(i%4===0?'#ecfff799':'#08447f41',[[u,v],[u+.06+.25*dice(),v+.011]],.011+.023*dice());
     }
     for(let i=0;i<4;i++){
       const d=.05+.054*i;
       path('#041f3b20',[[x,z+d],[r,z+d]],.094);
       path('#c9f7ea38',[[x,b-d],[r,b-d]],.026);
     }
     c.restore();
   }
   const deck=(pts,x,z,w,d)=>{
     c.save();c.beginPath();
     if(pts)for(const v of pts)c.lineTo(...v);else c.rect(x,z,w,d);
     c.closePath();c.clip();rect('#764436',x,z,w,d);
     let i=0;
     for(let b=z;b<z+d;b+=.24){
       rect(['#dba674','#efbe8d','#dfa172','#ecc092'][i++%4],x,b+.012,w,.216);
       rect('#ffe3b7',x,b+.012,w,.026);
       for(let j=0;j<w*1.4;j++)rect('#5f352528',x+w*dice(),b+.012+dice()*.19,.12+.46*dice(),.018);
     }
     c.restore();
   };
   for(const area of h.water||[])pond(...area);
   for(const [x,z,r,b] of h.deck||[])deck(null,x,z,r-x,b-z);
   if(h.bends){
     const p=h.bends[0][1],w=h.half;
     pond(-width,-p,width,p);
     const offset=dx=>h.bends.map(([x,z])=>[x+dx,z]);
     deck([...offset(w),...offset(-w).reverse()],-width,-p,9,p*2);
     for(const sign of [-1,1]){
       path('#fee9af',offset(sign*.84),.136);
       path('#b63636',offset(sign*.84),.094);
       path('#ce453c',offset(sign*.6),.043);
     }
   }
   for(const [x,z,v,b] of h.rails||[]){
     path('#1422291f',[[x+.15,z+.15],[v+.15,b+.15]],rail*4.8);
     path('#18282552',[[x+.108,z+.108],[v+.108,b+.108]],rail*3.24);
   }
   for(const [x,z,r] of h.posts||[])shadow(x+.19,z+.19,r*1.85);
   for(const [x,z] of h.portals||[]){
     shadow(x,z,1.18,1.18,'#120c62f4');
     dot('#293667',x,z,.68);ring('#cffcff',x,z,.68,.038);
     for(let k=0;k<9;k++)ring('#a782ff9e',x,z,.08+.063*k,.019);
   }
   const [ax,az]=h.tee,[bx,bz]=h.goal;
   c.setLineDash([.13,.095]);ring('#fffad783',ax,az,.59,.034);c.setLineDash([]);
   ring('#fffac6aa',ax,az,.36,.022);
   path('#12393455',[[bx,bz-.54],[bx+.8,bz+.31]],.087);
   dot('#fbfff12c',bx,bz,.8);ring('#fcffdcaf',bx,bz,.75,.037);
   dot('#fdffe4',bx,bz,cup+.065);dot('#162323',bx,bz,cup);dot('#050f1d',bx,bz-.045,cup-.064);
   ring('#122a35',bx,bz,cup,.038);
   for(let i=0;i<10;i++){
     c.strokeStyle='#0b45351a';c.lineWidth=.038;
     c.strokeRect(-width+.023+i*.036,-length+.023+i*.036,9-.046-i*.072,14-.046-i*.072);
   }
 });
}

function segment(b,x,z,u,v,r,bricks=false){
 const d=hypot(u-x,v-z),q=[0,-Math.atan2(v-z,u-x),0],cx=(u+x)/2,cz=(v+z)/2;
 const brick=bricks?0xbc4f38:0x9c6044;
 b.box(0x713826,cx,.144,cz,d,.295,r*2,.034,q);
 b.box(brick,cx,.27,cz,d,.155,r*2+.02,.033,q);
 b.box(bricks?0xe89159:0xfbd181,cx,.35,cz,d,.05,r*1.38,.018,q);
 const l=Math.max(1,Math.round(d/1.7));
 for(let i=0;i<=l;i++){
   const p=x+(u-x)*i/l,t=z+(v-z)*i/l;
   b.rod(0x633633,[p,0,t],[p,.383,t],r+.016,r+.016,9);
   b.rod(0xf2c377,[p,.365,t],[p,.409,t],r+.016,r*.87,10);
 }
}
export function frameRail(parent,h,night,low){
 const b=batch();
 b.box(0x0f3851,0,-.681,0,9.8,.91,14.8,.23);
 b.box(0xce9149,0,-.81,0,9.89,.084,14.89,.059);
 b.box(0x356655,0,-.33,0,9.65,.5,14.65,.115);
 b.box(0x744437,0,-.092,0,9.6,.168,14.6,.056);
 const plane=mesh(parent,new T.PlaneGeometry(9,14),new T.MeshBasicMaterial({map:lawn(h,night,low)}));
 plane.rotation.x=-PI/2;
 const red=h.scene==='bridge';
 for(const y of [-1,1]){
   segment(b,(width+.137)*y,-length-.137,(width+.137)*y,length+.137,.137);
   segment(b,-width-.137,(length+.137)*y,width+.137,(length+.137)*y,.137);
 }
 for(const w of h.rails||[])segment(b,...w,rail,red);
 for(const [x,z,r] of h.posts||[]){
   const col=night?0x6be6da:0xe65333;
   b.rod(0x163148,[x,0,z],[x,.5,z],r,r,18);
   b.rod(col,[x,.15,z],[x,.38,z],r+.01,r+.01,18);
   b.rod(col,[x,.47,z],[x,.61,z],r,r*.88,18);
   b.ring(0xfff1bb,x,.608,z,r*.62,.026,[PI/2,0,0]);
   for(let i=0;i<2;i++)b.box(0xfff1bb,x,.613,z,.63*r,.03,.093,0,[0,i*PI/2,0]);
 }
 for(const [x,z,w,d] of h.pads||[]){
   b.box(0xcc671f,x,.094,z,w,.073,d,.025,[.16,0,0]);
   b.box(0xffb51a,x,.122,z,w-.112,.083,d-.083,.034,[.16,0,0]);
   for(let j=-1;j<=1;j++)for(let i of [-1,1]){
     const u=x+j*w*.315;
     b.rod(0xfffbd7,[u,.225,z-.22],[u+i*.267,.164,z+.16],.059);
   }
 }
 const [x,z]=h.goal;
 b.rod(0x12453c,[x,.01,z-.565],[x,1.65,z-.565],.033,.026);
 b.rod(0xfffbcc,[x,.59,z-.565],[x,1.54,z-.565],.034,.029);
 b.ball(0xffdc72,x,1.64,z-.565,.067);
 b.finish(parent,.04,.7);
}
export function mechanisms(scene,h){
 const parts=[];
 for(const [x,z,half] of [...h.slides||[],...h.fans||[]]){
   const b=batch();
   b.box(0x3d2d50,0,.182,0,2*half,.345,.32,.072);
   b.box(0xe36042,0,.342,0,2*half,.134,.356,.064);
   for(const d of [-1,1]){
     b.rod(0xf09553,[d*half,.03,0],[d*half,.39,0],.176,.187,14);
     b.ball(0xfcebbd,d*half,.407,0,.113,.033,.113);
     for(let u=.25;u<half;u+=.32)b.box(0xffefb5,u*d,.418,0,.11,.016,.261,0,[0,.4,0]);
   }
   b.rod(0x243a55,[0,.37,0],[0,.55,0],.25,.23,12);
   b.rod(0xffce6a,[0,.54,0],[0,.596,0],.135,.109,10);
   const item=b.finish(scene);item.position.set(x,0,z);parts.push(item);
 }
 return parts;
}
