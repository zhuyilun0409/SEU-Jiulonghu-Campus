import {phone} from './web-bridge.js';
import {installRide} from './ride-ui.js';
import {rideGuide} from './ride-guide.js';
import {seasonMenu,footmarks} from './season.js';
import {installBlink,instantTravel} from './blink.js';
import {landingView,pixelArrival} from './blink-arrival.js';
import {makeLanding} from './blink-landing.js';
import {savedSpots} from './blink-list.js';
import {ginkgoStop,underDrum} from './autumn-plan.js';
import {indoorLife,seatLabels} from './indoor-life.js';
import {origin} from './academy-kit.js';
import {collegeAt,nearCollege,insideOldHall,academyArrival} from './taoyuan-plan.js';
import {schoolLife,restoreTerm,installJournal} from './term.js';
import {plans} from './term-plan.js';
import * as T from 'three';
import R from '@dimforge/rapier3d-compat';
import {createIcons,MapPin,MapPinOff,Pause,Sun,Bike,Camera,ArrowUp,Play,Flag,Save,RotateCcw,X,Map,Bus,LogOut,Feather,Wind,ArrowDown} from 'lucide';
import {Clapperboard,SkipForward,Moon,MessageCircle,Landmark,Search,Armchair,BookOpen,ChevronRight,Navigation,NotebookPen} from 'lucide';
import {skateboard} from './skate.js';
import {swimming} from './swim.js';
import {VenusAndMars} from 'lucide';
import {renderClock} from './render-clock.js';
import {loadLecturer} from './lecturer.js';
import {restorePair,companions} from './companions.js';
export function play({key,campusType,loadMentor,academy,porch,exhibits,flightControls,windWake,
  loadCampus,atmosphere,v3,clamp,daylight,finish,cinema,makeActor,students,contactShadow,conversation,
  explore,campusAudio,shuttle,$,setupMap,places,outdoors}){
installJournal();installBlink();installRide();
$('pause').insertAdjacentHTML('beforebegin','<button id="swapPlayer" aria-keyshortcuts="C"><i data-lucide="venus-and-mars"></i></button>');
$('panel').querySelector('.top').insertAdjacentHTML('afterend',`<div class="row"><span id="roleName">主角 · 松风</span><div id="playerChoice" role="group" aria-label="切换主角"><button data-gender="male">男生</button><button data-gender="female">女生</button></div></div>`);
createIcons({icons:{VenusAndMars,MapPin,MapPinOff,Pause,Sun,Moon,Bike,Camera,ArrowUp,Play,Flag,Save,RotateCcw,X,Map,Bus,LogOut,Feather,Wind,ArrowDown,Clapperboard,SkipForward,MessageCircle,Landmark,Search,Armchair,BookOpen,ChevronRight,Navigation,NotebookPen}});

const native=window.webkit?.messageHandlers?.campus;
const state={pos:[6,119],yaw:.059,pitch:.056,angle:.059,bike:false,awakened:false,hour:15.5,quality:phone?0:1,cycle:true,pin:null,zoom:6.25,album:[],weather:0,season:0,sound:true,term:restoreTerm()};
state.skate=false;
state.gender='male';state.pair=restorePair();state.stars=[];
state.frameLimit=30;state.idleSaver=true;
let savedRoom=null,savedInterior=null;
try{
 const saved=native?window.offlineSave:JSON.parse(localStorage.getItem(key));
 if(Array.isArray(saved?.pos)&&saved.pos.length===2&&saved.pos.every(Number.isFinite)){
   for(const k of ['yaw','angle','pitch','zoom','hour','weather','season','quality','record'])if(Number.isFinite(saved[k]))state[k]=saved[k];
   for(const k of ['cycle','bike','sound','awakened','idleSaver'])if(typeof saved[k]==='boolean')state[k]=saved[k];
   if([0,30,60].includes(saved.frameLimit))state.frameLimit=saved.frameLimit;
   state.skate=saved.skate===true&&!state.bike;
   if(saved.gender==='female')state.gender='female';
   state.pos=saved.pos;
   state.term=restoreTerm(saved.term,state.gender);state.pair=restorePair(saved.pair);state.stars=savedSpots(saved.stars);
   const building=saved.interior;
   if(Object.hasOwn(plans,building?.id)&&Array.isArray(building.point)&&building.point.length===2&&building.point.every(Number.isFinite)
      &&(building.id!=='suite'||state.term.stage>=2)&&(building.id!=='classroom'||state.term.year.lesson))savedInterior=building;
   if(Array.isArray(saved.academy)&&saved.academy.length===2&&saved.academy.every(Number.isFinite)){
     savedRoom=saved.academy;state.bike=state.skate=false;
   }
   state.zoom=clamp(state.zoom,2.3,10);state.pitch=clamp(state.pitch,-1.02,.69);
   state.season=clamp(Math.round(state.season),0,4);
   state.weather=clamp(Math.round(state.weather),0,2);state.quality=clamp(Math.round(state.quality),0,2);
   state.hour=clamp(state.hour,0,23.99);
   if(Array.isArray(saved.album))state.album=places.map(p=>p[0]).filter(n=>saved.album.includes(n));
   if(Array.isArray(saved.pin)&&saved.pin.length===4&&typeof saved.pin[0]==='string'&&saved.pin.slice(1).every(Number.isFinite))state.pin=saved.pin;
 }
}catch{}
// Legacy pins used to point through the glass or at the former second entrance.
if(state.pin&&(state.pin[0]===academyArrival[0]||insideOldHall(state.pin[1],state.pin[2])))state.pin=academyArrival.slice();
const notify=(text)=>{
 $('notice').hidden=false;$('notice').textContent=text;
 clearTimeout(notify.timer);notify.timer=setTimeout(()=>$('notice').hidden=true,2100);
};
let checkpoint=state.pos;
window.campusSave=()=>JSON.stringify({...state,pos:checkpoint});
function save(manual=false){
 const snapshot=window.campusSave();
 if(native){native.postMessage({type:'save',state:snapshot,manual});return}
 try{localStorage.setItem(key,snapshot);if(manual)notify('进度已保存')}
 catch{if(manual)notify('无法保存到本地')}
}
window.campusNotice=notify;
function clock(h){return [Math.floor(h),Math.floor(h*60)%60].map(v=>String(v).padStart(2,'0')).join(':')}
const dialogs=[...document.querySelectorAll('dialog')];
const paused=()=>dialogs.some(dialog=>dialog.open);
const approach=(a,b,t)=>a+clamp(b-a,-t,t);
const diff=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
async function main(){
 await Promise.all([R.init(),campusType()]);
 if(phone)await phone.stage("准备校园场景",.785);
 const world=new R.World({x:0,y:-20,z:0}),scene=new T.Scene(),canvas=$('game');
 const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:phone?'default':'high-performance'});
 const render=finish(renderer);
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
 const camera=new T.PerspectiveCamera(55,1,.115,1850);
 function resize(){
   const ratio=phone?phone.ratio(state.quality):Math.min(devicePixelRatio,[1,1.5,2][state.quality],Math.sqrt([1200000,2200000,4050000][state.quality]/(innerWidth*innerHeight)));
   renderer.setPixelRatio(ratio);renderer.setSize(innerWidth,innerHeight,false);
   camera.aspect=innerWidth/innerHeight;camera.fov=camera.aspect<1?68:55;camera.updateProjectionMatrix();
   renderer.shadowMap.enabled=state.quality>0;
 }
 addEventListener('resize',resize);resize();
 const sky=atmosphere(scene),{update,overWater,waterMotion,seats,footpaths,hd}=await loadCampus(scene,world,camera,renderer);
 if(phone)await phone.stage('接上松风和南枝',.936);
 const actor=makeActor(scene),peer=makeActor(scene);
 peer.root.visible=false;
 await Promise.all([actor.ready,peer.ready,loadMentor(),loadLecturer()]);
 if(phone)await phone.stage('调整光线和视角',.962);
 const arrival=pixelArrival(actor);
 const swap=$('swapPlayer'),choices=[...$('playerChoice').children];
 function selectPlayer(value,initial=false){
   if(!initial&&state.gender===value)return;
   if(!initial){arrival.stop();social.switchTo(value)}
   state.gender=value;actor.setGender(value);peer.setGender(value==='female'?'male':'female');
   const female=value==='female';
   $('roleName').textContent='主角 · '+(female?'南枝':'松风');
   for(const id of ['episodeSwap','bookSwap']){
     $(id).textContent='换到'+(female?'松风':'南枝');$(id).title='切换到另一位主角 · C';
   }
   swap.title='切换到'+(female?'松风':'南枝')+' · C';swap.setAttribute('aria-label',swap.title);
   for(const b of choices)b.setAttribute('aria-pressed',String(b.dataset.gender===value));
   if(!initial){social.afterSwitch();clockwork.redraw();save();notify('正在操控 · '+social.name())}
 }
 selectPlayer(state.gender,true);
 for(const b of choices)b.onclick=()=>selectPlayer(b.dataset.gender);
 swap.onclick=()=>selectPlayer(state.gender==='female'?'male':'female');
 const original=academy(scene,world,actor,seats,state);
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
 const printSnow=footmarks(scene,ground);
 const skate=skateboard(actor.root);
 const clear=(x,y,z)=>!world.intersectionWithShape(v3(x,y+.97,z),{x:0,y:0,z:0,w:1},new R.Capsule(.55,.32),undefined,undefined,shape);
 const swim=swimming(scene,overWater,ground,clear,notify,waterMotion);
 let pushing=false,nearby=null;
 const flight=flightControls(state,foot,kcc,ground,notify),wake=windWake(scene,actor);
 let flightBlend=0;
 let vertical=0,speed=0,footSpeed=0,grounded=true,jump=false,lean=0,drag=null,lastDrag=0;
 // The physics capsule and checkpoint stay at the free spot beside the bench.
 let seat=null,candidate=null,sitBlend=0;
 function stand(){
   if(!seat)return;
   if(seat.activity)indoor.leave();
   state.pitch=seat.pitch;state.yaw=seat.yawBefore;seat=null;sitBlend=0;
   $('controls').classList.remove('resting');
 }
 function closestSeat(){
   if(!grounded||state.bike||state.skate||flight.active||swim.active||bus.riding||!$('board').hidden)return null;
   const inClass=['teaching','exam','classroom'].includes(state.interior?.id);
   let best=inClass?1.82:1.55,result=null;
   for(const place of seats){
     const dx=foot.x-place.point.x,dz=foot.z-place.point.z;
     if(Math.abs(place.point.y-foot.y)>.32||Math.abs(dx)>best||Math.abs(dz)>best)continue;
     if(social.occupied(place))continue;
     if(inClass&&(foot.z>4.24||state.interior.id==='teaching'&&(foot.x-2600)*(place.point.x-2600)<0))continue;
     // The discussion room and the reading nook share a wall.
     if(hall.active&&foot.x<origin+13.7&&foot.x>origin-9&&
       (foot.z< -3.38)!==(place.activity==='meeting'))continue;
     if(dx*Math.sin(place.yaw)+dz*Math.cos(place.yaw)<(place.activity?-.36:-.16))continue;
     const d=Math.hypot(dx,dz);
     if(d<best){result=place;best=d}
   }
   return result;
 }
 function rest(){
   if(paused()||reel.active)return;
   if(seat){
     if(seat.activity&&!seat.standing&&sitBlend>.55)seat.rising??={elapsed:0,from:sitBlend};
     else stand();
     return;
   }
   const target=closestSeat();if(!target)return;
   beginSeat(target);
 }
 function beginSeat(target){
   seat={...target,pitch:state.pitch,yawBefore:state.yaw,zoomBefore:state.zoom};
   resetInput();speed=footSpeed=vertical=lean=0;
   if(seat.activity)indoor.start(seat,hall.scene);
   else {state.yaw=target.yaw+(hall.active?1.31:.82);state.pitch=.023}
   $('controls').classList.add('resting');
 }
 $('rest').onclick=rest;
 const resolveLanding=makeLanding({ground,clear,outdoors,places});
 let guide;
 function setLocation(p,yaw,restore=false){
   arrival.stop();
   guide?.end();
   stand();
   if(hall.active)hall.useScene(false);
   swim.stop();syncBike();
   flight.stop();flightBlend=0;lean=0;
   speed=footSpeed=vertical=0;foot.set(p.x,p.y,p.z);safe.copy(foot);
   state.pos=[p.x,p.z];checkpoint=p.checkpoint||state.pos;state.yaw=yaw;
   if(!restore){state.angle=yaw;state.pitch=p.air?-.4:.056}
   body.setTranslation(v3(p.x,p.y+.9,p.z),true);
   body.setNextKinematicTranslation(body.translation());
   world.step();grounded=!p.air;
   if(p.air){flight.toggle();flight.hover();flight.remember?.();flightBlend=1}
   return true;
 }
 function teleport([name,x,z,yaw],restore=false){
   if(![x,z,yaw].every(Number.isFinite))return false;
   // Old outdoor saves could be inside the former walk-through lobby.
   if(insideOldHall(x,z)){
     if(restore)state.bike=state.skate=false;
     return teleport(academyArrival);
   }
   for(let i=0;i<96;i++){
     const radius=i===0?0:2.2*Math.sqrt(i),u=x+radius*Math.cos(i*2.4),v=z+radius*Math.sin(i*2.4);
     if(insideOldHall(u,v))continue;
     const covered=collegeAt(u,v);
     if((restore||name==='自定义标记')&&!covered&&!outdoors(u,v))continue;
     // Raycast below the ceiling. Never restore on top of desks or a gate roof.
     const y=ground(u,v,covered||underDrum(u,v)?2.24:11);
     if(covered&&y>.38)continue;
     if(y==null||y>8||y<-.05)continue;
     if(!clear(u,y,v))continue;
     return setLocation({x:u,y:y+.02,z:v},yaw,restore);
   }
   return false;
 }
 const sounds=campusAudio(state,foot,scene);
 function walkTo(p){
   if(bus.riding)ride(true);if(bus.riding)return false;
   activities.end();resetInput();if(!teleport(p))return false;
   state.bike=state.skate=false;syncBike();return true;
 }
 function warp(room,spawn){
   if(hall.busy||reel.active)return false;
   if(bus.riding)ride(true);if(bus.riding)return false;
   resetInput();stand();swim.stop();flight.stop();flightBlend=0;
   if(room==='academy'){
     enterHall(spawn&&spawn.slice(0,2));
     if(spawn){state.angle=state.yaw=spawn[2]??0;state.pitch=.04}
   }else if(plans[room])enterRoom(room,null,spawn);
   else return false;
   sounds.door(true);return true;
 }
 function sitStory(kind){
   const positions={exam:[2901.567,-.229],classroom:[3101.567,-.229],hall:[origin-14.344,2.599],
     room:[origin-6.631,-4.333],tutor:[origin-.939,-4.333]};
   const [x,z]=positions[kind]||[];
   const target=seats.find(s=>Math.hypot(s.point.x-x,s.point.z-z)<.09);
   if(!target)return;
   stand();beginSeat({...target,activity:undefined,story:true});
   sitBlend=1;actor.animate(.05,0,false,false,0,0,false,false,false,1,true);
 }
 $('episode').addEventListener('close',()=>{if(seat?.story&&!$('episode').open)stand()});
 const social=companions({state,actor,peer,scene,places,seats,ground,clear,cast,foot,save,notify,sounds,go:walkTo,warp,
   campus:()=>hall,checkpoint:()=>checkpoint,paused,select:selectPlayer,
   inPlace:()=>paused()||hall.busy||!!seat||bus.riding||flight.active||swim.active||activities.active||reel.active||state.bike||state.skate||!grounded,
   inputLocked:()=>hall.busy||!!seat||bus.riding||flight.active||swim.active||reel.active||activities.active||!grounded||state.bike||state.skate});
 const hall=schoolLife({original,scene,world,actor,seats,state,contactShadow,ground,notify,sounds,save,porch,places,
   social,go:walkTo,warp,sitStory,enter:changeRoom,leave:()=>crossDoor(false),resetInput});
 if(!teleport(['',...state.pos,state.yaw],true)&&!teleport(places[0]))throw Error('找不到可用的地面');
 const activities=explore(scene,state,notify,save,ground);
 const indoor=indoorLife(actor,sounds,state,paused,hall);
 const bus=shuttle(scene,ground);
 const map=setupMap(state,p=>{
   if(bus.riding)ride(true);
   if(bus.riding)return false;
   if(social.isMarker(p))return social.visit();
   if(p[0]==='自定义标记'&&map.onCampus(p[1],p[2])){
     const q=resolveLanding(p[1],p[2]);
     if(!q)return false;
     activities.end();return setLocation(q,p[3]);
   }
   activities.end();
   return teleport(p);
 },notify,bus,trip=>{
   if(bus.riding)ride(true);
   if(bus.riding)return false;
   ride(false,trip);return true;
 },social),population=students(scene,ground,footpaths),shadow=contactShadow(scene);
 const keys=new Set(),stick={x:0,y:0};
 const reel=cinema(camera,resetInput,resize);
 let insideBlend=0;
 const blink=instantTravel({map,places,foot,hall,state,social,flight,warp,resolve:resolveLanding,save,notify,resetInput,sounds,
   blocked:()=>hall.busy||reel.active,
   materialize(){
     insideBlend=Number(hall.active||foot.y<2.2&&nearCollege(foot.x,foot.z));
     if(!flight.active)state.yaw=landingView(state,foot,insideBlend,cast);
     arrival.start();
   },
   arrive(p,yaw){
     if(bus.riding)ride(true);
     if(bus.riding)return false;
     activities.end();state.skate=state.bike=false;resetInput();
     return setLocation(p,yaw);
   }});
 guide=rideGuide({state,foot,notify,launch(point){
   if(hall.busy||reel.active)return false;
   if(!walkTo(point))return false;
   state.bike=true;syncBike();lastDrag=-Infinity;
   return true;
 }});
 map.bindRide(guide);
 const chat=conversation(state,notify);
 function enterHall(saved=null){
   arrival.stop();
   stand();activities.end();state.bike=state.skate=false;syncBike();
   hall.useScene(true);
   // Validate the stored point below head height. Recover in the foyer if the
   // floor plan changed or the previous save was made beside a moved table.
   const occupied=([x,z])=>Math.abs(x)>22.66||Math.abs(z)>6.91||
       Math.abs(ground(origin+x,z,2.2)??99)>.05||!clear(origin+x,0,z);
   const [x,z]=saved&&!occupied(saved)?saved:[-18.87,-.934];
   state.academy=[x,z];checkpoint=state.pos=porch.slice(1,3);
   speed=footSpeed=vertical=lean=0;grounded=true;flightBlend=0;
   if(!saved){state.angle=state.yaw=-Math.PI/2;state.pitch=.045}
   foot.set(origin+x,.018,z);safe.copy(foot);
   body.setTranslation(v3(foot.x,.918,z),true);body.setNextKinematicTranslation(body.translation());world.step();
 }
 function enterRoom(id,saved=null,spawn=null){
   arrival.stop();
   stand();activities.end();state.bike=state.skate=false;syncBike();
   const spec=plans[id];hall.load(id);
   const valid=saved&&spec.inside(...saved)&&Math.abs(ground(spec.x+saved[0],saved[1],2.18)??99)<.05&&clear(spec.x+saved[0],0,saved[1]);
   const [u,z,yaw]=valid?saved:(spawn||spec.spawn);
   state.interior={id,point:[u,z]};checkpoint=state.pos=hall.outside.slice(1,3);
   speed=footSpeed=vertical=lean=flightBlend=0;grounded=true;
   if(!valid){state.angle=state.yaw=yaw;state.pitch=.035}
   foot.set(spec.x+u,.018,z);safe.copy(foot);
   body.setTranslation(v3(foot.x,.918,z),true);body.setNextKinematicTranslation(body.translation());world.step();
 }
 function changeRoom(id,spawn){
   if(hall.busy)return;
   resetInput();stand();sounds.door(true);
   hall.switchRoom(()=>{enterRoom(id,null,spawn);resetInput();save();notify(plans[id].title)});
 }
 function crossDoor(enter){
   if(hall.busy)return;
   resetInput();stand();sounds.door(enter);
   hall.switchRoom(()=>{
     const out=hall.outside;
     if(enter)enterHall();else if(!teleport(out))teleport(places[0]);
     resetInput();save();notify(enter?'健雄书院 · 一层':out===porch?'桃七八 · 中庭':out[0]);
   });
 }
 function hallAction(){
   if(hall.busy||seat||bus.riding||flight.active||swim.active||activities.active||!grounded||reel.active)return '';
   const value=hall.action(foot);
   return value&&(state.bike||state.skate)?'dismount':value;
 }
 function interact(){
   if(paused())return false;
   const action=hallAction();
   if(!action)return false;
   if(action==='dismount'){if(state.bike)toggleBike();else toggleSkate()}
   else if(action==='enter'||action==='exit')crossDoor(action==='enter');
   else if(action==='mentor'){resetInput();speed=footSpeed=0;hall.room.adviser.open();hall.mentor()}
   else if(action==='machine'){
     beginSeat({point:v3(foot.x,0,foot.z),yaw:Math.PI,facing:Math.PI,standing:true,activity:'coffee',machine:true});
   }else if(hall.interact(action)){resetInput();speed=footSpeed=0}
   else if(action==='coffee'){
     beginSeat({point:v3(foot.x,0,-2.433),yaw:0,facing:0,standing:true,activity:'coffee'});
     notify('热咖啡 · 休息一下吧');
   }else{
     const [title,number,description]=exhibits[+action.at(-1)];
     $('artNumber').textContent=number;$('artTitle').textContent=title;$('artText').textContent=description;
     resetInput();$('academyArt').showModal();
   }
   return true;
 }
 $('academyUse').onclick=interact;
 $('academyLeave').onclick=()=>{$('panel').close();crossDoor(false)};
 if(savedRoom)enterHall(savedRoom);
 else if(savedInterior)enterRoom(savedInterior.id,savedInterior.point);
 function talk(){
   if($('talk').hidden||!nearby||nearby.root.position.distanceTo(foot)>3.7)return;
   resetInput();speed=0;chat.open(nearby);
 }
 $('talk').onclick=talk;
 function resetInput(){
   if(phone)phone.release?.();
   keys.clear();stick.x=stick.y=0;drag=null;jump=false;$('stick').firstChild.style.transform='';
 }
 function toggleBike(){
   if(hall.active)return;
   stand();
   if(bus.riding||flight.active||swim.active)return;
   activities.end();
   state.skate=false;
   state.bike=!state.bike;speed=0;state.angle=state.yaw;syncBike();
   if(state.bike)sounds.bell();
 }
 function syncBike(){
   if(!state.bike)guide?.end();
   $('controls').classList.toggle('swimming',swim.active);
   $('skate').classList.toggle('on',state.skate);
   $('skate').title=state.skate?'收起滑板':'滑板';
   $('skate').setAttribute('aria-label',$('skate').title);
   if(phone)phone.vehicle(state);
   $('bike').classList.toggle('on',state.bike);$('speed').hidden=!state.bike&&!state.skate;
   $('bike').title=state.bike?'下车':'骑车';$('bike').setAttribute('aria-label',$('bike').title);
 }
 syncBike();
 function toggleSkate(){
   if(hall.active)return;
   stand();
   if(bus.riding||flight.active||swim.active||!grounded)return;
   activities.end();
   state.bike=false;state.skate=!state.skate;
   speed=lean=0;state.angle=state.yaw;syncBike();
 }
 $('skate').onclick=toggleSkate;
 function toggleFlight(){
   if(hall.active)return;
   stand();
   if(bus.riding)return;
   if(activities.active){notify('骑行计时中 · 御风暂停');return}
   if(flight.active){flight.toggle();return}
   if(swim.active&&ground(foot.x,foot.z,2)!=null){notify('先游出桥下');return}
   const first=!state.awakened;
   flight.toggle();
   if(!flight.active)return;
   if(swim.active){swim.stop();foot.y=.1;body.setTranslation(v3(foot.x,1,foot.z),true)}
   state.skate=state.bike=false;syncBike();speed=vertical=0;jump=false;grounded=false;
   sounds.awaken(first);
   if(first){notify('异能觉醒 · 御风');save()}
 }
 $('flight').onclick=toggleFlight;
 const presets=[...document.querySelectorAll('#sunHours button')];
 for(const b of presets)b.onclick=()=>{
   state.hour=Number(b.dataset.hour);$('hour').value=state.hour;lightInput();clockwork.redraw();
 };
 const lightInput=()=>{
   for(const b of presets)b.setAttribute('aria-pressed',Math.abs(Number(b.dataset.hour)-state.hour)<.005);

   $('hourval').value=clock(state.hour);$('clock').textContent=clock(state.hour);
 };
 const seasonInput=seasonMenu(state,()=>clockwork.redraw());
 function panel(){
   seasonInput();
   activities.menu();
   $('weather').value=state.weather;
   $('sound').checked=state.sound;
   $('frameLimit').value=state.frameLimit;$('idleSaver').checked=state.idleSaver;
   $('hour').value=state.hour;$('quality').value=state.quality;$('cycle').checked=state.cycle;
   lightInput();$('panel').showModal();resetInput();
 }
 $('pause').onclick=panel;
 const stops=[
   ['桃园宿舍',765.5,-113,.063,.194],
   ['桃园北食堂',574.8,-207,-.184,.117],
   ['李文正图书馆',6,113,.059,.168],
   ['九龙湖沿岸',-205.08,-44.59,-2.12,.024],
   ['南广场喷泉',13.91,155.44,.171,.059],
   ['临湖栈道',-218.31,-41.02,-1.583,-.007],
   [...ginkgoStop,.001],
   ['健雄书院正门',...academyArrival.slice(1),.034]
 ];
 function visit(i){
   if(hall.busy||reel.active)return;
   if(bus.riding)ride(true);
   if(bus.riding)return;
   activities.end();
   if(!teleport(stops[i]))return;
   state.zoom=5.44;state.pitch=stops[i][4];
   state.skate=state.bike=false;syncBike();resetInput();
   if($('panel').open)$('panel').close();
   notify('已到达 · '+stops[i][0]);
 }
 document.querySelectorAll('#hdStops button').forEach((b,i)=>b.onclick=()=>visit(i));
 function ride(fromHere,trip){
   if(hall.active&&!teleport(hall.outside))return;
   stand();
   if(bus.riding){
     if(!bus.exit(teleport)){notify('请在下一站下车');return}
   }else{
     flight.stop();swim.stop();flightBlend=0;activities.end();state.skate=state.bike=false;syncBike();
     bus.board(fromHere,trip);state.yaw=bus.yaw;state.pitch=-.11;
     foot.copy(bus.position);state.pos=[foot.x,foot.z];jump=false;vertical=0;
   }
   $('stick').hidden=bus.riding;
   resetInput();
 }
 $('board').onclick=()=>ride(true);
 function arrive(){
   const stop=bus.stop;
   ride(true);
   if(!bus.riding){checkpoint=state.pos;notify('已到站 · '+stop);save()}
 }
 $('direct').onclick=()=>{bus.direct();if(bus.arrived)arrive()};
 $('alight').onclick=()=>ride(true);
 $('bus').onclick=()=>{ride(false);$('panel').close()};
 $('legal').onclick=()=>$('about').showModal();
 $('trial').onclick=()=>{
   if(bus.riding)ride(true);
   if(bus.riding)return;
   if(activities.active)activities.end();
   else {activities.start(teleport);state.skate=false;state.bike=true;syncBike()}
   $('panel').close();
 };
 $('weather').onchange=e=>{state.weather=Number(e.target.value);clockwork.redraw()};
 $('sound').onchange=e=>sounds.soundToggle(e.target.checked);
 $('cycle').onchange=e=>state.cycle=e.target.checked;
 $('hour').oninput=e=>{state.hour=Number(e.target.value);lightInput();clockwork.redraw()};
 $('quality').onchange=e=>{state.quality=Number(e.target.value);resize();clockwork.redraw()};
 $('frameLimit').onchange=e=>{state.frameLimit=Number(e.target.value)};
 $('idleSaver').onchange=e=>{state.idleSaver=e.target.checked};
 $('stats').onchange=e=>$('fps').hidden=!e.target.checked;
 $('bike').onclick=toggleBike;
 for(const id of ['jump','descend']){
   const button=$(id);
   button.onpointerdown=e=>{
     button.setPointerCapture(e.pointerId);
     if(!flight.active&&id==='jump'){
       if(phone&&state.bike)keys.add('Space');else jump=true;
     }
     keys.add(id);
   };
   button.onlostpointercapture=()=>{keys.delete(id);if(phone&&id==='jump')keys.delete('Space')};
 }
 $('save').onclick=()=>{$('panel').close();save(true)};
 $('warp').onclick=()=>{activities.end();if(bus.riding)ride(true);if(!bus.riding)teleport(places[0]);$('panel').close()};
 for(const d of document.querySelectorAll('dialog')){
   d.onclose=()=>{resetInput();save()};
   d.onclick=e=>{if(e.target===d&&e.target.getBoundingClientRect().left>e.clientX)d.close()};
   d.querySelectorAll('.close').forEach(b=>b.onclick=()=>d.close());
 }
 function capture(){
   sounds.shutter();
   if(!reel.active)activities.stamp(hall.active?v3(hall.outside[1],0,hall.outside[2]):foot);
   render(hall.scene,camera,state.quality,daylight(viewHour),!hall.active&&(reel.active?reel.weather:state.weather)===2&&state.season!==4);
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
   if(e.metaKey||e.ctrlKey||e.altKey||e.isComposing)return;
   if(e.code==='KeyC'&&!e.repeat&&!e.target.matches?.('input,textarea,[contenteditable=true]')){swap.click();return}
   if(hall.busy)return;
   if(e.code==='Space'&&!paused())e.preventDefault();
   if(e.repeat)return;
   if(e.code==='KeyX'&&!e.target.matches?.('input,textarea,[contenteditable=true]')){
     if(blink.dialog.open)blink.dialog.close();
     else if(!paused()||$('atlas').open||$('panel').open)blink.open();
     return;
   }
   if(e.code==='KeyJ'&&$('journal').open){$('journal').close();return}
   if(e.code==='F3'&&!paused()){
     e.preventDefault();$('stats').checked=$('fps').hidden;$('fps').hidden=!$('stats').checked;return;
   }
   if(/^Digit[1-8]$/.test(e.code)&&!reel.active&&(!paused()||$('panel').open)&&!$('about').open){
     visit(Number(e.code.slice(-1))-1);return;
   }
   if(e.code==='KeyM'&&$('atlas').open&&e.target!==$('poiQuery')){$('atlas').close();return}
   if(paused())return;
   if(e.code==='KeyI'&&!hall.active&&!reel.active){$('nameReel').click();return}
   if(e.code==='KeyV'&&!hall.active){reel.toggle();return}
   if(reel.active){
     if(e.code==='Escape')reel.toggle();
     if(e.code==='ArrowRight'||e.code==='Space')reel.skip();
     if(e.code==='KeyP')capture();
     return;
   }
   if(e.code==='Escape'){e.preventDefault();panel();return}
   if(e.code==='KeyJ'){hall.journal();return}
   if(e.code==='KeyL'){if(!social.chat())hall.journal(3);return}
   if(e.code==='KeyM'){map.open();resetInput();return}
   if(e.code==='KeyB'||e.code==='KeyF')toggleBike();
   if(e.code==='KeyG')toggleFlight();
   if(e.code==='KeyK')toggleSkate();
   if(e.code==='KeyP')capture();
   if(e.code==='KeyH'&&state.bike)sounds.bell();
   if((e.code==='KeyR'||e.code==='KeyT')&&seat?.activity){indoor.act(e.code==='KeyT');return}
   if(e.code==='KeyE'){
     if(interact())return;
     if(seat||closestSeat())rest();
     else if(bus.riding||!$('board').hidden)ride(true);
     else if(!social.chat())talk();
     return;
   }
   if(e.code==='Space')jump=true;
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
   if(hall.busy)return;
   swim.step(dt);
   if(!hall.active)bus.tick(dt,foot,!activities.active&&!flight.active&&!swim.active);
   if(bus.arrived){arrive();return}
   if(bus.riding){
     if(!drag&&performance.now()-lastDrag>1350)state.yaw+=diff(state.yaw,bus.yaw)*.053;
     foot.copy(bus.position);state.pos=[foot.x,foot.z];speed=0;jump=false;
     if(state.cycle)state.hour=(state.hour+dt/90)%24;
     return;
   }
   const x=clamp(pressed('KeyD','ArrowRight')-pressed('KeyA','ArrowLeft')+stick.x,-1,1);
   const y=clamp(pressed('KeyW','ArrowUp')-pressed('KeyS','ArrowDown')+stick.y,-1,1);
   if(seat){
     if(Math.hypot(x,y)>.1||jump){
       const yaw=state.yaw,active=seat.activity;
       stand();
       if(active)state.yaw=yaw;
     }
     else {if(state.cycle)state.hour=(state.hour+dt/90)%24;return}
   }
   let direction,motion;
   pushing=false;
   if(flight.active){
     flight.remember?.();
     const boost=pressed('ShiftLeft','ShiftRight')||Math.hypot(stick.x,stick.y)>.92;
     motion=flight.move(dt,x,y,pressed('Space','jump')-pressed('KeyQ','descend'),boost);
     speed=Math.hypot(motion.x,motion.z)/dt;
     if(speed>.12)state.angle+=diff(state.angle,Math.atan2(-motion.x,-motion.z))*.15;
     lean=T.MathUtils.damp(lean,-x*.32,6,dt);
   }else if(state.skate){
     pushing=grounded&&y>0;
     const boost=pressed('ShiftLeft','ShiftRight')||Math.hypot(stick.x,stick.y)>.92;
     if(grounded){
       speed=approach(speed,y>0?(boost?12:8.4)*y:0,dt*(y<0?13:y>0?4.9:1.12));
       if(jump)vertical=5.8;
     }
     state.angle-=x*dt*(grounded?1.95:.86);
     direction=state.angle;
     lean=T.MathUtils.damp(lean,-x*speed*.027,9,dt);
     if(speed>.1&&!drag&&performance.now()-lastDrag>580)state.yaw+=diff(state.yaw,state.angle)*.098;
   }else if(state.bike){
     const assist=guide.update(dt,speed,Math.abs(x)+Math.abs(y)>.08||jump||pressed('Space'));
     if(assist){
       speed=assist.finish?0:approach(speed,assist.target,dt*(speed>assist.target?6.4:4));
       state.angle+=assist.turn*dt;
       lean+=(-assist.turn*speed*.012-lean)*.14;
       if(!assist.finish&&!drag&&performance.now()-lastDrag>1080){
         state.yaw+=clamp(diff(state.yaw,assist.yaw)*.057,-1.14*dt,1.14*dt);
         state.pitch+=(assist.pitch-state.pitch)*.044;
       }
     }else{
       speed=approach(speed,pressed('Space')?0:y>0?10.7*y:y<0?-3:0,(pressed('Space')?15:y<0?8:y>0?4:1.52)*dt);
       const turn=x*(.7+Math.min(1,Math.abs(speed)*.4));
       state.angle-=turn*dt;
       if(!drag&&performance.now()-lastDrag>630&&(!guide.ended||Math.abs(speed)>.1))state.yaw+=diff(state.yaw,state.angle)*.098;
       lean=x*speed*.018;
     }
     direction=state.angle;
   }else{
     const amount=Math.min(1,Math.hypot(x,y));
     const quick=pressed('ShiftLeft','ShiftRight')||Math.hypot(stick.x,stick.y)>.85;
     speed=approach(speed,amount*(swim.active?(quick?3.35:1.94):quick?6.6:3.05),dt*21);
     direction=amount?state.yaw-Math.atan2(x,y):state.angle;
     state.angle+=diff(state.angle,direction)*.24;
     if(grounded&&jump)vertical=6.6;
     lean=0;
   }
   jump=false;
   if(!motion){
     vertical=Math.max(-22,vertical-dt*18);
     motion=v3(-Math.sin(direction)*speed*dt,vertical*dt,-Math.cos(direction)*speed*dt);
   }
   const next=foot.clone();
   if(swim.active){
     swim.move(next,motion.x,motion.z,dt);
     vertical=0;grounded=!swim.active;
     if(grounded)syncBike();
   }else{
     kcc.computeColliderMovement(shape,motion);
     const delta=kcc.computedMovement();
     footSpeed=Math.hypot(delta.x,delta.z)/dt;
     grounded=kcc.computedGrounded();
     if(grounded&&vertical<0)vertical=-1;
     if(Math.abs(speed)>1&&Math.hypot(delta.x,delta.z)<.002)speed*=.58;
     next.add(delta);
     if(flight.active){
       flight.resolve(next,grounded,delta.y);
       if(flight.active)grounded=false;
       else speed=vertical=lean=0;
     }else if(next.y<-.32||grounded&&ground(next.x,next.z,next.y+.5)==null){
       if(overWater(next.x,next.z)){
         // The capsule can still be touching the bank after its centre
         // clears the edge. Keep the free fall until the surface is reached.
         if(next.y<-.935){
           activities.end();
           sounds.splash(swim.enter(next,delta.x/dt,delta.z/dt,Math.min(vertical,delta.y/dt),state.bike||state.skate));
           state.skate=state.bike=false;syncBike();vertical=speed=lean=0;
         }
         grounded=false;
       }else{next.copy(safe);vertical=speed=0}
     }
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
   if(hall.active){
     if(grounded&&Math.abs(foot.y)<.07){
       if(state.interior)state.interior.point=[foot.x-plans[state.interior.id].x,foot.z];
       else state.academy=[foot.x-origin,foot.z];
     }
     if(state.cycle)state.hour=(state.hour+dt/90)%24;
     return;
   }
   state.pos=[foot.x,foot.z];
   if(grounded&&foot.y<8&&!insideOldHall(foot.x,foot.z)&&(collegeAt(foot.x,foot.z)?foot.y<.38:outdoors(foot.x,foot.z)))checkpoint=state.pos;
   const racing=activities.active;
   activities.tick(foot,dt,speed);
   if(racing&&!activities.active)sounds.success();
   if(state.cycle)state.hour=(state.hour+dt/90)%24;
 }
 let time=0,since=0,frames=0,acc=0,saveAt=0,viewHour=state.hour;
 const clockwork=renderClock(state,dialogs,canvas,()=>
   reel.active||hall.busy||bus.riding||activities.active||seat?.activity||seat?.rising||
   guide.auto||keys.size||stick.x||stick.y||jump||swim.entering||Math.abs(speed)>.025||flight.landing||
   (flight.active?Math.abs(flight.climb)>.01:!grounded&&!swim.active),frame);
 function frame(now,step,idle,fresh){
   if(phone)phone.monitor(now,idle||fresh||paused(),state,resize);
   if(fresh){since=now;frames=0}
   if(arrival.active&&(paused()||reel.active||hall.busy||seat||bus.riding||state.bike||state.skate||swim.active))arrival.stop();
   if(reel.active){
     if(swim.active||swim.strength)swim.clearWaves();
     const hour=reel.frame(step);
     if(hour!==null){
       viewHour=hour;time+=step;
       actor.root.visible=false;wake(time,0,0);
       shadow(foot,ground,false,true);
       population(camera.position,time,hour,step);
       sounds.frame(step,time,0,false,true);
       sky(camera,camera.position,hour,reel.weather,time,state.quality,state.frameLimit,state.season);
       update(camera.position,time,hour,[590,910,1170][state.quality],state.quality,null,reel.nextEye?.());
       render(scene,camera,state.quality,daylight(hour),reel.weather===2&&state.season!==4);
       since=now;frames=0;
       return;
     }
   }
   hall.step(step);
   if(!paused()){
     time+=step;acc+=step;
     while(acc>=dt){tick();acc-=dt}
     flightBlend=T.MathUtils.damp(flightBlend,flight.active?1:0,5,step);
     const onFoot=grounded&&!state.bike&&!state.skate&&!swim.active&&!flight.active;
     if(seat?.rising){
       const rise=seat.rising;rise.elapsed+=step;
       sitBlend=rise.from*(1-T.MathUtils.smoothstep(rise.elapsed,0,.445));
       if(!sitBlend)stand();
     }else if(seat)sitBlend=T.MathUtils.damp(sitBlend,1,9,step);
     const yawDelta=diff(actor.root.rotation.y,state.angle);
     const turn=step>.001&&Math.abs(yawDelta)<.72?clamp(yawDelta/step,-3.7,3.7):0;
     actor.animate(step,onFoot?Math.min(footSpeed,Math.abs(speed)):speed,state.bike,!grounded,lean,flightBlend,state.skate,swim.active,pushing,seat?.standing?0:sitBlend,true,turn,vertical);
     if(time-saveAt>8){save();saveAt=time}
   }
   actor.root.position.copy(foot);actor.root.rotation.y=state.angle;
   flight.pose?.(actor.root,acc/dt);
   skate(state.skate,paused()?0:step,speed,lean,vertical);
   swim.frame(daylight(state.hour));
   if(seat){
     const move=seat.rising?T.MathUtils.smoothstep(sitBlend,0,.84):sitBlend;
     actor.root.position.lerp(seat.point,move);
     if(seat.rising)actor.root.getObjectByName('J_Bip_C_Spine').rotation.x-=paused()?0:.24*Math.sin(Math.PI*sitBlend);
     actor.root.rotation.y+=diff(state.angle,seat.facing??seat.yaw)*sitBlend;
   }
   const entering=!hall.active&&!flight.active&&foot.y<-.015&&!swim.active;
   const falling=entering?T.MathUtils.smoothstep(-foot.y,.015,.928):0;
   const surface=swim.active?T.MathUtils.smoothstep(swim.age,.69,1.72):0;
   const settling=swim.active?T.MathUtils.smoothstep(swim.age,.01,.81):0;
   const focus=actor.root.position.clone().add(v3(0,bus.riding?2.38:1.28-.29*sitBlend,0));
   // Keep the camera ray clear of the lip of the bank while the body dips.
   if(swim.active)focus.y=.36-.218*settling;
   else if(!hall.active&&!flight.active&&foot.y<0)focus.y=Math.max(.36,focus.y);
   const back=v3(Math.sin(state.yaw),0,Math.cos(state.yaw));
   const inside=hall.active||foot.y<2.2&&nearCollege(foot.x,foot.z);
   insideBlend=T.MathUtils.damp(insideBlend,inside?1:0,9,step);
   const pitch=clamp(state.pitch-.072*insideBlend-flightBlend*.39-(swim.active?.243+.061*settling-.16*surface:.243*falling),-1.29,swim.active?.044:.69);
   const dist=T.MathUtils.lerp(state.zoom,Math.min(4.13,state.zoom),insideBlend)*(1-.33*sitBlend)+(bus.riding?5:state.bike?1.28:swim.active?1.13*swim.strength*(1.-settling):flightBlend*(1.1+speed*.042));
   back.y=Math.tan(.164-pitch);back.normalize();
   const obstruction=cast(focus,back,dist+.26);
   const zoom=Math.max(.24,Math.min(dist,(obstruction??dist+.26)-.26));
   camera.position.copy(focus).addScaledVector(back,zoom);
   camera.rotation.set(pitch-(swim.active?.141-.057*settling+.013*surface:falling*.141),state.yaw,0,'YXZ');
   actor.root.visible=!bus.riding&&zoom>2.25-.95*insideBlend;
   if(seat?.activity)indoor.frame(paused()?0:step,sitBlend,camera,cast);
   // Seated hand IK also tilts the neck. Hair needs the final head and shoulder transforms.
   actor.finishHair();
   const checkingIn=state.academy&&$('episode').open&&$('episode').dataset.office==='true';
   if(hall.active)hall.room.adviser?.frame(paused()&&!$('mentorChat').open&&!checkingIn?0:step,foot,camera,actor.root,hall.busy||paused());
   if(checkingIn){
     const portrait=camera.aspect<.9;
     actor.root.visible=false;
     camera.position.set(origin-14.52,1.56,portrait?2.84:1.28);
     camera.lookAt(origin-13.82,portrait?.43:.85,-1.61);
   }
   arrival.frame(step,camera);
   wake(time,flightBlend*arrival.wake,speed);
   nearby=hall.active?null:population(foot,time,state.hour,paused()?0:step,chat.partner,
     (state.bike||state.skate)&&Math.abs(speed)>1.1?{angle:state.angle,speed}:null);
   const action=hallAction();
   hall.hint(foot,time,action);
   hall.frame(foot,time,seat,bus.riding||activities.active,frames);
   candidate=seat||(!action&&closestSeat());
   if(action)$('board').hidden=true;
   $('rest').hidden=!candidate;
   if(candidate){
     const label=seat?(seat.standing?'离开':'起身'):(seatLabels[candidate.activity]||'坐下');
     if($('restLabel').textContent!==label)$('restLabel').textContent=label;
     if($('rest').getAttribute('aria-pressed')!==String(!!seat))$('rest').setAttribute('aria-pressed',String(!!seat));
   }
   $('talk').hidden=!!action||!!candidate||!nearby||!grounded||bus.riding||!$('board').hidden||state.skate||state.bike||flight.active||swim.active;
   (hall.active?hall.room.shadow:shadow)(foot,ground,state.bike,bus.riding||swim.active||!!seat);
   sounds.frame(step,time,Math.abs(speed),grounded,paused(),swim.active);
   const eyeAnchor=flight.active?actor.root.position:foot;
   if(!hall.active)sky(camera,eyeAnchor,state.hour,state.weather,time,state.quality,idle?15:state.frameLimit,state.season);
   printSnow(foot,time,state,grounded&&!hall.active&&!seat&&!bus.riding&&!swim.active&&!flight.active,daylight(state.hour));
   viewHour=state.hour;
   $('sun').style.display=daylight(viewHour)>.5?'':'none';
   $('moon').style.display=daylight(viewHour)>.5?'none':'';
   const altitude=T.MathUtils.smoothstep(foot.y,8,110);
   if(hall.active)hall.room.update(paused()?0:step,state,daylight(viewHour));
   else update(eyeAnchor,time,state.hour,[280,510,815][state.quality]+altitude*400,state.quality,
     flight.active?flight:null,null,{distance:actor.root.visible&&!bus.riding?zoom:0});
   social.frame(foot,time,camera,paused()?0:step);
   const view=hall.active&&$('mentorChat').open?hall.room.adviser.portrait:(social.view(camera)||hall.view(camera)||camera);
   render(hall.scene,view,state.quality,daylight(state.hour),!hall.active&&state.weather===2&&state.season!==4);
   if(blink.dialog.open)arrival.prime(renderer,camera,hall.scene,state.quality);
   if(frames%5===0){if(hall.active)hall.draw(foot);else map.update();$('clock').textContent=clock(state.hour);$('kmh').textContent=Math.round(Math.abs(speed)*3.6)}
   frames++;
   if(now-since>900){$('fps').textContent=Math.round(frames*1000/(now-since))+' FPS'+($('fps').hidden||!hd?'':'  ·  '+canvas.width+'×'+canvas.height+'  ·  贴图 '+hd.stats().mb+' MiB');since=now;frames=0}
 }
 if(location.hash==='#qa'||window.smokeTest)window.qa={actor,guide,population,get velocity(){return speed},clear,cast,sounds,peer,social,blink,arrival,resolveLanding,hd,reel,visit,state,hall,indoor,enterHall,enterRoom,seats,foot,teleport,places,renderer,ground,scene,world,camera,keys,tick,bus,flight,swim,overWater};
 if(phone)await phone.connect({canvas,renderer,state,notify,save,resize,clockwork,reel,paused,resetInput,
   setDrag(e){drag=e;lastDrag=performance.now()}});
 clockwork.start();$('boot').remove();
 if(phone)phone.ready();
}
main().catch(e=>{console.error(e);if(phone){phone.fail(e);return}$('boot').textContent='加载失败：'+e.message})
}
