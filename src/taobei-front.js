import {trackArcade} from './taobei-arcade.js';
import * as T from 'three';
import R from '@dimforge/rapier3d-compat';
import {profile,stairs} from './taobei-plan.js';
import {frontLetters,wayfinding} from './taobei-sign.js';

const white=0xe9eae3,stone=0xbebcb4,edge=0x7f898b,silver=0xa6b2b4,steel=0x345062;
const clay=0xb66b52,wood=0x844532,bulb=0xffedca;
const {width,mid,tread,count,level}=stairs;
const axisZ=new T.Vector3(0,0,1);
const end=profile.at(-1)[0];

// One measured elevation for both editions. Keep the HD cladding, but build
// the walking surfaces, their handrails and both entries from the same plan.
export function northFront(ctx,hd){
  const {box,tube,add,collide,group,world,absolute}=ctx;
  const span=(x,y,z,w,h,d,tint=white,key='paint')=>{
    box(tint,x,y,z,w,h,d,key);
    collide(x,y,z,w,h,d);
  };
  trackArcade(ctx);
  if(!hd){
    box(0xf3f4ef,1.5,7.623,4.783,23.7,5.683,.31);
    box(0xabb1b0,1.5,10.497,4.79,23.84,.102,.43,'metal');
    box(0x62696b,1.5,4.765,4.757,23.79,.107,.364,'metal');
    for(let i=1;i<14;i++)box(0xb3bab7,-10.35+i*23.7/14,7.624,4.941,.019,5.57,.02,'metal');
    for(let i=1;i<5;i++)box(0xbbc0bc,1.5,4.78+i*1.136,4.941,23.69,.018,.025,'metal');
    for(const x of [-10.24,13.24])box(0xedece8,x,7.659,2.33,.216,5.605,4.81);
    for(let x=-9.84;x<13.4;x+=2.31){
      box(white,x,10.265,2.33,.303,.351,4.85);
      box(bulb,x,4.681,4.766,.48,.067,.162,'lamp');
    }
  }
  collide(1.5,7.623,4.783,23.7,5.683,.31);
  for(const x of [-10.24,13.24])collide(x,7.659,2.33,.216,5.605,4.81);
  frontLetters(ctx);wayfinding(ctx);
  // The upper glass lobby is recessed behind the sign. A slim ribbon of
  // glazing joins the gallery at the left; the stairwell stays open below.
  function door(x,y,z,w,n){
    const panel=w/(2*n);
    box(0x243642,x,y+1.89,z,w,3.78,.14,'metal');
    collide(x,y+1.89,z,w,3.78,.14);
    for(let i=0;i<2*n;i++){
      const u=x-w/2+panel*(i+.5),k=i%2?-1:1;
      box(i%2?0x395869:0x315166,u,y+1.324,z+.08,panel-.061,2.535,.065,'taobeiWindow');
      box(0x568094,u,y+3.219,z+.087,panel-.055,.974,.051,'taobeiWindow');
      box(silver,u+panel*.5,y+1.89,z+.125,.049,3.78,.073,'metal');
      box(0x69919c,u,y+2.343,z+.118,panel-.054,.045,.014,'metal',true);
      const pull=u+k*(panel*.5-.113);
      tube(0xd1c5a4,[pull,y+.792,z+.282],[pull,y+1.735,z+.282],.02,10);
      for(const h of [.81,1.72])tube(silver,[pull,y+h,z+.125],[pull,y+h,z+.28],.019,8);
      for(let j=-2;j<=2;j++)box(0xb0c6ca,u+j*panel*.16,y+1.346,z+.12,panel*.097,.051,.015,'paint',true);
    }
    for(const dy of [.041,2.642,3.755])box(silver,x,y+dy,z+.13,w+.078,.084,.125,'metal');
    box(steel,x,y+2.849,z+.181,w+.193,.28,.22,'metal');
    box(bulb,x,y+2.698,z+.233,w-.16,.031,.064,'lamp');
  }
  // The three low front steps lead to the recessed first-floor doors, on the
  // opposite side of the terracotta pier from the outdoor staircase.
  span(-17.74,.315,-1.078,13.13,.41,5.88,stone,'slab');
  for(let i=0;i<3;i++){
    const y=.52-i*.12,v=2.092+i*.408;
    span(-17.74,(y+.11)/2,v,13.13,y-.11,.409,0xb2b2ae,'slab');
    box(0xd6d4cd,-17.74,y-.021,v+.018,13.17,.043,.438,'slab');
    box(edge,-17.74,y+.003,v+.167,13.06,.006,.023,'metal',true);
  }
  door(-19.71,.52,-3.805,6.39,3);
  for(const x of [-24.09,-16.5,-11.47])box(bulb,x,4.54,-1.14,.153,.062,3.21,'lamp');
  span(-17.23,level-.192,-.88,13.89,.384,5.97,0xb8bdb9);
  box(steel,-17.23,level-.331,2.087,13.89,.114,.16,'metal');
  for(const y of [5.04,6])box(steel,-17.23,y,2.056,13.9,.072,.079,'metal');
  for(let i=0;i<=10;i++)box(steel,-24.1+1.371*i,5.48,2.05,.055,1.132,.055,'metal');
  box(0x588498,-17.23,5.51,2.05,13.89,.917,.024,'taobeiGlass');
  collide(-17.23,5.48,2.05,13.89,1.132,.078);
  for(const x of [-9.38,-3.11]){
    tube(clay,[x,.15,2],[x,4.67,2],.408,24,'clay');
    for(const y of [.32,1.22,2.12,3.02,3.92])tube(0x834836,[x,y,2],[x,y+.018,2],.411,24,'metal',true);
    collide(x,2.38,2,.788,4.52,.788);
  }
  const deckX=(end-10.35)*.5,deckW=end+10.35;
  span(deckX,level-.162,2.302,deckW,.324,4.595,white);
  box(0xceccc3,deckX,level-.015,2.302,deckW,.032,4.598,'slab');
  for(let u=-9.66;u<end;u+=1.4)box(0x999e9a,u,level-.33,2.302,.024,.021,4.58,'metal',true);
  for(const z of [1,3.81])box(bulb,deckX,level-.34,z,deckW-.68,.036,.089,'lamp');
  door(-4.56,level,.145,4.908,2);
  // Fine expansion joints and a timber-lined reveal give the landing scale.
  for(let i=0;i<5;i++)box(0xb6bbb9,-10.118,5.013+i*1.087,2.34,.036,.014,4.54,'metal',true);
  for(let j=0;j<4;j++)box(0xb5bab9,-10.115,7.644,.31+j*1.414,.031,5.46,.016,'metal',true);
  for(const z of [.46,.57,.68,4.06,4.17,4.28])box(0xa86c4a,-10.087,7.597,z,.116,5.26,.078,'paint');
  box(steel,-10.013,5.022,2.42,.093,.202,4.34,'metal');
  box(steel,-10.022,8.667,2.351,.292,.142,4.487,'metal');
  box(bulb,-9.996,8.592,2.35,.158,.033,4.16,'lamp');
  for(let j=0;j<14;j++){
    const u=-9.522+j*1.671;
    box(0xb4bcba,u,7.625,4.623,.015,5.544,.016,'metal',true);
  }
  for(const y of [5.039,6.632,8.242,9.869])box(0xb0b6b6,1.54,y,4.621,23.41,.014,.016,'metal',true);
  // The two recesses at the back of the entry are lined in blue-grey glass.
  for(const x of [-13.246,-12.006]){
    box(0x3e606e,x,2.46,-.813,1.193,3.813,.084,'taobeiWindow');
    box(silver,x-.613,2.467,-.753,.054,3.887,.089,'metal');
    box(steel,x,3.604,-.748,1.204,.069,.087,'metal');
  }
  for(const u of [-8.79,-7.91,-7.03]){
    box(0x416476,u,6.791,.074,.813,3.73,.086,'taobeiWindow');
    box(silver,u-.427,6.791,.107,.036,3.73,.091,'metal');
  }
  // Two 14-tread runs, a real intermediate landing, open soffit and supports.
  // A sloped collider tangent to the stair noses prevents rocking on both
  // ascent and descent. Only the plate is solid so one can walk underneath.
  function segment([r,low],[l,high]){
    const dx=r-l,dy=high-low,theta=-Math.atan2(dy,dx),len=Math.hypot(dx,dy);
    const rot=new T.Quaternion().setFromAxisAngle(axisZ,theta);
    const centre=new T.Vector3((r+l)/2,(low+high)/2,mid);
    const at=(offset,z)=>new T.Vector3(0,offset,z-mid).applyQuaternion(rot).add(centre);
    function shape(col,offset,z,w,h,d,mat='paint',fine=false){
      add(new T.BoxGeometry(w,h,d).applyQuaternion(rot).translate(...at(offset,z).toArray()),col,mat,fine);
    }
    function surface(offset,z,h,d){
      const p=absolute(...at(offset,z).toArray());
      world.createCollider(R.ColliderDesc.cuboid(len/2,h/2,d/2)
        .setTranslation(p.x,p.y,p.z).setRotation(group.quaternion.clone().multiply(rot)));
    }
    surface(-.127,mid,.302,width);
    shape(white,-.215,mid,len+.086,.258,width);
    if(dy){
      for(let j=0;j<count;j++){
        const u=r-(j+.5)*tread,y=low+(j+1)*dy/count;
        box(0xc1c3bc,u,y-.151,mid,tread+.002,.293,width-.116,'slab');
        box(0xe2e0d6,u+.017,y-.027,mid,tread+.036,.055,width-.071,'slab');
        for(const off of [.091,.13])box(0x828988,u+off,y+.001,mid,.017,.005,width-.34,'metal',off<.1);
      }
    }else{
      box(0xd7d5cc,centre.x,high-.084,mid,dx,.168,width,'slab');
      for(const sign of [-1,1]){
        const x=centre.x+sign*(dx*.5-.161);
        span(x,high*.5-.08,mid+sign*(width*.5-.26),.279,high-.3,.28,white);
      }
    }
    for(const side of [-1,1]){
      const z=mid+side*(width/2-.045),rail=z-side*.065;
      shape(white,-.049,z,len+.079,.597,.145);
      surface(.431,rail,1.016,.111);
      shape(0x7f969d,.135,rail,len+.056,.068,.113,'metal');
      const sections=dy?4:2;
      for(let j=0;j<sections;j++){
        const t=j/sections,u=l+dx*t,y=high-dy*t;
        box(silver,u,y+.614,rail,.046,.955,.045,'metal');
        box(0x52636a,u,y+.265,rail,.089,.114,.101,'metal',true);
        const k=rail+side*.035;
        tube(steel,[u,y+.262,k],[u+dx/sections,y+.262-dy/sections,k],.016,6,'metal',true);
      }
      // Shear the pane so its two end edges stay vertical at the landings.
      const pane=new T.BoxGeometry(dx-.012,.793,.025);
      pane.applyMatrix4(new T.Matrix4().makeShear(-dy/dx,0,0,0,0,0));
      add(pane.translate(centre.x,centre.y+.657,rail),0x5e8c92,'taobeiGlass');
      tube(wood,[l,high+1.096,rail],[r,low+1.096,rail],.047,12);
      tube(0xb0a793,[l,high+1.041,rail],[r,low+1.041,rail],.018,8,'metal',true);
      shape(bulb,-.162,z+side*.078,len-.032,.031,.013,'lamp');
    }
  }
  for(let i=0;i<profile.length-1;i++)segment(profile[i],profile[i+1]);
  for(const sign of [-1,1]){
    const v=mid+sign*(width*.5-.11);
    tube(wood,[stairs.foot,stairs.base+.153,v],[stairs.foot,stairs.base+1.096,v],.047,12);
    tube(wood,[end-.46,level+1.096,v],[end,level+1.096,v],.047,12);
    tube(silver,[end-.46,level,v],[end-.46,level+1.096,v],.024,10);
  }
}
