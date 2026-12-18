import {coveLength,shoreAt,swimSites} from './cove-line.js';
import {thickets} from './waterside-trees.js';
import {onCrossing} from './lake-bridge.js';
import {lightMode} from './web-bridge.js';

const tau=2*Math.PI;
const padBeds=[
  // The sheltered inside corners in the nadir strip. Keep the two runs on
  // the east side open so the reflection of the western stacks reads clearly.
  [-197.8,-26.71,1.48,3],[-194.8,-14.33,1.34,4],[-193.26,-6.5,1.77,4],
  [-213.34,-5.2,1.12,4],[-214.61,13.78,1.71,5],[-227.03,23.44,1.27,3],
  [-177.27,-48.7,1.02,2],[-172.71,98.54,3.56,8],[-187.14,98.35,2.27,6],
  [-224.16,63.19,2.63,7],[-229.41,72.97,2.11,4],[-143.91,79.43,1.27,4]
];

export function plantCove(ctx){
  const {place,water,random,report}=ctx;
  const angle=()=>random()*tau;
  const stone=[0xdbd0c0,0xfff7e7,0xd2d6bd,0xf7f4ed,0xc1c7b8];
  const meadow=[0xffffd9,0xb7d6ab,0xe6ec99,0xfaffd8,0xfad793];
  const choose=list=>list[Math.floor(list.length*random())];
  const sparse=lightMode;
  function flower(x,z,scale){
    if(!water.contains(x,z)||onCrossing(x,z))return;
    place('pads',[x,-1.029,z],angle(),scale,78+random()*32,choose(meadow));
    if(random()>.431)return;
    place('bloom',[x,-1.008,z],angle(),scale*(.81+.33*random()),55);
  }
  for(const [x,z,r,n] of padBeds)for(let i=0;i<n;i++){
    const a=2.4*i,rad=r*Math.sqrt((i+.25)/n);
    flower(x+rad*Math.cos(a),z+rad*Math.sin(a),.68+.67*random());
  }
  // d is arclength, so neither tight bends nor long straight sections
  // change the perceived density or displace the swimming gaps.
  for(let d=2.7;d<coveLength-1.6;d+=.41+random()*.75){
    const q=shoreAt(d),{x,z,nx,nz}=q;
    if(onCrossing(x,z))continue;
    const gap=q.gap;
    const lush=.52+.31*Math.cos(.144*d+.55)+.19*Math.sin(.573*d)+.17*Math.cos(.089*d);
    const front=(u,y,l=0)=>[x+nx*u+nz*l,y,z+nz*u-nx*l];
    const yaw=Math.atan2(nx,nz);
    if(gap<2.15)continue;
    // Lenses of large rock alternate with grass shelves and exposed earth.
    const shelf=.46+.27*Math.cos(.281*d)+.23*Math.sin(.577*d)+.21*random();
    if(shelf>.335){
      const w=.412+.57*random(),h=.49+.51*random();
      const y=-.23-.42*random();
      const kind='rock'+Math.floor(random()*3);
      place(kind,front(.024,y),yaw+.44*random(),[w,h,.61+.34*random()],109,choose(stone));
      if(!sparse&&random()<.65)place('rock1',front(-.273,-.868,.29),angle(),[.31+.41*random(),.484,.594],61,choose(stone));
      if(!sparse&&random()<.43)place('rock2',front(.49,-.087,.226),angle(),[.14+.35*random(),.254,.31],42,choose(stone));
    }
    if(lush>.13&&(!sparse||random()>.38)){
      const scale=.52+.51*random();
      const d0=.42+random()*.35;
      place('sedge',front(d0,-.052),angle(),[1.226*scale,scale,1.18*scale],63,choose(meadow));
    }
    if(lush<.53)continue;
    const size=.692+.586*random();
    place(random()<.18?'iris':'rush',front(.526+random()*.31,-.059),angle(),size,76,choose(meadow));
    if(lush>.71&&random()>.23){
      place('rush',front(-.26-.598*random(),-1.165),angle(),size*1.341,75,choose(meadow));
      if(!sparse)place('sedge',front(1.016,.006),angle(),size*1.56,52,choose(meadow));
    }
    if(!sparse&&random()<.103)flower(...front(-1.57-random()*1.83,0).filter((_,j)=>j!==1),.89+random()*.364);
  }
  // Scale the same bevelled stones down to a wetted shingle strip. Use
  // independent offsets so the next bed of reeds keeps its seeded layout.
  for(const site of swimSites){
    const n=sparse?9:17;
    for(let j=0;j<n;j++){
      const t=j/(n-1),p=shoreAt(site+(t-.5)*4.65);
      const d=site+3.827*j;
      const r=.083+.057*(1+Math.cos(d*2.751))+.143*(2*t-1)**2;
      const y=-.947+.047*Math.sin(d);
      const at=(x,h)=>[p.x+x*p.nx,h,p.z+x*p.nz];
      place('rock'+(j%3),at(.04+.056*Math.sin(d*1.13),y),d,[1.32*r,r*.82,r],46,stone[j%stone.length]);
      if(Math.abs(t-.5)<.225)continue;
      const h=.124+.046*Math.sin(d*.825);
      place('rock'+((j+1)%3),at(p.width*.411,-.528+.078*Math.cos(p.d*.66)),d*.8,[h*1.39,h,h],39,stone[(j+2)%5]);
      if(j%2===0)place('sedge',at(p.width*.916,-.047),d,.48+.167*Math.sin(j+site),52,meadow[j%5]);
    }
  }
  report.bank=Math.round(coveLength);
  return thickets(ctx);
}
