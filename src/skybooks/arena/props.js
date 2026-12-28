import * as T from 'three';
import {batch,group} from '../../range/geometry.js';
import {library,supply} from './rules.js';
const {PI}=Math;
const ink=0x16294b,navy=0x244974,white=0xfffcde,mint=0x6af7e0,gold=0xffbc4e,red=0xf83746;
const axial=(b,c,z,len,r,end=r,y=0)=>b.rod(c,[0,y,z+len/2],[0,y,z-len/2],r,end,12);
function gun(root,k){
 const b=batch(),c=library[k].color;
 // Common pen grip and orange safety cap. Each outline is a different
 // stationery prop and is recognisable even at a small on-screen size.
 b.box(navy,0,-.126,.011,.127,.226,.16,.024,[-.32,0,0]);
 b.box(c,0,-.223,.045,.134,.057,.18,.017,[-.32,0,0]);
 b.box(ink,0,.001,-.12,.218,.21,.51,.043);
 b.box(c,0,.035,-.103,.225,.164,.388,.022);
 b.box(white,0,.069,-.117,.23,.033,.241);
 b.box(gold,0,-.081,-.124,.076,.102,.042);
 if(k===0){
   axial(b,navy,-.415,.383,.098,.082,.033);
   axial(b,c,-.554,.15,.125,.135,.033);
   axial(b,white,-.636,.085,.112,.107,.033);
   axial(b,ink,-.679,.015,.076,.076,.033);
   axial(b,white,-.134,.37,.053,.053,.17);
   for(const z of [-.229,.024])axial(b,navy,z,.045,.068,.068,.17);
   b.box(white,0,.025,.13,.175,.143,.12,.014);
 }else if(k===1){
   axial(b,ink,-.443,.47,.117);
   axial(b,c,-.541,.262,.129,.111);
   axial(b,white,-.724,.104,.084,.062);
   axial(b,c,-.793,.057,.059,.011);
   b.box(c,0,.175,-.097,.131,.115,.363,.018);
   for(let i=0;i<4;i++)b.box(navy,0,.19,-.228+.069*i,.149,.113,.026,0,[-.31,0,0]);
   b.box(white,0,.094,.171,.144,.092,.237,.023);
 }else if(k===2){
   b.box(ink,0,.035,-.43,.321,.29,.584,.033);
   b.box(c,0,.091,-.486,.331,.19,.474,.024);
   b.box(white,0,.171,-.486,.304,.078,.495,.01);
   b.box(0x3a6d61,0,.227,-.486,.309,.076,.497,.016);
   for(let i=0;i<4;i++)b.box(white,0,.032,-.377-i*.081,.333,.091,.025);
   for(const h of [-1,1])b.rod(gold,[h*.074,.01,-.639],[h*.074,.01,-.764],.062,.065);
 }else if(k===3){
   b.box(ink,0,0,-.528,.113,.148,.914);
   b.box(c,0,.081,-.53,.131,.168,.914,.013);
   b.box(white,0,-.001,-.776,.136,.023,.397);
   for(let i=0;i<18;i++)b.box(i%5?navy:white,0,.136,-.257-i*.04,.134,i%5?.054:.108,.014);
   axial(b,white,-.171,.434,.072,.073,.228);
   axial(b,navy,-.343,.099,.094,.113,.228);
   axial(b,c,-.399,.035,.086,.082,.228);
   axial(b,gold,-.988,.083,.104);
 }else if(k===4){
   axial(b,ink,-.266,.885,.173,.175,.064);
   axial(b,c,-.243,.59,.182,.182,.064);
   axial(b,white,.18,.185,.197,.166,.064);
   axial(b,white,-.641,.177,.167,.218,.064);
   axial(b,red,-.738,.048,.222,.224,.064);
   axial(b,ink,-.768,.02,.174,.171,.064);
   for(const side of [-1,1]){
     b.box(white,.14*side,.185,-.166,.032,.133,.341,0,[-.37,0,side*.46]);
     b.box(gold,.16*side,.113,.124,.086,.126,.211,0,[-.35,0,side*.46]);
   }
   b.box(gold,0,.281,-.177,.049,.117,.218,.01,[-.31,0,0]);
 }else if(k===5){
   axial(b,navy,-.414,.445,.142,.134);
   axial(b,c,-.546,.172,.157,.188);
   b.ball(white,0,0,-.64,.116);
   for(const s of [-1,1]){
     b.ball(s===1?red:ink,.146*s,.063,-.269,.045,.174,.171);
     b.rod(gold,[s*.142,.084,-.193],[s*.142,.226,-.027],.039);
   }
   for(let j=0;j<3;j++)b.ball(j%2?white:c,0,.185,-.422+j*.173,.09);
 }else{
   for(let j=0;j<4;j++)b.box(j===2?c:white,0,.038+.037*j,-.435,.396,.028,.6,0,[.039*j,0,0]);
   b.box(navy,0,.051,-.314,.406,.162,.137,.012);
   for(const d of [-1,1])b.box(c,.163*d,.114,-.451,.13,.07,.483,0,[-.102,.593*d,0]);
   b.box(red,0,.125,-.513,.136,.017,.112);
 }
 const model=b.finish(root,.08,.51);model.name=library[k].name;return model;
}
function soda(root){
 const b=batch();
 b.rod(red,[0,-.18,0],[0,.183,0],.112,.112,12);
 for(const s of [-1,1])b.rod(white,[0,s*.178,0],[0,s*.21,0],.114,.092);
 for(const z of [-.109,.109])b.box(white,0,.025,z,.135,.166,.011,.003,[0,0,.35]);
 b.box(gold,.02,.217,0,.055,.014,.073);
 return b.finish(root,.21,.42);
}
function parcel(root){
 const b=batch();
 b.box(ink,0,0,0,.822,.659,.705,.073);
 b.box(0x306294,0,.045,0,.838,.479,.733,.031);
 b.box(white,0,.268,0,.86,.131,.755,.044);
 for(const d of [-1,1]){
   b.box(gold,.265*d,.014,0,.087,.714,.766,.014);
   b.box(white,.268*d,.192,.391,.115,.091,.029);
 }
 b.box(ink,0,.021,.371,.354,.314,.063,.014);
 b.box(gold,0,.041,.409,.224,.224,.044,0,[0,0,PI/4]);
 b.box(white,0,.041,.435,.105,.105,.028,0,[0,0,PI/4]);
 b.finish(root,.14,.58);
 const chute=group(root),kite=batch();
 for(let j=0;j<10;j++){
   const g=new T.SphereGeometry(1,4,5,PI*j/5,PI/5,0,PI*.47);
   kite.add(g.scale(.779,.465,.668),j%2?red:white,[0,1.064,0]);
 }
 for(const x of [-1,1])for(const z of [-1,1])kite.rod(white,[.269*x,.26,.24*z],[.599*x,1.101,.41*z],.014,.014,4);
 kite.finish(chute,0,.8);
 return chute;
}
export function props(scene){
 const stock=group(scene),guns=[],box=[],cans=[];stock.visible=false;
 function attach(parent){
   const rack=group(parent);
   let item=-1,weapon;
   return {rack,show(k){
     if(k===item)return;
     item=k;
     weapon?.removeFromParent();
     weapon=(guns[k]??=gun(stock,k)).clone();
     rack.add(weapon);
   }};
 }
 const t=soda(stock);
 function step(g,time){
   for(let i=0;i<g.crates.length;i++){
     if(!box[i]){
       const root=group(scene);box[i]={root,chute:parcel(root)};
     }
     const b=g.crates[i],{root,chute}=box[i];
     root.name=supply[b.item].name;
     root.visible=b.life>112||b.life%12<9;
     root.position.set(b.x/1000,b.y/1000+sin(time*4+i)*.053,.011);
     root.rotation.set(.034,b.live?sin(time*2.66+i)*.3:.12,b.live?0:sin(b.age*.13)*.12);
     chute.visible=!b.live;
   }
   for(let i=g.crates.length;i<box.length;i++)box[i].root.visible=false;
   for(let i=0;i<g.cans.length;i++){
     const c=g.cans[i],o=cans[i]??=t.clone();
     if(!o.parent)scene.add(o);o.visible=true;
     o.position.set(c.x*.001,c.y*.001,.447);
     o.rotation.set(.16,0,c.on<0?-c.age*.28:sin(g.t*.69)*.115);
     o.scale.setScalar(1.37+.15*sin(c.age*.32));
   }
   for(let i=g.cans.length;i<cans.length;i++)cans[i].visible=false;
 }
 return {attach,step};
}
const sin=Math.sin;
