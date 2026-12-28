import * as T from 'three';
const {abs,max,min,tan,sin,cos,PI}=Math;
const {damp}=T.MathUtils;
// One sideline view on a monitor and one lengthwise view in portrait.
// Both clients keep the same seats. Project against the HUD's live inset.
export function cameraRig(){
 const camera=new T.PerspectiveCamera(31,1,.12,116);
 const v=new T.Vector3();
 let w,h,top,bottom,end,follow=0,extent=0;
 function resize(a,b){
   w=innerWidth;h=innerHeight;top=a;bottom=b;end=w/h<1.07;
   camera.aspect=w/h;camera.fov=end?47:31;
   camera.setViewOffset(w,h,0,(b-a)*.5,w,h);
   extent=0;
 }
 function replayCamera(g,view){
   const room=max(.33,1-(top+bottom)/h);
   const f=tan(PI*camera.fov/360);
   let pitch,yaw,x,y,z,distance;
   if(view===2){
     pitch=PI*.5-.002;yaw=end?-PI*.5:0;
     x=z=0;y=.67;
     distance=max((end?7.5:3.95)/(f*room),(end?3.5:7.76)/(f*camera.aspect))+1;
   }else{
     // A long lens travels beside the court. Lead the feather on its
     // descent, then ease to a stop over the receiver's contact point.
     const b=g.ball,s=g.shuttle;
     const u=b?min(1,b.age/b.contact):0,k=u*u*(3-2*u);
     x=(b?b.ox*(1-k)+b.cx*k:s.x)*.956;
     z=(b?b.oz*(1-k)+b.cz*k:s.z)*.58;
     y=1.32+max(0,s.y-2.03)*.75;
     yaw=.122*x;pitch=.128;
     distance=max(5.46,1.93/(f*room),1.7/(f*camera.aspect));
   }
   const along=distance*cos(pitch);
   camera.position.set(x+along*sin(yaw),y+distance*sin(pitch),z+along*cos(yaw));
   camera.rotation.set(-pitch,yaw,0,'YXZ');
   camera.updateMatrixWorld();
 }
 function draw(g,dt,view=0){
   if(view)return replayCamera(g,view);
   const at=g.stage==='play'?g.ball.hit*.5-.25:0;
   follow=damp(follow,at,3.3,dt);
   const wide=!end;
   const angle=wide?-.111+.091*follow:-PI*.5;
   const pitch=end?.493:.278;
   const sx=sin(angle),sz=cos(angle),sy=sin(pitch),cp=cos(pitch);
   const focal=tan(PI*camera.fov/360),room=max(.48,1-(top+bottom)/h);
   const tx=wide?follow*.83:0,ty=wide?2.09:1.6;
   let dist=wide?14.8:16;
   function include(x,y,z,guard=1){
     x-=tx;y-=ty;
     const along=x*sx+z*sz,lateral=x*sz-z*sx;
     const dy=y*cp-along*sy,depth=along*cp+y*sy;
     dist=max(dist,depth+abs(lateral)/(focal*camera.aspect*.964*guard),
       depth+abs(dy)/(focal*room*.973*guard));
   }
   for(const i of [-1,1])for(const j of [-1,1])include(6.79*i,0,2.70*j);
   for(const p of g.seats){
     include(p.x-.45,.01,p.z+.37);
     include(p.x+.45,.01,p.z-.37);
     include(p.x,2.78,p.z);
   }
   // Preserve headroom continuously. Reacting only on the first frame
   // of a high clear caused the camera to jump away from the court.
   include(0,5.83,wide?1.52:0,.98);
   include(g.shuttle.x,g.shuttle.y+.28,g.shuttle.z,.96);
   extent=extent?max(dist-.18,damp(extent,dist,dist>extent?7.8:3.6,dt)):dist;
   camera.position.set(tx+extent*sx*cp,ty+extent*sy,extent*sz*cp);
   camera.rotation.set(-pitch,angle,0,'YXZ');
   camera.updateMatrixWorld();
 }
 function screen(x,y,z){
   v.set(x,y,z).project(camera);
   return {x:(v.x+1)*.5*w,y:(1-v.y)*.5*h};
 }
 return {camera,resize,draw,screen,get end(){return end}};
}
