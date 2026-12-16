import * as T from 'three';
import R from '@dimforge/rapier3d-compat';
import {title,brush,sans,roman,fan} from './lettering.js';

export function signboard(ctx,name,f,x,y,z,w,h,res,draw,pitch=0,glow=.4){
 const c=document.createElement('canvas');c.width=res;c.height=Math.round(res*h/w);
 const g=c.getContext('2d');
 draw(g,c.width,c.height);
 const tex=new T.CanvasTexture(c);tex.anisotropy=8;tex.colorSpace=T.SRGBColorSpace;
 const m=new T.MeshStandardMaterial({map:tex,roughness:.67,emissiveMap:tex,emissive:new T.Color(0xffdaaa),emissiveIntensity:.09});
 const mesh=new T.Mesh(new T.PlaneGeometry(w,h),m);
 mesh.receiveShadow=true;mesh.name=name;
 mesh.position.copy(f.abs(x,y,z));
 mesh.rotation.order='YXZ';mesh.rotation.set(pitch,f.a,0,'YXZ');
 ctx.scene.add(mesh);
 ctx.listeners.push((p,time,q)=>{
  mesh.visible=p.distanceToSquared(mesh.position)<[23,37,69][q]**2;
  m.emissiveIntensity=.073+glow*(1.-ctx.light.day.value);
 });
}
function cafeMenu(g,w,h){
 g.fillStyle='#193932';g.fillRect(0,0,w,h);
 const gradient=g.createLinearGradient(0,0,w,h);
 gradient.addColorStop(0,'#6f92794f');gradient.addColorStop(.75,'#11332966');gradient.addColorStop(1,'#09986812');
 g.fillStyle=gradient;g.fillRect(0,0,w,h);
 g.strokeStyle='#d5c89c';g.lineWidth=1.5;g.strokeRect(23,23,w-46,h-46);
 g.strokeStyle='#719581';g.strokeRect(29,29,w-58,h-58);
 g.textAlign='center';g.fillStyle='#d4d4b9';g.font='600 17px '+sans;
 g.fillText('T A O Y U A N   /   N O R T H',w/2,84);
 g.fillStyle='#faf0cc';g.font='78px '+brush;g.fillText('今日小食',w/2,193);
 g.lineWidth=3.4;g.strokeStyle='#ebd6a1';
 g.beginPath();g.arc(w/2,279,93,0,Math.PI);g.stroke();
 g.beginPath();g.ellipse(w/2,279,93,14,0,0,2*Math.PI);g.stroke();
 for(let i=-1;i<=1;i++){
  let x=w/2+i*39;
  g.beginPath();g.moveTo(x,270);g.bezierCurveTo(x+24,242,x-22,238,x,214);g.stroke();
 }
 g.lineWidth=1.3;
 for(const [i,t] of ['鸭血粉丝','葱油拌面','桂花糖芋苗'].entries()){
  const y=460+i*88;
  g.font='41px "Songti SC", serif';g.fillStyle='#fff9db';g.fillText(t,w/2,y);
  g.beginPath();g.moveTo(86,y+23);g.lineTo(w-86,y+23);g.stroke();
 }
 g.fillStyle='#e7b067';g.font='italic 26px '+roman;g.fillText('Bon appétit',w/2,h-58);
}
export function diningDetails(ctx){
 const {put,solid,world,frame,random}=ctx;
 const f=frame(580.41,-227.11,.249);
 put('portico',f,0,0,0,0,149);
 const pivot=f.abs(.65,0,-5.04),flight=frame(pivot.x,pivot.z,f.a+Math.PI/2);
 const stairWidth=.82;
 put('cafeSteps',flight,0,0,0,0,390,[stairWidth,1,1]);
 put('pavingCourt',f,0,0,0,0,127);
 for(const u of [-22,-20,-18,-12,-6,-4,-2,0,2,4,6,12,14,16,18]){
  put('bistroDoor',f,u,0,-4.04,0,72);
 }
 const rise=(4.915-.167)/28;
 for(let i=0;i<28;i++){
  const top=.167+(i+1)*rise;
   solid(flight,-9.01*stairWidth,(top+.12)/2,1.04+(27.5-i)*.277,4.94*stairWidth,top-.12,.277);
 }
 solid(flight,-9.01*stairWidth,4.825,-1.01,5.47*stairWidth,.18,4.1);
 solid(flight,-9.01*stairWidth,5.389,-3.01,4.85*stairWidth,.942,.062);
 solid(f,1.5,7.623,4.783,23.7,5.683,.31);
 // Handrails follow exactly the same pitch as the staircase mesh.
 for(const d of [-1,1]){
   const p=flight.abs((-9.01+d*2.432)*stairWidth,3.05,4.90);
   const q=new T.Quaternion().setFromEuler(new T.Euler(Math.atan2(rise,.277),flight.a,0,'YXZ'));
   world.createCollider(R.ColliderDesc.cuboid(.044,.564,4.61).setTranslation(p.x,p.y,p.z).setRotation(q));
 }
 const places=[[-19.45,9.87],[4.86,11.36],[11.49,11.36],[-13.57,15.21],[17.84,6.12]];
 for(const [j,[x,z]] of places.entries()){
   put('bikeLane',f,x,0,z,0,102);
   solid(f,x,.638,z,5.62,.9,1.99);
   for(let i=0;i<8;i++){
     if(j%2&&i===3||j===0&&i===6)continue;
     const k=random()<.29?'scooter'+Math.floor(random()*3):'bike'+Math.floor(random()*5);
     put(k,f,x+(i-3.5)*.666,.178,z+.2*random()-.12,(random()-.5)*.15+(random()<.14?Math.PI:0),79,.91+.073*random());
   }
 }
 // An angled chalkboard, independent of the game's interaction prompts.
 const pos=f.abs(-11.766,0,2.728);
 const g=frame(pos.x,pos.z,.249-.29);
 put('cafeBoard',g,0,0,0,0,62);
 solid(g,0,.888,0,1.04,1.44,.648);
 signboard(ctx,'桃北 · 今日小食',g,0,1.084,.219,.802,1.16,512,cafeMenu,-.211);
}
