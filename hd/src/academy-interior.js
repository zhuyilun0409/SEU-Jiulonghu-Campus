import * as T from 'three';
import {kit,origin,pi,tau,V} from './academy-kit.js';
import {sprayTexture} from './planting.js';
import {pourOver} from '../../src/campus-rooms.js';

const ink=0x252629,steel=0x575859,wood=0xa37151,oak=0x85553d,pale=0xeeeae1,
  stone=0xd2cfc8,white=0xf6f5f1,glow=0xfffee9,glass=0xffffff;
const half=pi/2;
function fern(k,x,z,h=1.5,y=0){
  const {part,cylinder,pipe,rand,pool}=k;
  const r=h*.33;
  cylinder(0xc1b4a0,x,y+r/2,z,r,r);cylinder(0xba8656,x,y+.074*r,z,r*1.03,.08*r,'metal');
  cylinder(0x463626,x,y+r,z,r*.92,.026);
  for(let i=0;i<23;i++){
    const a=i*2.399,b=.34+rand()*.98,reach=h*.26*Math.sin(b);
    const tip=[x+Math.sin(a)*reach,y+h*(.43+.5*Math.cos(b)),z+Math.cos(a)*reach];
    pipe(0x50653b,[x,y+r,z],tip,h*.004,'paint');
    const q=new T.Quaternion().setFromEuler(new T.Euler(b,a,.25*Math.sin(i),'YXZ'));
    part('leaf','paint',[0x35653e,0x5d853f,0x2c5743,0x719344][i%4],...tip,.119*h,.43*h,.028*h,q);
  }
  pool(x,z,r,r);
  if(!y&&h>1.4)k.solid(x,.44,z,r,.9,r);
}
// Axes follow the published axonometric. From the west entrance, +X follows
// the long aisle, +Z is the glazed south side. Dimensions are estimates.
function shell(k){
  const {box,solid,pool,cylinder,pipe,sign}=k;
  box(stone,0,-.11,0,46.4,.22,14.64,'floor',true);
  box(0x343538,0,3.79,0,46.4,.2,14.65,'paint',true,0,false);
  for(const s of [-1,1]){
    box(white,0,3.4,s*5.02,46,.59,4.56,'paint',false,0,false);
    box(white,0,3.145,s*2.79,46,.18,.16);
    box(steel,0,.058,s*7.22,46,.113,.074);
    box(white,0,2.972,s*7.24,46,.334,.159);
    solid(0,1.62,s*7.24,46,3.24,.08);
  }
  for(let i=0;i<23;i++){
    const x=-22+2*i;
    box(glass,x,1.48,7.233,1.994,2.914,.026,'glass');
    box(0xb9c2bf,x-1,1.46,7.223,.012,2.92,.034);
    box(0xeeeeed,x,1.53,-7.23,1.963,2.88,.024,'glass');
    box(steel,x-1,1.56,-7.23,.058,3.12,.111);
    box(pale,x,2.82,-7.22,2,.37,.12);
  }
  for(const z of [-1.7,1.7]){
    box(ink,2.61,3.245,z,40.39,.051,.053);
    for(let i=-10;i<=10;i++){
      const x=i*2;
      if(x< -17)continue;
      cylinder(ink,x,3.169,z,.052,.151);
      cylinder(0x16171a,x,3.036,z,.149,.201);
      cylinder(glow,x,2.93,z,.117,.016,'light');
      pool(x,z,1.91,2.76,true);
    }
  }
  for(let i=-4;i<=5;i++){
    const x=i*4.18+.45;
    box(0x363639,x,3.51,0,.29,.399,5.62);
    box(ink,x+.42,3.282,0,.041,.032,3.41);
    for(const z of [-1.7,1.7])pipe(ink,[x,3.22,z],[x,3.51,z],.019);
    for(const z of [-5.24,5.98])cylinder(glow,x,3.09,z,.123,.026,'light');
  }
  for(const x of [-17.63,-9.04]){
    for(const s of [-1,1]){
      box(white,x,1.574,-.4+s*4.62,.266,3.15,4.98,'paint',true);
      for(let i=0;i<4;i++)box(i%2?steel:oak,x-.26+i*.163,1.429,-.4+s*2.047,.106,2.847,.661,'wood',false,.136*(i%2?1:-1));
      solid(x,1.4,-.4+s*2.052,.69,2.8,.64);
    }
    box(white,x,3.149,-.4,.322,.591,5.74);
    box(ink,x,2.816,-.4,.317,.091,4.38);
  }
  // White screens and timber deck beyond the folding glass doors.
  for(let j=0;j<42;j++)box(oak,-17.51+j*.201,-.053,8.4,.192,.1,2.54,'wood');
  for(let i=0;i<=10;i++)box(steel,-17.5+i*.838,1.46,7.157,.042,2.92,.087);
  box(white,-13.3,1.3,9.62,8.6,2.6,.079);
  for(let i=0;i<55;i++)box(pale,-17.54+.157*i,1.28,9.49,.042,2.56,.18);
  for(const x of [-17.56,-9.06])box(white,x,1.28,8.38,.1,2.56,2.42);
  // A pair of clear glass doors beneath a plain white ceiling.
  box(white,-20.3,3.425,0,5.24,.59,6.67,'paint',false,0,false);
  box(glass,-22.99,1.54,0,.055,3.08,14.51,'glass',true);
  box(ink,-22.96,2.92,0,.19,.34,14.5);
  for(const z of [-7,-4.48,-2.15,-.94,.27,2.4,4.8,7])box(steel,-22.957,1.432,z,.071,2.863,.048);
  for(const z of [-1.066,-.811])pipe(ink,[-22.836,.68,z],[-22.836,1.61,z],.025);
  box(ink,-22.846,2.556,-.94,.085,.189,.548);
  sign('安全出口','',-22.798,2.556,-.94,.45,.159,half,'type','#82ffb3');
  box(wood,-20.224,1.52,3.45,5.209,3.04,.204,'wood',true);
  sign('健雄书院','东 南 大 学',-20.228,1.758,3.326,2.782,.854,pi,'letter','#352820');
  for(const x of [-21.99,-18.43])fern(k,x,2.717,1.627);
  // Seven heads with short double-ended luminous tubes, suspended at the entry.
  pipe(ink,[-20.15,3.147,-.76],[-20.15,2.802,-.76],.024);
  for(let j=0;j<7;j++){
    const a=j*tau/7,r=.81+(j%2)*.28,x=-20.15+r*Math.cos(a),z=-.76+r*Math.sin(a),y=2.652+.086*(j%3);
    pipe(ink,[-20.15,2.8,-.76],[x,y,z],.027);
    const end=t=>[x+t*Math.sin(a+.6),y+t*.37*Math.sin(a*3),z+t*Math.cos(a+.6)];
    pipe(ink,end(-.11),end(.11),.038);
    for(const d of [-1,1])pipe(glow,end(d*.112),end(d*.345),.027,'light');
  }
  pool(-20,-.76,3.3,3,true);
}
// Each seat has a separate approach direction for the existing sit animation.
function chair(k,x,z,a=0,activity){
  const {part,box,sit,solid}=k,c=Math.cos(a),s=Math.sin(a);
  const piece=(col,u,y,v,w,h,d,soft=false)=>part(soft?'soft':'box','paint',col,x+c*u+s*v,y,z-s*u+c*v,w,h,d,a);
  for(const d of [-1,1]){
    piece(steel,d*.218,.241,0,.031,.425,.035);
    piece(steel,d*.218,.04,0,.044,.043,.531);
    piece(ink,d*.213,.627,.198,.037,.426,.044);
  }
  piece(0x29292a,0,.455,0,.514,.096,.489,true);
  piece(0x303136,0,.815,.227,.51,.389,.055,true);
  piece(steel,0,.87,.194,.23,.039,.016);
  solid(x,.469,z,.504,.938,.504,a);sit(x,z,a,a,activity);
}
function table(k,x,z,w,d){
  const {box,solid}=k;
  box(white,x,.747,z,w,.064,d);box(0xbab9b6,x,.692,z,w-.13,.053,d-.118);
  for(const a of [-1,1])for(const b of [-1,1])box(0xb3b6b7,x+a*(w/2-.116),.359,z+b*(d/2-.128),.055,.717,.055,'metal');
  solid(x,.385,z,w,.77,d);
}
function hall(k){
  const {box,sign,pipe,part}=k;
  box(0x262629,-13.12,1.63,-2.683,7.604,2.925,.158,'paint',true);
  box(pale,-13.12,1.68,-2.573,7.14,2.509,.087);
  box(ink,-13.12,1.794,-2.514,3.965,1.922,.065);
  box(0xe5e9e8,-13.12,1.794,-2.473,3.846,1.811,.025,'light');
  sign('健雄书院','东 南 大 学    ·    吴 健 雄 学 院',-13.12,1.856,-2.451,2.181,.691,0,'letter','#333537');
  box(wood,-15.866,.556,-1.827,.837,1.108,.598,'wood',true);
  box(oak,-15.866,1.149,-1.827,.939,.092,.665,'wood');
  pipe(ink,[-16.079,1.18,-1.75],[-16.079,1.38,-1.944],.013);
  for(let j=0;j<4;j++){
    const z=2.09+j*1.289;
    for(const x of [-15.26,-11.42]){
      table(k,x,z,2.762,.509);
      for(const offset of [-.916,0,.916])chair(k,x+offset,z+.509);
    }
  }
  for(const z of [-2.119,1.654])box(0x515252,-9.69,1.55,z,.56,3.1,.39,'paint',true);
  box(white,-13.12,1.568,-2.856,8.37,3.134,.144,'paint',true);
  box(white,-20.157,1.57,-3.121,4.8,3.14,.131,'paint',true);
  // Built-in reception bench opposite the entrance lettering.
  box(oak,-20.3,.213,-2.771,3.486,.425,.661,'wood',true);
  part('soft','paint',steel,-20.3,.451,-2.771,3.48,.129,.668);
  for(const x of [-21.41,-20.3,-19.19])k.sit(x,-2.755,pi,0);
  sign('积 健 为 雄','',-20.34,1.795,-3.035,2.24,.661,0,'letter','#513f35');
}
function shelves(k,x,z,w,h=2.69,rows=6,face=1){
  const {box,rand}=k;
  box(0x664332,x,h/2,z-.126*face,w,h,.153,'wood');
  for(const s of [-1,1])box(wood,x+s*(w/2-.019),h/2,z,.04,h,.422,'wood');
  const colors=[0x993931,0x757b80,0xb27246,0xb7c6d0,0xf4efd9,0xe8dbbc,0x33465c,0x427271];
  for(let r=0;r<rows;r++){
    const y=.118+r*(h-.13)/rows;
    box(wood,x,y,z,w,.042,.421,'wood');
    if(rand()<.186)continue;
    for(let i=0;i<Math.floor((w-.085)/.074)-Math.floor(rand()*3);i++){
      const u=x-w/2+.064+i*.074,b=.203+.123*rand();
      box(colors[Math.floor(rand()*8)],u,y+b/2+.021,z+.048*face,.067,b,.227);
      if(i%3===0)box(pale,u,y+.087,z+.166*face,.05,.033,.011);
    }
  }
  box(wood,x,h,z,w,.048,.421,'wood');
  k.solid(x,h/2,z,w,h,.387);
}
function rooms(k){
  const {box,sign,part,sit}=k;
  for(let i=0;i<4;i++){
    const x=-6.198+i*5.692;
    box(pale,x-2.841,1.555,-4.834,.143,3.11,4.717,'paint',true);
    box(0xbdbfbc,x,1.585,-7.09,5.61,1.29,.092);
    box(white,x,2.85,-2.615,5.67,.6,.19);
    box(white,x+.113,1.259,-2.615,.831,2.52,.14,'paint',true);
    sign(['讨论室','导师室','讨论室','导师室'][i],'',x+.102,1.621,-2.537,.572,.184,0,'type','#383838');
    box(white,x+1.064,1.28,-2.62,1.072,2.56,.169,'paint',true);
    if(i%2)box(glass,x+2.194,1.248,-2.62,1.109,2.496,.022,'glass',true);
    for(const u of [1.631,2.754])box(steel,x+u,1.268,-2.62,.055,2.54,.088);
    if(!(i%2))box(glass,x+2.717,1.239,-3.208,.033,2.476,1.143,'glass',true);

    if(i%2)box(ink,x+1.769,1.051,-2.559,.057,.404,.056);
    for(const d of [-1,1])box(0xb2b1ac,x-1.522+d*1.203,1.357,-2.786,.176,2.714,1.043,'paint',true);
    box(0xb7b5af,x-1.522,2.579,-2.787,2.548,.341,1.058);
    box(oak,x-1.522,1.24,-3.281,2.292,2.474,.108,'wood',true);
    for(const d of [-1,1]){
      const cx=x-1.522+d*.827;
      box(oak,cx,.205,-2.763,.597,.41,.855,'wood',true);
      part('soft','paint',0x363535,cx,.462,-2.763,.61,.126,.853);
      sit(cx,-2.76,d*half,0);
      shelves(k,x-1.522+d*.556,-3.108,1.105,2.31,5);
    }
    table(k,x+.147,-5.163,2.42,.925);
    for(const s of [-1,1])for(const m of [-1,1])chair(k,x+.148+s*.581,-5.166+m*.833,m===1?0:pi,i%2?undefined:'meeting');
  }
  box(white,13.729,1.578,-4.875,.159,3.156,4.642,'paint',true);
}
export const bays=[-4.83,2.41,9.65];
export const exhibits=[
  ['积健为雄','01  /  书院题名','“健雄书院”由金耀基题写。院名纪念物理学家吴健雄，也呼应了蔡元培手书的“积健为雄”。'],
  ['吴健雄','02  /  科学之路','吴健雄曾在国立中央大学学习物理。沿着这面玻璃墙走下去，窗外是今天九龙湖校区的桃园。'],
  ['镜中的世界','03  /  宇称','把一个物理过程换成它在镜子里的样子，规律还会相同吗？吴健雄和合作者的实验揭示，弱相互作用中宇称并不守恒。']
];
function reading(k){
  const {box,sign,solid,part,sit,pool,cylinder}=k;
  for(const [j,x] of bays.entries()){
    // Concave black banquette on the study side. The reverse of the same
    // glass blocks is the outside edge of the window gallery.
    for(let i=-8;i<=8;i++){
      const a=i*.068,u=x+Math.sin(a)*3.56,z=.694+Math.cos(a)*3.56;
      for(let h=0;h<9;h++){
        const v=.858+.234*h;
        box(h%3?0xe5edee:0xb5c7bd,u,v,z,.23,.223,.129,'ice',false,a);
        box(0xd5d8d4,u,v-.117,z,.245,.012,.138,'paint',false,a,false);
      }
      box(0xb4bfbb,u-.12*Math.cos(a),1.795,z+.12*Math.sin(a),.012,2.11,.148,'paint',false,a,false);
      box(oak,u,.38,z,.253,.758,.212,'wood',false,a);
      box(oak,u,2.96,z,.265,.259,.34,'wood',false,a);
      const cx=x+3.219*Math.sin(a),cz=.694+3.219*Math.cos(a);
      box(oak,cx,.194,cz,.237,.388,.624,'wood',false,a);
      box(0x383837,cx,.455,cz,.239,.139,.643,'paint',false,a);
      if(i%3===0)sit(cx,cz,a,pi+a,'reading');
    }
    for(let i=-2;i<=2;i++){
      const a=i*.223;
      solid(x+Math.sin(a)*3.219,.257,.694+Math.cos(a)*3.219,.811,.514,.622,a);
      solid(x+Math.sin(a)*3.56,1.514,.694+Math.cos(a)*3.56,.872,3.028,.181,a);
    }
    box(oak,x,2.978,3.531,5.46,.227,1.88,'wood');
    for(const d of [-1,1]){
      box(wood,x+d*2.273,1.442,3.709,.939,2.884,2.151,'wood',true);
      box(oak,x+d*2.277,1.443,2.618,.83,2.79,.076,'wood');
      shelves(k,x+d*2.293,2.491,.849,2.864,7,-1);
      cylinder(glow,x+d*.92,2.852,3.186,.137,.029,'light');
      pool(x+d*.94,3.014,1.69,1.57,true);
    }
    // Wooden returns carry restrained lettering on the sunlit corridor side.
    box(wood,x-2.171,1.51,4.803,1.121,3.025,.046,'wood');
    const [title,sub]=exhibits[j];
    sign(title,'',x-2.175,1.847,4.836,1.037,.304,0,'letter','#261b18');
    sign(sub,'',x-2.175,2.145,4.836,.949,.175,0,'type','#74291e');
    for(const [i,t] of ['修己安人','学博明辨','存大慎微','积健为雄'].entries()){
      if(j===0)sign(t,'',x+2.26,2.161-.289*i,4.812,.779,.261,0,'letter','#201c18');
    }
    // White modular study desks, mesh-back chairs and a small plant on each.
    table(k,x,.302,3.521,1.09);
    for(const u of [-1.178,0,1.178])for(const d of [-1,1])chair(k,x+u,.302+d*.889,d===1?0:pi,'study');
    fern(k,x,.278,.44,.781);
    box(0x6d7776,x-.879,.804,.311,.319,.041,.236,'paint',false,.098);
    box(0xe3dfce,x-.879,.83,.311,.311,.016,.23,'paint',false,.098);
    box(0x3d4a59,x+.878,.807,.306,.371,.049,.241,'paint',false,-.13);
    pool(x,.3,2.91,2.163,true);
  }
  box(wood,-8.973,1.532,5.334,.17,3.064,3.644,'wood');
  sign('东南大学健雄书院','',-8.873,2.16,5.289,2.371,.39,half,'type','#862521');
  sign('积 健 为 雄','',-8.873,1.539,5.289,2.391,.644,half,'letter','#221b19');
  fern(k,-8.331,6.684,1.381);
}
function coffee(k){
  const {box,sign,solid,cylinder,part,pipe,rand}=k;
  box(0xb4aea4,23,1.855,0,.179,3.71,14.5,'paint',true);
  box(0xc0bcb5,18.382,1.558,-7.121,9.22,3.116,.11);
  const turn=new T.Quaternion().setFromAxisAngle(V(0,1,0),pi/6);
  const rotation=new T.Quaternion().setFromEuler(new T.Euler(0,-half,0))
    .multiply(new T.Quaternion().setFromEuler(new T.Euler(half,0,0))).multiply(turn);
  // Grey, white and charcoal hexagons on the end wall and the backsplash.
  for(let i=-21;i<=21;i++)for(let j=0;j<10;j++){
    const z=i*.344,y=.074+j*.3972+(i%2?.1986:0),n=rand();
    const col=n<.079?0x484847:n<.257?0x8e8980:n<.43?0xb3afa6:n<.68?0xdedbd3:0xf4f1ea;
    part('hex','paint',col,22.892,y,z,.45,.057,.45,rotation,false);
  }
  const back=new T.Quaternion().setFromEuler(new T.Euler(half,0,0)).multiply(turn);
  for(let i=0;i<27;i++)for(let j=0;j<4;j++){
    const x=14.02+i*.333,y=.89+j*.3845+(i%2?.19225:0);
    part('hex','paint',[0xf0eeea,0xaca9a4,0xf4f3f0,0xeeeae4,0x484847][Math.floor(rand()*5)],x,y,-7.039,.435,.038,.435,back,false);
  }
  for(const z of [-3.175,3.512])box(0x48494a,16.09,1.569,z,.597,3.138,.682,'paint',true);
  for(const [x,y,z,w,h,d] of [[19.5,.474,-6.611,6.496,.947,.81],[19.5,2.465,-6.726,6.496,.907,.635],[19.5,.492,-3.271,6.496,.981,.742]]){
    box(oak,x,y,z,w,h,d,'wood',true);
    for(let i=0;i<9;i++)box(i%2?wood:0xa16947,x-2.88+i*.72,y,z+d/2,.71,h-.058,.029,'wood');
    if(y<1)box(white,x,y+h/2+.044,z,w+.086,.088,d+.143);
  }
  box(glow,19.457,1.996,-6.433,6.463,.035,.027,'light');
  box(oak,22.616,1.071,1.347,.524,.081,8.044,'wood');
  for(const z of [-1.013,1.468,3.958]){
    box(steel,22.639,.52,z,.11,1.04,.098,'metal');
    chair(k,21.967,z,-half);
  }
  box(ink,20.51,1.374,-3.329,.917,.637,.476);
  box(0xb2b5b3,20.51,1.446,-3.066,.848,.21,.083,'metal');
  for(let i=0;i<7;i++)cylinder(i%3?white:ink,17.27+i*.208,1.157,-3.307,.159,.173);
  fern(k,18.923,-3.337,.648,1.077);
  pourOver(k);
  for(const x of [15.373,19.235])for(const z of [1.015,5.246]){
    cylinder(oak,x,.727,z,1.163,.059,'wood');cylinder(ink,x,.342,z,.094,.68);
    cylinder(ink,x,.034,z,.641,.056);solid(x,.371,z,1.006,.742,1.006);
    for(const d of [-1,1]){
      chair(k,x+d*.914,z,d*half,'coffee');
    }
  }
  fern(k,22.13,6.471,1.71);
  fern(k,14.34,-6.12,1.757);
}

function outside(k){
  const {rand,box,pipe,group}=k;
  // Layered courtyard scenery outside the window. Never captured from a still.
  box(0x8aa05d,0,-.226,0,128,.44,101,'outside');
  box(0xaaa394,0,.018,14.3,102,.039,3.33,'outside');
  for(let i=-1;i<2;i++){
    const x=i*34;
    box(0xe3d3b8,x,9.747,32,30,19.51,8,'outside');
    for(let j=0;j<6;j++){
      const y=1.63+j*3.19;
      box(0x48585f,x,y,27.92,29.09,1.88,.211,'outside');
      box(pale,x,y-1.119,27.75,30.26,.2,.891,'outside');
      for(let t=-11;t<=11;t++)box(t%3?0x617378:stone,x+t*1.292,y,27.769,t%3?.062:.254,1.919,.102,'outside');
    }
  }
  const material=new T.MeshLambertMaterial({side:T.DoubleSide,map:sprayTexture(rand),alphaTest:.43});
  const sprays=new T.InstancedMesh(new T.PlaneGeometry(),material,12*132);
  const o=new T.Object3D();
  for(let i=0;i<12;i++){
    const x=-31+i*5.7,z=11.7+rand()*4;
    pipe(0x493e2e,[-x,0,-z],[-x,4.566,-z],.183,'outside');
    pipe(0x493e2e,[-z-16,0,x],[-z-16,4.566,x],.183,'outside');
    pipe(0x493e2e,[x,0,z],[x,3.66,z],.197,'outside');
    for(let j=0;j<6;j++){
      const a=j*2.39;pipe(0x625042,[x,2.33,z],[x+2.13*Math.sin(a),4.87,z+2.13*Math.cos(a)],.069,'outside');
    }
    for(let j=0;j<132;j++){
      const a=2.4*j,r=rand()*3.3;
      o.position.set(x+r*Math.sin(a),2.47+rand()*4.55,z+r*Math.cos(a));
      o.rotation.set(rand()*pi,rand()*tau,rand()*pi);o.scale.setScalar(1.67+rand()*1.68);
      o.updateMatrix();sprays.setMatrixAt(i*132+j,o.matrix);sprays.setColorAt(i*132+j,new T.Color(j%3?0x749347:0x3b693c));
    }
  }
  group.add(sprays);
  const opposite=sprays.clone();opposite.rotation.y=pi;group.add(opposite);
  for(const d of [-1,1]){
    box(0xc2bba8,0,.021,d*9.72,81,.039,1.82,'outside');
    box(0xe6e6df,0,4.4,d*7.96,57,.24,2.39,'outside');
    box(0xf0eddf,d*27,3.37,0,5.43,.4,17,'outside');
    for(const z of [-5,5])box(stone,d*26,1.521,z,.581,3.06,.716,'outside');
  }
  box(0xe5e1d8,0,6.2,-26,68,12.4,5,'outside');
  for(let h=0;h<4;h++)box(0x57666b,0,1.6+h*3,-23.42,66,1.72,.162,'outside');
  box(0xbebfbb,-27.66,-.011,0,9.3,.025,15.3,'outside');
  box(0xdddacf,-32,2.43,-4,2,5.7,8.2,'outside');
  box(0xbebfbc,-31,1.48,.38,.66,2.96,.65,'outside');
  box(0x937456,-26.26,1.51,3.66,1.07,3.02,1.58,'outside');
  box(0xd4d5cf,-26.26,1.51,4.998,1.07,3.02,1.13,'outside');
  box(0xd5d3cb,-37.4,5.166,0,2.3,10.336,29,'outside');
  for(let i=0;i<3;i++)box(0x52616a,-36.069,1.655+i*3.282,0,.3,1.71,24,'outside');
  for(let i=-8;i<9;i++)box(0xc4c4bf,-35.89,4.951,i*1.493,.23,9.983,.132,'outside');
  const foliage=sprays.clone();foliage.rotation.y=-half;foliage.position.x=-16;group.add(foliage);
}
export function interior(world,seats,rand){
  const k=kit(world,seats,rand),{scene}=k;
  shell(k);hall(k);rooms(k);reading(k);coffee(k);outside(k);k.finish();
  const fill=new T.HemisphereLight(0xfffdf8,0xc6c4bc,1.86);
  const sun=new T.DirectionalLight(0xffedd0,2.3);
  sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
  Object.assign(sun.shadow.camera,{left:-28,right:28,top:16,bottom:-16,near:.5,far:93});
  sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.012;sun.shadow.bias=-.00031;
  sun.target.position.set(origin,1.6,0);
  const lamp=new T.PointLight(0xffe5c2,4.5,6.5,1.64);
  lamp.position.set(origin-20.15,2.722,-.76);
  scene.background=new T.Color();scene.fog=new T.FogExp2(0xe7dcbc,.007);
  scene.add(fill,sun,sun.target,lamp);
  const sky=new T.Color(0xbedff4),night=new T.Color(0x142d4b),fog=new T.Color(0xecdabb);
  function update(dt,state,day){
    k.day.value=day;const clear=state.weather?.29:1;
    scene.background.copy(night).lerp(sky,day);scene.fog.color.copy(night).lerp(fog,day);
    fill.intensity=1.08+.87*day;
    fill.color.set(day<.4?0xffead5:0xfffdfa);
    lamp.intensity=2.65+1.8*(1-day);
    sun.position.set(origin+Math.cos((state.hour-6)*pi/12)*23,8.2+5.1*day,31);
    sun.intensity=.089+2.15*day*clear;sun.color.set(0x9db3f8).lerp(fog,day);
  }
  return {scene,update};
}
