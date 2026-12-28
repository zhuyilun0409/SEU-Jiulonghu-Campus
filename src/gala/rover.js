import * as T from 'three';
import {group,mesh,batch} from '../range/geometry.js';
import {cylinder,hoop,navy,black,cream,gold,steel,red} from './workshop.js';
import {inks,colors} from './rules.js';
import {height} from './model.js';
const {PI,sin,cos,abs,min,max}=Math;
export function gift(parent,rich=false){
 const b=batch(),w=rich?.89:.795,d=w*.876,c=rich?0xffad13:0xe39956;
 b.box(c,0,0,0,w,w*.82,d,.053);
 b.box(rich?0xffda3c:0xf5ba7b,0,.23,0,w+.017,.188,d+.021,.039);
 b.box(rich?red:cream,0,.02,.001,.19,w*.84,d+.035,.02);
 b.box(rich?red:cream,0,.016,0,w+.036,w*.844,.135,.011);
 b.box(cream,-.21,.051,d*.53,.167,.153,.02);
 if(rich){
   for(const i of [-1,1])b.ball(gold,i*.144,w*.5,0,.152,.122,.1,[0,0,.4*i]);
   b.box(cream,.204,.381,-.183,.139,.089,.139,.013,[0,.6,0]);
 }
 const a=b.finish(parent,.083,.66);a.visible=false;
 return a;
}
function robot(parent,id){
 const b=batch(),c=inks[id],helmet=group(parent,0,1.029,0);
 b.box(black,0,0,0,1.01,.748,.824,.18);
 b.box(c,0,.076,-.031,1.06,.682,.89,.178);
 b.box(cream,0,.077,.273,1.006,.549,.35,.141,[-.29,0,0]);
 b.box(black,0,.087,.349,.931,.501,.344,.138,[-.32,0,0]);
 b.box(0x243d51,0,.237,.439,.686,.14,.086,.041,[-.37,0,0]);
 for(const d of [-1,1]){
   b.rod(navy,[.458*d,.055,-.06],[.582*d,.055,-.06],.223,.223,14);
   b.rod(c,[.565*d,.055,-.06],[.623*d,.055,-.06],.163,.163,14);
   b.rod(cream,[.616*d,.055,-.06],[.635*d,.055,-.06],.083,.083,12);
 }
 b.box(c,0,.319,.034,1.112,.168,.764,.063);
 b.box(cream,0,.416,-.053,.321,.046,.597,.021);
 if(!id){
   b.rod(navy,[-.304,.38,-.178],[-.414,.667,-.202],.036);
   b.ball(gold,-.414,.683,-.202,.114);
   b.box(c,0,.302,.411,.864,.085,.283,.029);
 }else if(id===1){
   for(const d of [-1,1]){
     b.box(cream,d*.31,.467,-.051,.161,.35,.201,.054,[.1,0,-d*.334]);
     b.box(red,d*.353,.6,-.035,.115,.101,.166,.033);
   }
 }else if(id===2){
   b.box(plum,0,.426,.14,1.217,.144,1.126,.038,[0,.394,0]);
   b.box(gold,0,.534,.14,.21,.105,.21,.026,[0,.394,0]);
   b.rod(gold,[.598,.428,.074],[.652,.008,.112],.031);
   b.ball(gold,.663,.009,.114,.059);
 }else{
   b.rod(navy,[.085,.33,0],[.085,.592,0],.046);
   for(const d of [-1,1])b.ball(0xb2eb52,d*.179+.081,.576,0,.214,.089,.095,[0,.1,d*.3]);
 }
 b.finish(helmet,.23,.353);
 const eyes=group(helmet,0,.113,.52),e=batch();
 for(const d of [-1,1])e.box(0xaffff9,.176*d,0,0,.093,.189,.047,.02,[-.391,0,0]);
 const lights=e.finish(eyes,0,.36);lights.material.emissive.setHex(0x50d7bb);
 return {helmet,eyes};
}
const plum=0x453d73;
export function rover(scene,id){
 const root=group(scene),pivot=group(root),base=group(pivot),b=batch(),c=inks[id];
 cylinder(b,black,0,.314,0,.426,.248,12);
 cylinder(b,c,0,.509,0,.46,.416,12,.39);
 cylinder(b,cream,0,.558,0,.45,.074,12);
 b.box(navy,0,.497,.378,.301,.244,.136,.034);
 b.box(gold,0,.493,.451,.152,.087,.033);
 b.box(navy,0,.481,-.355,.72,.454,.303,.064);
 b.box(c,0,.475,-.484,.614,.234,.133,.036);
 for(const d of [-1,1]){
   for(const a of [-1,1]){
     const z=a*.299;
     b.rod(black,[.285*d,.237,z],[.552*d,.237,z],.221,.221,10);
     b.rod(steel,[.552*d,.237,z],[.58*d,.237,z],.157,.157,8);
     b.rod(c,[.58*d,.237,z],[.61*d,.237,z],.083,.083,8);
   }
   b.ball(navy,.452*d,.627,.018,.135);
   b.rod(cream,[.443*d,.657,.025],[.625*d,.51,.303],.102);
   b.box(c,.614*d,.509,.344,.261,.254,.264,.084);
   b.box(black,.632*d,.525,.463,.231,.169,.132,.056);
 }
 b.finish(base,.225,.436);
 const {helmet,eyes}=robot(base,id);
 const kart=batch();
 kart.box(c,0,.212,.456,.83,.191,.633,.064);
 kart.box(navy,0,.165,.75,1.29,.145,.191,.044);
 kart.box(c,0,.701,-.671,1.31,.102,.299,.042);
 kart.box(cream,0,.722,-.671,.235,.094,.312,.03);
 for(const d of [-1,1])kart.box(navy,d*.34,.449,-.644,.069,.43,.097,.015);
 const car=kart.finish(base,.116,.43);
 const plane=mesh(root,new T.CircleGeometry(.732,24).rotateX(-PI/2),new T.MeshBasicMaterial({color:0x060f22,transparent:true,opacity:.42,depthWrite:false}),0,.093,.037);
 const ring=mesh(root,new T.RingGeometry(.658,.741,36).rotateX(-PI/2),new T.MeshBasicMaterial({color:c}),0,.106,0);
 const arrow=new T.BufferGeometry();
 arrow.setAttribute('position',new T.Float32BufferAttribute([-.237,.108,.784,.237,.108,.784,0,.108,1.136],3));
 const tip=mesh(pivot,arrow,new T.MeshBasicMaterial({color:c,side:T.DoubleSide}));
 const shield=mesh(pivot,new T.SphereGeometry(.956,20,12),new T.MeshBasicMaterial({color:0xcefcff,transparent:true,opacity:.18,depthWrite:false}),0,.674,0);
 const cap=batch();
 hoop(cap,cream,0,.464,0,.899,.035);hoop(cap,gold,0,1.187,0,.763,.025);
 const brace=cap.finish(pivot,.12,.4);
 const bag=group(base,0,1.99,0),s1=gift(bag),s2=gift(bag,true);
 let prev=-1,angle=0;
 const draw=(g,dt,time)=>{
   const p=g.seats[id],racing=g.id===4;
   root.visible=!(p.done&&g.at-p.done>27);tip.visible=plane.visible=ring.visible=true;
   base.position.x=0;
   const a=Math.atan2(p.ax,p.az);
   const value=a-angle;
   if(!dt||prev!==g.index||racing)angle=a;
   else angle+=Math.atan2(sin(value),cos(value))*min(1,dt*19.4);
   prev=g.index;
   root.position.set(p.x*.001,0,p.z*.001);
   pivot.rotation.y=angle;
   const y=height(p)*.001,eye=p.stun?.22:sin(time*1.67+id*4)<-.992?.076:1;
   car.visible=racing;eyes.scale.y=eye;root.scale.setScalar(racing?.82:1);
   base.position.y=(g.id===5?.094:.068)+y+.029*sin(p.step*.004);
   base.rotation.x=p.stun?-.231:p.dash?.14:p.hop?.11*sin(p.hop*.189):0;
   base.rotation.z=p.stun?sin(g.at*.58)*.35:p.hop&&g.id===4?PI*2*(p.hop/41):sin(p.step*.002)*.029;
   helmet.rotation.x=-.17+.052*sin(time*3.1+id)+min(.12,p.dash*.016);
   helmet.rotation.y=sin(time*1.47+id)*.118;
   s1.visible=p.bag===1;s2.visible=p.bag===3;bag.rotation.y=time;
   plane.material.opacity=.458-y*.142;plane.scale.setScalar(1+y*.246);
   ring.material.color.setHex(p.safe&&g.at%8<4?cream:c);
   ring.scale.setScalar(p.magnet?1.2:p.dash?1.12:1);
   shield.visible=p.brace>0;brace.visible=shield.visible;
   shield.material.color.setHex(p.brace>8?c:cream);
   if(p.done){
     const part=min(1,(g.at-p.done)/28);
     base.position.y+=.065+sin(part*PI)*.807;
     root.scale.multiplyScalar(1-part*part);
   }
 };
 function salute(t,win,lose,raised,sway,fly){
   root.visible=true;root.scale.setScalar(1.098);
   root.position.set(sway,-1.043+raised+fly,0);
   plane.visible=ring.visible=brace.visible=shield.visible=tip.visible=car.visible=s1.visible=s2.visible=false;
   eyes.scale.y=lose&&raised>.3?.17:win?1.214:.85;
   pivot.rotation.y=win?sin(t*8.91)*.518:lose?0:cos(id*2+t*2.911)*.197;
   base.position.set(0,0,0);
   base.rotation.x=lose?.098:.02;
   base.rotation.z=lose?sway*1.36:win?sin(t*6.13)*.208:sin(id+t*4)*.069;
   helmet.rotation.x=lose?.183:-.147;
   helmet.rotation.y=win?0:sin(id+t*3.13)*.197;
 }
 return {draw,salute,root};
}
