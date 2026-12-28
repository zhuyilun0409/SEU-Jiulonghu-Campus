import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {pieces} from '../party/art.js';

const {sin,cos,PI,floor}=Math;
export function batch(){
 const b=pieces();
 const shape=(g,color,x,y,z,rx=0,ry=0,rz=0)=>b.add(g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z),color);
 return {...b,shape,
  bead:(x,y,z,a,h,c,color,yaw=0)=>shape(new T.SphereGeometry(1,9,6).scale(a,h,c),color,x,y,z,0,yaw),
  soft:(x,y,z,a,h,c,r,color,yaw=0)=>shape(new RoundedBoxGeometry(a,h,c,1,r),color,x,y,z,0,yaw),
  ring:(x,y,z,r,t,color,amount=PI*2,angle=0,n=38)=>shape(new T.TorusGeometry(r,t,6,n,amount),color,x,y,z,-PI/2,angle),
  shell:(x,y,z,points,color,n=44)=>shape(new T.LatheGeometry(points.map(([r,h])=>new T.Vector2(r,h)),n),color,x,y,z)
 };
}
export function enamel(parent,b,name,shine=31){
 const mesh=new T.Mesh(b.geometry(),new T.MeshPhongMaterial({vertexColors:true,shininess:shine,specular:0x37281f}));
 mesh.name=name;parent.add(mesh);return mesh;
}
// Small, layered pieces of food, authored once, instanced across both stoves.
function tomato(b){
 const r=.132;
 b.shape(new T.CylinderGeometry(r,r,.069,16,1,-PI/2,PI),0xe73e23,0,0,-.051);
 b.shape(new T.CylinderGeometry(.116,.116,.076,16,1,-PI/2,PI),0xff7b3d,0,.001,-.051);
 b.shape(new T.CylinderGeometry(.082,.082,.078,16,1,-PI/2,PI),0xf44121,0,.002,-.051);
 b.bead(0,.043,-.029,.052,.011,.021,0xffc363);
 for(let j=0;j<3;j++)b.bead((j-1)*.05,.043,.013-.019*Math.abs(j-1),.009,.007,.015,0xffe59e,(j-1)*.64);
}
function egg(b){
 for(let i=0;i<4;i++){
   const a=i*2.4;
   b.bead(.048*cos(a),i*.015,.065*sin(a),.093,.04,.061,[0xf6a41e,0xffc437,0xfcea6d,0xffd64a][i],.5+a);
 }
 b.bead(.046,.066,.033,.068,.023,.03,0xffeda1,-.44);
}
function greens(b){
 b.bead(.015,.009,.018,.118,.027,.083,0x398251,.2);
 b.bead(.059,.021,-.025,.105,.022,.069,0x72b847,-.21);
 b.bead(-.082,.023,.002,.092,.031,.042,0xd1e690);
 b.soft(.004,.042,.002,.218,.018,.021,.006,0xafda68);
 for(const j of [-1,1])b.soft(.039,.044,j*.024,.087,.008,.01,.003,0xaade5f,-j*.61);
}
function pork(b){
 b.soft(0,.012,0,.261,.085,.147,.034,0x9a4224,.08);
 b.soft(0,.039,-.038,.246,.047,.057,.021,0xf5a769,.045);
 b.soft(.016,.06,.031,.199,.038,.086,.02,0xc86839,.11);
 b.bead(-.05,.08,.043,.045,.003,.009,0xec9866,.14);
}
function tofu(b){
 b.soft(0,.022,0,.203,.118,.15,.019,0xf5cd8c);
 b.soft(0,.069,0,.198,.034,.144,.011,0xfff0c0);
 for(let i=0;i<4;i++)b.bead(.067*cos(i*1.6),.086,.047*sin(i*2.3),.008,.003,.007,0xe3bb79);
}
function fillet(b){
 b.bead(0,.023,0,.151,.052,.074,0xf9ddb9);
 b.bead(-.004,.045,0,.135,.041,.069,0xfff6d9);
 b.bead(0,.038,.044,.139,.023,.039,0x63989a);
 for(let i=-1;i<2;i++)b.soft(.062*i,.083,-.018,.009,.007,.056,.002,0xf1cc99,.47);
}
export function garnish(b){
 b.ring(0,0,0,.027,.01,0x438634,PI*2,0,10);
 b.ring(.041,.007,-.034,.024,.009,0x92d13e,PI*2,0,10);
}
export function foodShape(i){
 const b=batch();[tomato,egg,greens,pork,tofu,fillet,garnish][i](b);return b.geometry();
}
export function drawingBatches(parent){
 const shapes=Array.from({length:7},(_,i)=>foodShape(i)),mats=new T.MeshPhongMaterial({vertexColors:true,shininess:31,specular:0x493022,side:T.DoubleSide});
 const instances=shapes.map((shape,i)=>{
   const batch=new T.InstancedMesh(shape,mats,64);batch.name='锅中食材 '+i;
   batch.frustumCulled=false;batch.instanceMatrix.setUsage(T.DynamicDrawUsage);parent.add(batch);
   return batch;
 });
 const p=new T.Object3D(),m=new T.Matrix4();
 function put(i,parent,x,y,z,rx,ry,rz,scale){
   p.position.set(x,y,z);p.rotation.set(rx,ry,rz,'YXZ');p.scale.setScalar(scale);p.updateMatrix();
   const inst=instances[i];
   inst.setMatrixAt(inst.count++,m.multiplyMatrices(parent.matrixWorld,p.matrix));
 }
 return {put,begin(){for(const b of instances)b.count=0},finish(){
   for(const b of instances){b.visible=b.count>0;if(b.visible)b.instanceMatrix.needsUpdate=true}
 }};
}
export function sprinkle(n=42){
 return Array.from({length:n},(_,i)=>{
   const angle=2.39996*i,r=.626*Math.sqrt((i+.76)/n);
   return {x:r*cos(angle),z:r*sin(angle),a:angle,r,noise:sin(i*21.817+2.14),k:floor(7+4*cos(i*31.8))};
 });
}
