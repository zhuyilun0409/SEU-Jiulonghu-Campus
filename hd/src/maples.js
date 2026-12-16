import R from '@dimforge/rapier3d-compat';
import {accent} from './landscape-light.js';

// Small spring-red acers framing the open view rather than a full avenue.
export function maples(ctx,rng){
 const {scene,frame,put,light,world,level,road}=ctx;
 const grove=scene.userData.maples=[];
 function tree(p,yaw,scale,c=0xffffff,terrace=false){
   const f=frame(p.x,p.z,yaw),y=p.y;
   if(!terrace&&(y<-.04||y>.23||road(p)))return;
   put('acer',f,0,y,0,0,31,scale,c);
   put('acerMid',f,0,y,0,0,148,scale,c).near=31;
   const pt=f.abs(.36,y+.136,.46);
   accent(light,pt,3);
   if(!terrace){
     put('treeSpot',f,.36,y+.017,.46,0,38);
     world.createCollider(R.ColliderDesc.cylinder(1.19,.163*scale).setTranslation(p.x,y+1.19,p.z));
   }
   grove.push([p.x,p.y,p.z]);
 }
 const axis=frame(0,0,.063);
 for(const s of [-1,1]){
   tree(axis.abs(s*21.69,1.14,127.26),.69*s,.957,0xffebcc,true);
   tree(axis.abs(s*38.14,1.15,121.45),2.5*s,1.31,0xeaa89f,true);
   tree(axis.abs(s*29.44,1.65,99.35),-1.2*s,1.122,0xffdfbd,true);
 }
 const {x,z,a}=scene.userData.hydro.landing,deck=frame(x,z,a);
 for(const [u,v,rot,k,col] of [[-15.42,-4.48,2.49,.85,0xfce3bf],[-3.97,-6.54,1.31,.94,0xffbaa2],[6.18,-2.92,.94,.85,0xffe6cf],
   [20.18,-5.97,.4,1.137,0xeecbb7],[-29.08,-1.76,1.25,1.15,0xffdfbb]]){
   const p=deck.abs(u,0,v);p.y=level(p);tree(p,rot,k,col);
 }
 const leaves=['litterA','litterB','litterC'];
 const scatter=(f,x,y,z,s=1)=>put(leaves[Math.floor(3*rng())],f,x,y,z,6.28*rng(),28,s*(.76+rng()*.41));
 for(let i=0;i<27;i++){
   const u=rng()*25.7-17.87;
   scatter(deck,u,.153,(i%4===0?.335:-.56)+.285*rng(),.91);
 }
 for(const s of [-1,1])for(let i=0;i<8;i++){
   scatter(deck,s*(2.77+rng()*.59),.154,1.96+1.51*rng(),.92);
 }
 for(const s of [-1,1]){
   for(let i=0;i<15;i++){
     const u=(.12+rng()*.63)*Math.PI,r=10.1+rng()*3.97;
     const p=axis.abs(s*Math.sin(u)*r,0,145+Math.cos(u)*r);
     const y=level(p);
     if(y>.41&&y<.57)scatter(axis,s*Math.sin(u)*r,y+.006,145+Math.cos(u)*r,.72);
   }
 }
}
