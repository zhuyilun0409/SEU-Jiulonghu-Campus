import * as T from 'three';
import {disposeTree} from '../lawn/props.js';
import {panelTexture} from '../party/art.js';
import {drawingBatches,sprinkle} from './ingredients.js';
import {worktop,dressing,stove} from './furniture.js';
import {status} from './shift.js';

const {PI,sin,cos,max,min,sqrt,abs}=Math,{lerp,clamp,smoothstep}=T.MathUtils;
const sinA=.876,cosA=sqrt(1-sinA*sinA);
const swatch=[0xff672b,0xecad32,0x8bb347,0xa53c19,0xdd9c46,0xffb76d];
function wisps(scene){
 const puff=panelTexture(72,72,g=>{
   const shade=g.createRadialGradient(35,35,0,35,35,35);
   shade.addColorStop(0,'#fffffff0');shade.addColorStop(.47,'#fff8e5bb');shade.addColorStop(1,'#f3f7f600');
   g.fillStyle=shade;g.fillRect(0,0,72,72);
 });
 const mat=new T.MeshBasicMaterial({map:puff,transparent:true,opacity:.24,depthWrite:false});
 const mist=new T.InstancedMesh(new T.PlaneGeometry(1,1),mat,42);
 const oil=new T.InstancedMesh(new T.SphereGeometry(1,6,4),new T.MeshBasicMaterial({color:0xffdf89}),52);
 const spark=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:0xffed9c}),30);
 const list=[mist,oil,spark];
 for(const x of list){
   x.frustumCulled=false;scene.add(x);x.instanceMatrix.setUsage(T.DynamicDrawUsage);
 }
 const tmp=new T.Object3D(),color=new T.Color();
 function put(o,x,y,z,size,col,ys=1){
   tmp.position.set(x,y,z);tmp.scale.set(size,size*ys,size);
   tmp.updateMatrix();o.setMatrixAt(o.count,tmp.matrix);
   if(col)o.setColorAt(o.count,color.set(col));
   o.count++;
 }
 return {
   begin(camera){for(const o of list)o.count=0;tmp.quaternion.copy(camera.quaternion)},
   draw(st,p,t,now){
     const {x,z}=st.base.position;
     if(p.phase==='plate'){
       const a=(now-p.servedAt)/55;
       for(let i=0;i<12;i++){
         const theta=i*PI/6+a*.43,r=.5+.61*sin(a*PI);
         put(spark,x+cos(theta)*r,1.29+a*.8,z+sin(theta)*r,.052*sin(a*PI),i%2?0xfffcf3:0xffc232,2.51);
       }
     }
     const burning=p.phase==='burn';
     if(p.phase!=='cook'&&!burning)return;
     const amt=smoothstep(p.elapsed,0,162);
     const cnt=burning?16:4+Math.floor(amt*7);
     for(let i=0;i<cnt;i++){
       const u=(t*(.51+.081*cos(i))+i*.189)%1,drift=sin(t*.8+i*.72);
       put(mist,x+.496*cos(3*i)+.235*drift*u,1+1.52*u,z+.47*sin(i*2.6)-.56*u,
         sin(PI*u)*(.412+.264*u)*(burning?1.49:.94),burning?0x58362b:0xfff7df,1.36);
     }
     if(burning)return;
     for(let i=0;i<19;i++){
       const a=i*2.39+.17*t,h=(i*.17+t*2.11)%1,r=.536+cos(i*6)*.102;
       put(oil,x+r*cos(a),.649+sin(h*PI)*(.091+.265*amt),z+r*sin(a),.022*sin(h*PI),null,1.27);
     }
   },
   end(){
     for(const o of list){
       o.visible=o.count>0;
       if(o.visible)o.instanceMatrix.needsUpdate=true;
       if(o.instanceColor)o.instanceColor.needsUpdate=true;
     }
   }
 };
}
function renderPan(st,g,p,on,clock,food,samples){
 const {tick}=g,t=clock,order=p.food;
 const flip=clamp((tick-p.at)/35,0,1),toss=sin(flip*PI);
 const serve=p.phase==='plate'?clamp((tick-p.servedAt)/55,0,1):0;
 const send=smoothstep(serve,0,.32),isCooking=p.phase==='cook',active=on&&p.phase!=='plate';
 const hot=isCooking||p.phase==='burn',q=status(g,p);
 const base=st.pot;
 st.active.visible=active;
 st.active.material.color.set(q==='gold'?0xffbf19:q==='serve'?0x78f6b3:0xffdf68);
 base.position.y=.468+toss*.24;
 base.position.z=-.18*toss+.076*sin(2*PI*flip);
 base.rotation.x=-.514*sin(2*PI*flip)*toss+.23*send*(1-send);
 base.rotation.z=.131*toss;
 st.sauce.visible=hot||order.length>0&&!serve;
 st.sauce.material.color.set(p.phase==='burn'?0x472920:swatch[order[0]]||0xdaa460);
 st.sauce.material.opacity=isCooking?.59+.11*sin(14*t):.4;
 st.sauce.scale.setScalar(1+sin(t*9)*.03);
 st.flames.visible=isCooking;
 st.flames.material.color.set(g.rush?0x9affb2:p.flipped?0xff8324:0x27c9ff);
 st.flames.scale.setScalar(1.01+.046*sin(25*t));
 st.plate.visible=p.phase==='plate';
 if(st.plate.visible){
   const exit=smoothstep(serve,.79,1);
   st.plate.position.set(0,1.069+sin(PI*serve)*.24,lerp(.67,0,send)-3.4*exit);
   st.plate.rotation.y=-.126*(1-send);
   st.plate.scale.setScalar((.57+.43*send)*(1-.55*exit));
 }
 if(!order.length)return;
 base.updateWorldMatrix(true,false);
 if(st.plate.visible)st.plate.updateWorldMatrix(true,false);
 const count=order.length,plated=st.plate.visible;
 const host=plated?st.plate:base;
 const bounce=tick-p.at;
 // Ingredients land in alternating sectors. A flip gives each morsel its
 // own ballistic arc above the wok, then it settles into a new sector.
 for(let j=0;j<count;j++){
   const code=order[j],from=(tick-p.added[j])/23,drop=1-smoothstep(from,0,.82);
   for(let k=0;k<12;k++){
     const o=samples[k*3+j],r=plated?.648:.991;
     const arc=clamp((bounce-o.k*.24)/(30+o.noise*3),0,1);
     const peak=4*arc*(1-arc);
     const spin=t*.046+(isCooking?.124*sin(3*t+o.a):0)+.62*smoothstep(arc,0,1);
     const dx=(o.x*cos(spin)-o.z*sin(spin))*r;
     const dz=(o.z*cos(spin)+o.x*sin(spin))*r;
     const s=plated?.75:1.054+.129*o.noise;
     const x=dx+.19*peak*o.noise+drop*(j-1)*.29;
     // Bring the food forward so the throw clears the ticket rail in both layouts.
     const z=dz*(1-.34*peak)+.198*peak+drop*.56;
     const y=(plated?.296:.133)+.083*(1-o.r)+o.noise*.038+(.944+o.noise*.277)*peak+
      (isCooking?.021*sin(13*t+k):0)+drop*(1.179+o.noise*.44)+(!plated?.119*o.r*o.r:0);
     const lean=.122*sin(o.a)+(isCooking?.12*sin(4.7*t+o.k):0);
     food.put(code,host,x,y,z,lean+arc*2*PI,o.a+spin,peak*o.noise*3+o.noise*.21,s*(1-drop*.61));
   }
 }
 if(p.flipped||plated)for(let k=0;k<10;k++){
   const o=samples[3*k+1],scale=plated?.63:.91;
   food.put(6,host,o.x*scale,(plated?.422:.315)+sin(k*1.3)*.025+toss*.78,o.z*scale+.18*toss,0,o.a,.091,scale);
 }
}
// The same WebGL renderer is used by the campus and kitchen. An orthographic
// camera lets us fit two real cooking stations into the space left by receipts,
// whether the phone is held vertically or horizontally. No new WebGL context.
export function counterWorld(ctx){
 const {renderer}=ctx;
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-5,5,3,-3,.1,62);
 camera.position.set(0,18*sinA,18*cosA);camera.lookAt(0,0,0);
 scene.background=new T.Color(0x8f573c);
 const sun=new T.DirectionalLight(0xfff0d4,1.75),rim=new T.DirectionalLight(0xffd7a2,.69);
 sun.position.set(-6,9,-2);rim.position.set(4,7,3);
 scene.add(new T.HemisphereLight(0xfffaeb,0xffd6a7,1.54),sun,rim);
 worktop(scene);const props=dressing(scene),stoves=[stove(scene,0),stove(scene,1)];
 const samples=sprinkle(36),food=drawingBatches(scene),steam=wisps(scene);
 let clock=0;
 function resize({width:w,height:h,units:u,spots,vertical}){
   Object.assign(camera,{left:-w/(2*u),right:w/(2*u),top:h/(2*u),bottom:-h/(2*u)});
   camera.updateProjectionMatrix();
   stoves.forEach((p,i)=>{
     const spot=spots[i],x=(spot.x-w/2)/u,z=((spot.y-h/2)/u+.646*cosA)/sinA;
     p.base.position.set(x,0,z);
   });
   props.forEach((p,i)=>{
     const d=i?1:-1;
     p.visible=!vertical&&w/u>8.1;
     p.position.set(d*(Math.abs(stoves[i].base.position.x)+2.59),0,stoves[i].base.position.z-.36);
     p.rotation.y=.16*d;
   });
 }
 function frame(g,focus,dt){
   clock+=dt;food.begin();steam.begin(camera);
   for(let j=0;j<2;j++){
     const s=stoves[j],p=g.pans[j];
     renderPan(s,g,p,g.localPair||focus===j,clock,food,samples);
     steam.draw(s,p,clock,g.tick);
   }
   steam.end();food.finish();
   renderer.info.reset();renderer.setRenderTarget(null);renderer.render(scene,camera);
 }
 return {resize,frame,dispose(){disposeTree(scene);renderer.renderLists.dispose()}};
}
