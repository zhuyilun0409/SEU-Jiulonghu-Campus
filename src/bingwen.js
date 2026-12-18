import * as T from 'three';
import {studio,half,plant,print,books} from './term-art.js';
import {brass,walnut,oak,teal,glow,daylightRoom,plaque,southWindows} from './campus-rooms.js';
import {title} from './lettering.js';
import {ink as mark} from './calligraphy.js';

const pi=Math.PI,plaster=0xf2ecdd,ink=0x2c3430;
function scroll(k,x,z,words){
  k.box(walnut,x,1.85,z,1.04,2.41,.06,'wood');
  print(k.group,x,1.85,z+.038,.94,2.31,0,(g,h)=>{
    g.fillStyle='#eee6cc';g.fillRect(0,0,1000,h);
    for(let j=0;j<5;j++){
      g.fillStyle=['#c7c5b1','#b6b8a5','#96a699','#637f76','#345750'][j];
      g.beginPath();g.moveTo(0,h);
      for(let u=0;u<=1000;u+=3)g.lineTo(u,h-650+j*143+144*Math.sin(u*.005+j)+60*Math.cos(u*.014-j)+16*k.rand());
      g.lineTo(1000,h);g.fill();
    }
    g.fillStyle='#243735';if(!mark(g,words,551,832,378,1417)){
      [...words].forEach((s,i)=>title(g,s,551,315+344*i,334,295));
    }
    g.fillStyle='#983624';g.fillRect(210,1391,113,129);g.fillStyle='#f3e7c9';title(g,'文',266,1455,94,98);
  },300);
  for(const h of [.64,3.07])k.pipe(ink,[x-.57,h,z+.04],[x+.57,h,z+.04],.025);
}
function readingBay(k,x){
  const {box,part,solid,sit}=k,z=-1.94;
  // Actual opening, so the garden is visible from both sides of the partition.
  const s=new T.Shape();s.moveTo(-1.88,-1.8);s.lineTo(1.88,-1.8);s.lineTo(1.88,1.8);s.lineTo(-1.88,1.8);s.closePath();
  const hole=new T.Path();hole.absarc(0,0,1.24,0,2*pi,true);s.holes.push(hole);
  const panel=new T.Mesh(new T.ExtrudeGeometry(s,{depth:.116,bevelEnabled:false,curveSegments:36}),new T.MeshStandardMaterial({color:plaster}));
  panel.position.set(x,1.8,z);panel.castShadow=panel.receiveShadow=true;k.group.add(panel);
  solid(x,1.8,z,3.76,3.6,.15);
  for(const d of [-1,1]){
    part('hoop','wood',walnut,x,1.8,z+.058+d*.074,1.244,1.244,3.19);
    for(let i=0;i<5;i++)box(walnut,x+d*(1.54+i*.111),1.8,z+.075,.059,3.6,.31,'wood');
    box(walnut,x+d*1.65,.44,-4.21,.11,.81,2.04,'wood');
    part('soft','paint',teal,x+d*1.38,.44,-4.21,.65,.17,2.06);
    part('soft','paint',teal,x+d*1.627,.811,-4.21,.15,.704,2.08);
    solid(x+d*1.38,.555,-4.21,.64,1.11,2.04);
    for(const q of [-1,1])sit(x+d*1.38,-4.21+q*.55,d*half,d*half,'reading');
  }
  box(oak,x,.713,-4.21,1.19,.086,1.89,'wood',true);box(walnut,x,.35,-4.21,.48,.71,1.27,'wood');
  plant(k,x,-4.21,.435,.76);k.pool(x,-4.2,2.1,1.92);
}
function teaTable(k,x,z){
  const {box,cylinder,pipe,part,solid,sit}=k;
  box(walnut,x,.708,z,1.52,.106,1.02,'wood',true);
  for(const d of [-1,1])for(const e of [-1,1]){
    box(walnut,x+d*.661,.346,z+e*.434,.084,.692,.084,'wood');
    const u=x+d*.411,v=z+e*.926;
    cylinder(walnut,u,.21,v,.424,.417,'wood');cylinder(0xb8a06a,u,.454,v,.476,.073);
    solid(u,.237,v,.436,.47,.436);sit(u,v,e>0?0:pi,e>0?0:pi,'tea');
    cylinder(0xacc7be,x+d*.283,.824,z+e*.183,.104,.104);cylinder(0xc58b3d,x+d*.283,.879,z+e*.183,.084,.009);
  }
  box(0x391f18,x,.776,z,.876,.031,.54,'wood');
  part('globe','paint',0x7c3c25,x,.889,z,.312,.194,.263);cylinder(0x814327,x,.98,z,.21,.031);
  cylinder(walnut,x,1.013,z,.064,.036);pipe(0x7c3c25,[x+.105,.9,z],[x+.234,.972,z],.033,'paint');
  part('hoop','paint',0x7c3c25,x-.153,.92,z,.067,.083,.66);
  cylinder(ink,x,3.17,z,.018,.88,'metal');cylinder(glow,x,2.674,z,.421,.361,'light');
  for(const h of [2.48,2.87])cylinder(walnut,x,h,z,.445,.037,'wood');
  k.pool(x,z,1.52,1.46,true);
}
function rooms(k){
  const {box,sign,pipe,solid}=k;
  const labels=['茶室','舞蹈房','多功能厅'];
  const limits=[-27,-17,-9,2];
  for(const [j,name] of labels.entries()){
    const a=limits[j],b=limits[j+1],mid=(a+b)/2;
    box(plaster,b,1.81,4.58,.15,3.62,5.76,'paint',true);
    for(const d of [-1,1]){
      const span=(b-a)/2-1.09,x=mid+d*(1.09+span*.5);
      box(0xb1cdce,x,1.43,1.73,span,2.86,.063,'glass',true);
      for(const y of [.17,1.07,2.78])box(walnut,x,y,1.73,span,.081,.11,'wood');
      for(let i=0;i<=4;i++)box(walnut,mid+d*(1.09+span*i/4),1.42,1.73,.06,2.84,.121,'wood');
    }
    box(walnut,mid,3.175,1.73,b-a,.861,.26,'wood');
    plaque(k,name,'',mid,3.096,1.548,2.08,.632,teal,pi);
    for(const d of [-1,1])box(glow,mid+d*1.8,3.549,4.6,2.63,.067,.18,'light');
  }
  for(const [x,z] of [[-25.14,5.91],[-22,5.91],[-18.86,5.91],[-25.14,3.23],[-18.86,3.23]])teaTable(k,x,z);
  for(const d of [-1,1]){
    const a=-d*half,x=-22+d*4.863;
    box(walnut,x,1.833,4.52,.127,2.309,3.596,'wood');
    print(k.group,x-d*.067,1.833,4.52,3.49,2.208,a,(g,h)=>{
      g.fillStyle='#e9dec1';g.fillRect(0,0,1000,h);
      for(let i=0;i<5;i++){
        g.fillStyle=['#c5bda6','#b8b39a','#93a597','#77938a','#3d6a60'][i];g.beginPath();g.moveTo(0,h);
        for(let u=0;u<=1000;u+=3)g.lineTo(u,322+63*i+54*Math.cos(.009*u+i)+31*Math.sin(.018*u-i)+3*k.rand());g.lineTo(1000,h);g.fill();
      }
      g.fillStyle='#ad563c';g.beginPath();g.arc(793,173,47,0,2*pi);g.fill();g.fillStyle='#28483f';
      title(g,d>0?'茶烟一缕':'半日清闲',326,157,489,108,8);
    },640);
  }
  for(const x of [-26.5,-17.52])plant(k,x,6.918,1.33);
  for(const [x,label] of [[-24,'清风徐来'],[-13,'止于至善'],[-2,'静以修身'],[9,'秉文兼质'],[16,'学贯中西'],[23,'博学笃行']])scroll(k,x,-7.31,label);
  for(const [x,name] of [[-18.5,'导师室'],[-7.5,'录音室'],[3.5,'会议室'],[22.6,'学生工坊']]){
    for(const s of [-1,1]){
      box(plaster,x+s*2.54,1.8,-4.58,.098,3.6,5.68,'paint',true);
      box(0xc1cfd1,x+s*1.76,1.54,-1.82,1.54,3.08,.105,'glass',true);
      box(walnut,x+s*.94,1.54,-1.82,.077,3.08,.122,'wood');
    }
    plaque(k,name,'',x,3.24,-1.81,5.04,.63,walnut);
    if(x===-7.5)box(ink,x,1.45,-1.82,1.86,2.9,.15,'wood',true);
    if(x<10){
      box(oak,x,.714,-5.28,3.22,.089,1.1,'wood',true);
      for(const s of [-1,1])box(walnut,x+s*1.39,.36,-5.28,.105,.72,1,'wood');
      if(x!==-7.5)for(const u of [-.87,0,.87]){k.cylinder(walnut,x+u,.23,-4.31,.47,.46,'wood');solid(x+u,.23,-4.31,.47,.46,.47);k.sit(x+u,-4.31,0,0,'study')}
    }
  }
  // Inkstones, felt, paper and brushes in the calligraphy room.
  for(const x of [21.26,23.98]){
    box(walnut,x,.731,-4.77,1.55,.109,2.72,'wood',true);
    for(const d of [-1,1])box(walnut,x,.373,-4.77+d*1.05,1.46,.71,.12,'wood');
    box(0x334346,x,.794,-4.77,1.5,.015,2.48);box(plaster,x,.808,-4.77,.63,.009,1.65);
    k.cylinder(ink,x+.54,.849,-4.1,.184,.07);pipe(oak,[x-.5,.831,-4.25],[x-.56,.83,-4.78],.013,'wood');
  }
  for(const x of [5.02,10.58]){
    box(oak,x,.726,4.32,4.48,.087,1.21,'wood',true);
    for(const d of [-1,1]){
      box(walnut,x+d*1.99,.348,4.32,.13,.696,.92,'wood');
      for(const u of [-1.54,-.51,.51,1.54]){
        k.cylinder(walnut,x+u,.22,4.32+d*1.01,.452,.441,'wood');solid(x+u,.22,4.32+d*1.01,.44,.44,.44);k.sit(x+u,4.32+d*1.01,d>0?0:pi,d>0?0:pi,'study');
      }
    }
    plant(k,x,4.32,.55,.77);
  }
  box(0xcbb288,-13,.006,4.61,7.84,.012,5.63,'wood');
  for(let i=-2;i<=2;i++)box(0xb6cacd,-16.86,1.65,4.57+i*1.09,.064,2.76,1.07,'metal');
  pipe(oak,[-16.62,1.028,2.14],[-16.62,1.028,7.1],.045,'wood');
  for(const z of [2.14,4.67,7.1])pipe(ink,[-16.62,.02,z],[-16.62,1,z],.025);
  box(ink,-3.5,1.94,7.29,5.14,2.55,.122);sign('秉文书院','BINGWEN COLLEGE',-3.5,1.93,7.21,3.8,1.14,pi);
  for(const d of [-1,1])for(let j=0;j<3;j++){
    const x=-3.5+d*2.8,z=4.99-1.05*j;
    box(walnut,x,.26,z,3.84,.52,.61,'wood',true);box(0x8f4636,x,.64,z-.27,3.82,.66,.119);
    for(let i=-2;i<=2;i++)k.sit(x+i*.74,z,pi);
  }
}
export function bingwen(world,seats,id){
  const k=studio(world,seats,id,daylightRoom(29)),{box,sign,pool}=k;
  box(0xe0d3b9,0,-.1,0,54,.2,15,'floor',true);box(plaster,0,3.71,0,54,.19,15,'paint',false,0,false);
  box(plaster,0,1.83,-7.5,54,3.66,.21,'paint',true);southWindows(k,54,7.5,3.68);
  for(const d of [-1,1]){
    box(walnut,27*d,1.83,0,.18,3.66,15,'wood',true);
    box(brass,0,.006,d*1.36,54,.01,.024,'metal');box(glow,0,3.47,d*1.26,54,.044,.048,'light');
  }
  for(let i=0;i<=18;i++){
    const x=-27+3*i;box(walnut,x,3.53,0,.119,.18,15,'wood');pool(x,0,2.7,2.1,true);
    k.cylinder(brass,x,3.326,0,.016,.36,'metal');k.cylinder(glow,x,3.076,0,.297,.3,'light');
    for(const y of [2.91,3.24])k.cylinder(walnut,x,y,0,.33,.044,'wood');
  }
  for(const x of [-24,-13,-2,9,16])readingBay(k,x);
  for(const x of [-9.7,1.5,12.69,18.51,25.4])plant(k,x,6.55,1.73);
  box(walnut,22.18,1.81,2.01,7.29,3.62,.25,'wood',true);
  sign('秉文书院','BINGWEN COLLEGE',22.18,2.17,2.144,4.86,1.14);
  box(oak,22.17,.51,3.68,5.61,1.02,.75,'wood',true);box(plaster,22.17,1.05,3.68,5.72,.071,.84);
  books(k,20.05,1.09,3.63,18);plant(k,24.17,3.72,.64,1.09);
  plaque(k,'秉文书院','BINGWEN COLLEGE',15.5,2.98,1.77,4.58,.926,walnut);
  for(const x of [13.67,17.33])box(brass,x,3.516,1.77,.021,.319,.021,'metal');
  plaque(k,'正门出口','EXIT',15.5,2.84,7.29,3,.629,teal,pi);
  rooms(k);return k.finishRoom();
}
