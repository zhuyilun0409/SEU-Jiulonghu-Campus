import * as T from 'three';
import {pattern,cloth,trim,sides,gold,brass,porcelain,ink,tau} from './forms.js';

const {abs,sin,cos,PI,pow}=Math;
const {smoothstep:s,lerp}=T.MathUtils;
const milk=0xefe9dc;
const weave=(a,b,q)=>a.map((x,i)=>lerp(x,b[i],q));
function sample(rows,y){
  if(y<=rows[0][0])return rows[0];
  for(let j=1;j<rows.length;j++){
    const a=rows[j-1],b=rows[j];
    if(y<=b[0])return weave(a,b,(y-a[0])/(b[0]-a[0]));
  }
  return rows.at(-1);
}

// Centre front, side seams and back have separate clearances. All decorations
// follow the actual pattern, so an open lapel and the pin on top bend together.
function bodice(f,kind){
  const suit=kind==='suit',jacket=kind==='varsity';
  // Ease at the side seam is different from sleeve ease. The cap sits
  // below the collarbone and slopes continuously into the deltoid.
  const pad=jacket?6:0;
  const chest=f?124:143,waist=f?105:122,shoulder=f?130:147;
  const hip=f?146:151,hem=suit?886:jacket?935:932;
  const rows=[
    [hem,hip+(suit?12:0),suit?117:111,4],[hem+11,hip+(suit?10:1),suit?117:112,4],
    [997,(f?132:140)+pad,105+pad,2],[1056,waist+9+pad,95+pad,0],
    [1121,waist+pad,90+pad,-2],[1188,waist+6+pad,95+pad,-4],
    [1244,chest-6+pad,(f?106:100)+pad,f?-9:-4],[1291,chest+pad,(f?109:103)+pad,f?-11:-5],
    [1331,chest+3+pad,101+pad,f?-8:-4],[1371,shoulder+pad,90+pad,-4],
    [1396,shoulder+pad,83+pad,-3],[1412,shoulder-3+pad,77+pad,-2],
    [1425,shoulder-19+pad,68+pad,0],[1442,f?82:89,59,1],
    [1454,f?55:59,49,2],[1461,f?34:41,36,2]
  ];
  const power=suit?.88:.94;
  const depth=(x,y,side=-1)=>{
    const [,rx,rz,cz]=sample(rows,y);
    const along=pow(Math.max(0,1-pow(Math.min(1,abs(x)/rx),2/power)),power/2);
    return cz+side*rz*along;
  };
  return {f,suit,jacket,kind,rows,power,depth,hem};
}
function surface(b){
  const top=(x,y,r=0)=>[x,y,b.depth(x,y)-r];
  const back=(x,y,r=0)=>[x,y,b.depth(x,y,1)+r];
  return {top,back};
}
function body(k,b,number){
  const {f,suit,jacket,rows,power,hem}=b;
  const {ring,line,ball,panel}=k,{top,back}=surface(b);
  ring(cloth(),rows,{n:48,round:power,steps:2,open:true,shape:(p,a)=>{
    const t=(p[1]-hem);
    const ripple=sin(9*a+.024*t)+.35*sin(17*a-.014*t);
    const drape=s(t,6,50)*(1-s(t,105,256));
    p[2]+=drape*ripple*(jacket?2.2:1.15)*cos(a);
    if(!suit)p[1]-=s(p[1],1365,1454)*pow(Math.max(0,cos(a)),2)*(jacket?27:14);
    if(suit&&cos(a)>0)p[1]+=31*(1-s(t,0,93))*(1-s(abs(p[0]),0,42));
  }});
  // Narrow edge binding around the neck, including the nape under long hair.
  if(suit){
    // A turned shirt collar. The stand is tall at the nape and opens in
    // front at the tie knot. Leave a little ease when the head turns.
    const r=f?.852:1;
    ring(milk,[[1446,70*r,64,0],[1461,58*r,53,1],[1479,51*r,48,2],
      [1481,50*r,47,2],[1481,40*r,38,2]],{n:44,steps:1,open:true,shape:(p,a,t)=>{
        const cut=pow(Math.max(0,cos(a)),3);
        p[1]-=cut*lerp(5,27,s(t,0,.51));
      }});
    tailoring(k,b);
    return;
  }
  // Ribbed collar. Drop the front arc to expose the base of the neck.
  const collar=(color,profile)=>ring(color,profile,{n:48,steps:1,open:true,shape:(p,a)=>{
    p[1]-=(jacket?30:16)*pow(Math.max(0,cos(a)),2);
    if(f)p[0]*=.91;
  }});
  collar(trim(),[[1433,80,70,0],[1440,78,68,0],[1453,68,59,0],[1463,60,53,1],
    [1465,56,51,1],[1466,41,38,2],[1459,39,37,2]]);
  collar(jacket?milk:porcelain,[[1451,71,62,0],[1456,67,59,0]]);
  if(jacket)collar(cloth(),[[1457,66,58,0],[1462,62,55,1]]);
  for(const d of sides){
    const stripe=(c,start,end,dx,w,layer=3)=>{
      panel(c,2,17,(u,v)=>{
        const y=lerp(start,end,v),x=d*(sample(rows,y)[1]*dx+w*(u-.5));
        return top(x,y,layer);
      },d<0);
    };
    if(jacket){
      line(trim(),3,[top(92*d,1044,4),top(76*d,1017,4),top(58*d,984,4)]);
      line(milk,4,[top(93*d,1048,7),top(77*d,1021,7),top(59*d,988,7)]);
    }else{
      stripe(trim(),hem+2,1360,.84,24,4);
      stripe(porcelain,hem+6,1359,.724,4,5.6);
      for(let j=0;j<2;j++){
        const a=1358+j*16;
        const path=[top(52*d,a+58,6),top(71*d,a+33,6),top(94*d,a+17,6),top(110*d,a+3,6)];
        line(j?porcelain:trim(),j?2.7:5.2,path);
      }
    }
  }
  if(jacket){
    const r=f?151:155;
    ring(trim(),[[929,r-4,110,5],[933,r,116,4],[970,r,117,4],[974,r-5,111,4]],{round:.91,n:48,steps:1,open:true});
    for(const y of [942,956])ring(milk,[[y,r+2,119,4],[y+4,r+2,119,4]],{n:48,round:.91,steps:1,open:true});
    panel(trim(),2,24,(u,v)=>top(18*(u-.5),lerp(973,1414,v),5));
    for(let i=0;i<7;i++){
      const y=1004+i*63;
      ball(ink,top(0,y,7),[7.9,7.9,4]);ball(gold,top(0,y+1,9),[6.1,6.1,3.5]);
    }
    // Two layers of chenille embroidery on the left breast.
    const letter=[[84,1337],[84,1284],[56,1284]];
    for(const [color,r,t] of [[ink,10,5],[milk,6.3,9]]){
      for(let i=1;i<letter.length;i++)line(color,r,[top(...letter[i-1],t),top(...letter[i],t)]);
      line(color,r,[top(71,1336,t),top(97,1336,t)]);
      line(color,r,[top(86,1284,t),top(90,1284,t)]);
    }
    ball(gold,top(57,1306,8),[5,5,3.1]);
    // A collegiate arch and waves on the back.
    for(let j=0;j<3;j++){
      const pts=Array.from({length:13},(_,i)=>back((i-6)*14,1214-j*14+6*sin(i*.8-j*.35),6));
      line(j===2?gold:milk,3.6,pts);
    }
    for(let j=0;j<2;j++){
      const a=62-j*17;
      line(milk,4,Array.from({length:13},(_,i)=>back(a*cos(i*PI/12),1233+a*sin(i*PI/12),6)));
    }
    for(const x of [-23,0,23])line(gold,3,[back(x,1233,5),back(x,1252,5)]);
  }else{
    // Reflective chevrons and an embroidered crest.
    for(const d of sides){
      line(porcelain,4,[back(0,1298,5),back(d*68,1335,5),back(d*104,1384,5)]);
    }
    // Centre zip and pull. Follow the same front curve as the jacket.
    panel(trim(),2,32,(u,v)=>top(11*(u-.5),lerp(hem+1,1423,v),6));
    panel(0xb6bdc6,2,32,(u,v)=>top(2.4*(u-.5),lerp(hem+2,1425,v),7));
    ball(ink,top(0,1381,10),[6.3,9,4]);
    ball(porcelain,top(0,1381,12),[3.3,6,3]);
    for(const d of sides){
      line(trim(),3,[top(d*62,995,4),top(d*81,1022,4),top(d*98,1055,4)]);
    }
    // The ordinary jacket and the keeper keep 01. Match shirts share
    // the same cut, but the front two have distinct pressed-tape numbers.
    for(const [x,y,r] of [[-31,1232,number===11?1:0],[31,1232,number===7?7:1]]){
      if(r===7){
        line(porcelain,6,[back(x-24,y+43,6),back(x+21,y+43,6),back(x-11,y-45,6)]);
      }else if(!r)line(porcelain,6,Array.from({length:24},(_,i)=>back(x+21*cos(i*tau/24),y+43*sin(i*tau/24),6)),true);
      else{
        line(porcelain,6,[back(x-18,y+28,6),back(x,y+43,6)]);
        line(porcelain,6,[back(x,y+47,6),back(x,y-48,6)]);
      }
    }
    for(let j=0;j<3;j++)line(porcelain,2.8,[top(54+j*12,1321,4),top(65+j*12,1330+j*5,4)]);
  }
}
function tailoring(k,b){
  const {ring,line,ball,panel}=k,{f,hem}=b,{top,back}=surface(b);
  // Shirt, placket and diagonal tie under separate shaped lapels.
  const panelAt=(color,rows,elevation)=>{
    for(let j=1;j<rows.length;j++){
      const a=rows[j-1],b=rows[j];
      panel(color,8,Math.max(2,Math.ceil(abs(a[0]-b[0])/16)),(u,v)=>{
        const [y,l,r,z=0]=weave(a,b,v);
        return top(lerp(l,r,u),y,elevation+z);
      },a[1]>a[2]);
    }
  };
  panelAt(milk,[[1174,-3,3],[1300,-42,42],[1386,-72,72],[1442,-62,62],[1461,-43,43],[1464,-34,34]],5);
  panelAt(porcelain,[[1198,-3,3],[1433,-4,4]],7);
  if(!f){
    panelAt(0x763043,[[1191,-2,2],[1232,-17,17],[1300,-21,21],[1409,-13,13]],10);
    for(let i=0;i<3;i++){
      const y=1298+i*35;
      line(i===2?gold:0xd9988d,1.7,[top(-15,y+12,13),top(15,y-7,13)]);
    }
    panelAt(0x903349,[[1405,-13,13],[1436,-25,25],[1453,-17,17],[1456,-5,5]],13);
    line(0x581c33,1.4,[top(-11,1406,13),top(0,1404,14),top(11,1406,13)]);
    line(0xb95d65,1.3,[top(-10,1419,14),top(-14,1430,15),top(-12,1440,15)]);
    line(gold,3,[top(-14,1263,12),top(14,1263,12)]);
  }
  for(const d of sides){
    const mirror=rows=>rows.map(([y,x,z,h=0])=>[y,d*x,d*z,h]);
    // The two collar leaves roll forward and finish just above the lapels.
    const leaf=mirror([[1388,34,35],[1424,17,61],[1440,f?6:13,64],[1453,f?0:5,58,1],[1461,17,51,6],[1473,33,44,11]]);
    const crease=(i,u,v,offset=0)=>{
      const [y,l,r,z]=weave(leaf[i-1],leaf[i],v);
      const x=lerp(l,r,u),rise=s(y,1446,1474);
      const edge=lerp(b.depth(x,y)-17-z,-39+17*u,rise)-3.5*sin(PI*u);
      return [x,y,edge-offset];
    };
    for(let i=1;i<leaf.length;i++){
      panel(porcelain,6,6,(u,v)=>crease(i,u,v),d<0);
      line(0xc1afb1,1.2,Array.from({length:5},(_,j)=>crease(i,0,j/4,.6)));
    }
    if(f){
      panelAt(0x82263f,mirror([[1323,37,42],[1339,12,45],[1406,2,20]]),12);
      ball(0x802642,top(d*28,1403,22),[31,19,9],[.12,d*.15,-d*.22]);
      line(0xb95d65,2.1,[top(d*11,1401,31),top(d*33,1404,32),top(d*50,1410,27)]);
    }
    const lapel=mirror([[1161,0,1],[1268,25,54],[1368,53,116],[1388,59,89],[1414,65,118],[1444,62,84],[1454,55,62]]);
    panelAt(cloth(1.28),lapel,9);
    for(let i=1;i<lapel.length;i++){
      const [a,x,l]=lapel[i-1],[c,y,r]=lapel[i];
      const seam=(u,v)=>Array.from({length:6},(_,j)=>top(lerp(u,v,j/5),lerp(a,c,j/5),10));
      line(trim(.82),1.6,seam(l,r));
      line(cloth(.60),1.5,seam(x,y));
    }
    // Pocket flap, lower front dart and side seam.
    panelAt(cloth(.84),mirror([[991,60,114],[1002,58,116],[1026,58,116]]),5);
    line(ink,1.5,[top(58*d,1028,6),top(89*d,1028,6),top(115*d,1028,6)]);
    const path=Array.from({length:10},(_,i)=>back(d*(58+1.2*i),921+i*52,3));
    line(cloth(.64),1.15,path);
  }
  if(f){
    ball(brass,top(0,1404,28),[13,17,6]);
    ball(gold,top(0,1405,30),[12,15,5]);
    ball(0x288778,top(0,1406,34),[8,11,4]);
  }
  line(trim(),1.6,Array.from({length:11},(_,i)=>top(-11,926+i*23,5)));
  for(const y of [1076,1156]){
    ball(ink,top(-4,y,6),[9,9,5]);ball(0x9f7244,top(-4,y+1,9),[6.9,6.9,3.3]);
    ball(gold,top(-5,y+3,11),[4.4,2,1.5]);
  }
  panelAt(milk,[[1288,75,106],[1305,84,102],[1317,94,96]],7);
  panelAt(cloth(.78),[[1279,70,110],[1290,69,111]],9);
  ball(gold,top(75,1371,12),[8,8,4]);ball(0x2d8473,top(75,1371,15),[5,5,3]);
}

function sleeves(k,b){
  const {f,suit,jacket}=b,sport=b.kind==='sport';
  k.part('arm');
  for(const d of sides){
    const quaternion=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),-d*PI/2);
    // Heights are measured from the arm's axis. A lower, sloping cap and
    // a little more space over the elbow keep the sleeve from ballooning.
    const depth=f?.895:1,across=f?.868:1;
    const ease=jacket?4:sport?2:0;
    const sleeve=(color,rows,ripple=0)=>{
      const data=rows.map(([x,r,rz,z=-5,y=1398])=>[x,r*across,rz*depth,z,d*(1400-y)]);
      k.ring(color,data,{n:28,quaternion,position:[0,1400,0],open:true,shape:(p,a)=>{
        const pinch=sin(p[1]*.078+1.8*cos(a))+.33*sin(5*a+.018*p[1]);
        const fold=pinch*ripple*s(p[1],245,340)*(1-s(p[1],468,569));
        p[0]+=sin(a)*fold;p[2]-=cos(a)*fold;
      }});
    };
    const tone=jacket?milk:cloth();
    const profile=[
      [83,24,36,-1,1397],[107,31,50,-2,1396],[134,37+ease*.2,58+ease,-3,1390],
      [155,44+ease*.6,62+ease,-3,1389],[183,48+ease,60+ease,-3,1395],
      [217,48+ease,55+ease,-4,1397],[266,45+ease,49+ease,-5,1396],
      [320,41+ease,45+ease,-4,1396],[346,39+ease,43+ease,-3,1396],
      [371,40+ease,43+ease,-1,1395],[392,41+ease,44+ease,-2,1395],
      [429,41+ease,44+ease,-6,1394],[463,39+ease,42+ease,-10,1394],
      [517,35+ease,39+ease,-16,1393],[553,33+ease,36+ease,-20,1393],
      [573,33+ease,36+ease,-22,1393],suit?[600,32,35,-24,1393]:[580,31,35,-22,1393]
    ];
    sleeve(tone,profile,jacket?2.05:suit?.88:1.46);
    const band=(col,start,end,r=1.8)=>{
      const follow=x=>{
        const [,h,w,z,y]=sample(profile,x);
        return [x,h+r,w+r,z,y];
      };
      sleeve(col,[follow(start),follow(end)]);
    };
    if(jacket){
      band(trim(),231,245);
      band(cloth(),254,264);
    }
    if(suit){
      sleeve(cloth(),[[600,32,35,-24,1393],[601,29,32,-24,1393],[597,25,28,-24,1393]]);
      sleeve(milk,[[592,28,31,-23,1393],[615,28,31,-24,1393],[616,18,24,-24,1393]]);
      for(let i=0;i<3;i++){
        const x=d*(580-i*14),z=-21+(35+1.4*i)*depth;
        k.ball(0x34405c,[x,1393,z],[5.6,5.6,3.5]);
        k.ball(brass,[x,1394,z+2.6],[2.3,2.2,1.5]);
      }
    }else{
      sleeve(trim(),[[580,31,35,-22,1393],[583,32,36,-22,1393],
        [612,29,33,-24,1393],[617,28,32,-24,1393],[618,18,24,-24,1393]]);
      for(const i of (jacket?[0,1]:[0]))sleeve(porcelain,[
        [588+i*13,33-i,37-i,-22-i,1393],[592+i*13,32.5-i,36.5-i,-22-i,1393]
      ]);
    }
    if(sport){
      // Sew a narrow inlay directly along the outer sleeve. Use the
      // same sections as the cloth so it follows the bending elbow.
      const tape=(color,a,b,lift)=>{
        const start=4;
        k.panel(color,3,2*(profile.length-start-1),(u,v)=>{
          const t=v*(profile.length-start-1),i=Math.min(Math.floor(t),profile.length-start-2);
          const [x,r,rz,z,y]=weave(profile[start+i],profile[start+i+1],t-i);
          const angle=lerp(a,b,u);
          return [d*x,y+(r*across+lift)*cos(angle),z-(rz*depth+lift)*sin(angle)];
        },d>0);
      };
      tape(trim(),-.20,.28,2.4);
      tape(porcelain,-.12,-.015,3.5);
      tape(porcelain,.098,.203,3.5);
    }
  }
}

function dressShoes(k){
  k.part('shoe');
  for(const d of sides){
    const x=d*50;
    const section=(color,rows,round=.76)=>k.ring(color,rows.map(([y,w,l,z])=>[y,w,l,z,x]),{round,n:32});
    const dark=0x231e26;
    section(dark,[[1,45,120,-39],[4,49,127,-39],[18,49,127,-39],[23,46,125,-39]]);
    section(0x72513e,[[16,49.8,127.6,-39],[20,49.6,127.6,-39]]);
    section(0x302a33,[[20,48,126,-39],[39,48,125,-39],[56,46,111,-27],
      [73,43,82,-4],[92,39,60,16],[108,37,52,25],[126,36,44,32]],.84);
    k.line(0x504048,1.6,[[x-46,29,-115],[x-33,51,-121],[x,60,-123],[x+33,51,-121],[x+46,29,-115]]);
    for(let i=0;i<4;i++){
      const y=71+6*i,z=-82+12*i;
      k.line(0x171923,2.2,[[x-19,y-3,z],[x,y+2,z+4],[x+19,y-1,z+5]]);
      for(const e of sides)k.ball(brass,[x+e*19,y-3,z+2],[3.1,1.8,2.6]);
    }
  }
}
export function garment(skeleton,f,kind,number=1){
  const k=pattern(skeleton),b=bodice(f,kind);
  body(k,b,number);
  const count=k.count;
  sleeves(k,b);
  if(b.suit)dressShoes(k);
  const g=k.finish();
  // The hem slides over the moving thigh instead of being pulled into it.
  // Two relative shapes are shared by every instance of this pattern.
  const p=g.attributes.position;
  g.morphTargetsRelative=true;
  g.morphAttributes.position=sides.map(d=>{
    const delta=new T.BufferAttribute(new Float32Array(p.count*3),3);
    const hem=b.hem*.001;
    for(let j=0;j<count;j++){
      const x=p.getX(j),y=p.getY(j),z=p.getZ(j);
      if(y>1.193||z>.071)continue;
      const side=s(x*d,-.071,.071),up=1-s(z,-.076,.083);
      const lift=(1.063-hem)*side*up*Math.max(0,(1.193-y)/(1.193-hem));
      delta.setXYZ(j,x*lift*.25,lift,-lift*.068);
    }
    return delta;
  });
  return g;
}
