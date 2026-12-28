import {PerspectiveCamera,Vector3,MathUtils} from 'three';
const {abs,cos,sin,atan2,max}=Math;

// Score a few possible sidelines once per photo, not each frame. A defender
// standing between photographer and scorer should not fill the whole lens.
function portrait(actor,people,ball,football,low=false){
 const {position:p,rotation:r}=actor;
 const dir=atan2(-cos(r.y),-sin(r.y));
 const target=p.clone();
 target.y+=football?.857:1.03;
 const near=ball.distanceTo(target)<(football?3.24:2.85);
 if(near)target.lerp(ball,ball.distanceTo(target)>1.77?.48:low?.38:.28);
 target.y=max(football?.82:.97,target.y);
 const d=(football?3.67:4.38)*(low?1.1:1);
 const candidates=low?[1.48,-1.48,1.1,-1.1,2,-2]:[.75,-.75,1.22,-1.22,.29,-.29];
 let best=Infinity,eye;
 for(const [j,to] of candidates.entries()){
   const x=cos(dir+to),z=sin(dir+to);
   const cam=new Vector3(p.x+d*x,(low?.39:1.24)+p.y*.4,p.z+d*z);
   let penalty=j*.14;
   for(const other of people){
     if(actor===other||!other.visible)continue;
     const u=other.position.x-p.x,v=other.position.z-p.z,along=x*u+z*v;
     if(along>.06&&along<d+.28)penalty+=max(0,1.09-.72*along/d-abs(u*z-v*x))*12;
   }
   if(football&&abs(cam.x)>15.4&&abs(cam.z)<3.5)penalty+=6;
   if(!football&&p.x*cam.x<0)penalty+=6;
   if(penalty<best){best=penalty;eye=cam}
 }
 const points=[[p.clone().setY(.13),.21],[p.clone().setY(p.y+1.68),.26]];
 if(near)points.push([ball,football?.212:.163]);
 return {eye,target,fov:football?35:37,points};
}
function preset(base,name,{eye,target,fov,points=[]}){
 const camera=new PerspectiveCamera(fov,base.aspect,.05,base.far);
 camera.position.copy(eye);camera.lookAt(target);camera.updateMatrixWorld(true);
 // Retain the complete ball and the runner's feet for portrait prints
 // and close shots. Manual zoom is applied after this initial framing.
 const fit=aspect=>{
   let tangent=Math.tan(MathUtils.degToRad(fov/2));
   for(const [q,radius] of points){
     const m=q.clone().applyMatrix4(camera.matrixWorldInverse);
     tangent=max(tangent,max(abs(m.y)+radius,(abs(m.x)+radius)/aspect)/max(.1,-m.z-radius)*1.044);
   }
   return Math.min(109,MathUtils.radToDeg(2*Math.atan(tangent)));
 };
 return {name,camera,fit,depth:eye.distanceTo(target)};
}
function angles(world,football){
 const {camera}=world;
 const ball=(football?world.ball.object:world.shuttle.bird).position.clone();
 const people=world.people.map(p=>p.mount);
 const players=people.filter((p,i)=>p.visible&&(!football||i%3!==2));
 const nearest=players.sort((a,b)=>a.position.distanceToSquared(ball)-b.position.distanceToSquared(ball))[0];
 const views=[{name:'原机位',camera,depth:camera.position.distanceTo(ball)}];
 if(nearest){
   views.push(preset(camera,football?'带球':'近身',portrait(nearest,people,ball,football)));
   views.push(preset(camera,'低角度',portrait(nearest,people,ball,football,true)));
 }
 if(football){
   const d=ball.x<0?-1:1;
   const target=new Vector3(d*14.9,1,0);
   const eye=new Vector3(d*9.24,1.15,ball.z>0?-4.13:4.13);
   const posts=[-2.46,2.46].map(z=>[new Vector3(d*15.6,1.16,z),.18]);
   views.push(preset(camera,'球门',{eye,target,fov:43,points:posts}));
 }else{
   const target=new Vector3(0,1.11,0),eye=new Vector3(ball.x>0?-1.37:1.37,1.79,-11.94);
   views.push(preset(camera,'网边',{eye,target,fov:46,points:players.map(p=>[p.position.clone().setY(1.1),.59])}));
 }
 return views;
}

export function sportsFrame(session,football,renderer,$){
 const w=session.world,phase=session.phase;
 if(!w?.camera?.isPerspectiveCamera||!['review','play','end','pause'].includes(phase))return;
 // A replay has its own clock. Never commit a new pause to the recorded game.
 const playing=phase==='play',review=phase==='review';
 const resume=playing?()=>$(football?'fcGo':'bfGo').click():null;
 if(playing)session.pause();
 const hidden=[];
 w.scene.traverse(o=>{
   if(o.visible&&(o.userData.hideForPhoto||o.geometry?.type==='RingGeometry'))hidden.push(o);
 });
 const views=angles(w,football);
 const title=football?'桃园田径场 · 三人足球':'三号馆 · 羽毛球';
 return {source:w.camera,depth:views[0].depth,views,resume,
   label:{title:title+(review?'回放':''),clock:football?'TAOYUAN':'COURT 03'},
   expose(cam){
     const clean=cam!==w.camera;
     try{
       if(clean)for(const o of hidden)o.visible=false;
       renderer.info.reset();renderer.setRenderTarget(null);renderer.render(w.scene,cam);
     }finally{if(clean)for(const o of hidden)o.visible=true}
   }};
}
