import * as T from 'three';
import R from '@dimforge/rapier3d-compat';
import {createIcons,MapPin,MapPinOff,Pause,Sun,Bike,Camera,ArrowUp,Play,Flag,Save,RotateCcw,X,Map,Bus,LogOut} from 'lucide';
import {loadCampus,atmosphere,v3,clamp} from './world.js';
import {makeActor} from './actor.js';
import {students,contactShadow} from './life.js';
import {explore} from './explore.js';
import {campusAudio} from './sound.js';
import {shuttle} from './shuttle.js';
import {$,setupMap,places,outdoors} from './map.js';
createIcons({icons:{MapPin,MapPinOff,Pause,Sun,Bike,Camera,ArrowUp,Play,Flag,Save,RotateCcw,X,Map,Bus,LogOut}});

const key='seu-jiulonghu-v1';
const native=window.webkit?.messageHandlers?.campus;
const state={pos:[6,119],yaw:.059,pitch:.056,angle:.059,bike:false,hour:15.5,quality:1,cycle:true,pin:null,zoom:6.25,album:[],weather:0,sound:true};
try{
 const saved=native?window.offlineSave:JSON.parse(localStorage.getItem(key));
 if(Array.isArray(saved?.pos)&&saved.pos.length===2&&saved.pos.every(Number.isFinite)){
   for(const k of ['yaw','angle','pitch','zoom','hour','weather','quality','record'])if(Number.isFinite(saved[k]))state[k]=saved[k];
   for(const k of ['cycle','bike','sound'])if(typeof saved[k]==='boolean')state[k]=saved[k];
   state.pos=saved.pos;
   state.zoom=clamp(state.zoom,2.3,10);state.pitch=clamp(state.pitch,-1.02,.69);
   state.weather=clamp(Math.round(state.weather),0,2);state.quality=clamp(Math.round(state.quality),0,2);
   state.hour=clamp(state.hour,0,23.99);
   if(Array.isArray(saved.album))state.album=places.map(p=>p[0]).filter(n=>saved.album.includes(n));
   if(Array.isArray(saved.pin)&&saved.pin.length===4&&typeof saved.pin[0]==='string'&&saved.pin.slice(1).every(Number.isFinite))state.pin=saved.pin;
 }
}catch{}
const notify=(text)=>{
 $('notice').hidden=false;$('notice').textContent=text;
 clearTimeout(notify.timer);notify.timer=setTimeout(()=>$('notice').hidden=true,2100);
};
function save(manual=false){
 if(native){native.postMessage({type:'save',state:JSON.stringify(state),manual});return}
 try{localStorage.setItem(key,JSON.stringify(state));if(manual)notify('进度已保存')}
 catch{if(manual)notify('无法保存到本地')}
}
window.campusNotice=notify;
window.campusSave=()=>JSON.stringify(state);
function clock(h){return [Math.floor(h),Math.floor(h*60)%60].map(v=>String(v).padStart(2,'0')).join(':')}
const paused=()=>$('atlas').open||$('panel').open;
const approach=(a,b,t)=>a+clamp(b-a,-t,t);
const diff=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
async function main(){
 await R.init();
 const world=new R.World({x:0,y:-20,z:0}),scene=new T.Scene(),canvas=$('game');
 const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
 const camera=new T.PerspectiveCamera(55,1,.115,1850);
 function resize(){
   const ratio=Math.min(devicePixelRatio,[1,1.5,2][state.quality],Math.sqrt([1200000,2200000,4050000][state.quality]/(innerWidth*innerHeight)));
   renderer.setPixelRatio(ratio);renderer.setSize(innerWidth,innerHeight,false);
   camera.aspect=innerWidth/innerHeight;camera.fov=camera.aspect<1?68:55;camera.updateProjectionMatrix();
   renderer.shadowMap.enabled=state.quality>0;
 }
 addEventListener('resize',resize);resize();
 const sky=atmosphere(scene),update=await loadCampus(scene,world);
 const actor=makeActor(scene);
 const body=world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(0,30,0));
 const shape=world.createCollider(R.ColliderDesc.capsule(.58,.32),body);
 const kcc=world.createCharacterController(.016);
 kcc.enableAutostep(.34,.16,false);kcc.enableSnapToGround(.42);kcc.setMaxSlopeClimbAngle(.82);
 const down=v3(0,-1,0);
 function cast(p,v,l){
    return world.castRay(new R.Ray(p,v),l,true,undefined,undefined,shape)?.timeOfImpact;
 }
 function ground(x,z,top=11){
   const t=cast(v3(x,top,z),down,top+.2);
   return t==null?null:top-t;
 }
 const foot=v3(),safe=v3();
 let vertical=0,speed=0,grounded=true,jump=false,lean=0,drag=null,lastDrag=0;
 function teleport([name,x,z,yaw],restore=false){
   if(![x,z,yaw].every(Number.isFinite))return false;
   for(let i=0;i<96;i++){
     const radius=i===0?0:2.2*Math.sqrt(i),u=x+radius*Math.cos(i*2.4),v=z+radius*Math.sin(i*2.4);
     if((restore||name==='自定义标记')&&!outdoors(u,v))continue;
     const y=ground(u,v);
     if(y==null||y>8||y<-.05)continue;
     if(world.intersectionWithShape(v3(u,y+.97,v),{x:0,y:0,z:0,w:1},new R.Capsule(.55,.32),undefined,undefined,shape))continue;
     speed=vertical=0;foot.set(u,y+.02,v);safe.copy(foot);
     state.pos=[u,v];state.yaw=yaw;
     if(!restore){state.angle=yaw;state.pitch=.056}
     body.setTranslation(v3(u,y+.92,v),true);
     body.setNextKinematicTranslation(body.translation());
     world.step();grounded=true;
     return true;
   }
   return false;
 }
 if(!teleport(['',...state.pos,state.yaw],true)&&!teleport(places[0]))throw Error('找不到可用的地面');
 const activities=explore(scene,state,notify,save,ground);
 const sounds=campusAudio(state);
 const bus=shuttle(scene,ground);
 const map=setupMap(state,p=>{
   if(bus.riding)ride(true);
   if(bus.riding)return false;
   activities.end();
   return teleport(p);
 },notify),population=students(scene,ground),shadow=contactShadow(scene);
 const keys=new Set(),stick={x:0,y:0};
 function resetInput(){
   keys.clear();stick.x=stick.y=0;drag=null;jump=false;$('stick').firstChild.style.transform='';
 }
 function toggleBike(){
   if(bus.riding)return;
   activities.end();
   state.bike=!state.bike;speed=0;state.angle=state.yaw;syncBike();
   if(state.bike)sounds.bell();
 }
 function syncBike(){
   $('bike').classList.toggle('on',state.bike);$('speed').hidden=!state.bike;
   $('bike').title=state.bike?'下车':'骑车';$('bike').setAttribute('aria-label',$('bike').title);
 }
 syncBike();
 const lightInput=()=>{
   $('hourval').value=clock(state.hour);$('clock').textContent=clock(state.hour);
 };
 function panel(){
   activities.menu();
   $('weather').value=state.weather;
   $('sound').checked=state.sound;
   $('hour').value=state.hour;$('quality').value=state.quality;$('cycle').checked=state.cycle;
   lightInput();$('panel').showModal();resetInput();
 }
 $('pause').onclick=panel;
 function ride(fromHere){
   if(bus.riding){
     if(!bus.exit(teleport)){notify('请在下一站下车');return}
   }else{
     activities.end();state.bike=false;syncBike();
     bus.board(fromHere);state.yaw=bus.yaw;state.pitch=-.11;
     foot.copy(bus.position);state.pos=[foot.x,foot.z];jump=false;vertical=0;
   }
   $('stick').hidden=bus.riding;
   resetInput();
 }
 $('board').onclick=()=>ride(true);
 $('alight').onclick=()=>ride(true);
 $('bus').onclick=()=>{ride(false);$('panel').close()};
 $('legal').onclick=()=>$('about').showModal();
 $('trial').onclick=()=>{
   if(bus.riding)ride(true);
   if(bus.riding)return;
   if(activities.active)activities.end();
   else {activities.start(teleport);state.bike=true;syncBike()}
   $('panel').close();
 };
 $('weather').onchange=e=>state.weather=Number(e.target.value);
 $('sound').onchange=e=>sounds.soundToggle(e.target.checked);
 $('cycle').onchange=e=>state.cycle=e.target.checked;
 $('hour').oninput=e=>{state.hour=Number(e.target.value);lightInput()};
 $('quality').onchange=e=>{state.quality=Number(e.target.value);resize()};
 $('stats').onchange=e=>$('fps').hidden=!e.target.checked;
 $('bike').onclick=toggleBike;
 $('jump').onclick=()=>jump=true;
 $('save').onclick=()=>{$('panel').close();save(true)};
 $('warp').onclick=()=>{activities.end();if(bus.riding)ride(true);if(!bus.riding)teleport(places[0]);$('panel').close()};
 for(const d of document.querySelectorAll('dialog')){
   d.onclose=()=>{resetInput();save()};
   d.onclick=e=>{if(e.target===d&&e.target.getBoundingClientRect().left>e.clientX)d.close()};
   d.querySelectorAll('.close').forEach(b=>b.onclick=()=>d.close());
 }
 function capture(){
   sounds.shutter();
   activities.stamp(foot);
   renderer.render(scene,camera);
   if(native){native.postMessage({type:'photo',data:canvas.toDataURL('image/jpeg',.94).split(',')[1]});return}
   canvas.toBlob(blob=>{
     if(!blob)return;
     const a=document.createElement('a');
     a.href=URL.createObjectURL(blob);a.download='九龙湖-'+Date.now()+'.jpg';a.click();
     setTimeout(()=>URL.revokeObjectURL(a.href),4000);
   },'image/jpeg',.94);
 }
 $('shoot').onclick=capture;
 addEventListener('keydown',e=>{
   if(e.metaKey||e.ctrlKey||e.altKey||e.repeat)return;
   if(e.code==='KeyM'&&$('atlas').open){$('atlas').close();return}
   if(paused())return;
   if(e.code==='Escape'){e.preventDefault();panel();return}
   if(e.code==='KeyM'){map.open();resetInput();return}
   if(e.code==='KeyB'||e.code==='KeyF')toggleBike();
   if(e.code==='KeyP')capture();
   if(e.code==='KeyH'&&state.bike)sounds.bell();
   if(e.code==='KeyE'&&(bus.riding||!$('board').hidden))ride(true);
   if(e.code==='Space'){e.preventDefault();jump=true}
   keys.add(e.code);
 });
 addEventListener('keyup',e=>keys.delete(e.code));
 addEventListener('blur',resetInput);
 addEventListener('pagehide',()=>save());
 document.addEventListener('visibilitychange',()=>{if(document.hidden){save();resetInput()}});
 canvas.oncontextmenu=e=>e.preventDefault();
 canvas.onpointerdown=e=>{drag=e;canvas.setPointerCapture(e.pointerId)};
 canvas.onpointermove=e=>{
   if(e.pointerId!==drag?.pointerId)return;
   state.yaw-=(e.clientX-drag.clientX)*.005;
   state.pitch=clamp(state.pitch-(e.clientY-drag.clientY)*.004,-1.02,.69);
   drag=e;lastDrag=performance.now();
 };
 canvas.onlostpointercapture=()=>drag=null;
 canvas.onwheel=e=>{state.zoom=clamp(state.zoom+e.deltaY*.006,2.3,10)};
 const handle=$('stick');
 handle.onpointerdown=e=>{handle.setPointerCapture(e.pointerId);handle.onpointermove(e)};
 handle.onpointermove=e=>{
   if(!handle.hasPointerCapture(e.pointerId))return;
   const b=handle.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2;
   const l=Math.max(40,Math.hypot(x,y));stick.x=x/l;stick.y=-y/l;
   handle.firstChild.style.transform='translate('+stick.x*35+'px,'+(-stick.y*35)+'px)';
 };
 handle.onlostpointercapture=()=>{stick.x=stick.y=0;handle.firstChild.style.transform=''};
 const pressed=(...c)=>Number(c.some(k=>keys.has(k)));
 const dt=1/60;
 function tick(){
   bus.tick(dt,foot,!activities.active);
   if(bus.riding){
     if(!drag&&performance.now()-lastDrag>1350)state.yaw+=diff(state.yaw,bus.yaw)*.053;
     foot.copy(bus.position);state.pos=[foot.x,foot.z];speed=0;jump=false;
     if(state.cycle)state.hour=(state.hour+dt/90)%24;
     return;
   }
   const x=clamp(pressed('KeyD','ArrowRight')-pressed('KeyA','ArrowLeft')+stick.x,-1,1);
   const y=clamp(pressed('KeyW','ArrowUp')-pressed('KeyS','ArrowDown')+stick.y,-1,1);
   let direction;
   if(state.bike){
     speed=approach(speed,pressed('Space')?0:y>0?10.7*y:y<0?-3:0,(pressed('Space')?15:y<0?8:y>0?4:1.52)*dt);
     const turn=x*(.7+Math.min(1,Math.abs(speed)*.4));
     state.angle-=turn*dt;
     if(!drag&&performance.now()-lastDrag>630)state.yaw+=diff(state.yaw,state.angle)*.098;
     direction=state.angle;lean=x*speed*.018;
   }else{
     const amount=Math.min(1,Math.hypot(x,y));
     speed=approach(speed,amount*(pressed('ShiftLeft','ShiftRight')||Math.hypot(stick.x,stick.y)>.85?6.6:3.05),dt*21);
     direction=amount?state.yaw-Math.atan2(x,y):state.angle;
     state.angle+=diff(state.angle,direction)*.24;
     if(grounded&&jump)vertical=6.6;
     lean=0;
   }
   jump=false;vertical=Math.max(-22,vertical-dt*18);
   const motion=v3(-Math.sin(direction)*speed*dt,vertical*dt,-Math.cos(direction)*speed*dt);
   kcc.computeColliderMovement(shape,motion);
   const delta=kcc.computedMovement();
   grounded=kcc.computedGrounded();
   if(grounded&&vertical<0)vertical=-1;
   if(Math.abs(speed)>1&&Math.hypot(delta.x,delta.z)<.002)speed*=.58;
   const next=foot.clone().add(delta);
   if(next.y<-.32||ground(next.x,next.z,next.y+.5)==null&&grounded){
     next.copy(safe);vertical=speed=0;
   }
   const busDelta=next.clone().sub(bus.position).applyAxisAngle(v3(0,1,0),-bus.yaw);
   if(Math.abs(busDelta.x)<1.32&&Math.abs(busDelta.z)<2.76&&Math.abs(busDelta.y)<2.4){
     if(1.32-Math.abs(busDelta.x)<2.76-Math.abs(busDelta.z))busDelta.x=busDelta.x<0?-1.33:1.33;
     else busDelta.z=busDelta.z<0?-2.77:2.77;
     next.copy(bus.position).add(busDelta.applyAxisAngle(v3(0,1,0),bus.yaw));
     speed=0;
   }
   if(grounded&&next.y>=0&&ground(next.x,next.z,next.y+.4)!=null)safe.copy(next);
   foot.copy(next);body.setNextKinematicTranslation(v3(next.x,next.y+.9,next.z));world.step();
   state.pos=[safe.x,safe.z];
   const racing=activities.active;
   activities.tick(foot,dt,speed);
   if(racing&&!activities.active)sounds.success();
   if(state.cycle)state.hour=(state.hour+dt/90)%24;
 }
 let time=0,last=performance.now(),since=last,frames=0,acc=0,saveAt=0;
 function frame(now){
   const step=clamp((now-last)/1000,0,.1);last=now;
   if(!paused()){
     time+=step;acc+=step;
     while(acc>=dt){tick();acc-=dt}
     actor.animate(step,speed,state.bike,!grounded,lean);
     if(time-saveAt>8){save();saveAt=time}
   }
   actor.root.position.copy(foot);actor.root.rotation.y=state.angle;
   const focus=foot.clone().add(v3(0,bus.riding?2.38:1.28,0));
   const back=v3(Math.sin(state.yaw),0,Math.cos(state.yaw));
   const dist=state.zoom+(bus.riding?5:state.bike?1.28:0);
   back.y=Math.tan(.164-state.pitch);back.normalize();
   const obstruction=cast(focus,back,dist+.26);
   const zoom=Math.max(.24,Math.min(dist,(obstruction??dist+.26)-.26));
   camera.position.copy(focus).addScaledVector(back,zoom);
   camera.rotation.set(state.pitch,state.yaw,0,'YXZ');
   actor.root.visible=!bus.riding&&zoom>2.25;
   population(foot,time,state.hour,paused()?0:step);
   shadow(foot,ground,state.bike,bus.riding);
   sounds.frame(step,time,Math.abs(speed),grounded,paused());
   sky(camera,foot,state.hour,state.weather,time);
   update(foot,time,state.hour,[280,510,815][state.quality]);
   renderer.render(scene,camera);
   if(frames%5===0){map.update();$('clock').textContent=clock(state.hour);$('kmh').textContent=Math.round(Math.abs(speed)*3.6)}
   frames++;
   if(now-since>900){$('fps').textContent=Math.round(frames*1000/(now-since))+' FPS';since=now;frames=0}
   requestAnimationFrame(frame);
 }
 if(location.hash==='#qa'||window.smokeTest)window.qa={state,foot,teleport,places,renderer,ground,scene,world,camera,keys,tick,bus};
 frame(performance.now());$('boot').remove();
}
main().catch(e=>{console.error(e);$('boot').textContent='加载失败：'+e.message})
