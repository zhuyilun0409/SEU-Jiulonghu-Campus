import * as T from 'three';
import {peachKit} from './taoyuan-materials.js';
import {colleges,campus,academyFront} from './taoyuan-plan.js';
const iron=0x273738,oak=0xb68252,cedar=0x754730,gold=0xc9995d,white=0xe9e4d9,
      blue=0x26595f,milk=0xffe8c3,gray=0x495559;
const pi=Math.PI,level=.18;
function plant(k,x,y,z,size=1){
  const {put,pipe,random}=k;
  put('tube','paint',0xbdb198,x,y+.215*size,z,.47*size,.43*size,.47*size);
  put('tube','paint',0x423525,x,y+.427*size,z,.423*size,.021,.423*size);
  for(let i=0;i<14;i++){
    const a=2.4*i,r=size*(.17+random()*.24),h=size*(.74+.66*random());
    const u=x+Math.sin(a)*r,v=z+Math.cos(a)*r;
    pipe(0x426040,[x,y+.39*size,z],[u,y+h,v],.009*size,'paint',true);
    const q=new T.Quaternion().setFromEuler(new T.Euler(.39+random()*.74,a,0,'YXZ'));
    put('leaf','paint',i%3===0?0x819541:i%3===1?0x316450:0x578048,u,y+h,v,.165*size,.445*size,.054*size,q,true);
  }
}
function bench(k,x,z,y,back=0,tone=0xb16e47){
  const {box,put,chair,body}=k;
  const dir=back?-1:1;
  box(cedar,x,y+.23,z,2.14,.37,.56,'wood');
  put('soft','paint',tone,x,y+.417,z,2.26,.135,.66);
  put('soft','paint',tone,x,y+.674,z+.296*dir,2.23,.5,.112);
  for(const a of [-.56,.56])chair(x+a,y,z,back);
  body(x,y+.34,z,2.22,.68,.68);
}
function gateway(k){
  const {box,body,sign,pipe,pool,zone}=k;
  zone('七八舍 · 南门厅');
  box(0xbfb5a5,0,.071,27.5,6.1,.18,76,'tile');body(0,.071,27.5,6.1,.18,76);
  box(0x765135,0,3.27,46.98,12.41,.21,15.86,'wood',true);
  for(const d of [-1,1]){
    box(gray,d*4.51,1.67,46.99,3.07,3.17,14.26,'tile',true);
    box(0x455352,d*4.45,1.64,54.18,2.98,3.13,.19);
    box(cedar,d*3.06,1.66,46.97,.25,3.02,14.9,'wood');
    for(let j=0;j<18;j++){
      box(j%3?oak:cedar,d*(3.11+j*.149),1.64,54.32,.072,3.01,.103,'wood');
      box(0x986842,d*2.9,1.62,40.1+.806*j,.084,2.94,.066,'wood');
    }
    box(gold,d*2.94,1.66,54.38,.124,3.11,.14);
    box(iron,d*4.43,1.56,54.44,1.62,1.14,.12);
    sign(d<0?'桃七 B':'桃七 D','07   /   TAOYUAN',d*4.43,1.56,54.51,1.44,.85);
    box(0x706458,d*2.76,.169,31,.12,.017,65);
    box(milk,d*2.8,2.991,47,.05,.082,14.66,'bulb');
    box(iron,d*4.57,1.54,39.8,2.62,3.05,.12);
    plant(k,d*3.25,.15,55.1,1.15);
    for(let j=0;j<3;j++){
      const v=42.03+4.82*j;
      box(gold,d*2.89,1.51,v,.095,1.88,1.32);
      const title=j===1?(d<0?'月下茶会':'物理之夜'):(d<0?'山水之间':'宇宙来信');
      sign(title,d<0?'BINGWEN   /   01':'CHIEN-SHIUNG   /   02',d*2.83,1.51,v,1.24,1.81,-d*pi/2,
        d<0?'#ede5cc':'#163e50',d<0?'#483626':'#fff0c9',d<0?'landscape':'orbit');
    }
  }
  for(let j=0;j<52;j++)box(j%4?cedar:oak,0,3.145,39.77+.282*j,5.9,.114,.108,'wood');
  for(const z of [41,44,47,50,53]){
    box(milk,0,3.067,z,2.92,.055,.107,'bulb');pool(0,z,4,3.2);
  }
  for(const end of [-1,1]){
    const z=47+end*7.86;
    box(iron,0,3.2,z,11.85,1.01,.85);
    box(gold,0,3.69,z,12,.058,1.025);
    box(gold,0,2.719,z,11.92,.046,.98);
    sign(end>0?'桃园七、八舍':'桃园北食堂   ↑',end>0?'T A O Y U A N    /    RESIDENCES    07 + 08':'TAOYUAN NORTH DINING HALL',0,3.22,z+end*.439,5.31,.887,end>0?0:pi);
    box(milk,0,2.687,z,5.94,.041,.09,'bulb');
  }
  // A pedestrian avenue and a choice of two directions just before the square.
  for(const s of [-1,1]){
    const x=s*3.62;
    box(iron,x,1.48,12,.11,2.82,.11,'paint',true);
    box(gold,x,2.71,12,.135,.15,.139);
    box(s<0?cedar:blue,x,2.27,12,2.67,.58,.14);
    sign(s<0?'←  秉文书院':'健雄书院  →','',x,2.27,12.08,2.4,.446);
    box(blue,x,1.63,12,2.67,.54,.14);
    sign(s<0?'桃八 A · B   ↑':'桃八 C · D   ↑','',x,1.63,12.08,2.42,.43);
    box(cedar,x,1.63,11.91,2.67,.54,.06);
    sign(s<0?'桃七 A · B   ↑':'桃七 C · D   ↑','',x,1.63,11.87,2.42,.43,pi);
    for(const v of [19,27.6,36,58]){
      const u=s*2.64;
      box(iron,u,.52,v,.15,.76,.15);box(milk,u,.82,v,.132,.223,.169,'bulb');
      box(gold,u,.952,v,.216,.04,.202);pool(u,v,2.8,2.5);
    }
  }
  for(const s of [-1,1]){
    const u=s*3.42;
    box(iron,u,1.17,-29.4,.107,2.34,.107,'paint',true);
    box(blue,u,2.049,-29.4,2.99,.73,.142);
    sign(s<0?'← 桃八 A':'桃八 C →','',u,2.049,-29.318,2.515,.519);
  }
  box(0xcabfae,0,.05,-21.13,5.98,.139,21.373,'tile',true);
  box(0xcabfae,8,.045,-32.59,21.92,.14,3.73,'tile',true);
  box(0xcabfae,16,.045,-36.99,5.92,.136,5.3,'tile',true);
  for(const s of [-1,1]){
    const u=s*60.33;
    for(const t of [-1,1]){
      const z=t*3.23;
      box(gray,u,1.655,z,.8,3.31,.72,'tile',true);
      for(let j=0;j<4;j++)box(oak,u+.42*s,1.75,z+(j-1.5)*.18,.086,2.98,.075,'wood');
      box(0xffdea1,u+s*.47,2,z,.05,1.34,.11,'bulb');
    }
    box(iron,u,3.39,0,1.56,.81,8.28,'paint',true);
    box(gold,u,3.82,0,1.71,.056,8.47);
    sign('桃园七、八舍','TAOYUAN   /   07 + 08',u+.79*s,3.39,0,4.2,.711,s*pi/2);
    pipe(milk,[u,2.951,-3],[u,2.951,3],.044,'bulb');pool(u,0);
  }
}

// Parked bicycles on the dormitory side. Share tyres, fenders and frames
// across the four racks, with gaps to reach the rear footpath.
function bicycleStand(k,x,z){
  const {box,put,pipe,random}=k;
  box(0xaaa797,x,.066,z,7.24,.169,2.47,'tile',true);
  for(const dx of [-3.46,3.46])pipe(gray,[x+dx,.15,z+.44],[x+dx,.61,z+.44],.039);
  pipe(gray,[x-3.46,.37,z+.44],[x+3.46,.37,z+.44],.036);
  k.body(x,.52,z,7.14,.81,1.84);
  for(let j=0;j<8;j++){
    if(j===1||j===6&&random()<.47)continue;
    const u=x+(j-3.5)*.87,v=z+random()*.287-.14;
    const tint=[0x3697ba,0xd8973a,0x247464,0x315765,0xc55b43][Math.floor(random()*5)];
    const side=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),pi/2);
    const hub=[u,.467,v-.513],front=[u,.467,v+.513],seat=[u,.894,v-.121];
    for(const pt of [hub,front]){
      put('tyre','paint',0x252d31,...pt,1,1,1,side);
      for(let spoke=0;spoke<6;spoke++){
        const dy=.292*Math.cos(spoke*pi/6),dz=.292*Math.sin(spoke*pi/6);
        pipe(0xbfbdb8,[u,.467-dy,pt[2]-dz],[u,.467+dy,pt[2]+dz],.006,'paint',true);
      }
    }
    for(const [start,end] of [[hub,seat],[hub,[u,.459,v]],[seat,[u,.459,v]],[[u,.459,v],[u,.92,v+.372]],[[u,.67,v-.061],[u,.92,v+.372]],[front,[u,1.19,v+.33]]])
      pipe(tint,start,end,.029);
    pipe(iron,seat,[u,1.02,v-.136],.024);
    put('soft','paint',iron,u,1.048,v-.139,.196,.072,.269);
    box(iron,u,1.199,v+.34,.582,.041,.051);
    box(gray,u,.911,v+.556,.36,.058,.294);
    for(const dx of [-.158,.158])for(let i=0;i<4;i++)
      box(gray,u+dx,1.003,v+.441+i*.075,.018,.176,.017);
    box(tint,u,1.082,v+.681,.35,.046,.032);
  }
}

function landscaping(k,planting){
  const {box,put,body,zone,pipe,pool,random}=k;
  zone('桃园 · 林下步道');
  // Ground-floor thresholds are flush with the central tiled walk.
  for(const d of [-1,1]){
    box(0xc6bdac,d*31.8,.076,0,57.6,.18,5.24,'tile',true);
    for(const t of [-1,1])box(0x8b8078,d*31.8,.151,t*2.51,57.52,.04,.093);
    for(const x of d<0?[16,46]:[16]){
      box(0xc4b59f,d*x,.077,-6.42,6.76,.18,7.61,'tile',true);
      for(const s of [-1,1])box(0x947657,d*x+s*3.1,.169,-6.4,.096,.013,7.44);
    }
    for(const u of [8.3,24,33.5,40.2,53.5]){
      const x=d*u,z=-3.95,width=u===33.5?5.1:3.68;
      box(gray,x,.263,z,width,.473,1.31,'tile',true);
      box(0xd5cabc,x,.488,z,width+.16,.09,1.43,'tile');
      box(0x392c27,x,.539,z,width-.23,.025,1.14);
      for(let j=0;j<42;j++){
        const a=x+(random()-.5)*(width-.41),b=z+.86*(random()-.5);
        put('leaf','paint',j%3?0x4d702c:0x77984a,a,.62,b,.52,.23+random()*.23,.49,0,true);
        if(j%2)put('leaf','paint',j%3?0xffb8ac:0xffefcc,a,.79+random()*.1,b,.13,.102,.14,0,true);
      }
      const h=(u===33.5?4:4.65)+random()*1.3;
      const fork=[x-.09,2.37,z+.04];
      pipe(0x674737,[x,.48,z],fork,.118,'wood');body(x,1.69,z,.23,2.45,.23);
      for(let i=0;i<8;i++){
        const a=i*2.4,r=1.28+random()*.48;
        const tip=[x+Math.cos(a)*r,h-.88+random()*1.24,z+Math.sin(a)*r];
        const elbow=[x+Math.cos(a)*r*.49,2.84+.45*random(),z+Math.sin(a)*r*.49];
        pipe(0x70513b,fork,elbow,.063,'wood');pipe(0x664732,elbow,tip,.036,'wood');
        put('leaf','paint',i%2?0x4c7c37:0x537833,...tip,1.9,1.48,1.91,a);
        for(let j=0;j<45;j++){
          const b=j*2.4,t=Math.sqrt(random())*1.11,v=random()-.5;
          const bright=.68+.55*random()+v*.49;
          const pink=u===24&&j%4===0;
          const [tx,tz]=campus(tip[0]+Math.cos(b)*t,tip[2]+Math.sin(b)*t);
          planting.sprig(tx,tip[1]+v*1.96,tz,1.21+random()*.95,(pink?.87:.126)*bright,(pink?.31:.32)*bright,(pink?.45:.047)*bright);
        }
      }
      planting.shade(...campus(x,z),4.2);
      box(milk,x,.32,z+.679,.57,.065,.026,'bulb');pool(x,z,2.9,2.6);
    }
    for(const center of [18.5,41.1])bicycleStand(k,center*d,5.68);
    for(const x of [9,28,52]){
      bench(k,d*x,4.17,.15,0,0x986747);
      box(0xbeb4a3,d*x,.069,4.13,3.36,.16,3,'tile',true);
      for(const a of [-1,1]){
        const u=d*x+a*1.45;
        box(iron,u,.618,4.18,.115,.96,.15);
        box(milk,u,1.03,4.18,.121,.233,.141,'bulb');
        box(iron,u,1.19,4.18,.22,.077,.212);pool(u,4,2.8,2.8);
      }
    }
    if(d>0)continue;
    for(const x of [23.3,37.9,52.94]){
      box(0xa67651,-x,.083,-8,7.3,.176,4.19,'wood',true);
      for(let i=-2;i<=2;i++){
        const u=d*x+i*1.64;
        box(cedar,u,1.66,-6.11,.084,3.0,.09,'paint',true);
        box(white,u,3.131,-8.05,.106,.173,4.15);
      }
      for(let i=0;i<13;i++)box(oak,-x,3.231,-6.06-.316*i,7.64,.08,.132,'wood');
      bench(k,-x,-8.99,.17,pi,0xb37b4e);
      for(const a of [-2.4,2.4])plant(k,d*x+a,.18,-8.8,.86);
    }
  }
}

function bingwenHall(k){
  const {box,pipe,body,pool,sign,zone}=k;
  const name=colleges[0],accent=cedar,frame=cedar,pale=0xe3d1b9;
  const x=n=>-n;
  zone(name);
  // The undercroft has two independent, traversable portals. Keep a continuous
  // cross aisle at v=-17.5, and both lines of approach free of furniture.
  box(0xbe9369,x(32.62),.1,-17.52,54.28,.16,14.91,'wood',true);
  box(0xc69b72,x(32.64),3.445,-17.59,55.38,.252,15.69,'paint',true);
  box(0xdbc6a6,x(32.63),3.446,-9.91,55,.264,.71,'tile');
  for(const u of [5.59,59.61]){
    box(gray,x(u),1.74,-17.58,.23,3.2,14.87,'tile',true);
    for(let j=0;j<26;j++)box(oak,x(u+.01),1.7,-10.31-j*.566,.38,2.69,.07,'wood');
  }
  const facade=(a,b,z)=>{
    const center=x((a+b)/2),width=b-a;
    box(iron,center,.28,z,width,.205,.21);
    box(pale,center,3.1,z,width,.43,.235);
    box(0xffffff,center,1.64,z,width,2.58,.029,'glass');
    body(center,1.68,z,width,3.22,.135);
    const n=Math.ceil(width/2.64);
    for(let j=0;j<=n;j++)box(frame,x(a+width*j/n),1.68,z,.061,2.79,.156);
    for(const h of [.45,2.69])box(frame,center,h,z,width,.052,.159);
    box(gold,center,1.02,z,width,.038,.041);
  };
  for(const [a,b] of [[5.62,13.77],[18.23,44.06],[47.94,59.62]])facade(a,b,-10.23);
  for(const [a,b] of [[5.66,13.77],[18.23,44.06],[47.94,59.57]])facade(a,b,-24.83);
  for(const u of [16,46]){
    const center=x(u),half=u===16?2.23:1.94;
    for(const v of [-24.83,-10.23]){
      for(const s of [-1,1]){
        const cx=center+s*half;
        box(frame,cx,1.73,v,.185,3.18,.36,'paint',true);
        box(gold,cx,1.58,v+.19,.056,2.59,.043);
        box(iron,cx+s*.59,1.5,v+.138,1.23,.069,.071);
        pipe(gold,[cx+s*.25,1.02,v+.22],[cx+s*.25,1.96,v+.22],.033);
      }
      box(accent,center,3.062,v,half*2,.52,.41);
      box(milk,center,2.799,v,half*2-.34,.023,.12,'bulb');pool(center,v);
    }
    const wide=u===16?8.26:5.44;
    box(0x423b35,center,3.04,-9.16,wide,.794,2.79,'wood');
    box(iron,center,3.018,-7.738,wide+.05,.839,.105);
    box(gold,center,3.477,-7.76,wide+.29,.061,.262);
    box(milk,center,2.59,-7.9,wide-.19,.056,.09,'bulb');
    for(let j=0;j<13;j++)box(oak,center,2.626,-7.922-j*.182,wide-.35,.074,.088);
    sign(u===16?name:'茶室 · 露台',u===16?'B I N G W E N    C O L L E G E':'TEA ROOM',center,3.019,-7.672,u===16?4.64:3.8,.754,0,'','#ffdf9f');
    for(const side of [-1,1]){
      const cx=center+side*(wide/2-.32);
      box(gray,cx,1.4,-9.21,.51,2.59,2.26,'tile',true);
      for(let j=-2;j<=2;j++)box(oak,cx+.094*j,1.4,-8.053,.05,2.56,.166,'wood');
      box(milk,cx,1.4,-7.966,.061,1.52,.028,'bulb');
      plant(k,cx,.166,-7.24,.78);
    }
    box(accent,center,.184,-10.98,3.82,.01,1.17);
    for(let j=-1;j<=1;j+=2)box(gold,center+j*1.81,.191,-10.98,.029,.014,1.08);
  }
  // Recessed timber soffit or exposed beams and suspended linear lighting.
  for(let j=0;j<12;j++){
    const u=7.28+j*4.57;
    if(Math.min(Math.abs(u-16),Math.abs(u-46))>3.2){
      for(const v of [-10.58,-24.32])box(gray,x(u),1.73,v,.32,3.16,.523,'tile',true);
    }
    box(cedar,x(u),3.218,-17.5,.21,.219,14.46);
    for(const v of [-13.2,-21.05]){
      const cx=x(u+.41);
      box(iron,cx,2.991,v,2.77,.099,.14);
      box(milk,cx,2.925,v,2.69,.048,.105,'bulb');
      for(const e of [-1,1])box(iron,cx+e,3.13,v,.017,.32,.017);
      pool(cx,v,3.11,3.5);
    }
  }
  for(let j=0;j<65;j++){
    box(j%4?oak:cedar,x(32.58),3.251,-10.52-j*.216,53.9,.106,.083,'wood');
  }
  for(const v of [-16.27,-18.39]){
    box(gold,x(32.6),.184,v,53.68,.011,.054);
    box(iron,x(32.6),3.1,v,53.62,.084,.08);
    box(milk,x(32.6),3.048,v,53.58,.026,.049,'bulb');
  }
  for(const v of [-13.49,-21.45]){
    for(const u of (v< -18?[6.61,19.69,27.39,34.76,41.83,56.57]:[6.61,19.55,43.52,58.52]))plant(k,x(u),level,v,1.03);
  }
  // Information desk alongside the entrance and a welcome wall along the axis.
  box(accent,x(10.13),.695,-14.81,3.29,1.03,.774,'wood',true);
  box(white,x(10.13),1.21,-14.81,3.43,.11,.91);
  for(let j=-7;j<=7;j++)box(gold,x(10.13)+j*.193,.68,-14.4,.052,.856,.074,'wood');
  box(iron,x(10.31),1.59,-14.82,.79,.47,.083);
  box(gray,x(10.31),1.365,-14.84,.09,.26,.108);plant(k,x(9),1.264,-14.81,.35);
  box(accent,x(10.18),1.67,-15.92,5.42,3.03,.153,'wood',true);
  sign(name,'BINGWEN COLLEGE',x(10.18),1.98,-15.823,3.12,.811);
  box(0x584234,x(9.96),1.71,-22.96,6.3,3.09,.22,'paint',true);
  for(const side of [-1,1]){
    for(let i=0;i<8;i++)box(oak,x(9.96)+side*(2.12+i*.139),1.71,-22.785,.058,3,.152,'wood');
    plant(k,x(9.96)+side*2.63,level,-22.12,1.01);
  }
  sign(name,'学   •   思   •   行',x(9.96),1.98,-22.833,3.41,.925);
  bench(k,x(9.96),-22.25,level,pi,0xb38251);
  for(const u of [22,28.4,35.2,41.13,50.9,56.38])shelf(k,x(u),-24.1,true);
  for(const u of [24,31.15,38.3,52.8])study(k,x(u),-20.69,true);
  bingwen(k);
}
function shelf(k,x,z,warm){
  const {box,random,pool}=k;
  const width=4.28;
  box(0x543627,x,1.4,z-.15,width,2.456,.135,'wood');
  k.body(x,1.39,z,width,2.46,.472);
  for(let i=-2;i<=2;i++)box(oak,x+i*1.065,1.4,z,.057,2.45,.488,'wood');
  const books=[0x877254,0x477376,0xedd1a5,0x8e4334,0x4f6174,0x692c29,0xe5dbc2,0xbe844c];
  for(let i=0;i<6;i++){
    const y=.243+i*.464;
    box(warm?oak:0xcfa876,x,y,z,width,.056,.5,'wood');
    if(i===5)break;
    for(let bay=-2;bay<2;bay++){
      if(random()<.16)continue;
      const ends=5+Math.floor(5*random());
      for(let j=0;j<ends;j++){
        const h=.242+.129*random();
        box(books[Math.floor(random()*books.length)],x+1.065*bay+.103+j*.104,y+.027+h/2,z+.043,.097,h,.31,'paint',false,0,true);
      }
      if(i%2===1)box(milk,x+bay*1.065+.54,y+.418,z+.218,.916,.021,.034,'bulb');
    }
  }
  pool(x,z+1.2,2.51,2.19);
}
function study(k,x,z,bw){
  const {box,put,pipe,body,pool}=k;
  if(bw)box(0x843c2a,x,.189,z,4.69,.014,3.67);
  if(bw)for(const t of [-1,1])box(0xd2ac71,x,.199,z+t*1.76,4.49,.008,.022);
  box(bw?oak:0xf7f6ee,x,.915,z,3.72,.105,1.052,'wood');
  for(const s of [-1,1]){
    box(iron,x+s*1.55,.536,z,.095,.739,.951);
    bench(k,x,z+s*1.114,level,s<0?pi:0,bw?0xb18461:0x292a2b);
    const cx=x+s*1.32;
    pipe(gold,[cx,.964,z],[cx,1.393,z],.019);
    put('tube','paint',gold,cx,.984,z,.23,.038,.23);
    put('soft','paint',bw?0x235146:blue,cx,1.392,z,.418,.133,.214);
    box(milk,cx,1.32,z,.39,.025,.195,'bulb');
    for(let i=0;i<3;i++)box([0x953a2b,0xe7c798,0x325e63][i],x+s*.688,.996+i*.048,z,.33,.046,.235,'paint',false,.15*i,true);
    box(white,x+s*.229,.98,z+.144,.352,.026,.24,'paint',false,.078,true);
  }
  body(x,.568,z,3.72,.78,1.052);pool(x,z,3.12,2.64);
}

function bingwen(k){
  const {box,put,body,sign,pipe,pool}=k;
  // Carved moon windows frame views across the south terrace from the reading aisle.
  for(const u of [22.72,33.65,40.53,54.65]){
    put('window','wood',0x886044,-u,1.741,-15.53,1,1,1);
    body(-u,1.73,-15.47,4.0,3.04,.133);
    for(const s of [-1,1]){
      put('ring','paint',gold,-u,1.74,-15.476+s*.089,1.1,1.1,1.31);
      for(let i=0;i<5;i++)box(cedar,-u+s*(1.44+i*.124),1.73,-15.47,.059,3.09,.219,'wood');
    }
    bench(k,-u,-14.91,level,0,0x98704e);
    const x=-u+.43;
    put('tube','wood',oak,x,.785,-13.89,1.025,.083,1.025);
    put('tube','paint',iron,x,.471,-13.89,.115,.574,.115);
    body(x,.48,-13.89,.88,.612,.88);
    plant(k,x,.829,-13.89,.32);
    pool(-u,-15.29,2.76,2.32);
  }
  for(const [x,title,sub] of [[-28.12,'松间书会','READING CLUB'],[-50.64,'一盏春茶','TEA & TALK']]){
    box(0xd8ccae,x,1.68,-10.95,2.86,3.01,.181,'wood',true);
    sign(title,sub,x,1.656,-11.054,1.52,2.31,pi,'#eee6d0','#514031','landscape');
  }
  for(const x of [-28,-50]){
    box(oak,x,.85,-13.61,3.16,.13,1.29,'wood');
    for(const s of [-1,1]){
      box(cedar,x+s*1.31,.51,-13.61,.129,.64,1.16,'wood');
      for(const u of [-.78,.78]){
        put('tube','wood',cedar,x+u,.402,-13.61+s*1.114,.66,.41,.66);
        put('tube','paint',0xb79362,x+u,.616,-13.61+s*1.114,.687,.078,.687);
        body(x+u,.4,-13.61+s*1.114,.6,.44,.6);
        k.chair(x+u,level,-13.61+s*1.114,s<0?pi:0);
        put('tube','paint',white,x+u*.68,.985,-13.61+s*.301,.141,.139,.141);
        put('tube','paint',0xa16030,x+u*.68,1.056,-13.61+s*.301,.112,.006,.112);
      }
    }
    put('ball','paint',0x87402c,x,1.059,-13.61,.412,.31,.349);
    pipe(0x87402c,[x+.087,1.009,-13.61],[x+.299,1.208,-13.61],.044);
    put('ball','paint',cedar,x,1.231,-13.61,.095,.075,.095);
    body(x,.556,-13.61,3.16,.736,1.29);
  }
  for(const cx of [-16,-27.93,-38,-46,-50.1]){
    for(let j=-1;j<=1;j++){
      const x=cx+j*.818,y=2.653+Math.abs(j)*.215;
      pipe(iron,[x,3.25,-13.56],[x,y,-13.56],.014);
      put('tube','bulb',milk,x,y,-13.56,.362,.391,.362);
      for(const e of [-1,1])put('tube','wood',cedar,x,y+.199*e,-13.56,.389,.035,.389);
    }
  }
  box(cedar,-50.05,2.764,-15.864,1.7,.704,.12,'wood');
  sign('茶室','TEA',-50.05,2.76,-15.79,1.27,.622);
}

function academyExterior(k){
  const {left,right,front,back,door}=academyFront;
  const {box,body,pipe,sign,put,pool}=k;
  k.zone('健雄书院 · 外立面');
  const span=right-left,mid=(right+left)/2,stone=0xcccac2;
  // The whole ground floor is solid. No door-sized holes or walkable void
  // between the entrance, the former cafe bay and the rear elevation.
  box(0x585e60,mid,1.68,(front+back)/2,span,3.6,front-back,'tile',true);
  box(stone,mid,3.419,(front+back)/2,span+.88,.238,front-back+1.03,'tile');
  function windows(a,b,z,side){
    const bays=Math.round((b-a)/3.62),width=(b-a)/bays;
    box(iron,(a+b)/2,.249,z+.065*side,b-a,.49,.233);
    box(stone,(a+b)/2,3.123,z+.076*side,b-a,.433,.305,'tile');
    for(let j=0;j<bays;j++){
      const x=a+(j+.5)*width;
      box(0x2c4551,x,1.709,z+.044*side,width-.06,2.431,.069,'privacy');
      for(const u of [x-width/2,x])box(iron,u,1.688,z+.118*side,.071,2.494,.142);
      for(const h of [.517,2.498,2.89])box(iron,x,h,z+.131*side,width,.068,.122);
      if(j%2===0)box(stone,x-width/2,1.655,z+.125*side,.338,3.32,.38,'tile');
    }
    box(stone,b,1.655,z+.125*side,.338,3.32,.38,'tile');
  }
  windows(left,door-2.49,front,1);windows(door+2.49,right,front,1);
  windows(left,right,back,-1);
  for(const x of [left,right]){
    for(let i=0;i<24;i++)box(0x818681,x,1.739,back+.36+i*.6,.23,2.66,.084);
  }
  k.zone('健雄书院 · 正门');
  box(0xf4f3ec,16,3.247,-8.968,9.19,.257,3.63,'paint',true);
  box(iron,16,3.127,-7.241,9.132,.052,.105);
  box(0x59595b,19.125,1.661,-8.063,2.489,3.075,.991,'paint',true);
  for(const h of [.261,3.036])box(iron,19.125,h,-8.065,2.548,.088,1.04);
  box(0xb96737,18.474,1.647,-8.033,1.121,2.708,1.062,'wood');
  box(0xf6f4ed,19.696,1.647,-8.028,1.318,2.708,1.051,'tile');
  sign('东南大学','',18.466,1.861,-7.484,.928,.304,0,'','#fff4e9');
  put('tube','paint',0x922030,18.466,2.27,-7.48,.364,.044,.364,new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),pi/2));
  box(0xecebe6,12.154,1.613,-8.962,.746,3.008,2.87,'tile',true);
  for(const x of [12.872,14.48,16.301,17.564,19.125])put('tube','bulb',white,x,3.108,-8.898,.136,.025,.136);
  box(0x1c3033,door,1.65,front+.086,4.87,3.095,.166);
  box(blue,door,2.846,front+.209,4.812,.477,.135);
  // See inscription.js for the raised name, enamel seal and matching lintel.
  for(const side of [-1,1]){
    box(gold,door+side*1.845,2.849,front+.282,.81,.018,.021);
    box(gold,door+side*2.435,1.62,front+.257,.044,2.88,.097);
    for(const offset of [.58,1.772])box(0x20383f,door+side*offset,1.407,front+.191,1.135,2.322,.081,'privacy');
    for(const offset of [.028,1.16,2.372])box(iron,door+side*offset,1.388,front+.252,.06,2.401,.127);
    box(0x778382,door+side*.58,.28,front+.26,1.127,.161,.066);
    const handle=door+side*.162;
    pipe(gold,[handle,.926,front+.454],[handle,1.904,front+.454],.025);
    for(const h of [1,1.83])pipe(gold,[handle,h,front+.259],[handle,h,front+.454],.019);
  }
  body(door,1.41,front+.18,4.86,2.6,.36);
  box(0x9b9e99,door,.154,front+.371,4.832,.067,.372);
  box(milk,door,2.589,front+.297,4.81,.026,.121,'bulb');
  pool(door,-8.74,4.2,3.45);pool(19.35,-7.59,1.71,1.72);
}

export function taoyuan(scene,world,light,seats,planting,random){
  const k=peachKit(scene,world,light,seats,random);
  gateway(k);landscaping(k,planting);
  bingwenHall(k);academyExterior(k);
  return k.finish();
}
