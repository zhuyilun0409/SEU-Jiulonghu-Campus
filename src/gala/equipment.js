import * as T from 'three';
import {group,mesh,batch} from '../range/geometry.js';
import {cylinder,cog,hoop,cream,gold,black,red,steel,navy,modelLake} from './workshop.js';
import {surface} from './paint.js';
import {gift} from './rover.js';
import {inks,stars,sweepAt,radial,raceBarriers,track,premium,center} from './rules.js';
const {PI,cos,sin,max,min}=Math;
const shin=(hex,n=.3)=>new T.MeshStandardMaterial({color:hex,roughness:.358,metalness:.117,emissive:hex,emissiveIntensity:n});
function jets(root,g){
 const pads=[],b=batch();
 for(const a of stars){
   const x=a.x*.001,z=a.z*.001;
   hoop(b,0x193f59,x,.006,z,1.333,.072);
   hoop(b,0x8cb4b6,x,.028,z,1.373,.029);
   for(let i=0;i<12;i++){
     const ang=i*PI/6;
     cylinder(b,cream,x+1.332*sin(ang),.082,z+1.332*cos(ang),.045,.037,6);
   }
   const disc=mesh(root,new T.CircleGeometry(1.226,36).rotateX(-PI/2),shin(0x225979),x,.024,z);
   const ring=mesh(root,new T.RingGeometry(1.122,1.247,36).rotateX(-PI/2),new T.MeshBasicMaterial({color:cream}),x,.04,z);
   const outline=new T.Shape();
   for(let i=0;i<10;i++){
     const a=i*PI/5,t=i%2?.402:.836;outline[i?'lineTo':'moveTo'](sin(a)*t,cos(a)*t);
   }
   const star=mesh(root,new T.ShapeGeometry(outline).rotateX(-PI/2),new T.MeshBasicMaterial({color:0xfff7bb,side:T.DoubleSide}),x,.051,z);
   pads.push({disc,ring,star});
 }
 b.finish(root,.2,.42);
 return (s,time)=>{
   const k=sin(time*(s.at%240>164?17:5));
   for(const [i,a] of pads.entries()){
     const on=s.lit.includes(i);
     a.star.visible=on;
     a.star.scale.setScalar(1+k*.08);
     a.ring.material.color.setHex(on?0xfff7b9:0x469ebe);
     a.disc.material.emissiveIntensity=on?.17+.11*k:.15;
     a.disc.material.color.setHex(on?0xffab16:0x126481);
     a.disc.material.emissive.setHex(on?0xffae23:0x045578);
   }
 };
}
function mail(root,g){
 const things=[],b=batch();
 for(const [i,a] of g.docks.entries()){
   const x=a.x*.001,z=a.z*.001;
   for(const d of [-1,1])for(const e of [-1,1]){
     b.box(inks[i],x+1.301*d,.069,z+1.16*e,.223,.286,.384,.032);
     b.box(cream,x+1.301*d,.221,z+1.16*e,.123,.073,.221);
   }
 }
 b.finish(root,.14,.48);
 for(let i=0;i<g.count+2;i++){
   const pt=group(root);
   let normal,rich;
   if(i){
     normal=things[0].normal.clone();rich=things[0].rich.clone();pt.add(normal,rich);
   }else{normal=gift(pt);rich=gift(pt,true)}
   const floor=mesh(root,new T.CircleGeometry(.582,12).rotateX(-PI/2),new T.MeshBasicMaterial({color:0x241a32,opacity:.373,transparent:true,depthWrite:false}));
   things.push({pt,normal,rich,floor});
 }
 return (s,time)=>{
   for(let i=0;i<things.length;i++){
     const {pt,normal,rich,floor}=things[i],a=s.boxes[i];
     pt.visible=floor.visible=!!a;if(!a)continue;
     normal.visible=a.v===1;rich.visible=!normal.visible;
     pt.position.set(a.x*.001,.406+.06*sin(time*3+a.uid)+sin((a.air||0)*PI/19)*.99,a.z*.001);
     pt.rotation.set(.048,.4*sin(time+a.uid),a.air*.22);
     floor.position.set(pt.position.x,.042,pt.position.z+.073);
   }
 };
}
function coil(root){
 const b=batch();
 for(const x of [-1,1])for(const z of [-1,1]){
   const px=x*8.311,pz=z*3.67;
   cylinder(b,black,px,.258,pz,.366,.559);
   for(let i=0;i<6;i++)cylinder(b,i%2?0x43bedd:0xcf8bef,px,.522+i*.091,pz,.274,.047,12);
   b.ball(cream,px,1.093,pz,.213);
 }
 b.finish(root,.1,.5);
 const core=group(root),h=batch();
 h.ball(0xfc8025,0,0,0,.376);
 hoop(h,gold,0,0,0,.526,.043,24);h.ring(cream,0,0,0,.522,.035);
 h.finish(core,.12,.27).material.emissive.setHex(0x643216);
 return (s,t)=>{
   const p=s.seats[s.hot];core.position.set(p.x*.001,2.334+.09*sin(t*5),p.z*.001);
   core.rotation.set(t*2.85,t*3,t*1.656);
 };
}
function dial(root,g){
 const b=batch(),turn=group(root);
 cylinder(b,navy,0,.312,0,.763,.613,28);
 cylinder(b,gold,0,.563,0,.644,.188,16);
 cylinder(b,red,0,.684,0,.483,.145,16);
 cylinder(b,cream,0,.813,0,.239,.108,8);
 b.finish(root,.23,.47);
 const hands=[];
 for(let k=0;k<2;k++){
   const c=batch();
   c.box(navy,4.7,.291,0,8.41,.292,.388,.053);
   c.box(red,4.7,.399,0,8.43,.222,.319,.064);
   c.box(0xffc459,4.7,.518,0,8.39,.035,.126);
   for(let i=0;i<10;i++)c.box(cream,1+i*.795,.523,0,.237,.05,.294,0,[0,-.456,0]);
   const a=c.finish(turn,.21,.54);a.rotation.y=k*PI;hands.push(a);
 }
 const coins=[];
 for(let j=0;j<g.count+1;j++){
   if(j){const a=coins[0].clone();root.add(a);coins.push(a)}
   else{
     const b=batch();cog(b,0,0,.385,gold);const a=b.finish(root,.052,.439);a.material.emissive.setHex(0x442005);
     coins.push(a);
   }
 }
 return (s,t)=>{
   turn.rotation.y=-sweepAt(s.at)*PI/1024;
   // The sweeper telescopes at the edge of the table. Its swept area
   // reaches the corners without clipping through the model behind it.
   const edge=min(7.97/Math.abs(cos(turn.rotation.y)),4.98/Math.abs(sin(turn.rotation.y)));
   for(const a of hands)a.scale.x=edge/8.91;
   hands[1].visible=s.at>=780||s.at>=672&&s.at%24>13;
   for(let i=0;i<coins.length;i++){
     const c=coins[i],p=s.coins[i];c.visible=!!p;if(!p)continue;
     c.position.set(p.x*.001,.274+sin(t*3+i)*.057,p.z*.001);
     c.rotation.set(.309*sin(t*2.5+i),t*1.771,0);
   }
 };
}
function race(root){
 const b=batch();modelLake(b);
 for(const a of raceBarriers){
   const p=track(a.s,a.d*965),d=track(a.s+331,a.d*965);
   const angle=Math.atan2(d.x-p.x,d.z-p.z);
   const x=p.x*.001,z=p.z*.001,len=a.d===0?1.268:1.432;
   b.box(black,x,.107,z,len+.053,.178,.412,.042,[0,angle,0]);
   b.box(0xff602b,x,.328,z,len,.423,.189,.047,[0,angle,0]);
   for(let i=-2;i<=2;i++){
     const q=i*.268;
     b.box(i%2?gold:cream,x+q*cos(angle),.337,z-q*sin(angle),.124,.418,.217,.018,[0,angle,.341]);
   }
 }
 for(const x of [-1,1]){
   b.box(navy,x*.032,.39,3.22+x*1.632,.165,.751,.191,.04);
   b.box(cream,x*.032,.833,3.22+x*1.632,.159,.651,.172);
   b.box(red,.233,.952,3.22+x*1.632,.343,.237,.089,.014);
 }
 b.finish(root,.094,.636);return ()=>{};
}
function tiles(root){
 const base=new T.BoxGeometry(1.287,.114,1.287);
 const grid=new T.InstancedMesh(base,new T.MeshStandardMaterial({metalness:.018,roughness:.61}),77);
 grid.frustumCulled=false;root.add(grid);
 const m=new T.Matrix4(),c=new T.Color(),was=[];
 const b=batch();
 for(const i of premium){
   const a=center(i),x=a.x*.001,z=a.z*.001;
   for(const s of [-1,1])for(const d of [-1,1])b.box(gold,x+d*.53,.128,z+s*.53,.112,.071,.111);
 }
 b.finish(root,.078,.555);
 return (s)=>{
   let changed=false;
   for(let i=0;i<77;i++){
     const tile=s.tiles[i],a=center(i),age=s.t-tile.time;
     const y=age<16?.041*sin(PI*age/16):0;
     const owner=tile.owner;
     if(was[i]===owner&&!(age<=18))continue;
     was[i]=owner;
     m.makeTranslation(a.x*.001,.013+y,a.z*.001);
     grid.setMatrixAt(i,m);
     grid.setColorAt(i,c.setHex(owner>=0?inks[owner]:(i%2?0x255669:0x2d6172)));
     changed=true;
   }
   if(changed){grid.instanceMatrix.needsUpdate=true;grid.instanceColor.needsUpdate=true}
 };
}
export function equipment(root,g,lite){
 surface(root,g,lite);
 const board=[jets,mail,coil,dial,race,tiles][g.id](root,g);
 if(!g.tricks)return board;
 const spawn=supply(root);
 return (s,t)=>{board(s,t);spawn(s)};
}


// Distinct silhouettes keep parts legible with colour filters or small screens.
function supply(root){
 const parcel=group(root),halo=mesh(parcel,new T.RingGeometry(.82,.936,30).rotateX(-PI/2),new T.MeshBasicMaterial({color:gold}),0,.099,0);
 const parts=[0,1,2].map(i=>{
   const b=batch();
   if(!i){
     for(let k=0;k<3;k++)hoop(b,gold,0,-.16+k*.182,0,.37,.069,16);
     for(let j of [-1,1]){
       cylinder(b,navy,0,.317*j,0,.478,.151,12);
       cylinder(b,red,0,.374*j,0,.502,.093,12);
     }
     b.box(cream,0,.431,0,.68,.051,.161);
     b.box(cream,0,.431,0,.148,.052,.628);
   }else if(i===1){
     b.box(black,0,0,0,.717,.994,.582,.081);
     b.box(cream,0,.561,0,.285,.181,.262,.037);
     b.box(0xadf543,0,.298,.012,.775,.237,.627,.046);
     for(let j of [-1,1]){
       b.box(0xadf543,0,-.205,.315*j,.507,.125,.011);
       b.box(0xadf543,0,.009,.315*j,.507,.125,.011);
       b.box(cream,0,.335,.327*j,.242,.048,.013);
       b.box(cream,0,.325,.327*j,.062,.169,.013);
     }
   }else{
     b.ball(0xff56ac,0,0,0,.437,.431,.436);
     b.ball(0xffa8db,.273,.274,.087,.173);
     b.ball(cream,-.093,.321,.273,.094);
     for(const d of [-1,1])b.rod(0xff87bf,[.297*d,0,0],[.67*d,0,0],.112,.317,7);
   }
   const obj=b.finish(parcel,.161,.397);
   return obj;
 });
 return g=>{
   const a=g.part;parcel.visible=!!a;
   if(!a)return;
   parcel.position.set(a.x*.001,0,a.z*.001);
   const step=min(1,max(0,(a.at-g.at)/46));
   halo.material.color.setHex([0xffbe38,0xb5ff55,0xff78c3][a.kind]);
   halo.scale.setScalar(.85+step*.717+.085*sin(g.t*.156));
   for(const [i,m] of parts.entries()){
     m.visible=i===a.kind;
     if(!m.visible)continue;
     m.rotation.set(.23+.21*sin(g.t*.128),g.t*.04,i===0?.14:.39);
     m.position.y=.812+1.83*step*step+.101*sin(g.at*.113);
     m.scale.setScalar((a.expires-g.at<55?.83+.16*sin(g.t*.354):1)*(1-step*.7));
   }
 };
}
