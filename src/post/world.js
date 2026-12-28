import * as T from 'three';
import {lakeRide} from '../lake-ride.js';
import {itinerary,legs,speeds} from './course.js';
import {windowFor} from './model.js';
import {courier,restore,direction,surface,turn} from './rider.js';
import {cycleShadow,mailbox,paper,flightTime} from './props.js';
import {disposeTree} from '../lawn/props.js';

const {min,max,cos,sin,PI}=Math,{lerp,damp,smoothstep}=T.MathUtils;
const vec=()=>new T.Vector3();
export function postWorld(ctx,friend,side){
 const {scene,camera,actor,state,peer,ground,cast}=ctx;
 const root=new T.Group();root.name='湖畔邮差';scene.add(root);
 const riders=friend?(side?[friend,actor]:[actor,friend]):[actor];
 const saved=riders.map(a=>restore(a.root)),fov=camera.fov;
 const others=scene.getObjectByName('同学 · 日常');
 for(const o of [others,peer.root])if(o&&!riders.some(a=>a.root===o)){
   saved.push(restore(o));o.visible=false;
 }
 const place=i=>friend?(i===0?-.55:.55):0;
 const people=riders.map((a,i)=>courier(a,place(i)));
 const shade=riders.map(()=>cycleShadow(root,.955,2.67,.023));
 const throwers=riders.map((a,i)=>paper(root,i));
 const boxes=[1,2].map(id=>mailbox(root,id));
 const terrain=surface(ground);
 let elapsed=ctx.time(),lastM=-1,yaw=0,zoom=0,pan=0;
 const focus=vec(),eye=vec(),anchor=vec(),ray=vec(),pos=vec(),screen=vec();
 let lastLeg=-1;
 function draw(g,dt,blend=0){
   const course=itinerary(g.leg,g.mode),hour=legs[g.leg].hour;
   const t=Math.max(0,g.t+blend),m=course.metre(t),now=lakeRide.at(m);
   // Keep the cue in view until both riders have released a signed letter.
   const you=g.localPair&&g.seats[1].index<g.seats[0].index?g.seats[1]:g.seats[side];
   const y=terrain(m),slope=Math.atan((terrain(m+.64)-terrain(m-.64))/1.28);
   const speed=60*(course.metre(t+4)-course.metre(t-4))/8;
   const angle=direction(m,3.26,7.28);
   const fresh=lastM<0||Math.abs(lastM-m)>5||lastLeg!==g.leg;
   const portrait=camera.aspect<.88;
   elapsed+=dt;lastM=m;lastLeg=g.leg;
   for(const [i,c] of people.entries()){
     c.ride(m,y,slope,dt,speed,g.seats[i],t);
     shade[i].position.copy(c.root.position);shade[i].position.y+=.012;
     shade[i].rotation.set(-PI/2+slope,c.root.rotation.y,0,'YXZ');
   }
   anchor.set(now.x,y,now.z);
   yaw=fresh?angle:yaw+turn(yaw,angle)*(1-Math.exp(-dt*8.6));
   const targetFov=(portrait?65:57)+(you.wind?3:0);
   const f=fresh?targetFov:damp(camera.fov,targetFov,4,dt);
   if(Math.abs(f-camera.fov)>.018){camera.fov=f;camera.updateProjectionMatrix()}
   const back=portrait?5.86:4.6;
   focus.set(now.x,y+1.24,now.z);
   eye.set(now.x+sin(yaw)*back,y+(portrait?2.61:2.45),now.z+cos(yaw)*back);
   ray.subVectors(eye,focus);const seek=ray.length();ray.normalize();
   const clear=Math.max(1.63,(cast(focus,ray,seek+.27)??(seek+.27))-.27);
   zoom=fresh||clear<zoom?clear:damp(zoom,clear,5.5,dt);
   camera.position.copy(focus).addScaledVector(ray,min(seek,zoom));
   const ahead=lakeRide.at(min(lakeRide.length,m+8.25));
   pos.set(lerp(now.x-sin(yaw)*8.25,ahead.x,.36),y+(portrait?1.23:.91),lerp(now.z-cos(yaw)*8.25,ahead.z,.36));
   camera.lookAt(pos);camera.updateMatrixWorld();
   // Keep the approaching letter on its actual side of the frame even
   // as the bicycle turns onto the next span of the zigzag bridge.
   let offset=0;
   if(portrait){
     const target=g.mail.find(e=>e.m>=m-2.25);
     if(target&&target.m<m+18){
       const end=lakeRide.at(target.m),a=direction(target.m),d=target.side===1?-1:1;
       screen.set(end.x+2.04*d*cos(a),terrain(target.m)+2,end.z-2.04*d*sin(a)).project(camera);
       const tan=camera.aspect*Math.tan(camera.fov*PI/360);
       const limit=.53;
       offset=(Math.atan(screen.x*tan)-Math.atan(T.MathUtils.clamp(screen.x,-limit,limit)*tan))*
          smoothstep(target.m-m,-2.25,-.09);
     }
   }
   pan=fresh?offset:damp(pan,offset,13,dt);
   if(Math.abs(pan)>.0001){camera.rotateY(-pan);camera.updateMatrixWorld()}
   for(let i=1;i<=2;i++){
     let k=you.index-1,mark=g.mail[k];
     if(!mark||mark.side!==i||mark.m<m-3.8){
       k=you.index;
       while(k<g.mail.length&&g.mail[k].side!==i)k++;
       mark=g.mail[k];
     }
     const mailbox=boxes[i-1];
     if(!mark||mark.m-m>31||k>you.index){mailbox.show(null);continue}
     const r=you.results[k],age=r?t-r.time-flightTime(mark,r,course):-100;
     mailbox.show(mark,terrain(mark.m),mark.time-t,windowFor(g,you),speeds[g.mode].perfect,r?.hit&&age>=0,age,camera);
   }
   for(const [i,drawThrow] of throwers.entries())drawThrow(t,g.seats[i],course,g.mail,place(i),terrain,camera);
   ctx.sky(camera,anchor,hour,0,elapsed,state.quality,state.frameLimit,state.season);
   // Use the same moving sightline as the campus bike. In particular, a
   // bough between the camera and the rider must not cover an incoming cue.
   travel.distance=min(seek,zoom);
   ctx.update(anchor,elapsed,hour,[275,460,680][state.quality],state.quality,null,null,travel);
   ctx.render(scene,camera,state.quality,ctx.daylight(hour),false);
   // The campus save remains at the player's departure point. Move only
   // the audio listener with the rider so the lake and road pan correctly.
   soundSeat.hour=hour;soundSeat.yaw=yaw;
   ctx.sounds.frame(dt,elapsed,g.t?speed:0,true,false,false,false,0,null,soundSeat);
   stats.speed=speed;stats.m=m;stats.y=y;stats.camera=zoom;
   const box=boxes[g.mail[you.index]?.side-1];
   if(box?.tag.visible){screen.copy(box.tag.position).project(camera);stats.x=screen.x;stats.z=screen.z}
   return stats;
 }
 const stats={},travel={distance:0},soundSeat={bike:true,position:anchor,weather:0,season:state.season,cycle:false};
 function dispose(){
   for(const reset of saved)reset();
   actor.animate(0,0,false,false);
   disposeTree(root);camera.fov=fov;camera.updateProjectionMatrix();ctx.resize();
 }
 return {draw,dispose,stats};
}
