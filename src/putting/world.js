import * as T from 'three';
import {batch,mesh,group,vec} from '../range/geometry.js';
import {blob} from '../party/art.js';
import {disposeTree} from '../lawn/props.js';
import {holes,endpoints} from './course.js';
import {vector,projection,angle} from './round.js';
import {frameRail,mechanisms} from './green.js';
import {park} from './park.js';

const {PI,max,min,hypot,sin,cos,abs}=Math,{clamp}=T.MathUtils;
const terra=0xff742e,cyan=0x16c4e0,inks=[0xff6c33,0x00c2e3];
function basic(part){
 part.material.dispose();part.material=new T.MeshBasicMaterial({vertexColors:true});return part;
}
function flag(scene,h){
 const [x,z]=h.goal;
 const cloth=mesh(scene,new T.PlaneGeometry(.81,.49,7,1),new T.MeshBasicMaterial({side:T.DoubleSide,color:0xf24838}));
 cloth.geometry.translate(.407,0,0);
 const attr=cloth.geometry.attributes.position;
 attr.setY(7,.146);attr.setY(15,-.099);
 cloth.position.set(x,1.322,z-.565);
 mesh(cloth,new T.PlaneGeometry(.076,.464),new T.MeshBasicMaterial({color:0xffedc4,side:T.DoubleSide}),.08,.005,.013);
 return (t,phi)=>{
   cloth.rotation.y=phi-.22;
   for(let i=0;i<attr.count;i++){
     const u=attr.getX(i);attr.setZ(i,u*.135*sin(u*8.38-t*5.15));
   }
   attr.needsUpdate=true;
 };
}
function coin(scene,h){
 const [x,z]=h.leaf;
 const b=batch();
 // A ridged fan-shaped ginkgo leaf split at the top.
 const shape=new T.Shape();
 shape.moveTo(0,-.266);shape.quadraticCurveTo(-.05,-.02,-.368,.101);
 shape.bezierCurveTo(-.369,.27,-.22,.406,-.036,.367);shape.lineTo(0,.22);shape.lineTo(.036,.367);
 shape.bezierCurveTo(.22,.406,.369,.27,.368,.101);shape.quadraticCurveTo(.05,-.02,0,-.266);
 b.add(new T.ExtrudeGeometry(shape,{depth:.045,bevelEnabled:true,bevelSegments:2,bevelSize:.025,bevelThickness:.022,curveSegments:5}),0xffc747);
 for(let i=-3;i<=3;i++){
   const q=i*.293;
   b.rod(0xffeb80,[0,-.23,.07],[sin(q)*.377,.05+.286*cos(q)-(!i?.16:0),.07],.011,.009,5);
 }
 b.rod(0xffc749,[0,-.19,.012],[-.09,-.426,.05],.032,.016,6);
 const token=b.finish(scene,.05,.33);
 token.material.emissive.setHex(0x743608);
 token.position.set(x,.434,z);
 const base=mesh(scene,new T.RingGeometry(.352,.383,32),new T.MeshBasicMaterial({color:0xffef9b,transparent:true,depthWrite:false}),x,.022,z);
 base.rotation.x=-PI/2;
 return (game,side,t,phi,tilt)=>{
   const show=!game.seats[side].leaf&&!game.seats[side].result;
   token.visible=base.visible=show;
   if(!show)return;
   token.rotation.order='YXZ';
   token.rotation.set(-tilt+.08,phi+.45*sin(t*2),.12*sin(t*2.55));
   token.position.y=.522+.074*sin(t*3);
   base.material.opacity=.48+.39*sin(3*t);
 };
}
function sphere(scene,i){
 const col=inks[i];
 const shade=mesh(scene,new T.PlaneGeometry(.76,.76),blob());shade.rotation.x=-PI/2;
 const b=batch();
 b.ball(i?0x9cf9ff:0xfffedf,0,0,0,.196);
 b.ring(col,0,0,0,.176,.028);
 b.ring(col,0,0,0,.188,.012,[0,PI/2,0]);
 for(let a=0;a<3;a++)b.ball(col,.188*sin(a*PI*.666),.188*cos(a*PI*.666),0,.023);
 const obj=b.finish(scene,.01,.21);
 obj.material.emissive.setHex(i?0x146084:0x715039);
 const halo=mesh(scene,new T.RingGeometry(.272,.313,28),new T.MeshBasicMaterial({color:col,transparent:true,depthWrite:false,side:T.DoubleSide,opacity:.91}));
 halo.rotation.x=-PI/2;
 return (s,t,offset)=>{
   const x=s.x+offset[0],z=s.z+offset[1];
   obj.visible=s.y>-.38&&s.phase!=='out';
   shade.visible=obj.visible;
   obj.position.set(x,.194+s.y,z);obj.rotation.set(s.rollX,.15,s.rollZ);
   shade.position.set(x+.062+s.y*.2,.009,z+.073+s.y*.16);
   shade.scale.setScalar(clamp(1.13+.3*s.y,1,2));
   halo.visible=s.phase==='aim'||s.phase==='swing';
   halo.position.set(x,.027,z);
   halo.scale.setScalar(1+.063*cos(5*t));
 };
}
function putter(scene){
 const b=batch();
 b.box(0x093432,0,.193,0,.779,.302,.183,.054);
 b.box(0xe5c46a,0,.19,-.091,.714,.213,.04,.013);
 b.box(0xfff4c7,0,.35,0,.068,.016,.16);
 b.rod(0xfff9d0,[.231,.268,0],[.64,1.19,.26],.044,.034);
 b.rod(0x113448,[.604,1.107,.235],[.796,1.518,.352],.068,.078);
 b.rod(0xfba142,[.777,1.465,.33],[.796,1.518,.352],.082,.087);
 const pivot=group(scene),obj=b.finish(pivot,.16,.46);
 return (s,yaw,power)=>{
   const swing=s.phase==='swing',action=swing||s.phase==='roll'&&s.age<20;
   pivot.visible=action||s.phase==='aim';
   if(!pivot.visible)return;
   const src=action?s.last:s;
   const back=swing?sin(PI*s.age/11):0,follow=action&&s.age>=11?sin(PI*(s.age-11)/13):0;
   pivot.position.set(src.x,0,src.z);
   pivot.rotation.y=-(action?s.last.yaw:yaw)*PI/1800;
   obj.position.z=.38+.001*(action?s.last.power:power)+.62*back-.77*follow;
   obj.position.y=.12*back+.31*follow;
   obj.rotation.x=-.52*back+.37*follow;
 };
}
function dots(scene){
 const points=new T.InstancedMesh(new T.SphereGeometry(1,7,5),new T.MeshBasicMaterial(),310);
 points.frustumCulled=false;points.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(points);
 const o=new T.Object3D(),color=new T.Color();
 const point=(x,y,z,r,tone)=>{
   const i=points.count;
   if(i>=310)return;
   o.scale.setScalar(r);o.position.set(x,y,z);o.updateMatrix();
   points.setColorAt(i,color.set(tone));points.setMatrixAt(i,o.matrix);points.count++;
 };
 const bursts=[];
 let id=-1,preview=null,stamp='';
 const seen=[0,0];
 function update(g,t,on){
   if(g.index!==id){id=g.index;seen.fill(0);bursts.length=0;preview=null;stamp=''}
   g.seats.forEach((s,i)=>{
     for(const e of s.events){
       if(e.seq<=seen[i])continue;
       seen[i]=e.seq;on(e.key,i);
       if(e.key==='putt'||e.key==='outOfTime')continue;
       const n=e.key==='cup'?38:e.key==='water'?20:e.key==='leaf'?16:10;
       for(let j=0;j<n;j++){
         const a=j*2.399+e.x,d=(.73+sin(9.12*j)*.38)*(e.key==='cup'?2.393:1.21);
         const v=(e.key==='cup'?4.1:2.9)+.892*sin(j*7);
         const tone=e.key==='water'?0xcef9ff:e.key==='in'||e.key==='out'?0xf2bcff:j%3===2?0xfffce2:e.key==='leaf'?0xffdc26:inks[i];
         bursts.push({x:e.x,z:e.z,v,t,dx:d*cos(a),dz:d*sin(a),tone});
       }
     }
   });
 }

 function show(g,side,t,aim,on){
   points.count=0;update(g,t,on);
   const h=holes[g.id],s=g.seats[side];
   if(s.phase==='aim'){
     const horizon=aim.long?460:60,when=h.slides||h.fans?Math.floor(g.age/5):0;
     const key=[g.index,side,s.shots,aim.angle,aim.power,when,horizon].join('.');
     if(key!==stamp){stamp=key;preview=projection(g,side,aim.angle,aim.power,horizon,2)}
     const [ux,uz]=vector(aim.angle);
     const shade=preview.wet?0xffbd87:preview.made?0xfbff91:0xf8fff8;
     for(let j=0;j<4;j++)point(s.x+(.43+j*.121)*ux,.138,s.z+(.43+j*.121)*uz,.071,shade);
     for(let n of [-1,1])point(s.x+.65*ux+.14*n*uz,.122,s.z+.65*uz-.14*n*ux,.064,shade);
     let prev=s;
     for(const [x,y,z] of preview.points){
       if(hypot(x-prev.x,z-prev.z)<.258||hypot(x-s.x,z-s.z)<.99)continue;
       prev={x,z};point(x,y+.092,z,.047,shade);
     }
     if(aim.long&&preview.phase!=='roll'&&!preview.made)for(let j=0;j<13;j++){
       const a=j*PI*2/13;
       point(preview.x+.196*sin(a),.04,preview.z+.196*cos(a),.036,shade);
     }
   }
   g.seats.forEach((b,k)=>{
     if(b.phase!=='roll')return;
     for(let j=0;j<b.trace.length;j+=2){
       const [x,y,z]=b.trace[j];point(x,.18+y,z,.024+.062*j/19,inks[k]);
     }
   });
   const [x,z]=h.goal;
   for(let i=0;i<3;i++){
     const a=2*t+i*PI*2/3;point(x+.75*cos(a),.077,z+.75*sin(a),.04,0xfff5a9);
   }
   for(const [x,z] of h.portals||[])for(let j=0;j<26;j++){
     const a=j*PI/13+2.43*t,v=.19+.137*cos(j*PI/6.5-4*t);
     point(x+.71*cos(a),v,z+.71*sin(a),.063,j%2?0xb09aff:0xbefbff);
   }
   for(let i=bursts.length-1;i>=0;i--){
     const b=bursts[i],age=t-b.t,y=.21+b.v*age-5.31*age*age;
     if(y<=0){bursts.splice(i,1);continue}
     point(b.x+b.dx*age,y,b.z+b.dz*age,.056,b.tone);
   }
   points.instanceMatrix.needsUpdate=true;
   if(points.instanceColor)points.instanceColor.needsUpdate=true;
 }
 return show;
}
export function puttingWorld({renderer,state}){
 const camera=new T.OrthographicCamera(-10,10,6,-6,.02,155);
 let scene=null,h,env,anim,leaf,balls,stick,parts,show,phi,tilt,unit,mode=false,center=[0,0];
 const dispose=()=>{if(scene)disposeTree(scene);scene=null;renderer.renderLists.dispose()};
 function build(tour){
   dispose();scene=new T.Scene();h=holes[tour.id];
   const night=['library','bridge','moon'].includes(h.scene);
   env=park(scene,h,night);
   frameRail(scene,h,night,state.quality===0);
   anim=flag(scene,h);leaf=coin(scene,h);
   balls=tour.seats.map((_,i)=>sphere(scene,i));parts=mechanisms(scene,h);
   stick=putter(scene);show=dots(scene);
 }
 function layout(top,bottom,overhead){
   const w=innerWidth,d=innerHeight;
   const gap=max(d*.42,bottom-top);
   mode=w/gap>=1.035&&w/d>=.84;
   phi=(mode?PI/2:0)-(overhead?0:mode?.094:-.043);
   tilt=overhead?1.566:1.009;
   const projected=sin(tilt);
   const a=abs(cos(phi)),b=abs(sin(phi));
   const dx=9.7*a+14.83*b,dz=(14.86*a+9.74*b)*projected+.59*cos(tilt);
   unit=min((w-14)/dx,gap/dz);
   center=[w*.5,(top+bottom)*.5];
   camera.left=-center[0]/unit;camera.right=(w-center[0])/unit;
   camera.top=center[1]/unit;camera.bottom=(center[1]-d)/unit;
   camera.position.set(26*sin(phi)*cos(tilt),26*sin(tilt),26*cos(phi)*cos(tilt));
   camera.lookAt(0,0,0);camera.updateProjectionMatrix();camera.updateMatrixWorld();
 }
 function direction(dx,dy){
   return angle(dx*cos(phi)+dy*sin(phi)/sin(tilt),-dx*sin(phi)+dy*cos(phi)/sin(tilt));
 }
 function screen(x,z){
   return [center[0]+unit*(x*cos(phi)-z*sin(phi)),center[1]+unit*sin(tilt)*(x*sin(phi)+z*cos(phi))];
 }
 const normal=[0,0];
 function frame(g,side,aim,t,on){
   if(!scene||h!==holes[g.id]||balls.length!==g.seats.length)build(g);
   let i=0;
   endpoints(h,g.age,(x,z,b,d)=>{
     const o=parts[i++];o.position.set((x+b)/2,0,(z+d)/2);
     o.rotation.y=-Math.atan2(d-z,b-x);
   });
   env(t);anim(t,phi);leaf(g,side,t,phi,tilt);
   const [a,b]=g.seats,separate=b?clamp(.444-hypot(a.x-b.x,a.z-b.z),0,.444):0;
   for(let j=0;j<balls.length;j++){
     const ghost=side!==j&&separate>0&&!a.result&&!b.result;
     balls[j](g.seats[j],t,ghost?[separate*cos(phi),-separate*sin(phi)]:normal);
   }
   stick(g.seats[side],aim.angle,aim.power);
   show(g,side,t,aim,on);
   renderer.info.reset();renderer.setRenderTarget(null);renderer.render(scene,camera);
 }
 return {layout,frame,dispose,camera,direction,screen,expose(cam){renderer.info.reset();renderer.render(scene,cam)}};
}
