import * as T from 'three';
import {batch,group,paint,mesh,pi} from '../range/geometry.js';
import {box,W,D} from './catalog.js';
import {skyline,face,clockFace,photoPrint} from './paper.js';
const egg=0xfff2d2,ink=0x263744,metal=0x7b9299,sage=0x338474,coral=0xd95c44,
  gold=0xefad47,honey=0xffd677,blue=0x46738c,pink=0xec8e82,wood=0x92593b,leaf=0x67984a;
const {sin,cos}=Math,tau=2*pi;
const palette=[coral,honey,sage,ink,blue,pink];
export function locate(root,p){
 const a=box(p);
 root.position.set(a.x+a.w/2-W/2,0,a.z+a.d/2-D/2);root.rotation.y=-p.r*pi/2;
}
export function object(parent,id,{photo,style=0,refresh,small=false}={}){
 const root=group(parent),b=batch();
 const {box:q,ball:o,bend,rod,ring}=b;
 const cylinder=(c,x,y,z,r,h,t=r,n=22)=>rod(c,[x,y-h/2,z],[x,y+h/2,z],r,t,n);
 const hoop=(c,x,y,z,r,s)=>ring(c,x,y,z,r,s,[pi/2,0,0]);
 const bulb=(c,x,y,z,r,h,d,a=0,k=0)=>o(c,x,y,z,r,h,d,[k,0,a]);
 const sprout=(x,z,a,size,col,tilt)=>{
   const dx=cos(a),dz=sin(a),y=.92+tilt;
   rod(leaf,[x,.78,z],[x+dx*size*.38,y,z+dz*size*.38],.034,.021);
   o(col,x+dx*size*.53,y,z+dz*size*.53,.16,.092,size*.53,[-.53,a*-1+pi*.5,0,'YXZ']);
 };
 root.name='书桌 · '+id;root.userData.prop=id;
 switch(id){
  case 'light':{
   const col=style===1?sage:style===2?gold:coral;
   cylinder(ink,0,.08,0,.86,.15,.86);cylinder(col,0,.203,0,.83,.21,.7);
   cylinder(egg,.43,.34,.15,.13,.13);rod(ink,[0,.3,0],[0,.76,0],.15);
   for(const x of [-.103,.103]){
    rod(col,[x,.68,0],[x,2.33,-.673],.076);
    rod(col,[x,2.33,-.673],[x,3.91,-.22],.08);
   }
   for(const [y,z] of [[.7,0],[2.33,-.673],[3.91,-.22]]){
    rod(ink,[-.243,y,z],[.243,y,z],.194);
    rod(gold,[-.252,y,z],[.252,y,z],.1);
   }
   rod(col,[0,3.86,-.21],[0,3.46,-.127],.257,.26);
   rod(col,[0,3.55,-.14],[0,2.89,.234],.337,.8,30);
   rod(egg,[0,2.9,.235],[0,2.84,.268],.803,.803,30);
   o(0xffe5a0,0,2.8,.31,.294,.28,.298);
   if(!small&&style===2){
     const light=new T.PointLight(0xffce82,7.5,5.4,1.65);
     light.position.set(0,2.54,.50);root.add(light);
   }
   break;
  }
  case 'laptop':{
   q(0x98a7b5,0,.123,.08,4.86,.189,3.5,.092);
   q(ink,0,.23,-.35,4.21,.042,1.95,.021);
   for(let j=0;j<5;j++)for(let i=0;i<12;i++)q(0x425261,-1.89+i*.342,.271,-1.13+j*.351,.294,.059,.295,.025);
   q(ink,0,.287,.472,1.75,.07,.273,.032);
   q(0x738391,0,.234,1.153,1.59,.035,.857,.017);
   q(0xa6b1b9,0,.25,1.153,1.53,.035,.811,.015);
   q(ink,0,1.67,-1.638,4.86,2.97,.177,.084,[-.15,0,0]);
   o(metal,0,3.01,-1.738,.064,.061,.051);
   q(0x529891,0,1.658,-1.525,4.6,2.57,.031,.014,[-.15,0,0]);
   if(!small)face(root,0,1.659,-1.49,4.59,2.55,paint(768,426,(...a)=>skyline(...a,style,true)),-.15,true);
   break;
  }
  case 'books':{
   q(wood,0,.06,0,2.95,.12,1.91,.05);
   for(const k of [-1,1])q(gold,k*1.39,.9,0,.126,1.69,1.73,.049);
   for(let j=0;j<6;j++){
    const x=-1.105+j*.442,h=[2.77,3.1,2.68,2.36,2.69,3.12][j];
    q(palette[j],x,.116+h/2,0,.425,h,1.741,.068);
    q(egg,x,.149+h/2,.01,.32,h-.013,1.495,.025);
    q(palette[j],x,.15+h/2,.796,.408,h*.98,.194,.076);
    for(const y of [.336,.49,h-.24])q(egg,x,y,.895,.342,.066,.022);
    for(let k=0;k<4;k++)q(j===1?wood:egg,x,h-.51-k*.195,.899,.119,.117,.016);
   }
   break;
  }
  case 'notes':{
   for(const d of [-1,1]){
    q(sage,d*.955,.08,0,1.945,.16,2.87,.061);
    q(egg,d*.95,.19,0,1.841,.16,2.757,.062,[0,0,d*-.022]);
    for(let j=0;j<11;j++)q(j===0?coral:0xa9bcc0,d*.95,.28,-1.06+.207*j,1.5,.009,.024);
    for(let j=0;j<4;j++)q(blue,d*.803,.284,-.93+.2065*j,1-.11*j,.013,.036);
   }
   for(let j=0;j<9;j++)ring(gold,0,.251,-1.143+j*.285,.109,.021);
   rod(coral,[1.62,.36,.99],[.73,.36,-.479],.072);
   rod(wood,[.73,.36,-.479],[.63,.35,-.652],.071,.01);
   break;
  }
  case 'mug':{
   cylinder(sage,-.178,.71,0,.587,1.37,.735);
   cylinder(0x633621,-.178,1.421,0,.675,.032);
   hoop(egg,-.178,1.412,0,.7,.065);hoop(egg,-.178,.161,0,.592,.039);
   ring(sage,.513,.85,0,.352,.096);
   o(honey,-.178,.812,.649,.21,.211,.054);
   for(const v of [-1,1])o(ink,-.178+v*.079,.829,.702,.022,.044,.024);
   break;
  }
  case 'pen':{
   cylinder(0xc45e35,0,.69,0,.54,1.344,.64,12);cylinder(ink,0,1.343,0,.54,.078);
   hoop(honey,0,1.375,0,.6,.051);hoop(honey,0,.12,0,.542,.056);
   for(let j=0;j<8;j++){
     const a=j*2.39,r=.205+(j%3)*.175,x=cos(a)*r,z=sin(a)*r,h=1.96+.77*((j*7%11)/10);
     rod(palette[j%6],[x*.46,.96,z*.46],[x*1.4,h,z*1.4],.092,.092,7);
     rod(egg,[x*1.4,h,z*1.4],[x*1.52,h+.161,z*1.52],.09,.034);
     rod(ink,[x*1.52,h+.161,z*1.52],[x*1.58,h+.234,z*1.58],.034,.006);
   }
   break;
  }

  case 'pot':
  case 'bloom':{
   const pot=id==='pot';
   cylinder(pot?0xcd7748:0x86aeb4,0,.459,0,.487,.893,pot?.725:.573,14);
   cylinder(wood,0,.871,0,pot?.66:.513,.083);
   cylinder(pot?0xf4d8af:egg,0,.771,0,pot?.746:.586,.165);
   if(pot)for(let i=0;i<15;i++)sprout(0,0,i*2.39,.85-(i%4)*.136,[0x497949,0x679c54,0x89b85d,0xa3b353][i%4],.37+.12*(i%5));
   else for(let i=0;i<7;i++){
    const x=.58*sin(i*2.39),z=.52*cos(i*2.39),y=2.03+.34*cos(i*4.1),a=i*2.06;
    rod(sage,[0,.81,0],[x,y,z],.037);
    const col=[coral,0xfa9c8f,0xee6c57,gold][i%4];
    for(let j=0;j<3;j++)o(col,x+.097*sin(j*tau/3),y+.19,z+.097*cos(j*tau/3),.169,.336,.174,[.234*cos(j*tau/3),a,0]);
    o(leaf,x,1.27,z,.18,.55,.12,[.18,a,-x*.72]);
   }
   break;
  }
  case 'frame':{
   q(wood,0,1.177,0,2.924,2.293,.214,.086,[-.126,0,0]);
   q(egg,0,1.177,.12,2.707,2.082,.04,.016,[-.126,0,0]);
   q(wood,0,.07,0,2.74,.139,.83,.055);
   if(!small)face(root,0,1.203,.163,2.461,1.642,photoPrint(photo,style,refresh),-.126,true);
   else q(blue,0,1.21,.178,2.44,1.68,.05,.015,[-.126,0,0]);
   break;
  }
  case 'radio':{
   root.scale.z=.968;
   q(wood,0,1.019,0,2.91,1.842,1.71,.176);
   for(const x of [-1,1])cylinder(ink,x,.123,0,.166,.245);
   q(egg,0,1.04,.821,2.65,1.586,.193,.087);
   rod(ink,[-.47,1.029,.9],[-.47,1.029,.969],.64,.64,23);
   for(const r of [.17,.32,.48,.627])ring(r===.627?gold:metal,-.47,1.029,.972,r,.022);
   for(const x of [.47,.963])rod(sage,[x,.657,.9],[x,.657,1.015],.182,.19);
   q(ink,.71,1.371,.934,.918,.354,.059,.02);
   for(let i=0;i<9;i++)q(i===3?coral:honey,.344+i*.091,1.37,.98,.022,i%3?.072:.175,.022);
   bend(ink,[[-.944,1.922,0],[-.822,2.299,0],[.82,2.299,0],[.954,1.922,0]],.068);
   break;
  }
  case 'clock':{
   const c=coral;
   rod(c,[0,.97,-.42],[0,.97,.36],.823,.823,29);
   ring(egg,0,.97,.374,.715,.07);
   for(const d of [-1,1]){
    o(c,d*.59,1.678,-.046,.342,.235,.312,[0,0,-.54*d]);
    rod(ink,[d*.39,.43,0],[d*.621,.061,0],.082);
   }
   if(!small)mesh(root,new T.CircleGeometry(.69,32),new T.MeshStandardMaterial({map:clockFace(style)}),0,.97,.381);
   else rod(egg,[0,.97,.32],[0,.97,.42],.666);
   break;
  }
  case 'snack':{
   cylinder(egg,0,.085,0,.72,.154,.933,26);
   hoop(blue,0,.165,0,.83,.035);
   for(let i=0;i<3;i++){
    const a=i*2.094,x=.451*sin(a),z=.451*cos(a);
    cylinder(i===1?0xaf633d:0xe6a348,x,.281+i*.042,z,.402,.208,.424,14);
    for(let j=0;j<7;j++)o(wood,x+.19*cos(j*2.4),.389+i*.042,z+.235*sin(j*2.4),.057,.041,.048);
   }
   break;
  }
  case 'camera':{
   root.scale.z=.935;
   q(egg,0,.84,-.108,1.913,1.66,1.32,.18);
   q(coral,0,.483,.149,1.961,.791,.893,.12);
   q(ink,0,1.636,-.13,1.33,.151,.591,.068);
   q(blue,-.528,1.35,.574,.518,.225,.134,.048);
   o(coral,.661,1.304,.568,.151,.146,.072);
   for(const [z,r,c] of [[.676,.523,ink],[.77,.41,metal],[.867,.336,ink],[.941,.249,blue]])
     rod(c,[0,.845,z-.06],[0,.845,z+.061],r,r,24);
   o(egg,-.077,.953,1.013,.044,.04,.035);
   break;
  }
  case 'crane':
  case 'plane':{
   cylinder(id==='crane'?0xc86b42:sage,0,.083,0,.709,.149,.755,16);hoop(honey,0,.158,0,.65,.03);
   rod(gold,[0,.1,0],[0,.8,0],.052);
   for(const s of [-1,1]){
    const points=id==='crane'?[0,.65,-.33,0,.65,.44,s*.98,1.37,-.373,0,.65,.44,s*.5,.598,-.27,s*.98,1.37,-.373]:
      [0,1.241,.94,s*.96,.713,-.895,s*.14,.793,-.667,0,1.241,.94,0,.309,-.733,s*.14,.793,-.667];
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(Array(12).fill(0),2));g.computeVertexNormals();
    b.add(g,id==='crane'?s===1?coral:pink:s===1?egg:honey);
   }
   if(id==='crane'){
    rod(coral,[0,.61,-.18],[0,1.46,-.817],.162,.021,4);
    rod(pink,[0,.59,.207],[0,1.48,.554],.135,.077,4);
    rod(coral,[0,1.46,.54],[0,1.31,.871],.09,.01,4);
   }
   break;
  }
  case 'phones':{
   root.scale.x=.976;
   q(ink,0,.136,0,1.67,.232,1.76,.097);
   rod(metal,[0,.133,0],[0,2.735,0],.079);
   q(wood,0,2.66,0,1.407,.212,.581,.096);
   bend(ink,[[-.812,1.571,0],[-.711,2.607,0],[0,2.911,0],[.711,2.607,0],[.812,1.571,0]],.146);
   for(const s of [-1,1]){
    o(ink,.677*s,1.577,0,.271,.681,.54);
    o(sage,.812*s,1.587,0,.177,.55,.424);
    rod(gold,[.978*s,1.576,0],[1.001*s,1.576,0],.181);
   }
   break;
  }
  case 'bento':{
   q(0xaf3e25,0,.463,0,2.891,.916,1.896,.144);
   q(ink,0,.896,0,2.676,.168,1.74,.08);
   q(egg,-.59,.97,0,1.35,.252,1.48,.12);
   o(coral,-.59,1.096,0,.216,.135,.216);
   for(let j=0;j<8;j++)o([gold,0xe3692f,leaf,leaf][j%4],.51+.47*(j%2),1.053,.175*(j-3.51),.219,.154,.168);
   for(let j=0;j<2;j++)rod(honey,[-1.42,1.19,.42+j*.106],[1.41,1.19,.128+j*.106],.039,.05);
   break;
  }

  case 'cat':{
   cylinder(sage,0,.099,0,.836,.188,.834);
   bulb(0xe1863d,0,.743,-.211,.52,.683,.52);
   o(egg,0,.766,.077,.443,.5,.328);
   for(const s of [-1,1]){
    o(s===1?egg:0xe1863d,s*.286,.413,.335,.181,.268,.254);
    rod(0xdf893b,[s*.445,1.842,.118],[s*.606,2.346,.066],.242,.017,12);
   }
   o(0xe99849,0,1.558,.122,.777,.674,.686);
   for(const s of [-1,1]){
    o(egg,s*.163,1.391,.748,.217,.18,.097);
    o(ink,s*.286,1.61,.751,.106,.131,.094);
    o(egg,s*.314,1.681,.842,.044,.043,.028);
   }
   o(pink,0,1.438,.855,.091,.073,.046);
   bend(0xce752d,[[.247,.439,-.456],[.749,.51,-.352],[.891,1.131,-.396]],.103);
   hoop(coral,0,1.034,-.039,.49,.057);o(honey,0,1.016,.483,.141,.153,.123);
   break;
  }
  case 'fish':{
   q(wood,0,.151,0,2.927,.298,1.9,.109);
   q(0x326873,0,1.029,-.81,2.903,1.585,.16,.065);
   for(const x of [-1,1])for(const z of [-1,1])q(sage,x*1.398,.99,z*.803,.104,1.51,.118);
   for(const z of [-.82,.82])q(gold,0,1.802,z,2.96,.128,.106,.043);
   for(const x of [-1.4,1.4])q(gold,x,1.803,0,.149,.143,1.698,.054);
   for(let i=0;i<17;i++)o(i%2?sage:honey,1.193*sin(i*3.6),.334,.638*cos(i*3.1),.171,.164,.144);
   for(const [x,y,v] of [[-.45,1.17,1],[.55,.746,-1]]){
    o(egg,x,y,0,.502,.244,.21);o(coral,x+v*.18,y+.08,.011,.248,.168,.213);
    o(ink,x+v*.312,y+.073,.164,.043,.044,.042);
    for(const s of [-1,1])bulb(coral,x-v*.578,y+s*.096,0,.197,.092,.12,-v*s*.552);
   }
   for(let j=0;j<4;j++)o(0xc3f4f3,.583+j*.161,1.137+j*.152,.168,.057,.057,.057);
   if(!small)mesh(root,new T.BoxGeometry(2.807,1.489,1.595),new T.MeshBasicMaterial({color:0x95dbec,transparent:true,opacity:.22,depthWrite:false}),0,1,0);
   break;
  }
  case 'bus':{
   q(egg,0,.975,0,2.903,1.361,1.548,.217);
   q(sage,0,.644,0,2.907,.576,1.561,.161);
   for(const z of [-1,1]){
     for(let j=0;j<4;j++)q(ink,-1.015+.672*j,1.246,.763*z,.582,.556,.1,.043);
     for(const x of [-.919,.919]){
       rod(ink,[x,.356,z*.562],[x,.356,z*.894],.332,.332,17);
       rod(metal,[x,.356,z*.893],[x,.356,z*.9],.173);
     }
     o(honey,-1.431,.744,z*.527,.063,.137,.12);
   }
   q(blue,-1.401,1.193,0,.138,.547,1.351,.065);
   q(gold,0,1.694,0,.877,.189,.81,.076);
   break;
  }
  case 'bird':case 'basket':case 'cup':case 'lantern':{
   cylinder(id==='lantern'?wood:ink,0,.13,0,.83,.259,.794);
   cylinder(gold,0,.298,0,.737,.135,.652);
   if(id==='bird'){
    for(let i=0;i<14;i++){
     const a=i*tau/14,d=sin(a),z=cos(a);
     rod(egg,[d*.329,.71,z*.329],[d*.782,2.27,z*.782],.043,.157,8);
     o(egg,.73*d,2.186,z*.73,.161,.271,.164);
    }
    o(egg,0,.73,0,.426,.462,.426);hoop(sage,0,.898,0,.389,.084);
    hoop(egg,0,1.213,0,.521,.035);
   }else if(id==='basket'){
    rod(ink,[0,.2,-.588],[0,2.43,-.588],.089);
    q(egg,0,2.439,-.648,1.852,1.301,.215,.1);
    q(coral,0,2.331,-.537,.924,.629,.047);
    q(egg,0,2.331,-.509,.785,.479,.014);
    hoop(coral,0,2.069,-.051,.516,.061);
    o(0xe97429,0,1.035,.186,.688,.688,.688);
    for(let j=0;j<3;j++)ring(ink,0,1.035,.186,.689,.018,[pi/2,j*pi/3,0,'YXZ']);
    hoop(ink,0,1.035,.186,.689,.017);
   }else if(id==='cup'){
    cylinder(gold,0,.858,0,.39,1.019,.158);
    cylinder(gold,0,1.745,0,.22,1.188,.694);
    hoop(0xffdb8c,0,2.313,0,.738,.075);
    cylinder(wood,0,2.344,0,.676,.013);
    for(const s of [-1,1])ring(gold,.543*s,1.925,0,.349,.078);
    o(honey,0,1.954,.54,.286,.267,.11);o(coral,0,1.954,.599,.204,.201,.077);
   }else{
    q(0xffd27a,0,1.212,0,1.212,1.737,1.212,.184);
    for(const s of [-1,1])for(const k of [-1,1])q(coral,.57*s,1.186,.57*k,.165,1.803,.165,.073);
    for(const y of [.455,1.953])q(coral,0,y,0,1.491,.179,1.491,.083);
    cylinder(wood,0,2.259,0, .976,.484,.244,4);
    o(gold,0,2.552,0,.152,.154,.154);
   }
   break;
  }
  default:throw new Error('Unknown desk prop '+id);
 }
 const item=b.finish(root,.033,.78,!small);item.material.side=T.DoubleSide;
 return root;
}
