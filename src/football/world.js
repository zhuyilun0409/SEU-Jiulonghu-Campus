import * as T from 'three';
import {stadium} from './stadium.js';
import {roster} from './athlete.js';
import {blob} from '../party/art.js';
import {disposeTree} from '../lawn/props.js';
import {clamp,dir,pitch,shotLine} from './field.js';
const {hypot,PI,min,max,abs}=Math;
function ballGeometry(){
 // Project the truncated icosahedron's pentagons and hexagons onto a sphere.
 const ico=new T.IcosahedronGeometry(1,0),v=ico.attributes.position;
 const src=[],neighbors=[],faces=[];
 const add=i=>{
   const u=new T.Vector3().fromBufferAttribute(v,i).normalize();
   let idx=src.findIndex(p=>p.distanceToSquared(u)<1e-6);
   if(idx===-1){idx=src.length;src.push(u);neighbors.push(new Set())}
   return idx;
 };
 for(let n=0;n<v.count;n+=3){
   const tri=[add(n),add(n+1),add(n+2)],row=[];
   for(let i=0;i<3;i++){
     const a=tri[i],b=tri[(i+1)%3];neighbors[a].add(b);neighbors[b].add(a);
     row.push(src[a].clone().lerp(src[b],1/3).normalize(),src[b].clone().lerp(src[a],1/3).normalize());
   }
   faces.push(row);
 }
 ico.dispose();
 for(let j=0;j<src.length;j++){
   const u=src[j],axis=new T.Vector3(0,1,0).cross(u).normalize(),ortho=u.clone().cross(axis);
   const angle=p=>Math.atan2(p.dot(ortho),p.dot(axis));
   faces.push([...neighbors[j]].map(n=>u.clone().lerp(src[n],1/3).normalize()).sort((a,b)=>angle(a)-angle(b)));
 }
 const pos=[],cols=[];
 function tri(a,b,c,ink){
   for(const pt of [a,b,c]){pos.push(pt.x,pt.y,pt.z);cols.push(ink.r,ink.g,ink.b)}
 }
 const seam=new T.Color(0x425564);
 for(const row of faces){
   const center=row.reduce((a,p)=>a.add(p),new T.Vector3()).normalize();
   const tint=new T.Color(row.length===5?0x102033:0xfffcdf);
   for(let i=0;i<row.length;i++){
     const a=row[i],b=row[(i+1)%row.length];
     for(let k=0;k<3;k++){
       const u=a.clone().lerp(b,k/3).normalize(),v=a.clone().lerp(b,(k+1)/3).normalize();
       const p=u.clone().lerp(center,.039).normalize(),q=v.clone().lerp(center,.039).normalize();
       tri(p,q,center,tint);tri(p,u,v,seam);tri(p,v,q,seam);
     }
   }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setAttribute('normal',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(cols,3));
 return g;
}
function football(scene){
 const object=new T.Mesh(ballGeometry(),new T.MeshStandardMaterial({vertexColors:true,roughness:.67,side:T.DoubleSide}));
 object.scale.setScalar(pitch.radius);object.castShadow=true;
 const shadow=new T.Mesh(new T.PlaneGeometry(1,1).rotateX(-PI/2),blob());
 const marker=new T.Mesh(new T.RingGeometry(.198,.233,32).rotateX(-PI/2),new T.MeshBasicMaterial({color:0xffe875,transparent:true,opacity:.9,depthWrite:false}));
 const array=new Float32Array(16*3);
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(array,3));
 const trace=new T.Line(geo,new T.LineBasicMaterial({transparent:true,color:0xfff9ad,opacity:.77,depthWrite:false}));
 trace.userData.hideForPhoto=true;trace.frustumCulled=false;
 scene.add(object,shadow,marker,trace);
 return {object,draw(g,camera,scale){
   const b=g.ball;
   object.position.set(b.x,b.y,b.z);
   const angle=Math.atan2(b.vz||g.line[b.last].dz,b.vx||g.line[b.last].dx);
   object.rotation.set(b.swirl,-angle,-b.roll,'YZX');
   object.scale.setScalar(pitch.radius*scale);
   shadow.position.set(b.x,.011,b.z);shadow.scale.set(1+b.y*.37,.88+b.y*.26,1);shadow.material.opacity=.92/(1+b.y*.33);
   marker.position.set(b.x,.021,b.z);marker.scale.setScalar(b.y*.052+1);
   marker.visible=g.stage==='play'&&(b.y>.27||scale>1.03);
   trace.visible=g.stage==='play'&&b.owner<0&&b.loose>=2&&!b.hit&&b.kind!=='pass'&&hypot(b.vx,b.vz)>12;
   if(trace.visible){
     const sec=min(.104,b.loose/60);
     for(let i=0;i<16;i++){
       const t=sec*i/15;
       array[3*i]=b.x-t*b.vx;array[3*i+1]=max(pitch.radius,b.y-t*b.vy-4.905*t*t);array[3*i+2]=b.z-t*b.vz;
     }
     geo.attributes.position.needsUpdate=true;
   }
 }};
}
function guide(scene){
 const obj=new T.InstancedMesh(new T.CircleGeometry(.082,10).rotateX(-PI/2),new T.MeshBasicMaterial({transparent:true,opacity:.85,depthWrite:false}),18);
 obj.userData.hideForPhoto=true;obj.frustumCulled=false;scene.add(obj);const m=new T.Matrix4(),color=new T.Color();
 return (g,pads)=>{
   let n=0;
   for(let i=0;i<pads.length;i++){
     const p=g.line[pads[i]];if(!p.charge||i>1||p.n!==g.ball.owner)continue;
     const aim=shotLine(g,p),d=hypot(aim.x,aim.z),length=min(4.65,d);
     color.set(p.dink?0xffbf63:aim.sweet?0x7cffbb:p.charge>38?0xff9254:0xffffed);
     for(let j=0;j<9;j++){
       const f=(.7+.31*(g.t%8)/8+length*(j+1)*.093)/d;
       if(f>1)break;
       obj.setMatrixAt(n,m.makeTranslation(p.x+aim.x*f,.035,p.z+aim.z*f));
       obj.setColorAt(n++,color);
     }
   }
   obj.count=n;obj.visible=!!n;
   if(n){obj.instanceMatrix.needsUpdate=true;obj.instanceColor.needsUpdate=true}
 };
}
export function stadiumWorld(ctx,friend,side,game){
 const {renderer,state}=ctx,scene=new T.Scene();
 const camera=new T.PerspectiveCamera(47,1,.088,155);scene.add(camera);
 const pitchArt=stadium(scene,state.quality===0),people=roster(scene,ctx,friend,side,game);
 const ball=football(scene),aim=guide(scene);
 const point=new T.Vector3(),look=new T.Vector3(),target=new T.Vector3(),where=new T.Vector3();
 let last=-1,view=-1,turn=-1;
 function position(g,dt,cam,replay,pads){
   const w=innerWidth,h=innerHeight,narrow=w/h<1.03;
   const b=g.ball,p=g.line[pads[0]],d=dir(p.team);
   const length=hypot(b.x-p.x,b.z-p.z);
   const pivot=clamp(b.x*.69+p.x*.31+b.vx*.085,-13,13),focus=clamp(b.z*.68+p.z*.32,-7.7,7.7);
   let top=64,bottom=64;
   if(replay){
     top=50;bottom=60;const k=dir(g.replayTeam??g.lastGoal?.team??(b.x>0?0:1));
     camera.fov=narrow?66:48;
     if(cam===1){
       where.set(17.45*k,2.64,clamp(b.z*.24+5.45,4.35,6.65));target.set(clamp(b.x,-15.21,15.21),.87,b.z);
     }else if(cam===2){
       // Rise gradually when another runner would cross directly in front
       // of the trailing camera. Keep the focus on the same ball position.
       let raise=0;
       for(const runner of g.line){
         if(!runner.active)continue;
         const x=(runner.x-b.x)*k,z=runner.z-b.z;
         const depth=(-4.1*x+3.2*z)/5.2,cross=abs(3.2*x+4.1*z)/5.2;
         if(depth<1.18||depth>7.8||cross>2.4)continue;
         const weight=clamp((depth-1.18)*.65,0,1)*clamp((7.8-depth)*.64,0,1)*clamp((2.4-cross)*.68,0,1);
         raise=max(raise,weight);
       }
       where.set(b.x-4.1*k,1.98+1.71*raise,b.z+3.2);target.set(b.x,.87,b.z);
     }else{where.set(b.x*.73,7.46,b.z*.57+10.88);target.set(b.x*.92,.72,b.z*.84)}
   }else if(cam===1){
     const angle=narrow?1.1:1;
     const retreat=clamp((p.x-b.x)*d,0,14);
     const tx=p.x-retreat*d+clamp((b.x-p.x)*d*.17,0,3)*d;
     const z=clamp(b.z*.39+p.z*.61,-7.9,7.9);
     where.set(tx-6.64*d*angle,4.42+.115*length,z*1.05+1.62*d);
     target.set(tx+3.81*d,.79,z*.74);
     camera.fov=narrow?75:52;
     bottom=narrow?125:66;
   }else if(narrow){
     const z=focus*.4;
     where.set(pivot*.58-d*12.42,18.94,z);
     target.set(pivot*.58,0,z);
     camera.fov=clamp(76+(1-w/h)*16,66,99);bottom=145;
   }else{
     const duel=pads.length===2,all=cam===2;
     const far=duel?g.line[pads[1]]:g.line[p.n%3===0?p.n+1:p.n-1];
     const span=all?29:max(abs(p.x-b.x),abs(far.x-b.x),abs(p.x-far.x));
     const cx=all?0:duel?clamp((b.x+far.x+p.x)/3,-11,11):pivot*.88+far.x*.12;
     const z=all?0:focus*.55;
     const extend=clamp((span-8)*.62,0,11);
     const ratio=clamp(1.48/(w/h),1,1.35);
     where.set(cx*.81,(all?16.5:10.55+extend*.46)*ratio,z+(all?20.05:13.48+extend*.73)*ratio);
     target.set(cx,.34,z+.34);
     camera.fov=all?52:49;
     bottom=h<=530?48:78;
   }
   const snap=view!==cam||g.t<last||g.t-last>11||last<0||turn!==+replay||!dt;
   const a=snap?1:1-Math.exp(-dt*(replay?7.77:cam===1?7.8:6.4));
   camera.position.lerp(where,a);look.lerp(target,snap?1:min(1,a*1.27));camera.lookAt(look);
   camera.setViewOffset(w,h,0,(bottom-top)*.5,w,h);camera.updateMatrixWorld();
   last=g.t;view=cam;turn=+replay;
   return replay?1:narrow?1.33:cam===1?1:cam===2?1.25:1.115;
 }
 function draw(g,dt,cam=0,replay=false){
   const pads=g.localPair?g.control:[g.control[side]];
   const scale=position(g,dt,cam,replay,pads);
   for(let i=0;i<people.length;i++)people[i].draw(g,dt,pads.indexOf(i),replay);
   pitchArt.draw(g);ball.draw(g,camera,scale);aim(g,replay?[]:pads);
   renderer.info.reset();renderer.setRenderTarget(null);renderer.render(scene,camera);
 }
 function screen(x,y,z){
   point.set(x,y,z).project(camera);
   return [(point.x*.5+.5)*innerWidth,(.5-point.y*.5)*innerHeight,point.z];
 }
 function dispose(){
   for(const p of people.toReversed())p.dispose();
   pitchArt.dispose();disposeTree(scene);
 }
 return {draw,screen,dispose,scene,camera,people,ball};
}
