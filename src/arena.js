import * as T from 'three';
import {studio,print,half} from './term-art.js';
import {pi,V} from './academy-kit.js';
import {daylightRoom,glow,plaque} from './campus-rooms.js';
import {title,sans} from './lettering.js';

const blue=0x205490,orange=0xf4902d,iron=0x293b49,silver=0xbcc6cb,ivory=0xe5e4d9,red=0x9e3531;
function court(k){
  const c=document.createElement('canvas');c.width=2048;c.height=1280;
  const g=c.getContext('2d');g.translate(1024,640);g.scale(42,42);
  for(let j=-84;j<84;j++)for(let i=-12;i<12;i++){
    const x=i*2.31+(j%4)*.51,y=j*.19;
    g.fillStyle=`hsl(${33+k.rand()*5} 57% ${65+k.rand()*11}%)`;g.fillRect(x,y,2.32,.2);
    g.fillStyle='#7f5b3326';g.fillRect(x,y,2.31,.012);g.fillRect(x,y,.013,.19);
    for(let a=0;a<4;a++)g.fillRect(x+.34*k.rand(),y+.186*k.rand(),k.rand()*1.86,.007);
  }
  function circle(x,z,r,from=0,to=pi*2){g.beginPath();g.arc(x,z,r,from,to);g.stroke()}
  g.lineWidth=.058;g.strokeStyle='#fffdeb';g.strokeRect(-14,-7.5,28,15);
  g.strokeStyle='#20657b';g.lineWidth=.073;g.strokeRect(-14.1,-7.6,28.2,15.2);g.fillStyle='#23577c';g.fillRect(-.031,-7.5,.062,15);
  for(const s of [-1,1]){
    g.save();g.scale(s,1);g.fillStyle='#307c94';g.fillRect(8.2,-2.45,5.8,4.9);
    g.strokeStyle='#fff9e7';g.strokeRect(8.2,-2.45,5.8,4.9);circle(8.2,0,1.8);circle(12.425,0,1.25,half,3*half);
    circle(12.425,0,6.75,1.85,2*pi-1.85);
    g.fillStyle='#fff9ef';for(const d of [-1,1])g.fillRect(10.52,6.49*d-.035,3.5,.07);
    g.restore();
  }
  g.beginPath();g.arc(0,0,1.86,0,pi*2);g.fillStyle='#1c5864';g.fill();g.strokeStyle='#fff6dc';circle(0,0,1.83);circle(0,0,1.58);
  g.save();g.scale(.01,.01);g.fillStyle='#fff4ce';title(g,'东南大学',0,0,272,71);title(g,'SOUTHEAST UNIVERSITY',0,60,221,16,1,sans,600);g.restore();
  for(const d of [-1,1]){
    g.save();g.rotate(d>0?0:pi);g.fillStyle='#205170';g.fillRect(-14,7.61,28,1.63);
    g.scale(.01,.01);g.fillStyle='#fff7df';title(g,'SOUTHEAST UNIVERSITY',0,843,1930,79,15,sans,700);g.restore();
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const slab=new T.Mesh(new T.PlaneGeometry(c.width/42,c.height/42),new T.MeshStandardMaterial({map,roughness:.4}));
  slab.name='枫木主赛场';slab.rotation.x=-half;slab.position.y=.011;slab.receiveShadow=true;k.group.add(slab);
  const {box,part,pipe,solid}=k;
  for(const s of [-1,1]){
    box(blue,16.82*s,.631,0,2.98,1.235,1.65,'paint',true);
    box(0xf4f5ec,16.8*s,1.28,0,2.68,.16,1.69);
    for(const d of [-1,1]){
      pipe(iron,[16.36*s,1.32,.61*d],[15.05*s,3.54,.42*d],.134);
      pipe(iron,[17.75*s,1.27,.61*d],[15.05*s,3.54,.42*d],.089);
      pipe(iron,[15.12*s,3.56,.42*d],[12.81*s,3.51,.42*d],.118);
      box(ivory,12.81*s,3.48,d*.892,.065,1.059,.043);
      box(ivory,12.78*s,3.268,d*.291,.064,.449,.041);
    }
    solid(15.73*s,2.22,0,.62,2.1,1.35);box(0x80bccc,12.81*s,3.48,0,.042,1.064,1.8,'glass');
    for(const y of [2.965,4.008])box(ivory,12.796*s,y,0,.067,.052,1.815);
    for(const y of [3.05,3.485])box(ivory,12.788*s,y,0,.061,.043,.616);
    const x=s*12.427;
    part('hoop','paint',0xed591f,x,3.05,0,.235,.235,.927,new T.Quaternion().setFromAxisAngle(V(1,0,0),half));
    for(let j=0;j<14;j++){
      const a=j*pi/7;
      for(const d of [-1,1])pipe(ivory,[x+.228*Math.cos(a),3.049,.228*Math.sin(a)],[x+.133*Math.cos(a+d*.71),2.637,.133*Math.sin(a+d*.71)],.005,'paint');
    }
    box(iron,12.91*s,4.341,0,.19,.581,.782);
    k.sign('24','',12.8*s,4.34,0,.67,.53,-s*half,'modern','#ff8845');
  }
}

const lettering=['11111011111010001','10000010000010001','10000010000010001','11111011110010001','00001010000010001','00001010000010001','11111011111011111'];
function stands(k){
  const {box,solid}=k;
  // Seat backs and cushions are instanced. The collision surface is one solid per bank.
  for(const d of [-1,1]){
    for(let i=0;i<16;i++){
      const z=(13.89+i*.78+(i>=6?1.37:0))*d,y=.16+i*.493+(i>=6?1.45:0);
      const width=53-i*.29;
      if(d===1&&i<11){
        for(const s of [-1,1])box(i<6?0x787f82:0x9c9b96,s*(width/4+1.88),y-.36,z,width/2-3.76,.73,.872,'paint',false,0,false);
      }else box(i<6?0x787f82:0x9c9b96,0,y-.36,z,width,.73,.872,'paint',false,0,false);
      for(let n=-42;n<=42;n++){
        const x=n*.593;
        const aisle=i<6?Math.abs(n)%12>9:Math.abs(n)>17&&(Math.abs(n)-18)%12<2;
        if(Math.abs(x)>width/2-.28||aisle||d===1&&Math.abs(x)<3.7&&i<11)continue;
        const col=Math.floor((n+17)/2),row=14-i;
        const seat=d===-1&&lettering[row]?.[col]==='1'?orange:i<6?0x2877ae:blue;
        box(seat,x,y+.346,z,.499,.13,.448,'paint',false,0,false);
        box(seat,x,y+.564,z+d*.205,.513,.532,.094,'paint',false,0,false);
        if(i<6&&n%2===0)box(iron,x,y+.155,z,.126,.32,.12,'metal',false,0,false);
      }
    }
    for(const side of [-1,1]){
      const end=d>0?3.76:0;
      solid(side*(26+end)/2,3.27,d*20.46,26-end,6.54,13.78);
      box(0x29475a,side*(26+end)/2,.665,d*13.446,26-end,1.29,.28);
      box(ivory,side*12.9,3.58,d*18.38,25.78,1.11,.179);
      box(iron,side*12.9,4.34,d*18.38,25.78,.075,.114,'metal');
      for(let n=0;n<19;n++)box(iron,side*(n*1.39+.3),3.95,d*18.38,.049,.82,.07,'metal');
      for(let n=0;n<12;n++){
        const a=(n+.5)*half/12,x=side*(21.68+11.22*Math.cos(a)),z=d*(10.87+14.63*Math.sin(a));
        box(0xa3a19a,x,5.24,z,2.2,10.48,.43,'paint',false,Math.atan2(side*Math.cos(a),d*Math.sin(a)),false);
      }
    }
    for(const h of [2.6,8.7,14.8])box(silver,0,h,d*28.31,59,.225,.31);
    box(0xbfbdb2,0,12.46,d*28.73,68,24.92,.37);
    box(0x294c63,d*30.38,5.84,0,.47,11.68,43);
    box(0xd5d7d0,d*30.61,17.75,0,.52,14.26,57.63);
    solid(d*27.29,4.5,0,.41,9,39);
    for(let i=-10;i<=10;i++){
      box(0x937653,d*29.81,9.61,i*1.59,.91,18.86,.177,'wood');
      box(0x4d6975,i*2.92,13.09,28.45*d,2.75,3.69,.185);
      box(0x86acbf,i*2.92,13.28,28.32*d,2.59,3.21,.084,'light',false,0,false);
      for(const y of [12.48,13.28,14.08])box(iron,i*2.92,y,28.26*d,2.63,.041,.054,'metal');
    }
    const a=-d*half;
    box(0x123647,d*26.76,1.87,0,.28,3.74,33.6,'paint',true);
    box(0x14222d,d*28.42,9.03,0,.44,6.41,12.26);
    const screen=print(k.group,d*28.18,9.03,0,11.78,6.04,a,()=>{},768);
    let stamp='';k.anim.push((t,state)=>{
      const now=[Math.floor(state.hour),Math.floor(state.hour*60)%60].map(n=>String(n).padStart(2,'0')).join(':');
      if(now===stamp)return;stamp=now;
      screen.draw((g,h)=>{
        g.fillStyle='#101e2c';g.fillRect(0,0,1000,h);g.fillStyle='#a62534';g.fillRect(0,0,1000,113);
        g.fillStyle='#fff9d9';title(g,'东南大学',500,55,399,85);title(g,'九 龙 湖   ·   体 育 馆',500,186,749,59,1,sans,550);
        g.fillStyle='#ffcc68';title(g,now,500,321,883,151,6,'monospace',700);g.fillStyle='#a0d8df';title(g,'SOUTHEAST UNIVERSITY',500,453,824,35,5,sans,600);
      });
    });
    for(const x of [-19.3,19.3]){
      box(red,x,4.53,d*18.023,6.25,1.23,.11);
      k.sign(x<0?'止于至善':'东南大学','',x,4.53,d*17.94,5.4,1.06,d>0?pi:0);
    }
  }
  box(0x253b48,0,3.42,21.19,7.64,6.84,.37,'paint',true);
  for(const d of [-1,1])box(0x65828a,d*1.17,1.641,20.93,2.24,3.28,.11);
  plaque(k,'南门出口','EXIT',0,3.89,20.901,5.81,1.02,tealBlue,pi);
  for(const x of [-5.5,5.5])for(let i=0;i<14;i++){
    const u=x+.691*i*Math.sign(x);
    box(blue,u,.449,12.33,.584,.14,.54);box(blue,u,.734,12.594,.601,.64,.109);
    box(iron,u,.235,12.33,.078,.47,.472,'metal');solid(u,.49,12.33,.59,.98,.495);k.sit(u,12.33,0);
  }
}
const tealBlue=0x155472;
function equipment(k){
  const {box,pipe,part,solid}=k;
  const x=20,z=10.34;
  solid(x,.615,z,2.49,1.23,1.023);
  for(const d of [-1,1]){
    for(const e of [-1,1]){
      pipe(iron,[x+1.18*d,.138,z+.463*e],[x+1.18*d,1.2,z+.463*e],.027);
      part('disk','paint',iron,x+1.18*d,.099,z+.463*e,.189,.086,.189,new T.Quaternion().setFromAxisAngle(V(1,0,0),half));
    }
    for(const h of [.19,.53,.874,1.199]){
      box(silver,x,h,z+d*.463,2.41,.038,.038,'metal');box(silver,x+1.18*d,h,z,.039,.038,.951,'metal');
    }
    for(let j=-7;j<=7;j++)box(iron,x+j*.149,.688,z+d*.462,.016,1.02,.016,'metal');
  }
  box(iron,x,.186,z,2.38,.061,.942,'metal');
  for(let i=-3;i<=3;i++)for(let j=-1;j<=1;j++)for(let l=0;l<3;l++){
    const u=x+.318*i,v=z+.284*j,y=.36+l*.309;
    part('globe','paint',l===1?0xb85824:0xce682d,u,y,v,.302,.302,.302,0,false);
    for(const a of [0,half])part('hoop','paint',0x361e14,u,y,v,.15,.15,.352,new T.Quaternion().setFromAxisAngle(V(1,0,0),a),false);
  }
  for(const s of [-1,1]){
    box(iron,s*10.57,.5,-11.42,7.54,1,.914,'metal',true);
    box(0xe6dbc0,s*10.57,1.03,-11.42,7.67,.087,.99);
    k.sign('东南大学','SOUTHEAST UNIVERSITY',s*10.57,.53,-10.95,4.42,.775);
    for(let j=-3;j<=3;j++){
      k.cylinder(0x55869b,s*10.57+j,1.183,-11.44,.077,.231);k.cylinder(ivory,s*10.57+j,1.31,-11.44,.05,.032);
    }
  }
}
function roof(k){
  const {box,pipe}=k;
  box(0x414c54,0,24.82,0,70,.44,60,'paint',false,0,false);
  for(let j=-10;j<=10;j++){
    const x=j*3.19;
    for(let n=-9;n<9;n++){
      const h=u=>22.41-.034*x*x*.06-.048*u*u;
      pipe(silver,[x,h(n),n*3.18],[x,h(n+1),(n+1)*3.18],.106,'paint');
      pipe(iron,[x,h(n)+1.45,n*3.18],[x,h(n+1)+1.45,(n+1)*3.18],.142,'paint');
      pipe(silver,[x,h(n)+(n%2?0:1.45),n*3.18],[x,h(n+1)+(n%2?1.45:0),(n+1)*3.18],.063,'paint');
      if(j!==10)pipe(silver,[x,h(n),n*3.18],[x+3.19,h(n),n*3.18],.104,'paint');
    }
    if(j%2===0)for(const d of [-1,1])for(const z of [5.2,13.7]){
      pipe(iron,[x,16.08,z*d],[x,21.98,z*d],.048);box(iron,x,16.27,z*d,2.77,.53,1.01);
      for(let i=-1;i<=1;i++)box(glow,x+i*.87,15.99,z*d,.759,.072,.869,'light');
    }
  }
}
export function arena(world,seats,id){
  const k=studio(world,seats,id,daylightRoom(41));
  k.box(0x276e78,0,-.143,0,59,.286,45,'paint',true);
  court(k);stands(k);roof(k);equipment(k);return k.finishRoom();
}
