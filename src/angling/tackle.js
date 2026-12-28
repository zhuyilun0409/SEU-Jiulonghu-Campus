import * as T from 'three';
import {pieces} from '../party/art.js';
const {sin,cos,PI}=Math;
function simple(parent,batch,name,lit=true){
 const m=lit?new T.MeshPhongMaterial({vertexColors:true,shininess:34,emissive:0x160f05}):
   new T.MeshBasicMaterial({vertexColors:true});
 const mesh=new T.Mesh(batch.geometry(),m);mesh.name=name;parent.add(mesh);return mesh;
}
function makeHandle(root){
 const b=pieces(),crank=pieces();
 const cork=0xe5a961,ink=0x133147,metal=0x9eb4bc,gold=0xffb339,red=0xe34127;
 function grip(z,h,r,col,bottom=r){
   b.add(new T.CylinderGeometry(r,bottom,h,14).rotateX(-PI/2).translate(0,0,z),col);
 }
 grip(.09,.54,.02,ink,.023);
 grip(.305,.13,.029,cork);grip(.377,.02,.031,ink);
 grip(.364,.012,.031,gold);grip(.237,.014,.03,gold);
 grip(.007,.254,.024,cork,.026);grip(.133,.021,.027,ink);
 grip(-.128,.024,.024,red);grip(-.138,.006,.024,gold);
 for(let i=0;i<9;i++)grip(.093-i*.023,.002,.026,0xae6639);
 b.box(0,-.054,.073,.019,.1,.03,ink);
 b.add(new T.SphereGeometry(.052,12,8).scale(.76,1,1.2).translate(0,-.105,.08),ink);
 for(let i=0;i<4;i++)b.add(new T.CylinderGeometry(.044,.044,.022,16).rotateX(-PI/2).translate(0,-.104,.029-.02*i),i===0||i===3?gold:metal);
 b.add(new T.TorusGeometry(.058,.003,7,24).rotateX(.59).translate(0,-.106,.007),metal);
 crank.box(-.02,0,0,.072,.014,.014,metal);
 crank.box(-.059,.026,0,.012,.068,.014,gold);
 crank.add(new T.CylinderGeometry(.017,.015,.084,10).rotateZ(PI/2).translate(-.098,.052,0),ink);
 const handle=simple(root,b,'湖绿软木柄'),turn=simple(handle,crank,'绕线轮');
 turn.position.set(0,-.105,.082);return {handle,turn};
}
// Refit a single tapered, banded blank into a circular arc. The tip and
// monofilament use the curve itself, so the line stays attached during a snap.
function flexible(parent){
 const n=55,m=8,colors=[],xyz=[],norm=[],idx=[];
 for(let i=0;i<=n;i++){
   const band=i%11,col=new T.Color(i>=52?0xff5a36:band===0?0xffd582:band===1?0xd94729:0x163b42);
   for(let j=0;j<=m;j++){
     const k=xyz.length/3;
     xyz.push(0,0,0);norm.push(0,0,0);colors.push(col.r,col.g,col.b);
     if(i&&j)idx.push(k-m-2,k-1,k,k-m-2,k,k-m-1);
   }
 }
 const geo=new T.BufferGeometry(),pos=new T.Float32BufferAttribute(xyz,3),normal=new T.Float32BufferAttribute(norm,3);
 geo.setAttribute('position',pos);geo.setAttribute('normal',normal);
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(idx);
 const rod=new T.Mesh(geo,new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:33,emissive:0x100a03}));
 rod.frustumCulled=false;parent.add(rod);
 const dirs=Array.from({length:m+1},(_,j)=>[cos(j*PI*2/m),sin(j*PI*2/m)]);
 const guides=new T.InstancedMesh(new T.TorusGeometry(.014,.0035,5,10),new T.MeshBasicMaterial({color:0xd2b36e}),5);
 guides.frustumCulled=false;parent.add(guides);
 const dummy=new T.Object3D();
 return function flex(bend,tip){
   let y=0,z=-.167;
   for(let i=0;i<=n;i++){
     const t=i/n,r=.015-.01*t,b=bend*t*(.26+.96*t),c=cos(b),s=sin(b);
     if(i){y-=s*2.46/n;z-=c*2.46/n}
     for(let j=0;j<=m;j++){
       const [u,v]=dirs[j],k=i*(m+1)+j;
       pos.setXYZ(k,r*u,y+r*v*c,z-r*v*s);
       normal.setXYZ(k,u,v*c,-v*s);
     }
     if(i%11===0&&i){
       dummy.position.set(0,y-(.022-.009*t)*c,z+s*.02);
       dummy.rotation.x=-b;dummy.updateMatrix();guides.setMatrixAt(i/11-1,dummy.matrix);
     }
   }
   pos.needsUpdate=normal.needsUpdate=guides.instanceMatrix.needsUpdate=true;
   tip.set(0,y-.012,z);
 };
}
function buoy(parent){
 const b=pieces(),charcoal=0x172e3c,bright=0xfff7d4,red=0xff4a27;
 b.round(0,.059,0,.008,.008,.42,charcoal,8);
 b.add(new T.SphereGeometry(.046,16,12).scale(1,2.14,1),bright);
 b.round(0,.052,0,.019,.047,.092,red);
 b.round(0,.012,0,.048,.048,.015,charcoal);
 for(let i=0;i<6;i++)b.round(0,.105+.033*i,0,.011,.011,.034,i%2?i===5?0xff4a18:0xffb511:charcoal,10);
 b.round(0,.282,0,.012,.012,.018,0xee3515);
 return simple(parent,b,'浮漂',false);
}
export function tackle(root){
 const {handle,turn}=makeHandle(root),flex=flexible(handle),bob=buoy(root);
 const tip=new T.Vector3(),temp=new T.Vector3(),n=20;
 const geo=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array((n+1)*3),3);
 geo.setAttribute('position',pos);
 const line=new T.Line(geo,new T.LineBasicMaterial({color:0xfff4ca,transparent:true,opacity:.79,depthWrite:false}));
 line.frustumCulled=false;root.add(line);
 const castStart=new T.Vector3();
 let flight=false;
 return function move(g,gear,spot,level){
   handle.visible=line.visible=gear.hold<.35&&g.phase!=='done';
   bob.visible=handle.visible&&g.phase!=='fight'&&g.phase!=='land'&&g.phase!=='lost';
   if(!handle.visible)return;
   handle.position.copy(gear.hand);handle.quaternion.copy(gear.q);turn.rotation.x=gear.wheel;
   flex(gear.bend,tip);tip.applyQuaternion(gear.q).add(gear.hand);
   const {phase,age,elapsed:t}=g;
   let slack=.124;
   if(phase==='ready'||phase==='load'||phase==='lost'){
     spot.copy(tip);spot.y-=.71;spot.x+=.08*cos(t*4);spot.z+=.103*sin(4.2*t);
     castStart.copy(spot);flight=false;slack=.05;
   }else if(phase==='cast'){
     const a=T.MathUtils.smoothstep(age/g.flight,0,.98);
     if(!flight&&age<.145){castStart.copy(tip);castStart.y-=.16}
     else flight=true;
     spot.lerpVectors(castStart,spot,a);spot.y+=2.2*4*a*(1-a);slack=.35*sin(a*PI);
   }else if(phase==='wait'||phase==='bite'){
     spot.y=level+.025+.021*sin(5.9*t)-.121*g.nibble-(phase==='bite'?.29*T.MathUtils.smoothstep(age,0,.17):0);
     slack=.28;
   }else slack=.08*(1-g.tension);
   bob.position.copy(spot);bob.rotation.z=.096*cos(t*3.2)+.34*g.nibble;bob.rotation.x=.18*sin(t*4);
   for(let i=0;i<=n;i++){
    const u=i/n;temp.lerpVectors(tip,spot,u);temp.y-=4*u*(1-u)*slack;
    pos.setXYZ(i,temp.x,temp.y,temp.z);
   }
   pos.needsUpdate=true;
 };
}
