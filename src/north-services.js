import * as T from 'three';
import {taobeiRoof} from './taobei-plan.js';

// Service roof of Taoyuan North. The survey uses its west–east roof axis.
// Aerial 1887 supplies the plan, 361 the parapets and silhouettes.
export const equipmentBanks=[
  [-28.61,-22.16,6.21,9],[-28.41,-56.38,6.21,6],[-12.22,-64.39,23.23,3],[12.94,-64.39,23.21,3],
  [-9.53,-13.735,23.27,3],[13.4,-13.73,19.4,3],
  [34.41,-61.53,15.24,5],[37.84,-15.08,8.21,3],[38.21,-37.241,4.09,9],
  [25.896,-38.44,4.02,8],[-20.078,-38.16,6.71,6],[20.35,-29.35,3.51,5],
  [9.631,-44.8,11.85,3],[4.57,-53.17,5.7,3],[-20.55,-54.11,7.65,3],
];

function northServices({piece,exhaust,skylight,roof,report}){
  const steel=0x6b7274,alu=0xc0c3c3,rim=0xe4e1da,felt=0x464853;
  const block=(u,h,v,w,t,d,col=alu)=>piece(u,roof+h,v,w,t,d,col);
  const air=(u,h,v,d,t,col)=>piece(u,roof+h,v,d,t,d,col,'食堂排风');
  // An irregular footprint, set in from the sloping parapet on all sides.
  block(4.48,.089,-38.32,75.61,.068,64.31,0x595b62);
  block(32.744,.089,-.844,18.978,.068,10.75,felt);
  for(const [x,z,w,d] of [[4.25,-70.636,76.36,.29],[-33.692,-38.4,.31,64.87],[42.355,-60.066,.27,21.132],[42.355,-10.65,.27,30.21],
    [-5.18,-5.97,56.45,.31],[23.014,-.79,.284,10.64],[32.71,4.6,19.66,.31]]){
    block(x,.352,z,w,.62,d,steel);block(x,.687,z,w+.099,.16,d+.107,rim);
  }
  // Facing the pitch, the orange rooftop enclosure sits over the south
  // stair tower. Its wraparound dark window is visible in 361 and 1730.
  // https://jbjsc.seu.edu.cn/2017/0920/c18724a198637/page.htm
  const tile=0xd27a55,glass=0x344552;
  block(38.54,1.634,-5.15,7.14,2.995,9.29,tile);
  block(38.54,1.523,-5.15,7.185,1.054,9.342,glass);
  for(let i=0;i<7;i++)block(42.167,1.521,-9.68+i*1.515,.078,1.117,.054,steel);
  for(let i=0;i<=5;i++)block(35.066+i*1.39,1.521,-.437,.055,1.092,.079,steel);
  block(38.54,3.139,-5.15,7.39,.119,9.55,rim);
  block(38.54,3.231,-5.15,7.02,.087,9.17,0x8f9090);
  for(const x of [35.06,42.02])block(x,3.34,-5.15,.117,.245,9.13,rim);
  for(const z of [-9.674,-.626])block(38.54,3.34,z,7.13,.245,.114,rim);
  for(const z of [-6.962,-4.92,-2.881]){
    block(37.58,3.425,z,1.44,.33,.861,0xb2b6b5);
    block(37.58,3.604,z,1.76,.101,1.04,rim);
  }
  // The dark roof strip above the lettering is separate from the PV rows.
  block(44.08,.647,-37.64,7.16,.128,23.78,0x383d42);
  for(let i=0;i<=16;i++)block(44.08,.743,-49.473+i*1.479,7.15,.056,.047,0x535a5e);
  for(const x of [40.55,47.63])block(x,.778,-37.64,.083,.164,23.83,steel);
  // Sunken skylights and the two principal banks of bright exhaust heads.
  skylight(14.767,-53.337,12.924,6.152);
  skylight(14.811,-30.713,5.493,13.774);
  skylight(-30.25,-41.47,6.04,8.51);
  for(const z of [-22.811,-34.11,-40.06,-45.88])exhaust(-6.72,z,6,2.76);
  exhaust(28.55,-8.882,3,2.16);exhaust(3.073,-55.02,3,2.275);
  // Four closed pipe runs. Each line follows returns in the service aisle.
  const segments=[
    [-23.928,-59.231,-23.928,-7.55],[-23.928,-7.55,32.25,-7.55],
    [32.25,-7.55,32.25,-69.877],[32.25,-69.877,-24.03,-69.877],
    [-15.702,-59.424,-15.702,-19.47],[-15.702,-19.47,23.45,-19.47],
    [23.45,-19.47,23.45,-58.195],[23.45,-58.195,-15.7,-58.195],
    [4.151,-39.2,4.151,-20.66],[4.151,-39.2,17.463,-39.2],
    [10.63,-23.214,10.63,-37.79],[-15.117,-49.003,13.32,-49.003]
  ];
  for(const [a,b,x,z] of segments){
    const span=Math.hypot(x-a,z-b),cross=Math.abs(z-b)<.2;
    for(const side of [-1,1]){
      const u=(x+a)/2+(cross?0:.22*side),v=(z+b)/2+(cross?.22*side:0);
      block(u,.793,v,cross?span+.22:.214,.243,cross?.214:span+.22,side>0?alu:0x9da3a1);
    }
    for(let i=0;i<Math.floor(span/2.92);i++){
      const t=(i+.512)*2.92/span,u=a+(x-a)*t,v=b+(z-b)*t;
      block(u,.457,v,cross?.105:.696,.56,cross?.696:.105,steel);
      block(u,.958,v,cross?.112:.787,.086,cross?.787:.112,rim);
    }
  }
  for(const [x,z,w,d] of [[-4.67,-50.61,13.71,1.205],[-14.093,-35.33,1.03,27.22],
    [6.11,-29.176,1.093,15.7],[-6.679,-36.94,13.768,.987],
    [-6.679,-42.762,13.768,.938],[24.146,-49.855,5.27,1.046]]){
    block(x,1.017,z,w,1.601,d,0x939fa3);
    block(x,1.857,z,w+.09,.133,d+.09,0xd1cdbe);
    for(let i=1;i<Math.max(w,d)/2.21;i++){
      const u=w>d?x-w*.5+i*2.21:x,v=d>w?z-d*.5+i*2.21:z;
      block(u,1.962,v,w>d?.054:w+.15,.052,d>w?.054:d+.15,steel);
    }
  }
  for(const [x,z,k] of [[30.193,-29.274,4],[30.193,-42.019,4],[-20.71,-25.17,3],[21.09,-41.63,2],[38.319,-50.127,3]]){
    for(let i=0;i<k;i++){
      const v=z+i*2.248;
      block(x,.723,v,1.532,1.184,1.719,0xbfc7c7);
      block(x,1.338,v,1.66,.134,1.885,rim);
      air(x,1.434,v,1.202,.114,0x50575a);
      air(x,1.502,v,.941,.067,0x2c373d);
      air(x,1.598,v,.242,.122,0xc1c6c2);
      for(let j=-2;j<=2;j++)block(x,1.574,v+j*.171,.986,.033,.046,alu);
      for(let j=-2;j<=2;j++)block(x+.771,.751+j*.167,v,.052,.077,1.394,steel);
      report.vents++;
    }
  }
  // Access ladder, landing rails and the small dark intake on the east.
  block(35.12,.662,-29.335,2.31,.848,13.22,0x454950);
  for(let j=0;j<30;j++)block(35.12,1.22,-35.768+j*.448,2.17,.151,.112,0xb1b3b2);
  for(let j=0;j<13;j++)block(-32.4,1.122,-64.82+j*4.89,.085,1.056,.117,alu);
  for(const y of [1.061,1.657])block(-32.4,y,-35.449,.09,.087,58.816,rim);
  report.conduits=segments.length;
}

// Both editions share the roof layout. Equipment stays in the surveyed
// rows even when the doorway uses a different side of the building.
export function installDiningRoof({frame,put,solidBox},name,site,report){
  const north=name==='桃园北食堂';
  const [x,z,a]=north?taobeiRoof:site,[,,,roof,banks]=site;
  const f=frame(x,z,a),pt=f.point;
  const white=0xe9e8df,stone=0xc5c8c2,grey=0x838f93,steel=0x41505a;
  const piece=(u,y,v,w,h,d,tint=white,key='食堂屋面',yaw=a)=>put(key,pt(u,y,v),yaw,w,h,d,tint);
  function rack(u,v,w,n){
    const pitch=3.28;
    const q=new T.Quaternion().setFromEuler(new T.Euler(.21,a,0,'YXZ'));
    piece(u,roof+.058,v,w+.32,.083,n*pitch-.27,0x61686d);
    for(let i=0;i<n;i++){
      const z=v+(i-(n-1)*.5)*pitch;
      piece(u,roof+.37,z-.76,w-.4,.52,.092,grey);
      piece(u,roof+.17,z+.84,w-.4,.164,.081,grey);
      piece(u,roof+.462,z,w,.106,2.87,i%3===0?0x40587a:0x4b6181,'光伏组件',q);
      report.rows++;
    }
  }
  function exhaust(u,v,n,step=3.11){
    const length=(n-1)*step;
    piece(u,roof+.38,v,length+2,.71,1.72,grey);
    piece(u,roof+.81,v,length+2.21,.17,1.89,stone);
    for(let i=0;i<n;i++){
      const k=u-length/2+i*step;
      piece(k,roof+1.43,v,1.35,1.12,1.27,0xadb9bb);
      piece(k,roof+2.06,v,1.48,.16,1.4,white);
      piece(k,roof+2.24,v,1.12,.32,1.12,grey,'食堂排风');
      piece(k,roof+2.42,v,1.06,.07,1.06,steel,'食堂排风');
      piece(k,roof+2.49,v,.38,.112,.38,grey,'食堂排风');
      for(let j=-1;j<=1;j++)piece(k,roof+1.43+j*.192,v+.646,1.12,.062,.043,steel);
      report.vents++;
    }
  }
  function skylight(u,v,w,d){
    piece(u,roof+.54,v,w+.35,1,d+.21,stone);
    piece(u,roof+1.07,v,w,.136,d,0x7596a3);
    const n=Math.ceil(w/1.95),m=Math.ceil(d/2.63);
    for(let j=0;j<=n;j++)piece(u+w*(j/n-.5),roof+1.186,v,.097,.125,d,white);
    for(let j=0;j<=m;j++)piece(u,roof+1.175,v+d*(j/m-.5),w,.117,.11,white);
  }
  for(const bank of banks)rack(...bank);
  if(north){
    northServices({piece,roof,exhaust,skylight,report});
    solidBox(f,38.54,roof+1.633,-5.15,7.2,3.28,9.33);
    solidBox(f,44.08,roof+.647,-37.64,7.16,.128,23.78);
  }else if(name==='桃园食堂'){
    skylight(14,-30.18,16.52,2.53);
    skylight(-29.15,-53.43,12.11,4.35);
    exhaust(-6,-53.31,5);exhaust(15,-53.59,5);
  }else if(name==='梅园食堂'){
    skylight(9,-23,9.1,6.41);skylight(-24,-39,11,3.22);
    exhaust(9,-31,5);exhaust(-11,-11.56,4);
  }else if(name==='橘园食堂'){
    skylight(-25.04,-29.78,2.92,22.8);skylight(11,-8.93,11.46,2.69);
    exhaust(-12,-55.52,6);exhaust(9,-55.52,5);
  }
}
