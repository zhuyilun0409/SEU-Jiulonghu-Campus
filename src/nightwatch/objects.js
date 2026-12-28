import * as T from 'three';
import {batch,mesh,group} from '../range/geometry.js';
import {blob} from '../party/art.js';

const pi=Math.PI,cream=0xffeabe,red=0xe5643a,navy=0x183246,gold=0xf2bc55,
  wood=0x986441,green=0x27725a,sky=0x59bfce,white=0xfff9e5,black=0x171a24;
const covers=[0x256e6a,cream,0xcd5030,0x7798b3,0x844158,0xdf9850,0x23455d];
function face(b,col,pts){
 const geo=new T.BufferGeometry();
 const coords=pts.concat([pts[0],pts[2],pts[1]]).flat();
 geo.setAttribute('position',new T.Float32BufferAttribute(coords,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,0,1,0,0,0,1,1,0],2));
 geo.computeVertexNormals();b.add(geo,col);
}
export function prop(parent,x,y,z,scale,rot,draw,lit=0){
 const root=group(parent,x,y,z),b=batch();
 draw(b);
 const obj=b.finish(root,.085,.61);
 if(lit)obj.material.emissive.setHex(lit);
 obj.castShadow=true;obj.receiveShadow=true;
 root.scale.setScalar(scale);root.rotation.y=rot;
 return root;
}
export function shade(parent,x,y,z,w,d){
 const shadow=mesh(parent,new T.PlaneGeometry(w,d),blob(),x,y+.009,z);
 shadow.rotation.x=-pi*.5;
 return shadow;
}
function oneBook(b,x,y,z,r,c){
 b.box(c,x,y,z,.57,.077,.4,.009,[0,r,0]);
 b.box(cream,x+.006,y,z+.009,.56,.056,.417,.003,[0,r,0]);
 b.box(c,x+.206,y,z+.019,.069,.079,.401,.005,[0,r,0]);
}
export function pile(b,floating=false){
 for(let j=0;j<5;j++)oneBook(b,floating?Math.sin(j*5)*.122:0,.043+j*(floating?.317:.083),0,
  (j-2)*(floating?.63:.11),covers[j]);
}
export function cart(b,more){
 for(const x of [-.59,.59]){
   for(const z of [-.227,.227]){
     b.rod(0xbcae95,[x,.131,z],[x,1.073,z],.035);
     b.rod(navy,[x-.048,.114,z],[x+.048,.114,z],.106);
   }
   b.rod(gold,[x,1.094,-.227],[x,1.094,.227],.045);
 }
 for(const y of [.229,.646,1.024])b.box(green,0,y,0,1.36,.087,.64,.022);
 for(let i=0;i<12;i++){
   b.box(covers[i%7],i*.084-.45,.461,0,.08,.327,.43);
   b.box(cream,i*.084-.45,.385,.215,.059,.026,.011);
 }
 for(let i=0;i<(more?19:3);i++){
   const a=i*.37;
   oneBook(b,.204*Math.sin(a),1.108+.078*i,0,a,covers[(i+3)%7]);
 }
}
export function arrow(b,reversed){
 const s=reversed?-1:1;
 b.box(cream,-.072*s,0,0,.828,.139,.068,.026);
 for(const i of [-1,1]){
   b.rod(cream,[.178*s,.292*i,0],[.473*s,0,0],.06);
 }
}
export function board(b,reverse){
 b.box(0x244548,0,1.242,0,1.37,.84,.14,.056);
 b.box(gold,0,1.659,0,1.31,.039,.124);
 for(const d of [-1,1]){
   b.rod(navy,[.481*d,.04,0],[.481*d,1.179,0],.048);
   b.box(navy,.481*d,.038,0,.208,.066,.633,.014);
 }
 const s=reverse?-1:1;
 b.box(cream,-.072*s,1.28,.064,.78,.147,.066,.015);
 for(const i of [-1,1])b.rod(cream,[.178*s,1.28+.292*i,.085],[.473*s,1.28,.085],.069);
 b.box(gold,.038,.993,.072,.65,.041,.043);
}
export function wheel(b){
 b.ring(gold,0,0,0,.48,.074);
 b.rod(0x165579,[0,0,0],[0,0,.04],.439,.449,36);
 b.rod(0x43c8db,[0,0,.045],[0,0,.053],.366,.369,32);
 b.ball(cream,.068,.101,.061,.121,.064,.022,[0,0,.5]);
 for(let j=0;j<8;j++)b.ball(cream,.483*Math.cos(j*pi/4),.483*Math.sin(j*pi/4),.057,.031);
}
export function fish(b){
 b.ball(0xffeaca,0,0,0,.474,.234,.184);
 b.ball(0xff702d,.194,.04,.014,.251,.166,.206);
 b.ball(0xed733a,-.079,.057,.041,.13,.192,.156);
 face(b,0xffb476,[[-.36,.01,0],[-.72,.282,.07],[-.611,-.217,0]]);
 b.ball(white,.313,.057,.172,.068);b.ball(black,.343,.05,.211,.038);
 b.ball(red,-.169,.01,.155,.15,.072,.053,[0,0,-.48]);
 for(let n=0;n<3;n++)b.ring(0xdcffff,.544+n*.079,.097+n*.135,.028,.037+.017*n,.009);
}
export function lamp(b){
 b.rod(navy,[0,0,0],[0,.045,0],.211,.192,22);
 b.rod(gold,[0,.03,0],[-.142,.47,0],.023);
 b.rod(gold,[-.142,.47,0],[.15,.75,0],.026);
 b.ball(red,-.142,.47,0,.047);
 b.rod(green,[.254,.509,0],[.152,.75,0],.205,.075,18);
 b.rod(cream,[.261,.497,0],[.254,.51,0],.189,.182,18);
 b.ball(0xfff8bc,.261,.49,0,.081);
}
export function pet(b,sleeping=false){
 const orange=0xe98937;
 b.ball(orange,0,.226,0,.263,.254,.23);
 if(sleeping){
   b.ball(orange,0,.315,0,.227,.127,.213);
   b.ball(cream,0,.461,0,.087);
   b.rod(0x447b86,[0,.113,0],[0,.211,0],.3,.291,24);return;
 }
 b.ball(cream,0,.18,.135,.183,.132,.119);
 b.ball(orange,0,.468,.06,.285,.226,.225);
 for(const s of [-1,1]){
   b.rod(orange,[s*.174,.578,.068],[s*.236,.781,.081],.116,0,4);
   face(b,0xe69686,[[s*.228,.735,.123],[s*.116,.581,.155],[s*.246,.592,.15]]);
   b.ball(black,.123*s,.482,.268,.035,.043,.021);
   b.ball(white,.126*s,.495,.285,.011);
   b.ball(cream,.056*s,.404,.276,.078,.047,.024);
   b.ball(cream,s*.138,.058,.193,.092,.06,.078);
   for(const q of [1,-1])b.rod(cream,[.112*s,.406,.297],[.363*s,.403+.057*q,.272],.006);
 }
 b.ball(0x6e3432,0,.434,.297,.026,.017,.02);
 b.bend(orange,[[.169,.176,0],[.414,.149,.038],[.49,.3,.02],[.49,.465,.033]],.052);
 b.ball(cream,.49,.465,.033,.058);
}


export function kite(b){
 const a=[0,.606,0],d=[0,-.552,0],e=[0,.01,.101];
 for(const s of [-1,1]){
   const p=[.512*s,.165,0];
   face(b,s===1?gold:red,[e,p,a]);face(b,s===1?cream:sky,[e,p,d]);
   b.rod(cream,p,a,.014);b.rod(cream,p,d,.014);
   b.ball(navy,s*.17,.229,.078,.049,.063,.021);
 }
 b.bend(cream,[d,[.027,-.713,0],[.196,-.812,0],[.22,-1.01,0],[.149,-1.133,0]],.014);
 for(const s of [-1,1])face(b,gold,[[.22,-.908,0],[.22+s*.124,-.854,0],[.22+s*.126,-1,0]]);
}
export function shoes(b){
 for(const s of [-1,1]){
   const x=.239*s;
   b.box(white,x,.055,.019,.361,.111,.636,.049);
   b.box(red,x,.16,-.077,.35,.186,.424,.075);
   b.box(gold,x,.268,-.154,.341,.127,.254,.028);
   b.box(cream,x,.135,.191,.341,.116,.242,.053);
   for(let i=0;i<3;i++)b.rod(white,[x-.097,.221+.028*i,.131-.059*i],[x+.089,.227+.025*i,.131-.059*i],.012);
 }
}
export function luggage(b,wings=false){
 for(const s of [-1,1]){
   b.rod(navy,[s*.22,.06,0],[s*.22,.146,0],.048);
   if(!wings) b.rod(navy,[s*.116,.552,0],[s*.116,.998,0],.019);
   else for(let i=0;i<4;i++){
     b.ball(i%2?cream:white,s*(.439-.038*i),.551-.08*i,.021,.384-.037*i,.083,.041,[0,0,s*(.631-.154*i)]);
   }
 }
 b.box(navy,0,.409,0,.578,.742,.318,.094);
 b.box(wings?red:green,0,.424,.051,.557,.735,.303,.096);
 b.box(wings?cream:navy,0,.298,.198,.426,.288,.105,.046);
 b.box(gold,0,.534,.209,.112,.083,.024,.011);
 b.rod(navy,[-.144,wings?.833:.996,0],[.143,wings?.833:.996,0],.031);
}
function flower(b,x,y,z,r){
 for(let i=0;i<11;i++){
   const a=i*pi*2/11;
   b.ball(i%2?0xffac1b:0xffd442,x+Math.sin(a)*r*.682,y+Math.cos(a)*r*.682,z,.179*r,.415*r,.122*r,[0,0,-a]);
 }
 b.ball(0x68381d,x,y,z+.061*r,r*.471,r*.475,r*.153);
 b.ball(gold,x-.097*r,y+.123*r,z+.221*r,r*.127,r*.109,r*.033);
}
export function flowers(b,umbrella=false,bloom=true){
 if(umbrella){
   b.rod(navy,[0,0,0],[0,.593,0],.24,.283,20);
   b.ring(gold,0,.583,0,.281,.026,[pi/2,0,0]);
   for(const s of [-1,1]){
     b.rod(red,[s*.087,.369,0],[s*.234,.916,.033],.069,.102);
     b.bend(cream,[[s*.234,.914,.033],[s*.283,1.131,0],[s*.382,1.161,0],[s*.414,1.066,0]],.022);
   }
 }
 if(!bloom)return;
 for(const s of [-1,0,1]){
   const a=.387*s,h=(umbrella?1.677:.86)-.289*Math.abs(s)+s*.141;
   b.rod(green,[0,umbrella?.516:-.19,0],[a,h,0],.029);
   b.ball(0x52aa60,a-.062,h-.338,.062,.166,.073,.064,[0,0,-.52]);
   flower(b,a,h,.053,s?.227:.296);
 }
}
export function basketball(b){
 b.ball(0xf46c25,0,0,0,.41);
 for(const rot of [[0,0,0],[0,0,pi*.5]]){
   b.ring(black,0,0,0,.41,.013,[pi/2,rot[2],0]);
 }
 for(const x of [-1,1])b.ring(black,x*.332,0,0,.239,.014,[0,pi/2,0]);
 b.ring(black,0,0,0,.41,.011);
}
export function boat(b,crane=false){
 const body=[0,-.159,.094];
 for(const s of [-1,1]){
   const wing=[s*.531,.153,.064];
   face(b,s===1?0xfff6da:0xffd8ab,[[s*.317,-.169,.012],wing,body]);
   face(b,s===1?white:cream,[[0,.357,0],wing,[-.112,-.133,.014]]);
   if(crane)face(b,cream,[body,[s*.63,.572,-.317],[s*.361,.038,.132]]);
 }
 if(crane){
   face(b,white,[[.302,.031,.112],[.596,.569,.057],[.479,.07,.081]]);
   face(b,red,[[.596,.569,.057],[.519,.41,.054],[.788,.401,.058]]);
 }
}
export function orbit(b,rings){
 b.ball(0x32799b,0,0,0,.343);
 for(let i=0;i<9;i++){
   const a=i*2.399;
   b.ball(i%2?green:0x61b780,Math.cos(a)*.268,Math.sin(i*.8)*.146,Math.sin(a)*.267,.114,.099,.104);
 }
 if(rings){
   b.ring(gold,0,0,0,.589,.046,[1.2,.34,.27]);
   b.ring(cream,0,0,0,.692,.018,[1.2,.34,.27]);
   b.ball(red,.579,.23,.239,.071);
 }
}
export function globe(b,rings){
 b.rod(navy,[0,0,0],[0,.057,0],.236,.185,18);
 b.rod(gold,[0,0,0],[0,.174,0],.036);
 b.ring(gold,0,.482,0,.382,.017);
 b.ball(0x2b79a6,0,.482,0,.343);
 for(const [x,y,w,h] of [[-.082,.076,.144,.109],[.121,.183,.11,.093],[.033,-.092,.076,.145],[-.21,.114,.051,.059]]){
   b.ball(0x8eb552,x,.482+y,.287,w,h,.069,[0,0,.27]);
 }
 if(rings){
   for(let j=0;j<2;j++)b.ring(j?gold:red,0,.482,0,.641+j*.109,.038,[1.3,.34,.1]);
   b.ball(gold,.583,.722,.201,.071);
 }
}
export function flask(b){
 b.rod(navy,[0,0,0],[0,.082,0],.153,.166,20);
 b.rod(0xde572c,[0,.082,0],[0,.519,0],.166,.159,20);
 b.rod(gold,[0,.519,0],[0,.56,0],.159,.103,18);
 b.rod(black,[0,.552,0],[0,.674,0],.112,.121,20);
 b.box(cream,0,.37,.154,.149,.117,.025,.021);
 b.bend(navy,[[.063,.505,0],[.235,.513,0],[.26,.43,0],[.251,.275,0],[.142,.187,0]],.033);
}
export function pencils(b,free){
 b.rod(0x318483,[0,0,0],[0,.314,0],.138,.157,17);
 b.ring(gold,0,.311,0,.154,.018,[pi/2,0,0]);
 for(let i=-2;i<=2;i++){
   const q=i*(free?.212:.071),h=free?.962+Math.sin(i*4)*.097:.556+Math.sin(i*5)*.061;
   const end=[q,h,.034*i],col=[red,gold,green,red,sky][i+2];
   b.rod(col,[q*.64,h-.415,.023*i],end,.025);
   b.rod(wood,end,[q*1.041,h+.082,.034*i],.026,0);
 }
}
export function cup(b,tree){
 b.rod(red,[0,0,0],[0,.419,0],.124,.181,18);
 b.ring(cream,0,.412,0,.18,.023,[pi*.5,0,0]);
 b.ball(cream,0,.209,.142,.079,.079,.027);
 if(tree){
   b.rod(wood,[0,.41,0],[0,1,0],.053,.027);
   for(let i=-1;i<=1;i++){
     b.rod(wood,[0,.66,0],[i*.239,1.009,0],.028);
     b.ball(i?0x398652:0x7bba53,i*.243,1.26-.237*i*i,.04,.237,.259,.195);
   }
   for(const s of [-1,1])b.ball(s>0?red:gold,s*.119,1.056,.249,.072);
 }
}
export function fruit(b){
 for(let i=-2;i<=2;i++){
   const y=-.329-.116*Math.cos(i*2.7),x=i*.229;
   b.rod(green,[x*.913,0,0],[x,y,0],.017);
   b.ball(i%2?gold:red,x,y,0,.106,.123,.109);
   b.ball(green,x+.059,y+.12,.016,.098,.043,.021,[0,0,.49]);
 }
}
