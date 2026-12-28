import {Vector3} from 'three';
import {cats,sitePoint} from './guide.js';
import {kitten} from './rig.js';
const {sin,cos,hypot,min,max,abs,exp,atan2,PI}=Math;
const wrap=x=>atan2(sin(x),cos(x));
export function company(ctx,book,visit){
 const {scene,ground,cast,overWater,foot,state,$}=ctx;
 const button=$('ctNear'),tmp=new Vector3(),dir=new Vector3(),to=new Vector3(),prev=new Vector3();
 let near=null,friend=null,last=-1,search=0,clock=0,bearing=0,phase=0,speed=0,still=0,appearing=0;
 function link(old,id){
   if(old?.id===id)return old;
   old?.dispose();
   if(!cats[id])return null;
   const item=kitten(cats[id]);item.id=id;
   item.root.visible=false;scene.add(item.root);
   return item;
 }
 function closest(){
   let next=-1,range=near?29:23;
   for(const [i,c] of cats.entries()){
     const [x,z]=c.pin,d=hypot(foot.x-x,foot.z-z);
     if(d<range&&foot.y<2.35){next=i;range=d}
   }
   return next;
 }
 function wild(dt){
   if(!near)return;
   const {id,root}=near,c=cats[id];
   const u=sin(clock*.54+id)*c.lane*.72,[x,z]=sitePoint(id,u,.12*sin(u*2));
   const y=ground(x,z,1.96);
   if(y==null||overWater(x,z)){root.visible=false;button.hidden=true;return}
   root.visible=true;root.position.set(x,y+.003,z);
   const dx=foot.x-x,dz=foot.z-z,d=hypot(dx,dz),look=d<4.6,walk=cos(clock*.54+id);
   const angle=c.pin[2]+1.51*Math.tanh(4.3*walk);
   root.rotation.y=angle;
   const yaw=look?max(-1.23,min(1.23,wrap(atan2(dx,dz)-angle))):.22*sin(clock*1.51);
   near.pose(clock,{yaw,alert:look?1:0,pitch:look?-.22:0,run:abs(walk),phase:u*16.9*Math.sign(walk)});
   if(d<7.25&&!ctx.paused()){
     if(button.hidden)button.hidden=false;
     if(last!==id){last=id;button.textContent='H  ·  拍下'+c.name}
   }else if(!button.hidden)button.hidden=true
 }
 function valid(x,z,from,limit){
   const y=ground(x,z,foot.y+.435);
   if(y===null||Math.abs(y-foot.y)>.54||overWater(x,z))return false;
   tmp.set(x,y+.225,z);
   dir.copy(tmp).sub(from);const length=dir.length();
   if(length>.12&&cast(from,dir.normalize(),length+.062)!=null)return false;
   if(limit&&length>2.75)return false;
   to.set(x,y+.004,z);return true;
 }
 function follow(dt){
   if(!friend)return;
   const {root}=friend,pos=root.position,a=state.angle;
   const x=foot.x+.78*cos(a)+.46*sin(a),z=foot.z-.78*sin(a)+.46*cos(a);
   const dist=hypot(x-pos.x,z-pos.z);
   if(!root.visible||dist>4.5||abs(pos.y-foot.y)>1.28){
     prev.copy(foot);prev.y+=.26;
     if(!valid(x,z,prev,true)&&!valid(foot.x+1.46*sin(a),foot.z+1.46*cos(a),prev,true)){root.visible=false;return}
     root.visible=true;pos.copy(to);bearing=a+PI;appearing=.01;speed=0;still=0;
   }else{
     const canMove=dist>.32||speed>.17&&dist>.16;
     const want=canMove?min(7.35,(dist-.096)*4.96):0;
     speed+=(want-speed)*(1-exp(-dt*11));
     const k=dist>1e-4?min(1,speed*dt/dist):0;
     prev.copy(pos);prev.y+=.228;
     const u=pos.x+(x-pos.x)*k,v=pos.z+(z-pos.z)*k;
     if(!valid(u,v,prev,false)){
       if(dist>1.26||abs(foot.y-pos.y)>.6)root.visible=false;
       return;
     }
     const advance=hypot(u-pos.x,v-pos.z);
     phase+=advance*16.9/min(3.2,max(1,speed/.94));
     if(speed>.18){
       bearing+=wrap(atan2(x-pos.x,z-pos.z)-bearing)*(1-exp(-dt*10.4));still=0;
     }else still+=dt;
     pos.copy(to);appearing=min(1,appearing+dt*5.4);
   }
   root.scale.setScalar(.01*appearing);root.rotation.y=bearing;
   const look=wrap(atan2(foot.x-pos.x,foot.z-pos.z)-bearing);
   friend.pose(clock,{run:min(1,speed/.61),phase,rest:min(1,max(0,(still-1.44)*2)),
    yaw:max(-1.04,min(1.04,look))*(1-min(1,speed)),pitch:-.22*min(1,still),tilt:sin(clock*1.4)*.08});
 }
 function hide(){
   if(near)near.root.visible=false;
   if(friend)friend.root.visible=false;
   if(!button.hidden)button.hidden=true;
   search=0;
 }
 function frame(dt,allowed){
   if(!allowed){hide();return}
   clock+=dt;search-=dt;
   if(search<=0||friend?.id!==(book.friend<0?undefined:book.friend)){
     const id=closest();
     near=link(near,id===book.friend?-1:id);friend=link(friend,book.friend);search=.21;
   }
   if(!near&&!button.hidden)button.hidden=true;
   wild(dt);follow(dt);
 }
 function clear(){hide();near=link(near,-1);friend=link(friend,-1)}
 button.onclick=()=>{if(!button.hidden&&near)visit(near.id)};
 return {frame,hide,clear,get nearby(){return !button.hidden?near?.id:null},get friend(){return friend},get near(){return near}};
}
