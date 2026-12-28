import {MathUtils,Vector3} from 'three';
import {skateboard} from '../skate.js';
import {roomOutfit} from './outfits.js';
import {automobile} from '../road-models.js';
import {flags as F,pose} from './protocol.js';
import {guestKite} from '../kite/guest.js';

const colors=['#ffdd99','#8debe3','#ffb3c6','#c0d3ff','#c3ed92','#d6bbff'];
const number=x=>Math.round(x*1000)/1000;
const angle=a=>Math.atan2(Math.sin(a),Math.cos(a));

// Remote students never take ownership of the local character controller.
// Display a short history to absorb Wi-Fi jitter. A teleport clears it.
function track(actor,scene,shadow){
 const skate=skateboard(actor.root),tag=document.createElement('div');
 const bubble=document.createElement('span'),name=document.createElement('b');
 tag.className='roomTag';tag.append(bubble,name);document.getElementById('hud').append(tag);
 const samples=[],point=new Vector3(),v=new Vector3();
 const kite=guestKite(scene,actor);
 let ready=false,clothing=null,requested='campus',car=null,lastBubble=0,waveAt=-Infinity,wave=null;
 actor.root.visible=false;tag.hidden=true;
 actor.ready.then(()=>{ready=true;wave=gesture(actor.root)});
 function add(p,k=null){
   const last=samples.at(-1),time=performance.now();
   if(last&&(time-last.time>450||Math.hypot(p[0]-last.p[0],p[1]-last.p[1],p[2]-last.p[2])>12))samples.length=0;
   samples.push({p,k,time});if(samples.length>9)samples.shift();
   if(!k&&samples.length===1)kite.discard();
 }
 function hide(){
   kite.hide();
   actor.root.visible=false;tag.hidden=true;shadow(null,false,true);
   if(car)car.root.visible=false;
 }
 function appearance(mask){
   const gender=mask&F.female?'female':'male';
   if(actor.gender!==gender)actor.setGender(gender);
   if(clothing!==requested){actor.dress(roomOutfit(requested));clothing=requested}
 }
 function draw(now,dt,camera,night){
   if(!ready||!samples.length)return;
   const time=now-100;
   while(samples[1]?.time<=time)samples.shift();
   const {p:a,time:start}=samples[0],next=samples[1],b=next?.p||a;
   const f=next?MathUtils.clamp((time-start)/Math.max(1,next.time-start),0,1):0;
   const mix=i=>a[i]+(b[i]-a[i])*f;
   const pose=f<.5?a:b,mask=pose[5],driving=!!(mask&F.car);
   const bike=!!(mask&F.bike),swim=!!(mask&F.swim),board=!!(mask&F.skate);
   const speed=now-samples.at(-1).time>750?0:mix(4);
   const yaw=a[3]+angle(b[3]-a[3])*f;
   point.set(mix(0),mix(1),mix(2));
   const d=point.distanceTo(camera.position);
   if(d>185){hide();if(!samples.at(-1).k)kite.discard();return}
   const root=actor.root;
   appearance(mask);
   root.visible=!driving&&!(mask&F.bus);root.position.copy(point);root.rotation.y=yaw;
   const k=samples[0].k;
   if(root.visible){
     if(k)kite.draw(k,next?.k,f,point,camera,now,dt);
     else{
       kite.discard();
       actor.animate(dt,speed,bike,!!(mask&F.air),mix(6),mix(7),board,swim,!!(mask&F.push),mix(8),false,0,mix(9));
     }
     skate(board,dt,speed,mix(6),mix(9));
     if(!k&&!bike&&!swim&&!board)wave((now-waveAt)/1000);
   }else kite.discard();
   shadow(point,bike,!root.visible||swim||!!(mask&F.flight)||d>52);
   if(driving){
     car??=automobile(scene);
     car.show({x:point.x,y:point.y,z:point.z,speed,angle:yaw,variant:0,color:pose[10],length:1,height:1},night,false,dt,speed*dt);
   }else if(car)car.root.visible=false;
   v.copy(point);v.y+=driving?1.96:mask&F.bus?3.5:swim?1.44:2.16-.5*mix(8);
   v.project(camera);
   tag.hidden=d>95||v.z<=-1||v.z>=1||Math.abs(v.x)>.98||Math.abs(v.y)>.98;
   if(!tag.hidden){
     tag.style.transform=`translate(${Math.round((v.x+1)*innerWidth/2)}px,${Math.round((1-v.y)*innerHeight/2)}px) translate(-50%,-100%)`;
     tag.style.opacity=String(1-MathUtils.smoothstep(d,60,95));
     bubble.hidden=now>lastBubble||d>26;
   }
 }
 return {
   add,draw,hide,actor,root:actor.root,tag,get kite(){return kite.center},
   lend(){
     hide();skate(false,0,0,0,0);kite.discard();
     appearance(samples.at(-1)?.p[5]||0);
     return actor;
   },
   attach(p){
     requested=p.outfit??'campus';
     name.textContent=p.name;tag.style.setProperty('--badge',colors[p.slot]);samples.length=0;
     waveAt=-Infinity;lastBubble=0;bubble.hidden=true;
     if(p.p)add(p.p,p.k);
   },
   release(){hide();kite.discard();samples.length=0},
   say(text,emote){
     bubble.textContent=text;lastBubble=performance.now()+4400;
     if(emote)waveAt=performance.now();
   }
 };
}

// The character rig writes its regular gait before this short upper-body gesture.
function gesture(root){
 const arm=root.getObjectByName('J_Bip_R_UpperArm'),elbow=root.getObjectByName('J_Bip_R_LowerArm');
 const hand=root.getObjectByName('J_Bip_R_Hand');
 return t=>{
   if(!arm||!elbow||!hand||t<0||t>=1.7)return;
   const w=MathUtils.smoothstep(t,0,.32)*(1-MathUtils.smoothstep(t,1.31,1.7));
   arm.rotation.z+=(.15-arm.rotation.z)*w;arm.rotation.x+=.28*w;
   elbow.rotation.y*=1-w;elbow.rotation.z+=(1.09+.27*Math.sin(t*14)-elbow.rotation.z)*w;
   hand.rotation.z+=.29*Math.sin(14*t)*w;
 };
}

export function classmates({room,actor,peer,scene,state,ground,makeActor,contactShadow}){
 const tracks=new Map(),pool=[],wave=gesture(actor.root);
 let available=peer,waveAt=-Infinity,lastSent=-Infinity,previous,priorKite,priorStars=false;
 function enter(p){
   if(tracks.has(p.id))return;
   let slot=pool.pop();
   if(!slot){
     const shadow=contactShadow(scene);
     slot=track(available||makeActor(scene),scene,(foot,bike,hidden)=>shadow(foot,ground,bike,hidden));
     available=null;
   }
   slot.attach(p);tracks.set(p.id,slot);
 }
 function leave(id){
   const slot=tracks.get(id);
   if(!slot)return;
   tracks.delete(id);slot.release();pool.push(slot);
 }
 for(const p of room.players.values())enter(p);
 function frame(now,dt,camera,night,action){
   if(!room.connected)return;
   if(now-lastSent>=(action.kite?91:66)||!!priorKite!==!!action.kite){
     const {car,bus,speed,lean,flight,air,swim,push,glide,sit,rise}=action;
     const mask=(state.gender==='female'?F.female:0)|(state.bike?F.bike:0)|(flight?F.flight:0)|
       (state.skate?F.skate:0)|(swim?F.swim:0)|(air?F.air:0)|(push?F.push:0)|(car?F.car:0)|(bus?F.bus:0);
     const pos=car||actor.root.position;
     const p=[pos.x,pos.y,pos.z,angle(car?car.angle:actor.root.rotation.y),speed,mask,lean,glide,sit,rise,car?.color??0].map(number);
     const k=room.kites?action.kite?.():null;
     const stars=!!(k&&room.stars&&action.stars);
     if(pose(p)&&(stars||stars!==priorStars||!previous||p.some((x,i)=>x!==previous[i])||now-lastSent>1100||
       !!k!==!!priorKite||k?.some((x,i)=>x!==priorKite[i]))){
       if(room.send({t:'pose',p,...(k?{k}:{}),...(stars?{f:1}:{})})){previous=p;priorStars=stars;priorKite=k;lastSent=now}
     }
   }
   if(!action.kite&&!state.bike&&!action.swim&&!state.skate&&!action.paused)wave((now-waveAt)/1000);
   camera.updateMatrixWorld();
   for(const slot of tracks.values())slot.draw(now,dt,camera,night);
 }
 return {frame,tracks,enter,leave,
   clear(){for(const id of tracks.keys())leave(id)},
   pose(id,p,k){tracks.get(id)?.add(p,k)},
   say(id,text,emote){
     if(id===room.self){if(emote)waveAt=performance.now();return}
     tracks.get(id)?.say(text,emote);
   }};
}
