import {diningPlaza} from './taobei-plan.js';
import {lightMode} from './web-bridge.js';
import * as T from 'three';
import {title,brush} from './lettering.js';
import {ink as inscription} from './calligraphy.js';

const ink='#103c34',bone='#fff8dc',honey='#ebc17c';
const han='"PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif';
const serif='"Songti SC","STSong",serif';
const tau=Math.PI*2;
export function ginkgoMark(g,x,y,r,color){
  g.save();g.translate(x,y);g.scale(r,r);g.fillStyle=g.strokeStyle=color;
  g.lineCap='round';g.lineWidth=.048;
  for(let i=0;i<10;i++){
    const a=-2.72+i*.234,b=a+.207;
    g.beginPath();g.moveTo(0,.26);g.arc(0,.26,1-(i===4||i===5?.11:0)-.052*Math.cos(i*2.094),a,b);
    g.lineTo(0,.26);g.fill();
  }
  g.beginPath();g.moveTo(0,.26);g.quadraticCurveTo(-.05,.53,.2,.67);g.stroke();g.restore();
}
function row(g,text,x,y,sz,c=ink,font=han,bold=500,align='left'){
  g.textAlign=align;g.textBaseline='middle';g.fillStyle=c;g.font=bold+' '+sz+'px '+font;
  const w=g.measureText(text).width;
  if(!inscription(g,text,x+(align==='left'?w/2:align==='right'?-w/2:0),y,w,sz))g.fillText(text,x,y);
}
function line(g,x1,y1,x2,y2,col,w=2){
  g.lineWidth=w;g.strokeStyle=col;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();
}
function arrow(g,x,y,a,col){
  g.save();g.translate(x,y);g.rotate(a);g.strokeStyle=col;g.lineWidth=6;g.lineJoin=g.lineCap='round';
  g.beginPath();g.moveTo(-23,0);g.lineTo(22,0);g.moveTo(3,-19);g.lineTo(22,0);g.lineTo(3,19);g.stroke();g.restore();
}
const tags={
  '教学楼一':[345.56,75.95,'Teaching Building 1'],'教学楼八':[449,-135,'Teaching Building 8'],
  '图书馆':[6,119,'Library'],'桃园北食堂':[diningPlaza[1],diningPlaza[2],'Taoyuan North Canteen'],
  '桃园七八舍':[669.5,-344.42,'Taoyuan 7 & 8'],'桃园一舍':[765.5,-113,'Taoyuan 1'],
  '九曲桥':[-182.3,-62.9,'Jiuqu Bridge'],'体育馆':[710,192,'Gymnasium'],
  '焦廷标馆':[630,-25,'Jiaotingbiao Hall'],'至善亭':[-18,-278,'Zhishan Pavilion'],
  '图书馆北门':[-5.3,-63.2,'Library North Gate'],'南广场':[14,147,'South Plaza'],
  '健雄书院':[670,-417,'Jianxiong College'],'纪忠楼':[-353,134,'Jizhong Building']
};
// Bearings are computed on each side of each panel, including its reverse.
export function directory(g,f,names,side,road){
  const origin=f.point(0,0,0),v=f.yaw+side*Math.PI;
  g.fillStyle=ink;g.fillRect(0,0,512,768);
  g.fillStyle='#f1e6c5';g.fillRect(0,0,512,147);
  ginkgoMark(g,65,71,37,ink);
  g.fillStyle=ink;title(g,'东南大学',221,61,214,53,6,brush);
  inscription(g,'SOUTHEAST UNIVERSITY',221,108,214,14);
  row(g,'九 龙 湖',478,64,21,ink,han,500,'right');
  row(g,'JIULONGHU',478,105,13,ink,han,600,'right');
  names.forEach((key,i)=>{
    const [x,z,en]=tags[key],dx=x-origin.x,dz=z-origin.z,cy=238+i*159;
    const bearing=Math.atan2(dx*Math.sin(v)+dz*Math.cos(v),dx*Math.cos(v)-dz*Math.sin(v));
    const angle=Math.round(bearing/(Math.PI/4))*Math.PI/4;
    arrow(g,62,cy,angle,honey);
    // Ordinary directional text stays in printed Chinese. Reserve a
    // separate, right-aligned column for the distance.
    const nameSize=Math.min(37,245/key.length);
    row(g,key,119,cy-19,nameSize,bone,han,600);
    row(g,en,120,cy+31,20,'#d9e2d2',han,500);
    const d=Math.max(5,Math.round(Math.hypot(dx,dz)/5)*5);
    row(g,d+' m',475,cy-10,23,honey,han,500,'right');
    line(g,34,cy+78,478,cy+78,'#567167',1.7);
  });
  row(g,'●',37,690,21,honey);
  row(g,road,78,687,27,bone);
  row(g,'图示为直线方向与距离',78,731,16,'#c3d2c7',han,400);
  line(g,0,760,512,760,honey,7);
}

function water(g,x,w,h,colors,light){
  g.save();g.translate(x,0);g.beginPath();g.rect(0,0,w,h);g.clip();
  g.fillStyle=light;g.beginPath();g.arc(.72*w,.33*h,w*.115,0,tau);g.fill();
  for(let i=0;i<6;i++){
    g.fillStyle=colors[i%colors.length];g.beginPath();g.moveTo(-1,h);
    for(let j=-1;j<=w+1;j++)g.lineTo(j,(.43+.067*i+.046*Math.sin(i*.86+j/w*6.3)+.019*Math.sin(i*2.1+j/w*14.1))*h);
    g.lineTo(w+1,h);g.fill();
  }
  g.restore();
}
export function notices(g){
  g.fillStyle='#d8cfb6';g.fillRect(0,0,1344,768);
  g.fillStyle='#15433e';g.fillRect(0,0,1344,120);
  ginkgoMark(g,78,65,39,honey);
  row(g,'校 园 讯 息',146,62,49,bone,serif,650);
  row(g,'SEU    /    JIULONGHU',1298,64,24,bone,han,500,'right');
  for(let [j,heading,caption,en,paper,fg] of [
    [0,'湖畔读诗','在书页间，听风经过','POETRY BY THE LAKE','#c6dbd7',ink],
    [1,'穿过树影','校园摄影作品展','LIGHT & SHADE','#1d433c',bone],
    [2,'一叶知秋','银杏拓印工作坊','BOTANICAL PRINTS','#f3da9c','#654427']
  ]){
    g.save();g.translate(34+j*434,151);g.shadowColor='#3d290757';g.shadowOffsetY=4;g.shadowBlur=5;
    g.fillStyle=paper;g.fillRect(0,0,404,572);g.shadowBlur=g.shadowOffsetY=0;
    if(j===0)water(g,0,404,572,['#849e89','#587e76','#3b6d68','#26605b','#245555','#19403d'],'#faedc6');
    if(j===1){
      g.save();g.beginPath();g.rect(0,0,404,572);g.clip();
      for(let i=0;i<17;i++){
        const x=i*25;g.fillStyle=i%2?'#487366':'#618879';
        g.beginPath();g.moveTo(x-195,573);g.lineTo(x+176,183);g.lineTo(x+188,181);g.lineTo(x-180,573);g.fill();
      }
      g.fillStyle='#113631';g.fillRect(0,448,404,124);
      for(let i=0;i<52;i++)ginkgoMark(g,10+(i*61)%420,225+(i*127)%134,16+i%10,i%2?'#acb35f':'#ded692');
      g.restore();
    }
    if(j===2){
      for(const [x,y,r,col] of [[224,337,152,'#ac6026'],[116,391,96,'#734123'],[289,431,65,'#ca772f']])ginkgoMark(g,x,y,r,col);
    }
    row(g,heading,34,72,61,fg,serif,600);
    row(g,caption,38,151,26,fg);
    row(g,en,36,527,19,j===2?fg:bone,han,600);
    for(let k of [16,388]){g.fillStyle='#b28d57';g.beginPath();g.arc(k,12,5,0,tau);g.fill()}
    g.restore();
  }
}

// One small, cropped canvas per print. Only the nearest sign faces are drawn.
export function printedPanel(ctx,tag,w,d,draw,range=51,gloss=.58){
  const cv=document.createElement('canvas');const scale=lightMode&&w>900?.5:1;
  cv.width=w*scale;cv.height=d*scale;
  const g=cv.getContext('2d');g.scale(scale,scale);draw(g);
  const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  ctx.type(tag,new T.PlaneGeometry(),new T.MeshStandardMaterial({map,roughness:gloss,
    emissiveMap:map,emissive:0xffe9c4,emissiveIntensity:.31}),range,0,false);
}
