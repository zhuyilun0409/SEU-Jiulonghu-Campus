import * as T from 'three';
import {classmatePortrait} from '../student-look.js';
import {part} from '../student-geometry.js';

// A tied chestnut ponytail and two small enamel barrettes. Fixed to the
// head joint for a seated, low-motion character.
function ponytail({ball,arrow,tube,append}){
  const base=0x482d2d,shadow=0x37232c,warm=0x754735,gold=0xf2c081;
  const {sin,cos,PI}=Math;
  const p=(a,u,b=0)=>{
    const theta=u*(1.12+.61*T.MathUtils.smoothstep(1-cos(a),.04,.63)+.62*T.MathUtils.smoothstep(1-cos(a),.72,1.7));
    return [(.103+b)*sin(a)*sin(theta),.085+(.139+b)*cos(theta),.003-(.123+b)*cos(a)*sin(theta)];
  };
  const v=[],f=[];
  for(let k=0;k<=56;k++)for(let j=0;j<=18;j++){
    v.push(...p(PI*k/28,j/18));
    if(k&&j){const n=k*19+j;f.push(n-20,n-19,n,n-20,n,n-1)}
  }
  const scalp=new T.BufferGeometry();scalp.setAttribute('position',new T.Float32BufferAttribute(v,3));scalp.setIndex(f);scalp.computeVertexNormals();append(scalp,base);
  for(let i=0;i<42;i++){
    const a=PI*i/21;
    const path=[.04,.21,.42,.61,.8,.97,1.035].map(u=>p(a-.25*(1-u),u,.002+.004*sin(u*PI)));
    arrow([base,warm,base,shadow][i%4],path,[.003,.009,.013,.016,.011,.006,.0003],[sin(a),.3,-cos(a)],.27,16);
  }
  for(const d of [-1,1]){
    for(let i=0;i<6;i++){
      const s=i*.007;
      arrow([0x59352d,base,0x684133][i%3],[[-.026,.215,-.051],[-.024+d*.046,.184+s*.28,-.1],[d*(.052+s),.139+s*.6,-.116+s*.64],
        [d*(.071+s*.48),.094+s*.46,-.089+s*.47],[d*.099,.065+s,-.04],[d*.096,.038+s,.015],[d*.099,.015+s,.079]],
        [.005,.018,.014,.011,.015,.009,.0005],[0,.76,-.45],.47,24);
    }
    for(let i=0;i<3;i++)arrow(i===0?warm:shadow,[[d*.075,.16,-.06],[d*.092,.103,-.054],[d*.086,.044,-.04],[d*(.094+i*.003),-.014,-.042],[d*.073,-.078+i*.01,-.058]], [.006,.012,.009,.005,.0004],[d,0,-1],.45,19);
    ball(gold,d*.088,.007,.001,.0057,.0057,.0057);
  }
  for(let i=0;i<2;i++)tube(gold,.0029,[-.096,.084+i*.01,-.067],[-.104,.098+i*.01,-.042],[-.11,.098+i*.01,-.014]);
  ball(shadow,0,.127,.103,.064,.056,.058);ball(0xcd714b,0,.119,.145,.047,.048,.032);
  for(let i=0;i<18;i++){
    const a=i*PI/9,u=sin(a),w=cos(a);
    arrow([base,warm,shadow,base,0x593431][i%5],[[u*.024,.13+w*.022,.143],[u*.048,.118+w*.04,.192],[u*.056,.04,.205+w*.05],
      [u*.049+.01,-.05,.194+w*.04],[u*.042+.024,-.142,.195+w*.043],[u*.038+.012,-.214+.035*w,.231+.041*w],[u*.032-.016,-.245+.046*w,.224+.032*w]],
      [.012,.022,.023,.021,.019,.012,.0004],[u,.3,w],.62,25);
  }
}
function sportsCap({append,ball,box,tube,arrow}){
  const hair=0x252238;
  ball(hair,0,.066,.044,.098,.115,.092);
  // Sideburns and a few bangs tucked below the visor. The full spiky
  // haircut is not part of this outfit and cannot clip through the crown.
  for(const d of [-1,1]){
    for(let i=0;i<8;i++){
      const a=i*.015;
      arrow(i%3?hair:0x3a3346,[[d*.079,.166,a-.074],[d*.096,.102,a-.067],[d*(.1-.07*a),.063,a-.051],
        [d*(.098-.16*a),.036-.15*a,a-.033],[d*.092,-.013-.35*a,a-.012]],[.009,.017,.013,.014,.0003],[d,0,-.1],.54,13);
    }
    for(let i=0;i<6;i++){
      const u=.013*i;
      arrow(i%3?hair:0x393445,[[d*u,.143,-.105],[d*(.013+u),.106,-.113+u*.2],[d*(.037+u*.77),.087,-.101+u*.31],[d*(.051+u*.58),.072-u*.52,-.084+u*.44]],[.008,.021,.013,.0005],[0,0,-1],.5,14);
    }
  }
  const blue=0x1c3e57,sand=0xf5e0ad;
  const shell=new T.SphereGeometry(1,32,16,0,Math.PI*2,0,1.58);
  shell.scale(.129,.127,.148);append(shell,blue,0,.119,.007);
  ball(0x17324a,0,.126,-.123,.121,.011,.097,[.078,0,0]);
  ball(blue,0,.13,-.12,.121,.011,.098,[.078,0,0]);
  ball(blue,0,.246,.007,.012,.007,.012);
  for(let k=0;k<6;k++){
    const a=k*Math.PI/3;
    tube(0x476a7b,.0018,...[0,.3,.59,.88,1.17,1.52].map(j=>[.13*Math.sin(a)*Math.sin(j),.119+.128*Math.cos(j),.007+.149*Math.cos(a)*Math.sin(j)]));
  }
  box(sand,-.008,.171,-.13,.006,.037,.003,.001,[-.45,0,-.28]);
  box(sand,.008,.171,-.13,.006,.037,.003,.001,[-.45,0,.28]);
}
export function photographer(avatar){
  const faces=classmatePortrait(avatar);
  part(avatar.getObjectByName('J_Bip_C_Head'),'班委 · 栗色马尾',ponytail);
  return faces;
}
export function captain(avatar){
  const trim=[];
  avatar.traverse(o=>{if(o.isSkinnedMesh&&o.material.name==='hair')trim.push(o)});
  for(const o of trim)o.removeFromParent();
  part(avatar.getObjectByName('J_Bip_C_Head'),'班委 · 棒球帽',sportsCap);
}
