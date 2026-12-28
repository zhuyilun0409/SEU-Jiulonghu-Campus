import {installRoute,routeQuest} from './orienteering/session.js';
import {installDay,fieldDay} from './field-day/index.js';
import {restore as restoreDay} from './field-day/model.js';
import {restoreTogether} from './together.js';
import {lightAngler} from './angling/fill.js';
import {installGallery,gallery} from './gallery/index.js';
import {nearby as byShuttle} from './shuttle/pin.js';
import {postAt} from './post/stations.js';
import {installPost,postSession} from './post/session.js';
import {footballSession,installFootball} from './football/session.js';
import {installShuttle,shuttleSession} from './shuttle/session.js';
import {installGala,galaSession} from './gala/session.js';
import {installBooks,bookSession} from './skybooks/session.js';
import {installLantern,lanternSession} from './lantern/session.js';
import {installWatch,watchSession} from './nightwatch/session.js';
import {installPutting,puttingSession} from './putting/session.js';
import {outdoorCourt,onHardwood} from './court-sites.js';
import {bindFullscreen} from './fullscreen.js';
import {fountainPin,kitePin} from './library-plan.js';
import {runProgress,showRunner} from './loading.js';
import {createSettings} from './settings/index.js';
import {isShortcut,stops as stopNames} from './settings/keymap.js';
import {atTaobei,stairRay,stairView,restoreTerrace,diningPlaza} from './taobei-plan.js';
import {arriving,northEntry,welcomeStop} from './north-arrival.js';
import {footTarget,stickGait,dashDuration} from './on-foot.js';
import {groundSound,roomSound} from './step-ground.js';
import {descent} from './descent.js';
import {walkCamera} from './walk-camera.js';
import {bubbleGum} from './gum.js';
import {gumPanel} from './gum-ui.js';
import {transport} from './transport.js';
import {vehicleHud} from './vehicle-hud.js';
import {partySession,restoreRecords} from './party/session.js';
import {volumes,playOptions} from './settings/preferences.js';
import {strideGround} from './stride-ground.js';
import {namesFor} from './identity.js';
import {restoreWardrobe} from './dressing/catalog.js';
import {studio} from './dressing/studio.js';
import {icon as wardrobeIcon} from './dressing/options.js';
import {installHandset,handset} from './handset/main.js';
import {restoreHandset,syncWeek,tickClock,minute,time as clockTime} from './handset/model.js';
import {phone,lightMode} from './web-bridge.js';
import {installRide} from './ride-ui.js';
import {rideGuide} from './ride-guide.js';
import {seasonMenu,footmarks} from './season.js';
import {installBlink,instantTravel} from './blink.js';
import {landingView,pixelArrival} from './blink-arrival.js';
import {makeLanding,roofHeight,flightCeiling} from './blink-landing.js';
import {savedSpots} from './blink-list.js';
import {ginkgoStop,underDrum} from './autumn-plan.js';
import {indoorLife,seatLabels} from './indoor-life.js';
import {origin} from './academy-kit.js';
import {collegeAt,nearCollege,insideOldHall,oldHallDoor,academyArrival} from './taoyuan-plan.js';
import {schoolLife,restoreTerm,installJournal} from './term.js';
import {freeStudy,studyAreas} from './free-study.js';
import {rangeOrigin,inRange,inBooth} from './range/plan.js';
import {rangeSite} from './range/site.js';
import {restoreBests} from './range/match.js';
import {installRange,targetPractice} from './range/session.js';
import {installDuel,duelSession} from './duel/session.js';
import {restorePrefs} from './duel/powers.js';
import {courtGate} from './duel/gate.js';
import {plans,basin,inBasin,tiers,tierHeight,atVenuePorch} from './term-plan.js';
import * as T from 'three';
import R from '@dimforge/rapier3d-compat';
import {fairSession,installFair} from './fair/session.js';
import {inkSession,installInk} from './sketch/session.js';
import {nookSession,installNook} from './study-nook/session.js';
import {catSession,installCats} from './cats/session.js';
import {dispatchSession,installDispatch} from './dispatch/session.js';
import {connectPads,installPads} from './gamepads/index.js';
import {createIcons,Gamepad2,Club,Keyboard,MapPin,MapPinOff,Pause,Sun,Bike,Camera,ArrowUp,Play,Flag,Save,RotateCcw,X,Map,Bus,LogOut,Feather,Wind,ArrowDown} from 'lucide';
import {Clapperboard,SkipForward,Moon,MessageCircle,Landmark,Search,Armchair,BookOpen,ChevronRight,Navigation,NotebookPen} from 'lucide';
import {skateboard} from './skate.js';
import {swimming} from './swim.js';
import {VenusAndMars} from 'lucide';
import {renderClock} from './render-clock.js';
import {drawingBuffer} from './draw-budget.js';
import {frameMeter} from './frame-meter.js';
import {sportsFrame} from './freeze/sports.js';
import {trackFrame,chooseFrame} from './freeze/frame.js';
import {photographer,installFreeze} from './freeze/session.js';
import {loadLecturer} from './lecturer.js';
import {restorePair,companions} from './companions.js';
import {installDorm,dormSession,restoreDorm} from './dorm-games/session.js';
import {installLawn,lawnSession,nearDisc} from './lawn/session.js';
import {banks} from './angling/guide.js';
import {installKitchen,kitchenSession} from './canteen/session.js';
import {installAngling,anglingSession,nearBank} from './angling/session.js';
import {installKite,kiteSession} from './kite/session.js';
import {installPhotoChallenge,photoChallenge} from './photo-challenge/session.js';
import {kiteWorld} from './kite/world.js';
import {station} from './kite/guest.js';
export function play({key,session,campusType,loadMentor,academy,porch,exhibits,flightControls,windWake,
  loadCampus,atmosphere,v3,clamp,daylight,finish,cinema,makeActor,students,contactShadow,conversation,
  explore,campusAudio,shuttle:campusBus,$,setupMap,places,outdoors}){
const network=session?.room;
const profile=session?.saved.profile,names=namesFor(profile);
const settings=session?.settings??phone?.settings??createSettings(key,{quality:phone?0:1});
if(session)key=session.key;
installJournal(profile);installBlink();installRide();installHandset();
installKite();installDorm();if(!network||network.relay)installLawn();
installPhotoChallenge();
if(!network){installGallery($);installDay();installRoute()}
if(!network){installCats();installNook()}
if(!network||network.club){installAngling();installKitchen()}
if(!network||network.putt)installPutting()
if(!network||network.watch)installWatch()
if(!network||network.post)installPost();
if(!network||network.lantern)installLantern()
if(!network||network.ascent)installBooks();
if(!network||network.gala)installGala();
if(!network||network.dispatch)installDispatch();
if(!network||network.ink)installInk();
if(!network||network.fair)installFair();
if(!network||network.football)installFootball();
if(!network||network.shuttle)installShuttle()
if(!network)installFreeze();
if(!network)installRange();
if(!network||network.duel)installDuel();
if(network)session.roomUI();
$('pause').insertAdjacentHTML('beforebegin','<button id="swapPlayer" aria-keyshortcuts="C"><i data-lucide="venus-and-mars"></i></button>');
$('panel').querySelector('.top').insertAdjacentHTML('afterend',`<div class="row"><span id="roleName">主角</span><div id="playerChoice" role="group" aria-label="切换主角"><button data-gender="male">男生</button><button data-gender="female">女生</button></div></div>`);
$('pause').insertAdjacentHTML('beforebegin','<button id="quickKeys" title="键盘概览与设置 · /" aria-label="键盘概览与设置" aria-haspopup="dialog" aria-keyshortcuts="/ F1"><i data-lucide="keyboard"></i></button>');
$('pause').insertAdjacentHTML('beforebegin','<button id="quickWide" type="button" hidden></button>');
bindFullscreen($('quickWide'),$('panelWide'));
$('panel').querySelector('.top').insertAdjacentHTML('afterend','<button class="action" id="keyOverview" aria-haspopup="dialog" aria-keyshortcuts="/ F1"><i data-lucide="keyboard"></i>键盘概览与设置<kbd>/</kbd></button>');
if(!network)$('keyOverview').insertAdjacentHTML('afterend',`<button class="action" id="studioMenu" aria-haspopup="dialog" aria-keyshortcuts="U">${wardrobeIcon('Shirt')}造型室 · 捏脸、换装与改名<kbd>U</kbd></button>`);
installPads();
createIcons({icons:{Gamepad2,Club,Keyboard,VenusAndMars,MapPin,MapPinOff,Pause,Sun,Moon,Bike,Camera,ArrowUp,Play,Flag,Save,RotateCcw,X,Map,Bus,LogOut,Feather,Wind,ArrowDown,Clapperboard,SkipForward,MessageCircle,Landmark,Search,Armchair,BookOpen,ChevronRight,Navigation,NotebookPen}});

if(!phone){
 $('time').insertAdjacentHTML('beforebegin','<span id="hdReady" hidden></span>');
 $('quality').closest('.row').insertAdjacentHTML('afterend','<div class="row"><label for="textures">材质</label><select id="textures"><option value="0">标准</option><option value="1">高清</option></select></div>');
 if(window.materialPack===false){
   $('textures').options[1].disabled=true;
   $('textures').options[1].textContent='高清 · 未安装';
 }
}
const native=window.webkit?.messageHandlers?.campus;
const state={...arriving(),bike:false,awakened:false,hour:15.5,quality:phone?0:1,cycle:true,pin:null,zoom:6.25,album:[],weather:0,season:0,sound:true,term:restoreTerm()};
if(profile)state.profile=profile;
state.names=names;state.wardrobe=restoreWardrobe();state.duel=restorePrefs();
state.skate=false;
state.handset=restoreHandset(null,state.term);
state.gender='male';state.pair=restorePair();state.stars=[];
state.frameLimit=30;state.idleSaver=true;
let garage,roadHud,savedVehicles,gum,party,kite,photo,kite3d;
state.partyRecords={};
let savedRoom=null,savedInterior=null,checkpointY;
try{
 const saved=session?session.saved:native?window.offlineSave:JSON.parse(localStorage.getItem(key));
 if(Array.isArray(saved?.pos)&&saved.pos.length===2&&saved.pos.every(Number.isFinite)){
   Object.assign(names,namesFor(profile,saved.names));
   state.wardrobe=restoreWardrobe(saved.wardrobe);
   state.rangeBests=restoreBests(saved.rangeBests);
   state.duel=restorePrefs(saved.duel);
   for(const k of ['yaw','angle','pitch','zoom','hour','weather','season','quality','record'])if(Number.isFinite(saved[k]))state[k]=saved[k];
   for(const k of ['cycle','bike','sound','awakened','idleSaver'])if(typeof saved[k]==='boolean')state[k]=saved[k];
   if([0,30,60].includes(saved.frameLimit))state.frameLimit=saved.frameLimit;
   state.skate=saved.skate===true&&!state.bike;
   if(saved.gender==='female')state.gender='female';
   if(saved.kiteDesign&&typeof saved.kiteDesign==='object')state.kiteDesign=saved.kiteDesign;
   if(Number.isFinite(saved.kiteBest))state.kiteBest=saved.kiteBest;
   if(Number.isFinite(saved.kiteStamps))state.kiteStamps=saved.kiteStamps;
   state.orient=saved.orient;
   if(Number.isFinite(saved.photoBest))state.photoBest=saved.photoBest;
   if(Number.isFinite(saved.photoCorrect))state.photoCorrect=saved.photoCorrect;
   savedVehicles=saved.vehicles;
   state.partyRecords=restoreRecords(saved.partyRecords);
   state.dormStats=restoreDorm(saved.dormStats);
   state.discStats=saved.discStats;
   state.angling=saved.angling;
   state.kitchen=saved.kitchen;
   state.putting=saved.putting;state.nightwatch=saved.nightwatch;state.lantern=saved.lantern;state.post=saved.post;state.ascent=saved.ascent;state.gala=saved.gala;state.shuttle=saved.shuttle;state.football=saved.football;state.dispatch=saved.dispatch;state.sketch=saved.sketch;state.fair=saved.fair;state.catBook=saved.catBook;state.nook=saved.nook;state.together=saved.together;state.fieldDay=saved.fieldDay;
   state.trials=saved.trials;
   state.lastDuel=saved.lastDuel;state.lastPairDuel=saved.lastPairDuel;
   state.pos=saved.pos;
   if(roofHeight(saved.roofY))checkpointY=saved.roofY;
   else{
     checkpointY=Number.isFinite(saved.terraceY)&&saved.terraceY<8?saved.terraceY:undefined;
     restoreTerrace(state,checkpointY);
   }
   state.term=restoreTerm(saved.term,state.gender);state.handset=restoreHandset(saved.handset,state.term);state.pair=restorePair(saved.pair);state.stars=savedSpots(saved.stars);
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
const device=settings.preferences.values;
Object.assign(state,playOptions);
for(const name of ['quality','frameLimit','idleSaver','sound',...Object.keys(playOptions)]){
  if(device[name]!==undefined)state[name]=device[name];
}
$('stats').checked=!!device.stats;
$('fps').hidden=!device.stats;
// A high quality save from another browser session must not undo a safe start.
if(lightMode){state.quality=0;state.frameLimit=30;state.idleSaver=true}
// Legacy pins used to point through the glass or at the former second entrance.
if(state.pin){
  if(state.pin[0]===welcomeStop[0])state.pin=welcomeStop.slice();
  if(state.pin[0].startsWith(diningPlaza[0])){
    const current=places.find(p=>p[0]===state.pin[0]);
    if(current)state.pin=current.slice(0,4);
  }
  const door=oldHallDoor(state.pin[1],state.pin[2]);
  if(door||state.pin[0]===academyArrival[0])state.pin=(door||academyArrival).slice();
}
const notify=(text)=>{
 $('notice').hidden=false;$('notice').textContent=text;
 clearTimeout(notify.timer);notify.timer=setTimeout(()=>$('notice').hidden=true,2100);
};
let checkpoint=state.pos;
let leaving=false,readyToSave=!session;
if(!network){state.together=restoreTogether(state.together);state.fieldDay=restoreDay(state.fieldDay)}
window.campusSave=()=>{
 if(network||!readyToSave)return null;
 const stamp=session?{savedAt:Date.now(),savedPlace:$('area').textContent.slice(0,34)}:{};
 const high=roofHeight(checkpointY);
 return JSON.stringify({...state,vehicles:garage?.snapshot()??savedVehicles,pos:checkpoint,
   terraceY:!high&&atTaobei(...checkpoint)?checkpointY:undefined,roofY:high?checkpointY:undefined,...stamp});
};
function save(manual=false){
 if(network||leaving||!readyToSave)return;
 syncWeek(state.term,state.handset);
 $('clock').textContent=clock(state.hour);
 const snapshot=window.campusSave();
 if(native){native.postMessage({type:'save',state:snapshot,manual});return}
 try{localStorage.setItem(key,snapshot);if(manual)notify('进度已保存')}
 catch{if(manual||!save.warned)notify('存档写入失败，请检查本地存储空间');save.warned=true}
}
window.campusNotice=notify;
function clock(h){return clockTime(minute(h))}
const dialogs=[...document.querySelectorAll('dialog'),settings.dialog];
const paused=()=>!!party?.active||dialogs.some(dialog=>dialog.open);
const approach=(a,b,t)=>a+clamp(b-a,-t,t);
const diff=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
async function main(){
 let progress=typeof session?.progress==='function'?session.progress:null;
 if(progress)delete session.progress;
 // Let the browser paint between CPU-heavy batches, even in the offline game.
 // A hidden WebView may not deliver animation frames during startup.
 if(!phone)$('bootStage').hidden=true;
 if(!session)showRunner(state.gender);
 let lastPhase=1;
 const stage=phone?.stage??((name,fraction)=>{
   if(progress){
     const phase=fraction>=.962?7:fraction>=.936?6:fraction>=.904?5:fraction>=.889?4:fraction>=.855?3:fraction>=.828?2:1;
     if(phase>lastPhase){lastPhase=phase;progress(phase)}
     if(phase===7)progress=null;
   }
   // The desktop bundle already contains the download portion of the web scale.
   runProgress(name,session?.hosted?fraction:(fraction-.77)/(1-.77));
   return new Promise(done=>setTimeout(done,0));
 });
 await Promise.all([R.init(),campusType()]);
 await stage('准备校园场景',.785);
 const world=new R.World({x:0,y:-20,z:0}),scene=new T.Scene(),canvas=$('game');
 const renderer=new T.WebGLRenderer({canvas,antialias:!lightMode,powerPreference:phone?'default':'high-performance'});
 const present=finish(renderer),track=network?null:trackFrame(present),render=track?.render??present;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 const camera=new T.PerspectiveCamera(55,1,.115,1850);
 const buffer=drawingBuffer(renderer,phone);
 function resize(){
   buffer.resize(state);
   camera.aspect=Math.max(1,innerWidth)/Math.max(1,innerHeight);camera.fov=camera.aspect<1?68:55;camera.updateProjectionMatrix();
   renderer.shadowMap.enabled=state.quality>0;
 }
 addEventListener('resize',resize);resize();
 const sky=atmosphere(scene),{update,overWater,waterMotion,seats,footpaths,hd}=await loadCampus(scene,world,camera,renderer,stage);
 present.prepare?.(scene,camera,state.quality);
 await stage('准备两位主角',.936);
 const actor=makeActor(scene),peer=makeActor(scene);
 peer.root.visible=false;
 await Promise.all([actor.ready,peer.ready,loadMentor(),loadLecturer()]);
 actor.dress(state.wardrobe);peer.dress(state.wardrobe);
 lightAngler(actor.root);lightAngler(peer.root);
 await stage('调整光线和视角',.962);
 const arrival=pixelArrival(actor);
 const swap=$('swapPlayer'),choices=[...$('playerChoice').children];
 function selectPlayer(value,initial=false){
   if(!initial&&(network||state.gender===value))return;
   if(!initial){gum?.cancel();arrival.stop();social.switchTo(value)}
   state.gender=value;actor.setGender(value);peer.setGender(value==='female'?'male':'female');
   refreshNames();
   if(!initial){social.afterSwitch();clockwork.redraw();save();notify('正在操控 · '+social.name())}
 }
 function refreshNames(){
   const value=state.gender;
   const female=value==='female',other=names[female?'male':'female'];
   $('roleName').textContent='主角 · '+names[value];
   for(const id of ['episodeSwap','bookSwap']){
     $(id).textContent=[...other].length>5?'换主角':'换到'+other;$(id).title='切换到'+other+' · C';
   }
   swap.title='切换到'+other+' · C';swap.setAttribute('aria-label',swap.title);
   for(const b of choices)b.setAttribute('aria-pressed',String(b.dataset.gender===value));
 }
 selectPlayer(state.gender,true);
 for(const b of choices)b.onclick=()=>selectPlayer(b.dataset.gender);
 swap.onclick=()=>selectPlayer(state.gender==='female'?'male':'female');
 const original=network?null:academy(scene,world,actor,seats,state);
 const body=world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(0,30,0));
 const shape=world.createCollider(R.ColliderDesc.capsule(.58,.32),body);
 const kcc=world.createCharacterController(.016);
 kcc.enableAutostep(.34,.16,false);kcc.enableSnapToGround(.42);kcc.setMaxSlopeClimbAngle(.82);
 const down=v3(0,-1,0);
 function cast(p,v,l){
    return world.castRay(new R.Ray(p,v),l,true,undefined,undefined,shape)?.timeOfImpact;
 }
 function ground(x,z,top=11,bottom=-.2){
   const t=cast(v3(x,top,z),down,top-bottom);
   return t==null?null:top-t;
 }
 const foot=v3(),safe=v3();
 const fall=descent();
 const wallView=walkCamera(cast);
 const footing=strideGround(ground,kcc.offset());
 const printSnow=footmarks(scene,ground);
 const skate=skateboard(actor.root);
 const clear=(x,y,z)=>!world.intersectionWithShape(v3(x,y+.97,z),{x:0,y:0,z:0,w:1},new R.Capsule(.55,.32),undefined,undefined,shape);
 const atPool=()=>state.interior?.id==='pool';
 const wet=(x,z)=>atPool()?inBasin(x-basin.x,z):overWater(x,z);
 const swim=swimming(scene,wet,ground,clear,notify,waterMotion,()=>atPool()?basin.level:null);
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
   if(!grounded||garage?.driving||state.bike||state.skate||flight.active||swim.active||bus.riding||!$('board').hidden)return null;
   const inClass=['teaching','exam','classroom'].includes(state.interior?.id);
   let best=inClass?1.82:state.interior?.id==='reading'?1.96:1.55,result=null;
   for(const place of seats){
     const dx=foot.x-place.point.x,dz=foot.z-place.point.z;
     if(Math.abs(place.point.y-foot.y)>.32||Math.abs(dx)>best||Math.abs(dz)>best)continue;
     if(social?.occupied(place))continue;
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
   beginSeat(network||target.activity==='meal'&&!state.term.meal?{...target,activity:undefined}:target);
 }
 function beginSeat(target){
   footing.reset();
   fall.reset();
   seat={...target,pitch:state.pitch,yawBefore:state.yaw,zoomBefore:state.zoom};
   resetInput();speed=footSpeed=vertical=lean=0;
   if(seat.activity)indoor.start(seat,hall.scene);
   else if(target.lakeCourt){state.yaw=target.facing;state.pitch=-.113}
   else if(tiers[state.interior?.id]){state.yaw=target.facing??target.yaw;state.pitch=.026}
   else {state.yaw=target.yaw+(hall.active?1.31:.82);state.pitch=.023}
   $('controls').classList.add('resting');
 }
 $('rest').onclick=rest;
 const resolveLanding=makeLanding({ground,clear,outdoors,places});
 let guide;
 function setLocation(p,yaw,restore=false){
   if(!restore){gum?.cancel(true);leaveForTravel()}
   arrival.stop();footing.reset();fall.reset();
   guide?.end();
   stand();
   if(hall.active)hall.useScene(false);
   swim.stop();syncBike();
   flight.stop();flightBlend=0;lean=0;
   speed=footSpeed=vertical=0;foot.set(p.x,p.y,p.z);safe.copy(foot);
   state.pos=[p.x,p.z];checkpoint=p.checkpoint||state.pos;checkpointY=p.air?undefined:p.y;state.yaw=yaw;
   if(!restore){state.angle=yaw;state.pitch=p.air?-.4:.056}
   body.setTranslation(v3(p.x,p.y+.9,p.z),true);
   body.setNextKinematicTranslation(body.translation());
   world.step();grounded=!p.air;
   if(p.air){flight.toggle();flight.hover();flight.remember?.();flightBlend=1}
   return true;
 }
 function teleport([name,x,z,yaw],restore=false,level){
   if(![x,z,yaw].every(Number.isFinite))return false;
   // Only an occupied position (swap / visit) or a grounded roof save
   // supplies a height. Revalidate both support and headroom on this layer.
   if(restore&&roofHeight(checkpointY))level=checkpointY;
   if(Number.isFinite(level)&&level>=0&&level<=flightCeiling){
     const y=ground(x,z,level+.42);
     if(y!=null&&Math.abs(y-level)<.17&&clear(x,y,z))return setLocation({x,y:y+.02,z},yaw,restore);
     if(roofHeight(level)){
       const safeLand=resolveLanding(x,z);
       return !!safeLand&&setLocation(safeLand,yaw,restore);
     }
   }
   // Old outdoor saves could be inside the former walk-through lobby.
   const door=oldHallDoor(x,z);
   if(door){
     if(restore)state.bike=state.skate=false;
     return teleport(door);
   }
   for(let i=0;i<96;i++){
     const radius=i===0?0:2.2*Math.sqrt(i),u=x+radius*Math.cos(i*2.4),v=z+radius*Math.sin(i*2.4);
     if(insideOldHall(u,v))continue;
     const covered=collegeAt(u,v);
     if((restore||name==='自定义标记')&&!covered&&!atTaobei(u,v)&&!outdoors(u,v))continue;
     // Raycast below the ceiling. Never restore on top of desks or a gate roof.
     const y=ground(u,v,covered||underDrum(u,v)||atVenuePorch(u,v)?2.24:stairRay(u,v,restore&&i===0?checkpointY:null));
     if(covered&&y>.38)continue;
     if(y==null||y>8||y<-.05)continue;
     if(!clear(u,y,v))continue;
     return setLocation({x:u,y:y+.02,z:v},yaw,restore);
   }
   return false;
 }
 // Called only on audible foot plants. Ignore the player's own capsule.
 function stepGround(){
   const id=state.interior?.id;
   if(id)return roomSound(id,foot.x-plans[id].x,foot.z);
   if(state.academy)return 'stone';
   const ray=new R.Ray(v3(foot.x,foot.y+.25,foot.z),down);
   return groundSound(world.castRayAndGetNormal(ray,.65,true,undefined,undefined,shape));
 }
 const sounds=campusAudio(state,foot,scene,stepGround);
 // Opening the audio device on the first movement key can stall a frame.
 // A browser that has already seen the title gesture can do this silently
 // while loading. Untouched pages and sound-off profiles keep lazy audio.
 if(native||((session||phone)&&navigator.userActivation?.hasBeenActive))sounds.prime();
 function walkTo(p,level){
   if(bus.riding)ride(true);if(bus.riding)return false;
   activities.end();resetInput();if(!teleport(p,false,level))return false;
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
 const social=network?null:companions({state,actor,peer,scene,places,seats,ground,clear,cast,foot,save,notify,sounds,go:walkTo,warp,
   campus:()=>hall,checkpoint:()=>checkpoint,paused,select:selectPlayer,
   inPlace:()=>paused()||garage?.driving||hall.busy||!!seat||bus.riding||flight.active||swim.active||activities.active||reel.active||state.bike||state.skate||!grounded,
   inputLocked:()=>garage?.driving||hall.busy||!!seat||bus.riding||flight.active||swim.active||reel.active||activities.active||!grounded||state.bike||state.skate});
 const hall=network?{scene,active:false,busy:false}:schoolLife({openKitchen:()=>kitchen.open(),openWatch:()=>watch.open(),original,scene,world,actor,seats,state,contactShadow,ground,notify,sounds,save,porch,places,waterMotion,
   social,go:walkTo,warp,sitStory,enter:changeRoom,leave:()=>crossDoor(false),resetInput});
 if(!teleport(['',...state.pos,state.yaw],true)&&!teleport(northEntry)&&!teleport(places[0]))throw Error('找不到可用的地面');
 const activities=explore(scene,state,notify,save,ground);
 const indoor=network?null:indoorLife(actor,sounds,state,paused,hall);
 const bus=campusBus(scene,ground);
 const map=setupMap(state,p=>{
   if(bus.riding)ride(true);
   if(bus.riding)return false;
   if(social?.isMarker(p))return social.visit();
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
 const keys=new Set(),stick={x:0,y:0,gait:'walk'};
 let walkMode=false,ctrlTap=false,dash=0;
 const reel=cinema(camera,resetInput,resize);
 let insideBlend=0,stairPitch=0;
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
 const dressing=network?null:studio(state,makeActor,async(next,wardrobe)=>{
   // Write one complete snapshot before changing the live actors. A failed
   // commit leaves the draft open for retry and the old campus state intact.
   const snapshot=JSON.parse(window.campusSave());
   snapshot.names=next;snapshot.wardrobe=wardrobe;
   if(snapshot.profile)snapshot.profile.name=next[profile.gender];
   if(social.isMarker(state.pin))snapshot.pin[0]='同行 · '+next[state.gender==='male'?'female':'male'];
   const json=JSON.stringify(snapshot);
   if(session)await session.commit(json);
   else if(native)native.postMessage({type:'save',state:json,manual:false});
   else localStorage.setItem(key,json);
   if(profile)profile.name=next[profile.gender];
   if(social.isMarker(state.pin))state.pin=snapshot.pin;
   Object.assign(names,next);state.wardrobe=wardrobe;
   actor.dress(wardrobe);peer.dress(wardrobe);
   refreshNames();clockwork.redraw();notify('已保存两位主角的造型和姓名');
 });
 function openStudio(){
   if(!dressing||hall.busy||reel.active||leaving||dressing.dialog.open)return;
   if($('panel').open)$('panel').close();
   if(paused())return;
   arrival.stop();resetInput();dressing.open();
 }
 if(dressing){
   dialogs.push(dressing.dialog);
   $('studioMenu').onclick=openStudio;
   dressing.dialog.addEventListener('close',resetInput);
 }
 const pocket=network?null:handset({state,key,resetInput,save,social,hall,sounds,actor,foot,indoor,places,bus,map,blink,warp,notify,openStudio,
   go:walkTo,capture,paused,openParty:(mode,variant)=>party.open(mode,undefined,variant),openKite:id=>openKiteActivity(id),openLawn:()=>lawn.open(),openInk:()=>sketch.open(),openFair:()=>fair.open(),openNook:()=>nook.open(),openCats:()=>catwalk.open(),openFishing:()=>fishing.open(),openGallery:()=>bookcase.open('phone'),openPost:()=>post.open(),openBooks:()=>ascent.open(),openGala:()=>gala.open(),openFootball:()=>football.open(),openShuttle:()=>shuttle.open(),openDispatch:()=>depot.open(),openLantern:()=>lantern.open(),openKitchen:()=>kitchen.open(),openWatch:()=>watch.open(),openPutting:()=>putting.open(),openTrial:()=>openDuel(null,true),openDorm:k=>dorm.open(k),openPhoto:()=>photo.open(),blocked:()=>hall.busy||reel.active,
   ride(trip){if(bus.riding)ride(true);if(bus.riding)return false;ride(false,trip);return bus.riding}});
 const chat=network?null:conversation(state,notify);
 const online=network?session.roomPlayers({
   room:network,actor,peer,scene,state,ground,makeActor,contactShadow,foot,notify,resetInput,
   go([x,y,z,yaw]){
     if(reel.active||bus.riding||garage?.driving)return false;
     return walkTo(['自定义标记',x+1.7*Math.cos(yaw),z-1.7*Math.sin(yaw),yaw]);
   }
 }):null;
 garage=transport({scene,world,shape,ground,clear,overWater,population,actor,peer,state,foot,bus,notify,sounds},savedVehicles);
 roadHud=vehicleHud({garage,$,keys,sounds,toggle:useStreetVehicle});
 let field=null;
 const duelView=$('duelSession'),rangeView=$('rangeSession'),discView=$('discHud'),kiteView=$('kite3dHud');
 const freeze=network?null:photographer({state,renderer,buffer,phone,lightMode,
   snapshot:(canvas,meta)=>pocket?.snapshot(canvas,meta),shutter:()=>sounds.shutter(),
   redraw:()=>clockwork.redraw(),reset:()=>{resetInput();sounds.frame(0,time,0,false,true)},
   begin(){
     if($('boot')||settings.dialog.open||hall.busy||range?.active||kitchen?.active||putting?.active||watch?.active||lantern?.active||post?.active||gala?.active||ascent?.active||catwalk?.active||nook?.active||leaving)return;
     if(football?.active||shuttle?.active)return sportsFrame(football?.active?football:shuttle,!!football?.active,renderer,$);
     const panel=$('panel');
     const canRoam=!paused()||(panel.open&&!dialogs.some(d=>d!==panel&&d.open));
     return chooseFrame({$,track,duel:match,party,lawn,fishing,kite:kite3d,canRoam,
       inside:hall.active,point:foot,clock:clock(viewHour)});
   }
 });
 function displayHost(inDialog){
   if(match?.active)return duelView.dataset.view==='play'||duelView.dataset.view==='film'?duelView:null;
   if(range?.active)return rangeView.dataset.view==='play'?rangeView:null;
   if(party?.active)return party.dialog.dataset.view==='play'?party.dialog:null;
   if(inDialog||kite?.active)return null;
   return catwalk?.active?$('ctFinder'):football?.active?$('fcHud'):shuttle?.active?$('birdHud'):gala?.active?$('gaHud'):ascent?.active?$('booksHud'):post?.active?$('postHud'):lantern?.active?$('lanternHud'):watch?.active?$('watchHud'):putting?.active?$('puttHud'):kitchen?.active?$('kitchenHud'):fishing?.active?$('fishHud'):lawn?.active?discView:kite3d?.active?kiteView:document.body;
 }
 // Install before the arena controls consume all gameplay key events.
 addEventListener('keydown',e=>{
   if(e.code!=='F3'||e.ctrlKey||e.metaKey||e.altKey||e.isComposing||freeze?.open||!displayHost(paused()))return;
   e.preventDefault();
   if(!e.repeat)changeOption({stats:$('fps').hidden});
 },true);
 const range=network?null:targetPractice({$,state,renderer,camera,sounds,save,resize,redraw:()=>clockwork.redraw()});
 const launchKite3D=(design,free)=>{
   if((network&&!network.kites)||kite3d?.active)return;
   const pitch=network?station(network.slot):kitePin;
   if(network||Math.hypot(foot.x-pitch[1],foot.z-pitch[2])>8){
     activities.end();
     if(!teleport(pitch)){notify('无法到达中央大草坪');return}
   }
   resetInput();stand();state.bike=state.skate=false;syncBike();flight.stop();swim.stop();speed=footSpeed=vertical=0;state.yaw=kitePin[3];state.angle=state.yaw;
   gum.cancel(true);arrival.stop();shadow(foot,ground,false,false);
   $('kiteUse').hidden=true;$('area').textContent='中央大草坪';
   kite3d=kiteWorld({scene,camera,render,sky,update,daylight,state,actor,anchor:foot.clone(),yaw:state.yaw,
     design,notify,save,sounds,free,population,capture,online,redraw:()=>clockwork.redraw(),edit:()=>kite.open()});
 };
 kite=network&&!network.kites?null:kiteSession({$,state,save,notify,resetInput,launch3D:launchKite3D,sounds,network});
 photo=network?null:photoChallenge({$,state,save,notify,resetInput,sounds});
 const compassGame=network?null:routeQuest({$,state,save,resetInput,sounds,photo,sheet:map.sheet,
   camera,ground,scene,render,sky,daylight,update,actor,peer,native,time:()=>time,redraw:()=>clockwork.redraw(),
   ready:()=>!(hall.active||hall.busy||reel.active||bus.riding||garage.driving||flight.active||
     swim.active||activities.active||seat||state.bike||state.skate||leaving)});
 if(!kite)$('kiteMenu').hidden=true;
 if(network)$('photoQuest').hidden=true;
 const openKiteActivity=(stamp)=>{
   if(!kite)return;
   if(hall.busy||reel.active||bus.riding||garage?.driving||state.bike||state.skate||flight.active||swim.active||activities.active||
     party?.active||kite3d?.active){notify('先结束当前活动，再来放风筝');return}
   for(const d of [$('panel'),online?.dialog])if(d?.open)d.close();
   if(!paused())kite.open(typeof stamp==='string'?stamp:null);
 };
 const lawn=network&&!network.relay?null:lawnSession({$,network,online,state,scene,actor,peer,population,sky,update,camera,render,daylight,sounds,
   save,notify,resize,resetInput,fair:()=>fair?.open(),putt:()=>putting?.open(),kite:openKiteActivity,time:()=>time,redraw:()=>clockwork.redraw(),
   prepare(){
     if(hall.busy||reel.active||bus.riding||garage.driving||flight.active||swim.active||activities.active||
       party?.active||state.bike||state.skate||kite3d?.active){notify('先结束当前活动，再来玩飞盘');return false}
     for(const d of [$('panel'),online?.dialog])if(d?.open)d.close();
     if(paused())return false;
     speed=footSpeed=0;gum.cancel(true);arrival.stop();return true;
   },
   arrive(point){
     if(!teleport(point)){notify('暂时无法到达中央大草坪');return false}
     shadow(foot,ground,false,true);$('academyUse').hidden=$('kiteUse').hidden=true;
     $('area').textContent='中央大草坪';return true;
   }
 });
 if(lawn)$('lawnMenu').onclick=lawn.open;else $('lawnMenu').hidden=true;
 const fishing=network&&!network.club?null:anglingSession({$,network,online,state,scene,actor,camera,render,sky,update,daylight,sounds,waterMotion,foot,
   save,notify,resize,resetInput,time:()=>time,redraw:()=>clockwork.redraw(),
   prepare(){
     if(hall.busy||reel.active||bus.riding||garage.driving||flight.active||swim.active||activities.active||
       party?.active||state.bike||state.skate||kite3d?.active||lawn?.active){notify('先结束当前活动，再来湖边');return false}
     for(const d of [$('panel'),online?.dialog])if(d?.open)d.close();
     if(paused())return false;
     speed=footSpeed=0;gum.cancel(true);arrival.stop();return true;
   },
   arrive(point){
     if(!teleport(point)){notify('暂时无法到达湖岸');return false}
     shadow(foot,ground,false,true);$('academyUse').hidden=$('kiteUse').hidden=true;
     $('area').textContent=point[0];return true;
   }
 });
 if(fishing)$('fishMenu').onclick=()=>fishing.open();else $('fishMenu').hidden=true;
 const kitchen=network&&!network.club?null:kitchenSession({$,network,online,state,renderer,sounds,save,notify,resetInput,
   visit:()=>fishing.open(true),time:()=>time,redraw:()=>clockwork.redraw(),
   prepare(){
     if(hall.busy||reel.active||bus.riding||garage.driving||flight.active||swim.active||activities.active||
       party?.active||state.bike||state.skate||kite3d?.active||lawn?.active||fishing?.active){notify('先结束当前活动，再来桃北帮厨');return false}
     for(const d of [$('panel'),online?.dialog])if(d?.open)d.close();
     if(paused())return false;
     speed=footSpeed=0;gum.cancel(true);arrival.stop();return true;
   }
 });
 if(kitchen)$('kitchenMenu').onclick=kitchen.open;else $('kitchenMenu').hidden=true;
 const putting=network&&!network.putt?null:puttingSession({$,network,online,state,renderer,sounds,save,notify,resetInput,
   time:()=>time,redraw:()=>clockwork.redraw(),
   prepare(){
     if(hall.busy||reel.active||bus.riding||garage.driving||flight.active||swim.active||activities.active||
       party?.active||state.bike||state.skate||kite3d?.active||lawn?.active||fishing?.active||kitchen?.active){notify('先结束当前活动，再来草坪推杆');return false}
     for(const d of [$('panel'),online?.dialog])if(d?.open)d.close();
     if(paused())return false;
     speed=footSpeed=0;gum.cancel(true);arrival.stop();return true;
   }
 });
 if(putting)$('puttMenu').onclick=putting.open;else $('puttMenu').hidden=true;
 const watch=network&&!network.watch?null:watchSession({$,network,online,state,renderer,buffer,phone,sounds,save,notify,resetInput,
   time:()=>time,redraw:()=>clockwork.redraw(),
   prepare(){
     if(hall.busy||reel.active||bus.riding||garage.driving||flight.active||swim.active||activities.active||
       party?.active||state.bike||state.skate||kite3d?.active||lawn?.active||fishing?.active||kitchen?.active||putting?.active){notify('先结束当前活动，再来图书馆夜巡');return false}
     for(const d of [$('panel'),online?.dialog])if(d?.open)d.close();
     if(paused())return false;
     speed=footSpeed=0;gum.cancel(true);arrival.stop();return true;
   }
 });
 if(watch)$('watchMenu').onclick=watch.open;else $('watchMenu').hidden=true;
 const lantern=network&&!network.lantern?null:lanternSession({$,actor,peer,network,online,state,renderer,buffer,phone,sounds,save,notify,resetInput,
   time:()=>time,redraw:()=>clockwork.redraw(),
   prepare(){
     if(hall.busy||reel.active||bus.riding||garage.driving||flight.active||swim.active||activities.active||
       party?.active||state.bike||state.skate||kite3d?.active||lawn?.active||fishing?.active||kitchen?.active||putting?.active||watch?.active){notify('先结束当前活动，再来湖心守灯');return false}
     for(const d of [$('panel'),online?.dialog])if(d?.open)d.close();
     if(paused())return false;
     speed=footSpeed=0;gum.cancel(true);arrival.stop();return true;
   }
 });
 if(lantern)$('lanternMenu').onclick=lantern.open;else $('lanternMenu').hidden=true;
 const post=network&&!network.post?null:postSession({$,actor,peer,state,network,online,ground,scene,camera,render,update,sky,daylight,cast,
   resize,sounds,save,notify,resetInput,time:()=>time,redraw:()=>clockwork.redraw(),
   prepare(){
     if(hall.active||hall.busy||reel.active||bus.riding||garage.driving||flight.active||swim.active||activities.active||seat||
       party?.active||state.bike||state.skate||kite3d?.active||lawn?.active||fishing?.active||kitchen?.active||putting?.active||
       watch?.active||lantern?.active){notify('请在室外步行时开始骑行投递');return false}
     for(const d of [$('panel'),online?.dialog])if(d?.open)d.close();
     if(paused())return false;
     speed=footSpeed=0;gum.cancel(true);arrival.stop();return true;
   },
   postObstacle(x,y,z){world.createCollider(R.ColliderDesc.cylinder(.682,.355).setTranslation(x,y+.68,z))},
   arrive(){shadow(foot,ground,false,true)}
 });
 const ascent=network&&!network.ascent?null:bookSession({$,actor,peer,network,online,state,renderer,sounds,save,notify,resetInput,
   time:()=>time,redraw:()=>clockwork.redraw(),
   prepare(){
     if(hall.active||hall.busy||reel.active||bus.riding||garage.driving||flight.active||swim.active||activities.active||seat||
       party?.active||state.bike||state.skate||kite3d?.active||lawn?.active||fishing?.active||kitchen?.active||putting?.active||
       watch?.active||lantern?.active||post?.active||gala?.active||shuttle?.active||football?.active||depot?.active||range?.active||
       match?.active||catwalk?.active||nook?.active||sketch?.active){notify('先回到室外步行，再来云上书梯');return false}
     for(const d of [$('panel'),online?.dialog])if(d?.open)d.close();
     if(paused())return false;
     speed=footSpeed=0;gum.cancel(true);arrival.stop();return true;
   }
 });
 const gala=network&&!network.gala?null:galaSession({$,network,online,state,renderer,sounds,save,notify,resetInput,
   time:()=>time,redraw:()=>clockwork.redraw(),
   prepare(){
     if(hall.active||hall.busy||reel.active||bus.riding||garage.driving||flight.active||swim.active||activities.active||seat||
       party?.active||state.bike||state.skate||kite3d?.active||lawn?.active||fishing?.active||kitchen?.active||putting?.active||
       watch?.active||lantern?.active||post?.active||ascent?.active||shuttle?.active||football?.active||depot?.active||range?.active||
       match?.active||catwalk?.active||nook?.active||sketch?.active){notify('先回到室外步行，再来机巧派对');return false}
     for(const d of [$('panel'),online?.dialog])if(d?.open)d.close();
     if(paused())return false;
     speed=footSpeed=0;gum.cancel(true);arrival.stop();return true;
   }
 });
 const sketch=network&&!network.ink?null:inkSession({$,state,network,online,native,sounds,save,notify,resetInput,
   redraw:()=>clockwork.redraw(),
   prepare(){
     if(hall.busy||reel.active||activities.active||party?.active||bus.riding||kite3d?.active||
       lawn?.active||fishing?.active||kitchen?.active||putting?.active||watch?.active||lantern?.active||
       post?.active||gala?.active||ascent?.active||shuttle?.active||depot?.active||range?.active||match?.active||nook?.active||catwalk?.active){
       notify('先结束当前活动，再来画猜社');return false
     }
     for(const d of [$('panel'),online?.dialog])if(d?.open)d.close();
     if(paused())return false;
     gum.cancel(true);arrival.stop();return true;
   }
 });
 const fair=network&&!network.fair?null:fairSession({$,state,network,online,native,sounds,save,notify,resetInput,
   redraw:()=>clockwork.redraw(),
   prepare(){
     if(hall.busy||reel.active||activities.active||party?.active||bus.riding||kite3d?.active||
       lawn?.active||fishing?.active||kitchen?.active||putting?.active||watch?.active||lantern?.active||
       post?.active||gala?.active||ascent?.active||shuttle?.active||depot?.active||range?.active||match?.active||nook?.active||catwalk?.active||sketch?.active){
       notify('先结束当前活动，再来百团大战');return false
     }
     for(const d of [$('panel'),online?.dialog])if(d?.open)d.close();
     if(paused())return false;
     gum.cancel(true);arrival.stop();return true;
   }
 });
 const depot=network&&!network.dispatch?null:dispatchSession({$,state,network,online,sounds,save,notify,resetInput,
   redraw:()=>clockwork.redraw(),
   prepare(){
     if(hall.busy||reel.active||activities.active||party?.active||bus.riding||kite3d?.active||
       lawn?.active||fishing?.active||kitchen?.active||putting?.active||watch?.active||lantern?.active||
       post?.active||gala?.active||ascent?.active||shuttle?.active){notify('先结束当前活动，再开始值班');return false}
     for(const d of [$('panel'),online?.dialog])if(d?.open)d.close();
     if(paused())return false;
     gum.cancel(true);arrival.stop();return true;
   }
 });
 const football=network&&!network.football?null:footballSession({$,actor,peer,network,online,state,renderer,sounds,save,notify,resetInput,
   time:()=>time,redraw:()=>clockwork.redraw(),
   prepare(){
     if(hall.active||hall.busy||reel.active||bus.riding||garage.driving||flight.active||swim.active||activities.active||seat||
       party?.active||state.bike||state.skate||kite3d?.active||lawn?.active||fishing?.active||kitchen?.active||putting?.active||
       watch?.active||lantern?.active||post?.active||gala?.active||ascent?.active||shuttle?.active||catwalk?.active||nook?.active){
       notify('先回到室外步行，再去桃园踢球');return false
     }
     for(const d of [$('panel'),online?.dialog])if(d?.open)d.close();
     if(paused())return false;
     speed=footSpeed=0;gum.cancel(true);arrival.stop();return true;
   }
 });
 const shuttle=network&&!network.shuttle?null:shuttleSession({$,actor,peer,network,online,state,renderer,sounds,save,notify,resetInput,
   time:()=>time,redraw:()=>clockwork.redraw(),
   prepare(){
     if(hall.active||hall.busy||reel.active||bus.riding||garage.driving||flight.active||swim.active||activities.active||seat||
       party?.active||state.bike||state.skate||kite3d?.active||lawn?.active||fishing?.active||kitchen?.active||putting?.active||
       watch?.active||lantern?.active||post?.active||gala?.active||ascent?.active){notify('先回到室外步行，前往体育馆三号馆');return false}
     for(const d of [$('panel'),online?.dialog])if(d?.open)d.close();
     if(paused())return false;
     speed=footSpeed=0;gum.cancel(true);arrival.stop();return true;
   }
 });
 const catwalk=network?null:catSession({$,native,state,pocket,canvas,actor,peer,scene,camera,ground,overWater,cast,foot,paused,
   render,sky,update,daylight,sounds,save,notify,resize,resetInput,time:()=>time,redraw:()=>clockwork.redraw(),
   prepare(){
     if(hall.busy||reel.active||bus.riding||garage.driving||flight.active||swim.active||activities.active||
        party?.active||range?.active||match?.active||state.bike||state.skate||kite3d?.active||lawn?.active||
        fishing?.active||kitchen?.active||putting?.active||watch?.active||lantern?.active||post?.active||
        gala?.active||ascent?.active||shuttle?.active||depot?.active){notify('先结束当前活动，再来拍猫');return false}
     if($('panel').open)$('panel').close();
     if(paused())return false;
     speed=footSpeed=0;gum.cancel(true);arrival.stop();return true;
   },
   arrive(point){
     if(!teleport(point)){notify('暂时无法到达这里');return false}
     shadow(foot,ground,false,true);$('academyUse').hidden=$('kiteUse').hidden=true;
     $('area').textContent=point[0];return true;
   }
 });
 const nook=network?null:nookSession({$,state,pocket,native,renderer,sounds,save,resize,resetInput,redraw:()=>clockwork.redraw(),
   prepare(){
     if(hall.busy||reel.active||bus.riding||garage.driving||flight.active||swim.active||activities.active||
        party?.active||range?.active||match?.active||state.bike||state.skate||kite3d?.active||lawn?.active||
        fishing?.active||kitchen?.active||putting?.active||watch?.active||lantern?.active||post?.active||
        gala?.active||ascent?.active||shuttle?.active||depot?.active||catwalk?.active){notify('先结束当前活动，再来布置书桌');return false}
     if($('panel').open)$('panel').close();
     if(paused())return false;
     speed=footSpeed=0;gum.cancel(true);arrival.stop();return true;
   }
 });
 const dorm=dormSession({$,network,state,name:()=>social.name(),resetInput,notify,save,sounds,
   prepare(){
     if(hall.busy||reel.active||bus.riding||garage.driving||flight.active||swim.active||activities.active||
       party?.active||state.bike||state.skate||kite3d?.active){notify('先结束当前活动再入座');return false}
     for(const d of [$('panel'),online?.dialog])if(d?.open)d.close();
     if(paused())return false;
     speed=footSpeed=0;gum.cancel(true);arrival.stop();return true;
   }
 });
 if(network&&!network.dorm)$('dormMenu').hidden=true;
 $('dormMenu').onclick=()=>dorm.open();
 if(kite)$('kiteMenu').onclick=openKiteActivity;
 if(network?.kites)$('roomKite').onclick=openKiteActivity;
 if(photo)$('photoQuest').onclick=()=>{if($('panel').open)$('panel').close();photo.open()};
 const match=network&&!network.duel?null:duelSession({$,state,renderer,sounds,save,resize,network,notify,redraw:()=>clockwork.redraw()});
 const gate=network?null:courtGate(scene);
 function openDuel(leave,course=false,two=false){
   if(network){party.open('duel');return}
   if(!match||match.active||paused()&&!$('panel').open&&!leave)return false;
   if($('panel').open)$('panel').close();
   if(hall.busy||seat||bus.riding||flight.active||swim.active||garage.driving||activities.active||
     reel.active||state.bike||state.skate){if(!leave)notify('先结束当前活动，步行时再开启异能对决');return false}
   resetInput();gum.cancel(true);arrival.stop();speed=footSpeed=0;save();match.open(leave,course,two);return true;
 }
 if(match)$('duelMenu').onclick=()=>openDuel();
 function showRange(day){
   const close=!hall.active&&Math.abs(foot.x-rangeOrigin[0])<155&&Math.abs(foot.z-rangeOrigin[1])<155;
   if(close){
     field??=rangeSite(scene);
     field.light(day);
   }
   if(field)field.root.visible=close;
 }
 gum=bubbleGum({scene,world,shape,population,actor,foot,camera,sounds,overWater,garage,ui:gumPanel($,look),
   available:()=>!hall.active&&!hall.busy&&!seat&&!bus.riding&&!state.bike&&!state.skate&&!swim.active&&
     !garage.driving&&!activities.active&&!arrival.active&&!reel.active&&!paused()&&
     (network||foot.y>3||!inRange(foot.x,foot.z))});
 if(garage.current){
   const v=garage.current;
   if(state.bike)v.lastDry={x:v.x,y:v.y,z:v.z,angle:v.angle};
   moveToSeat(v,v.angle,true);
 }else if(!savedRoom&&!savedInterior&&!clear(foot.x,foot.y,foot.z)){
   teleport(['',...state.pos,state.yaw],true);
 }
 function enterHall(saved=null){
   gum.cancel(true);leaveForTravel();
   arrival.stop();
   stand();activities.end();state.bike=state.skate=false;syncBike();
   hall.useScene(true);
   // Validate the stored point below head height. Recover in the foyer if the
   // floor plan changed or the previous save was made beside a moved table.
   const occupied=([x,z])=>Math.abs(x)>22.66||Math.abs(z)>6.91||
       Math.abs(ground(origin+x,z,2.2)??99)>.05||!clear(origin+x,0,z);
   const [x,z]=saved&&!occupied(saved)?saved:[-18.87,-.934];
   state.academy=[x,z];checkpoint=state.pos=porch.slice(1,3);checkpointY=undefined;
   speed=footSpeed=vertical=lean=0;grounded=true;flightBlend=0;
   if(!saved){state.angle=state.yaw=-Math.PI/2;state.pitch=.045}
   fall.reset();footing.reset();foot.set(origin+x,.018,z);safe.copy(foot);
   body.setTranslation(v3(foot.x,.918,z),true);body.setNextKinematicTranslation(body.translation());world.step();
 }
 function enterRoom(id,saved=null,spawn=null){
   gum.cancel(true);leaveForTravel();
   arrival.stop();
   stand();activities.end();state.bike=state.skate=false;syncBike();
   const spec=plans[id];hall.load(id);
   const landing=([u,z])=>{
     const y=tierHeight(id,z);
     return spec.inside(u,z)&&Math.abs((ground(spec.x+u,z,y+2.18)??99)-y)<.05&&clear(spec.x+u,y,z);
   };
   const valid=saved&&landing(saved);
   const allowed=spawn&&(!spec.map||landing(spawn));
   const [u,z,yaw]=valid?saved:(allowed?spawn:spec.spawn);
   state.interior={id,point:[u,z]};checkpoint=state.pos=hall.outside.slice(1,3);checkpointY=undefined;
   speed=footSpeed=vertical=lean=flightBlend=0;grounded=true;
   if(!valid){state.angle=state.yaw=yaw;state.pitch=.035}
   fall.reset();footing.reset();foot.set(spec.x+u,tierHeight(id,z)+.018,z);safe.copy(foot);
   body.setTranslation(v3(foot.x,foot.y+.9,z),true);body.setNextKinematicTranslation(body.translation());world.step();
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
   if(garage?.driving||hall.busy||seat||bus.riding||flight.active||swim.active||activities.active||!grounded||reel.active)return '';
   if(!hall.active&&foot.y<1.1&&outdoorCourt(foot.x,foot.z))return state.bike||state.skate?'dismount':'basket';
   if(!hall.active&&football&&Math.hypot(foot.x-970,foot.z+276)<34&&foot.y<3.2)return state.bike||state.skate?'dismount':'football';
   if(!hall.active&&shuttle&&byShuttle(foot))return state.bike||state.skate?'dismount':'shuttle';
   if(!hall.active&&lawn&&nearDisc(foot))return state.bike||state.skate?'dismount':'disc';
   if(!hall.active&&post&&postAt(foot))return state.bike||state.skate?'dismount':'post';
   if(!hall.active&&fishing&&nearBank(foot)>=0)return state.bike||state.skate?'dismount':'fish';
   if(network)return kite&&foot.y<1.1&&Math.hypot(foot.x-kitePin[1],foot.z-kitePin[2])<18?
     state.bike||state.skate?'dismount':'kite':'';
   if(pocket.scene.near())return 'classMeeting';
   if(pocket.forum.near())return 'lostBook';
   if(!hall.active&&foot.y<1.1&&inBooth(foot.x,foot.z))return state.bike||state.skate?'dismount':'range';
   if(!hall.active&&gate.here(foot))
     return state.bike||state.skate?'dismount':'duel';
   if(!hall.active&&kite&&Math.hypot(foot.x-kitePin[1],foot.z-kitePin[2])<8)
     return state.bike||state.skate?'dismount':'kite';
   const value=hall.action(foot);
   if(!value&&state.interior?.id==='arena'&&onHardwood(foot,plans.arena))return 'basket';
   if(!value&&state.interior?.id==='suite'&&Math.hypot(foot.x-plans.suite.x-1.31,foot.z+1.12)<1.46)return 'cards';
   return value&&(state.bike||state.skate)?'dismount':value;
 }
 function interact(){
   if(paused())return false;
   const action=hallAction();
   if(!action)return false;
   if(action==='classMeeting'){pocket.scene.host();speed=footSpeed=0}
   else if(action==='basket'){party.open('basket',hall.active?'gym':'outdoor');speed=footSpeed=0}
   else if(action==='cards'){dorm.open();speed=footSpeed=0}
   else if(action==='disc'){lawn.open();speed=footSpeed=0}
   else if(action==='football'){football.open();speed=footSpeed=0}
   else if(action==='shuttle'){shuttle.open();speed=footSpeed=0}
   else if(action==='post'){post.open(postAt(foot).leg);speed=footSpeed=0}
   else if(action==='fish'){fishing.open();speed=footSpeed=0}
   else if(action==='kite'){openKiteActivity();speed=footSpeed=0}
   else if(action==='duel')openDuel();
   else if(action==='range'){
     resetInput();gum.cancel(true);arrival.stop();speed=footSpeed=0;save();
     showRange(daylight(state.hour));range.open(field);
   }
   else if(action==='lostBook'){pocket.forum.collect();speed=footSpeed=0}
   else if(action==='dismount'){if(state.bike)toggleBike();else toggleSkate()}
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
 $('kiteUse').onclick=interact;
 const courseAt=studyAreas(places);
 const study=freeStudy({$,
   locate(){
     if(!grounded||state.bike||state.skate||flight.active||bus.riding||swim.active||garage.driving||
       hall.busy||activities.active||reel.active||arrival.active||gum.aiming||seat?.rising)return '';
     const room=state.interior?.id;
     if(hall.active&&!room)return '';
     const place=courseAt(foot,room,room==='classroom'?hall.outside:null);
     return place&&!paused()?place:'';
   },
   pause(){resetInput();speed=footSpeed=0;save()}
 });
 $('academyLeave').onclick=()=>{$('panel').close();crossDoor(false)};
 if(savedRoom)enterHall(savedRoom);
 else if(savedInterior)enterRoom(savedInterior.id,savedInterior.point);
 function talk(){
   if(network)return;
   if($('talk').hidden||!nearby||nearby.root.position.distanceTo(foot)>3.7)return;
   resetInput();speed=0;chat.open(nearby);
 }
 $('talk').onclick=talk;
 function resetInput(){
   gum?.cancel();
   if(phone)phone.release?.();
   keys.clear();ctrlTap=false;dash=0;stick.x=stick.y=0;stick.gait='walk';drag=null;jump=false;$('stick').firstChild.style.transform='';
 }
 function leaveForTravel(){
   if(!garage?.current)return;
   garage.park();state.bike=false;syncBike();
 }
 function moveToSeat(p,angle,restore=false){
   resetInput();arrival.stop();fall.reset();footing.reset();guide?.end();
   foot.set(p.x,p.y+(p===garage.current&&state.bike?.016:0),p.z);
   safe.copy(foot);grounded=true;speed=vertical=lean=footSpeed=0;
   state.angle=angle;checkpoint=state.pos=[foot.x,foot.z];checkpointY=foot.y;
   if(!restore){
     state.yaw=angle;state.pitch=garage.driving?-.211:.025;lastDrag=-Infinity;
   }
   body.setTranslation(v3(foot.x,foot.y+.9,foot.z),true);
   body.setNextKinematicTranslation(body.translation());world.step();
   syncBike();
 }
 function canTake(){
   return !hall.active&&!hall.busy&&!bus.riding&&!flight.active&&!swim.active&&!reel.active&&
     !seat&&!state.skate&&!activities.active&&grounded&&!paused()&&(!state.bike||garage.current);
 }
 function getOut(){
   const a=state.angle,p=garage.park(true);
   if(!p)return;
   state.bike=false;moveToSeat(p,a);save();
 }
 function useStreetVehicle(){
   if(paused()||reel.active)return;
   if(garage.current){
     if(garage.driving&&Math.abs(speed)>.25)garage.current.stopping=true;
     else if(grounded)getOut();
     return;
   }
   if(!canTake()){
     if(state.bike)toggleBike();
     return;
   }
   const near=garage.nearest();
   if(!near){notify('靠近路边的汽车或单车再按 F');return}
   const vehicle=garage.take(near);
   if(!vehicle){notify('这边有遮挡，换一侧试试');return}
   state.bike=vehicle.kind==='bike';moveToSeat(vehicle,vehicle.angle);save();
 }
 function toggleBike(){
   if(garage.current){useStreetVehicle();return}
   if(hall.active)return;
   stand();
   if(bus.riding||flight.active||swim.active)return;
   activities.end();
   state.skate=false;
   state.bike=!state.bike;speed=footSpeed=0;state.angle=state.yaw;syncBike();
   if(state.bike)sounds.bell();
 }
 function syncBike(){
   roadHud?.sync();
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
   if(garage.current){useStreetVehicle();return}
   if(hall.active)return;
   stand();
   if(bus.riding||flight.active||swim.active||!grounded)return;
   activities.end();
   state.bike=false;state.skate=!state.skate;
   speed=footSpeed=lean=0;state.angle=state.yaw;syncBike();
 }
 $('skate').onclick=toggleSkate;
 function toggleFlight(){
   if(garage.current){useStreetVehicle();return}
   if(hall.active)return;
   stand();
   if(bus.riding)return;
   if(activities.active){notify('骑行计时中 · 御风暂停');return}
   if(flight.active){flight.toggle();return}
   if(swim.active&&ground(foot.x,foot.z,2)!=null){notify('先游出桥下');return}
   const first=!state.awakened;
   flight.toggle();
   if(!flight.active)return;
   fall.reset();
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
 function syncOptions(){
   $('quality').value=state.quality;
   if(hd)$('textures').value=Number(hd.enabled);
   $('sound').checked=state.sound;
   $('frameLimit').value=state.frameLimit;$('idleSaver').checked=state.idleSaver;
   $('stats').checked=!$('fps').hidden;
 }
 function applyOptions(patch){
   if(patch.typeface){
     // Repaint any open map once the chosen webfont is available.
     document.fonts.ready.then(()=>{
       if($('atlas').open)map.draw();
       if(blink.dialog.open)blink.redraw();
       clockwork.redraw();
     });
     return;
   }
   const qualityChanged=patch.quality!==undefined&&patch.quality!==state.quality;
   if(qualityChanged){
     state.quality=patch.quality;hd?.invalidate();
   }
   if(hd&&patch.textures!==undefined){
     hd.setEnabled(patch.textures&&window.materialPack!==false);
     settings.materials(hd.astc);
   }
   if(patch.sound!==undefined&&patch.sound!==state.sound)sounds.soundToggle(patch.sound);
   if(patch.frameLimit!==undefined)state.frameLimit=patch.frameLimit;
   if(patch.idleSaver!==undefined)state.idleSaver=patch.idleSaver;
   for(const name in playOptions)if(patch[name]!==undefined)state[name]=patch[name];
   if(qualityChanged){resize();clockwork.redraw()}
   else if(patch.adaptiveScale!==undefined||patch.frameLimit!==undefined||patch.renderCap!==undefined||patch.walkSaver!==undefined){buffer.resize(state);clockwork.redraw()}
   if(Object.keys(volumes).some(name=>patch[name]!==undefined))sounds.mix();
   if(patch.stats!==undefined)$('fps').hidden=!patch.stats;
   syncOptions();
 }
 function changeOption(patch){
   applyOptions(patch);
   settings.preferences.change(patch).then(()=>{
     if(settings.preferences.failed)notify('本机设置未能保存');
   });
 }
 function showKeys(event){
   if(hall.busy||leaving||settings.dialog.open)return;
   const scene=reel.active?'reel':garage.driving?'car':flight.active?'air':state.bike?'bike':
     state.skate?'skate':seat?.activity||hall.active?'desk':'all';
   resetInput();
   const desk=seat?.activity?{
     KeyE:seat.standing?'离开':'起身',
     KeyR:$('deskVerb').textContent,
     KeyT:$('deskAlt').hidden?'':$('deskOther').textContent
   }:null;
   settings.open({scene,state,desk,lightMode,apply:applyOptions,audio:event?.currentTarget===$('audioSettings')});
 }
 $('audioSettings').onclick=$('keyOverview').onclick=$('quickKeys').onclick=showKeys;
 function panel(){
   seasonInput();
   activities.menu();
   $('weather').value=state.weather;
   syncOptions();
   $('hour').value=state.hour;$('cycle').checked=state.cycle;
   lightInput();$('panel').showModal();$('panel').scrollTop=0;resetInput();
 }
 $('pause').onclick=panel;
 const stops=[
   [765.5,-113,.063,.194],
   [...diningPlaza.slice(1),.117],
   [6,113,.059,.168],
   [-205.08,-44.59,-2.12,.024],
   [...fountainPin.slice(1),.059],
   [-218.31,-41.02,-1.583,-.007],
   [...ginkgoStop.slice(1),.001],
   [...academyArrival.slice(1),.034]
 ].map((dest,i)=>[stopNames[i],...dest]);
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
   leaveForTravel();
   if(hall.active&&!teleport(hall.outside))return;
   stand();
   if(bus.riding){
     if(!bus.exit(teleport)){notify('请在下一站下车');return}
   }else{
     fall.reset();flight.stop();swim.stop();flightBlend=0;activities.end();state.skate=state.bike=false;syncBike();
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
 for(const name of ['sound','idleSaver','stats'])$(name).onchange=e=>changeOption({[name]:e.target.checked});
 if(hd)$('textures').onchange=e=>changeOption({textures:Number(e.target.value)});
 for(const name of ['quality','frameLimit'])$(name).onchange=e=>changeOption({[name]:Number(e.target.value)});
 $('cycle').onchange=e=>state.cycle=e.target.checked;
 $('hour').oninput=e=>{state.hour=Number(e.target.value);lightInput();clockwork.redraw()};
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
 if(session){
   const home=document.createElement('button');
   home.id='returnTitle';home.className='action';home.textContent=network?(network.embedded?'关闭房间并返回标题':'离开房间并返回标题'):'保存并返回标题';
   const status=document.createElement('div');status.setAttribute('role','alert');
   status.style.cssText='color:#ffd292;font-size:13px;line-height:1.7';
   $('panel').querySelector('#roleName').closest('.row').after(home,status);
   home.onclick=async()=>{
     if(leaving)return;
     leaving=true;home.disabled=true;
     if(network){network.close();location.reload();return}
     home.textContent='正在保存…';
     try{
       syncWeek(state.term,state.handset);
       await session.commit(window.campusSave());
       location.reload();
     }catch{
       leaving=false;home.disabled=false;home.textContent='重新保存并返回标题';
       status.textContent='写入失败，已留在游戏中。请检查剩余空间或目录权限。';
     }
   };
 }
 $('warp').onclick=()=>{activities.end();if(bus.riding)ride(true);if(!bus.riding)teleport(places[0]);$('panel').close()};
 for(const d of document.querySelectorAll('dialog')){
   const dismiss=d===$('atlas')?map.close:()=>d.close();
   d.onclose=()=>{resetInput();save()};
   d.onclick=e=>{if(e.target===d&&e.target.getBoundingClientRect().left>e.clientX)dismiss()};
   d.querySelectorAll('.close').forEach(b=>b.onclick=dismiss);
 }
 function capture(onlyPhone=false){
   sounds.shutter();
   if(!reel.active)activities.stamp(hall.active?v3(hall.outside[1],0,hall.outside[2]):foot);
   const photoCamera=pocket?.scene.view(camera,true)||camera;
   buffer.still();
   render(hall.scene,photoCamera,state.quality,daylight(viewHour),!hall.active&&(reel.active?reel.weather:state.weather)===2&&state.season!==4);
   const inAlbum=pocket?.snapshot(canvas);if(onlyPhone===true)return inAlbum;
   if(native){native.postMessage({type:network?'roomPhoto':'photo',data:canvas.toDataURL('image/jpeg',.94).split(',')[1]});return}
   canvas.toBlob(blob=>{
     if(!blob)return;
     const a=document.createElement('a');
     a.href=URL.createObjectURL(blob);a.download='九龙湖-'+Date.now()+'.jpg';a.click();
     setTimeout(()=>URL.revokeObjectURL(a.href),4000);
   },'image/jpeg',.94);
 }
 $('shoot').onclick=capture;
 party=partySession({scene,camera,actor,peer,state,network,online,bus,makeActor,resetInput,notify,sounds,save,duel:match,openDuel,
   paused,sky,update,render,daylight,resize,redraw:()=>clockwork.redraw(),still:()=>buffer.still(),canvas,
   blocked:()=>hall.busy||leaving||reel.active,
   prepare(){gum.cancel(true);arrival.stop();shadow(foot,ground,false,true)}
 });
 const meet=network?null:fieldDay({$,state,save,resetInput,notify,native,
   games:[football,shuttle,party,match],doors:[football?.dialog,shuttle?.dialog,party.dialog,$('duelSession')],
   blocked:()=>hall.active||hall.busy||seat||bus.riding||flight.active||swim.active||garage.driving||
     activities.active||reel.active||leaving||state.bike||state.skate,
   launch:[()=>football.league(),()=>shuttle.league(),court=>party.league(court),()=>openDuel(null,false,true)]});
 const bookcase=network?null:gallery({$,state,pocket,paused,save,resetInput,notify,meet,
   together:{football:()=>football.open(true),dispatch:()=>depot.open(true),mailRide:()=>post.open(undefined,true),canteenRush:()=>kitchen.open(true),lantern:()=>lantern.open(true),ascent:()=>ascent.open(true),gala:()=>gala.open(true),shuttle:()=>shuttle.open(true),
     'party:duel':()=>openDuel(null,false,true),'party:basket':()=>party.open('basket',undefined,'pair')},
   blocked:()=>hall.busy||reel.active||leaving});
 $('quickDuel').onclick=()=>openDuel();
 if(freeze){
   for(const id of ['cupFreeze','fcSnap','fcFreezePlay','bfSnap','bfFreezePlay']){
     const b=$(id);if(!b)continue;
     if(id!=='cupFreeze')b.hidden=false;
     b.onclick=freeze.launch;
   }
 }
 const canPace=()=>!paused()&&!reel.active&&!hall.busy&&!seat&&!bus.riding&&!garage.driving&&
   !state.bike&&!state.skate&&!swim.active&&!flight.active;
 const typing=e=>e.composedPath()[0]?.matches?.('input,textarea,select,[contenteditable=true]');
 function startDash(){
   if(grounded&&canPace())dash=dashDuration;
 }
 addEventListener('keydown',e=>{
   if(party.active)return;
   if(lawn?.active||lawn?.dialog.open){if(lawn.keydown(e))e.preventDefault();return}
   if(fair?.dialog.open){if(fair.keydown(e))e.preventDefault();return}
   if(sketch?.dialog.open){if(sketch.keydown(e))e.preventDefault();return}
   if(depot?.active){if(depot.keydown(e))e.preventDefault();return}
   if(football?.active||football?.dialog.open){if(football.keydown(e))e.preventDefault();return}
   if(shuttle?.active||shuttle?.dialog.open){if(shuttle.keydown(e))e.preventDefault();return}
   if(gala?.active||gala?.dialog.open){if(gala.keydown(e))e.preventDefault();return}
   if(ascent?.active||ascent?.dialog.open){if(ascent.keydown(e))e.preventDefault();return}
   if(post?.active||post?.dialog.open){if(post.keydown(e))e.preventDefault();return}
   if(lantern?.active||lantern?.dialog.open){if(lantern.keydown(e))e.preventDefault();return}
   if(watch?.active||watch?.dialog.open){if(watch.keydown(e))e.preventDefault();return}
   if(putting?.active||putting?.dialog.open){if(putting.keydown(e))e.preventDefault();return}
   if(kitchen?.active||kitchen?.dialog.open){if(kitchen.keydown(e))e.preventDefault();return}
   if(nook?.active){if(nook.keydown(e))e.preventDefault();return}
   if(catwalk?.active||catwalk?.dialog.open){if(catwalk.keydown(e))e.preventDefault();return}
   if(fishing?.active||fishing?.dialog.open){if(fishing.keydown(e))e.preventDefault();return}
   if(dorm.dialog.open){if(dorm.keydown(e))e.preventDefault();return}
   if(kite3d?.active){if(kite3d.keydown(e))e.preventDefault();return}
   // Toggle on release only for a bare left Ctrl tap. Never consume browser shortcuts.
   if(e.code==='ControlLeft'){
     if(!e.repeat)ctrlTap=!e.metaKey&&!e.altKey&&!e.shiftKey&&!e.isComposing&&!typing(e)&&canPace();
     return;
   }
   if(!e.repeat)ctrlTap=false;
   if(study.dialog.open||dressing?.dialog.open||e.metaKey||e.ctrlKey||e.altKey||e.isComposing)return;
   if(online?.dialog.open)return;
   if(isShortcut(e)){e.preventDefault();if(!e.repeat)showKeys();return}
   // WKWebView can forward unclaimed printable keys to AppKit. Consume
   // movement and shortcuts before the repeat filter, even during a hold.
   const source=e.composedPath()[0];
   if(source?.isContentEditable||source?.matches?.('input,textarea,select'))return;
   if(/^(Key[A-Z]|Digit[1-8])$/.test(e.code)||
      (!paused()&&(e.code==='Space'||e.code.startsWith('Arrow'))))e.preventDefault();
   if(e.code==='KeyO'&&!e.repeat&&(!paused()||$('panel').open)){
     e.preventDefault();
     if(e.shiftKey&&bookcase)bookcase.open();else party.open();
     return;
   }
   if(kite?.dialog.open){if(kite.keydown(e))e.preventDefault();return}
   if(photo?.dialog.open){if(photo.keydown(e))e.preventDefault();return}
   if(online&&!paused()&&!reel.active&&e.code==='Enter'){
     e.preventDefault();if(!e.repeat)online.open();return;
   }
   if(online&&['KeyJ','KeyL','KeyN','KeyC'].includes(e.code))return;
   if(pocket?.scene.dialog.open)return;
   if(e.code==='KeyN'&&!e.repeat){
     if(pocket.dialog.open)pocket.dialog.close();else if(!paused())pocket.open();return;
   }
   if(pocket?.dialog.open)return;
   if(e.code==='KeyZ'&&!e.repeat){
     e.preventDefault();openDuel();return;
   }
   if(e.code==='KeyU'&&!e.repeat){
     if(!paused()||$('panel').open){e.preventDefault();openStudio()}
     return;
   }
   if(e.code==='KeyC'&&!e.repeat){swap.click();return}
   if(hall.busy)return;
   if(e.repeat)return;
   if(e.code==='KeyX'){
     if(blink.dialog.open)blink.dialog.close();
     else if(!paused()||$('atlas').open||$('panel').open)blink.open();
     return;
   }
   if(e.code==='KeyJ'&&$('journal').open){$('journal').close();return}
   if(/^Digit[1-8]$/.test(e.code)&&!reel.active&&(!paused()||$('panel').open)&&!$('about').open){
     visit(Number(e.code.slice(-1))-1);return;
   }
   if(e.code==='KeyM'&&$('atlas').open&&e.target!==$('poiQuery')){map.close();return}
   if(paused())return;
   if(e.code==='KeyI'&&!hall.active&&!reel.active){$('nameReel').click();return}
   if(e.code==='KeyV'&&nook?.near){nook.open();return}
   if(e.code==='KeyV'&&!hall.active){reel.toggle();return}
   if(reel.active){
     if(e.code==='Escape')reel.toggle();
     if(e.code==='ArrowRight'||e.code==='Space')reel.skip();
     if(e.code==='KeyP')capture();
     return;
   }
   if(e.code==='Escape'){e.preventDefault();if(gum.aiming)gum.cancel();else panel();return}
   if(e.code==='KeyJ'){hall.journal();return}
   if(e.code==='KeyY'){study.open();return}
   if(e.code==='KeyL'){if(!social.chat())hall.journal(3);return}
   if(e.code==='KeyM'){map.open();resetInput();return}
   if(e.code==='KeyR'&&!seat?.activity){gum.start();return}
   if(e.code==='KeyF'){useStreetVehicle();return}
   if(e.code==='KeyH'&&!e.repeat&&catwalk&&!state.bike&&!garage.driving&&!hall.active&&!state.skate){catwalk.closeUp();return}
   if(garage.driving&&e.code==='KeyH'){sounds.horn();return}
   if(garage.driving&&['KeyE','KeyB','KeyK','KeyG'].includes(e.code)){
     notify('按 F 停车下车');return;
   }
   if(e.code==='KeyB')toggleBike();
   if(e.code==='KeyG')toggleFlight();
   if(e.code==='KeyK')toggleSkate();
   if(e.code==='KeyP')capture();
   if(e.code==='KeyH'&&state.bike)sounds.bell();
   if((e.code==='KeyR'||e.code==='KeyT')&&seat?.activity){indoor.act(e.code==='KeyT');return}
   if(e.code==='KeyE'){
     if(interact())return;
     if(seat||closestSeat())rest();
     else if(bus.riding||!$('board').hidden)ride(true);
     else if(social&&!social.chat())talk();
     return;
   }
   if(e.code==='ShiftLeft'||e.code==='ShiftRight')startDash();
   if(e.code==='Space'&&!garage.driving)jump=true;
   keys.add(e.code);
 });
 addEventListener('keyup',e=>{
   if(lawn?.active||lawn?.dialog.open){lawn.keyup(e);return}
   if(football?.active||football?.dialog.open){football.keyup(e);return}
   if(fair?.dialog.open||sketch?.dialog.open||depot?.active||shuttle?.active||shuttle?.dialog.open)return;
   if(gala?.active||gala?.dialog.open){gala.keyup(e);return}
   if(ascent?.active||ascent?.dialog.open){ascent.keyup(e);return}
   if(post?.active||post?.dialog.open){post.keyup(e);return}
   if(lantern?.active||lantern?.dialog.open){lantern.keyup(e);return}
   if(watch?.active||watch?.dialog.open){watch.keyup(e);return}
   if(putting?.active||putting?.dialog.open){putting.keyup(e);return}
   if(kitchen?.active||kitchen?.dialog.open)return;
   if(nook?.active)return;
   if(catwalk?.active||catwalk?.dialog.open){catwalk.keyup(e);return}
   if(fishing?.active||fishing?.dialog.open){fishing.keyup(e);return}
   if(dorm.dialog.open)return;
   if(kite3d?.active){kite3d.keyup(e);return}
   if(kite?.dialog.open){kite.keyup(e);return}
   if(photo?.dialog.open)return;
   if(e.code==='ControlLeft'){
     if(ctrlTap&&!e.isComposing&&!typing(e)&&canPace()){
       walkMode=!walkMode;
       notify(walkMode?'已切换为行走':'已切换为跑步');
     }
     ctrlTap=false;return;
   }
   if(dressing?.dialog.open)return;
   if(e.code==='KeyR')gum.release();
   keys.delete(e.code);
 });
 addEventListener('blur',resetInput);
 addEventListener('pagehide',()=>save());
 document.addEventListener('visibilitychange',()=>{if(document.hidden){save();resetInput()}});
 canvas.oncontextmenu=e=>e.preventDefault();
 function look(dx,dy){
   if(!Number.isFinite(dx)||!Number.isFinite(dy))return;
   const gain=1-.46*gum.blend;
   state.yaw-=dx*.005*gain;
   state.pitch=clamp(state.pitch-dy*.004*gain,-1.02,.69);
   lastDrag=performance.now();
 }
 const contextPrompt='#pairTalk,#talk,#academyUse,#kiteUse,#vehicleUse,#rest,#board';
 // Mouse buttons also work over a floating interaction prompt.
 addEventListener('pointerdown',e=>{
   ctrlTap=false;
   const sight=e.pointerType==='mouse'&&e.button===1;
   if(e.button===2&&e.pointerType==='mouse')return;
   if(phone&&!sight||paused()||reel.active)return;
   if(e.target!==canvas&&(!sight||!e.target.closest?.(contextPrompt)))return;
   if(sight)gum.start(true);
   if(e.target!==canvas&&!gum.sighted)return;
   drag=e;canvas.setPointerCapture(e.pointerId);
 },true);
 addEventListener('contextmenu',e=>{if(e.target.closest?.(contextPrompt))e.preventDefault()});
 // A second button on the same mouse doesn't generate another pointerdown.
 addEventListener('mousedown',e=>{
   if(e.target!==canvas&&!e.target.closest?.(contextPrompt))return;
   if(e.button===2&&canPace()&&!e.ctrlKey&&!e.altKey&&!e.metaKey){
     keys.add('MouseRight');startDash();e.preventDefault();
   }
   if(e.button===1)e.preventDefault();
   if(gum.sighted&&e.button===0){gum.shoot();e.preventDefault()}
 },true);
 addEventListener('mouseup',e=>{
   if(e.button===2)keys.delete('MouseRight');
   if(e.button===1&&gum.sighted)gum.stopSight();
 },true);
 canvas.addEventListener('pointercancel',()=>{keys.delete('MouseRight');dash=0;drag=null;if(gum.aiming)gum.cancel()});
 canvas.addEventListener('lostpointercapture',e=>{if(e.pointerType==='mouse'&&gum.sighted&&!(e.buttons&4))gum.stopSight()});
 canvas.addEventListener('pointermove',e=>{
   if(e.pointerType==='mouse'&&gum.aiming&&!e.buttons)look(e.movementX,e.movementY);
 });
 canvas.onpointermove=e=>{
   if(e.pointerId===drag?.pointerId){
     look(e.clientX-drag.clientX,e.clientY-drag.clientY);drag=e;
   }
 };
 canvas.onlostpointercapture=()=>drag=null;
 canvas.onwheel=e=>{state.zoom=clamp(state.zoom+e.deltaY*.006,2.3,10)};
 const handle=$('stick');
 handle.onpointerdown=e=>{handle.setPointerCapture(e.pointerId);handle.onpointermove(e)};
 handle.onpointermove=e=>{
   if(!handle.hasPointerCapture(e.pointerId))return;
   const b=handle.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2;
   const l=Math.max(40,Math.hypot(x,y));stick.x=x/l;stick.y=-y/l;
   stick.gait=stickGait(Math.hypot(stick.x,stick.y),stick.gait);
   handle.firstChild.style.transform='translate('+stick.x*35+'px,'+(-stick.y*35)+'px)';
 };
 handle.onlostpointercapture=()=>{stick.x=stick.y=0;stick.gait='walk';handle.firstChild.style.transform=''};
 const pressed=(...c)=>Number(c.some(k=>keys.has(k)));
 const dt=1/60;
 function tick(){
   if(hall.busy)return;
   dash=Math.max(0,dash-dt);
   if(kite3d?.active)return;
   if(!drag&&(padMove.u||padMove.v))look(padMove.u*508*dt,padMove.v*377*dt);
   swim.step(dt);
   if(!hall.active){
     garage.tick(dt);gum.tick(dt);
     bus.tick(dt,foot,!garage.driving&&!activities.active&&!flight.active&&!swim.active);
   }
   if(bus.arrived){arrive();return}
   if(bus.riding){
     if(!drag&&performance.now()-lastDrag>1350)state.yaw+=diff(state.yaw,bus.yaw)*.053;
     foot.copy(bus.position);state.pos=[foot.x,foot.z];speed=0;jump=false;
     tickClock(state,dt);
     return;
   }
   const x=clamp(pressed('KeyD','ArrowRight')-pressed('KeyA','ArrowLeft')+stick.x+padMove.x,-1,1);
   const y=clamp(pressed('KeyW','ArrowUp')-pressed('KeyS','ArrowDown')+stick.y+padMove.y,-1,1);
   if(garage.driving){
     speed=garage.drive(dt,x,y,pressed('Space','brake'),pressed('ShiftLeft','ShiftRight')||Math.hypot(stick.x,stick.y)>.94);
     if(!drag&&performance.now()-lastDrag>990&&Math.abs(speed)>.4){
       state.yaw+=diff(state.yaw,state.angle)*.091;
     }
     checkpoint=state.pos=[foot.x,foot.z];checkpointY=foot.y;safe.copy(foot);
     body.setNextKinematicTranslation(v3(foot.x,foot.y+.9,foot.z));world.step();
     if(garage.current.stopping&&Math.abs(speed)<.035){garage.current.stopping=false;getOut()}
     tickClock(state,dt);return;
   }
   if(seat){
     if(Math.hypot(x,y)>.1||jump){
       const yaw=state.yaw,active=seat.activity;
       stand();
       if(active)state.yaw=yaw;
     }
     else {tickClock(state,dt);return}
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
     const boost=pressed('ShiftLeft','ShiftRight');
     if(!amount||swim.active)dash=0;
     const target=swim.active?amount*(boost||Math.hypot(stick.x,stick.y)>.85?3.35:1.94)
       :footTarget(amount,walkMode,boost||dash>0||keys.has('MouseRight'),stick.x||stick.y?stick.gait:null);
     speed=approach(speed,target,dt*(dash>0?42:21));
     direction=amount?state.yaw-Math.atan2(x,y):state.angle;
     state.angle+=diff(state.angle,gum.aiming?state.yaw:direction)*(gum.aiming?.46:.24);
     if(grounded&&jump)vertical=6.6;
     lean=0;
   }
   jump=false;
   const onFoot=!flight.active&&!state.bike&&!state.skate&&!swim.active;
   if(gum.aiming&&flight.active)state.angle+=diff(state.angle,state.yaw)*.44;
   const hop=gum.jumpUpdate(dt,onFoot,grounded,state.bubbleStats!==false);
   if(hop){vertical=hop;fall.reset()}
   if(!onFoot)fall.reset();
   if(!motion){
     vertical=Math.max(-22,vertical-dt*18);
     if(onFoot)vertical=fall.speed(vertical,foot,ground);
     // At walking speed a full downward bias can wedge the capsule against
     // a shallow riser. Keep ground adhesion proportional to forward travel.
     const vy=onFoot&&grounded&&speed>0?Math.max(vertical,-.25*speed):vertical;
     motion=v3(-Math.sin(direction)*speed*dt,vy*dt,-Math.cos(direction)*speed*dt);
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
     if(!state.bike&&!state.skate&&Math.abs(speed)>1&&Math.hypot(delta.x,delta.z)<.002)speed*=.58;
     next.add(delta);
     if(flight.active){
       flight.resolve(next,grounded,delta.y);
       if(flight.active)grounded=false;
       else speed=vertical=lean=0;
     // A sloping beach can support the capsule just below the usual -20 cm
     // cutoff for a few steps before its centre crosses the water boundary.
     }else if(next.y<(atPool()?basin.level:-.32)||grounded&&ground(next.x,next.z,next.y+.5,onFoot&&next.y<0?-.45:-.2)==null){
       if(wet(next.x,next.z)){
         // The capsule can still be touching the bank after its centre
         // clears the edge. Keep the free fall until the surface is reached.
         if(next.y<(atPool()?basin.level:-.935)){
           activities.end();
           if(garage.current)garage.park();
           sounds.splash(swim.enter(next,delta.x/dt,delta.z/dt,Math.min(vertical,delta.y/dt),state.bike||state.skate));
           state.skate=state.bike=false;syncBike();vertical=speed=lean=0;
         }
         grounded=false;
       }else{next.copy(safe);vertical=speed=0;fall.reset()}
     }
   }
   if(swim.active)fall.reset();
   else if(onFoot){
     const impact=fall.step(dt,foot.y,next.y,grounded);
     if(impact)sounds.touchdown(impact);
   }
   const busDelta=next.clone().sub(bus.position).applyAxisAngle(v3(0,1,0),-bus.yaw);
   if(Math.abs(busDelta.x)<1.32&&Math.abs(busDelta.z)<2.76&&Math.abs(busDelta.y)<2.4){
     if(1.32-Math.abs(busDelta.x)<2.76-Math.abs(busDelta.z))busDelta.x=busDelta.x<0?-1.33:1.33;
     else busDelta.z=busDelta.z<0?-2.77:2.77;
     next.copy(bus.position).add(busDelta.applyAxisAngle(v3(0,1,0),bus.yaw));
     speed=0;
   }
   if(state.bike||state.skate){
     // A head-on contact can produce a few millimetres of sideways
     // correction on every tick. Keep the wheels planted until the rider
     // turns or reverses. Do not suppress forward travel up a step.
     const dx=next.x-foot.x,dz=next.z-foot.z,distance=Math.hypot(dx,dz);
     const progress=dx*motion.x+dz*motion.z;
     if(grounded&&speed&&distance<.012&&next.y-foot.y<.02&&progress<.12*(motion.x**2+motion.z**2)){
       next.x=foot.x;next.z=foot.z;speed=footSpeed=0;
     }else{
       footSpeed=Math.min(Math.abs(speed),distance/dt);
       if(footSpeed<Math.abs(speed)*.5)speed=Math.sign(speed)*footSpeed;
     }
   }
   if(grounded&&next.y>=0&&ground(next.x,next.z,next.y+.4)!=null)safe.copy(next);
   foot.copy(next);body.setNextKinematicTranslation(v3(next.x,next.y+.9,next.z));world.step();
   if(hall.active){
     if(grounded&&Math.abs(foot.y-tierHeight(state.interior?.id,foot.z))<.07&&(!atPool()||!wet(foot.x,foot.z))){
       if(state.interior)state.interior.point=[foot.x-plans[state.interior.id].x,foot.z];
       else state.academy=[foot.x-origin,foot.z];
     }
     tickClock(state,dt);
     return;
   }
   state.pos=[foot.x,foot.z];
   const onPath=grounded&&foot.y<8&&!insideOldHall(foot.x,foot.z)&&
     (collegeAt(foot.x,foot.z)?foot.y<.38:outdoors(foot.x,foot.z)||atTaobei(foot.x,foot.z));
   if(onPath||grounded&&roofHeight(foot.y)){
     checkpoint=state.pos;checkpointY=foot.y;
   }
   if(state.bike&&garage.current&&grounded)garage.trackBike();
   const racing=activities.active;
   activities.tick(foot,dt,speed);
   if(racing&&!activities.active)sounds.success();
   tickClock(state,dt);
 }
 let time=0,frames=0,acc=0,saveAt=0,viewHour=state.hour;
 const padMove=connectPads({
   get kite3d(){return kite3d},party,match,paused,notify,network,depot,nook,sketch,
   session:[['football',football],['cats',catwalk],['shuttle',shuttle],['post',post],['books',ascent],['gala',gala],['light',lantern],['cook',kitchen],['putt',putting],['fish',fishing],['lawn',lawn]],
   blocked:()=>leaving||hall.busy||reel.active||settings.dialog.open||watch?.active||!!$('boot')||!!freeze?.open,
   cancel(){if(gum.aiming)gum.cancel();resetInput()}
 });
 const meter=frameMeter($('fps'),canvas,hd);
 const clockwork=renderClock(state,dialogs,canvas,()=>
   catwalk?.active?true:football?.active?football.running:shuttle?.active?true:gala?.active?true:ascent?.active?ascent.game.live||!ascent.ready:post?.active?true:lantern?.active?true:watch?.active?false:putting?.active?putting.busy:kitchen?.active?kitchen.busy:fishing?.active?fishing.busy:lawn?.active?lawn.busy:kite3d?.active?kite3d.busy:
   party.playing||kite?.active||
   reel.active||hall.busy||bus.riding||activities.active||seat?.activity||seat?.rising||
   guide.auto||gum.active||keys.size||stick.x||stick.y||padMove.x||padMove.y||padMove.u||padMove.v||jump||swim.entering||Math.abs(speed)>.025||flight.landing||
   (flight.active?Math.abs(flight.climb)>.01:!grounded&&!swim.active),frame,party,
   ()=>displayHost(false)===document.body&&!party?.active&&!reel.active&&!activities.active&&!hall.busy);
 function frame(now,step,idle,fresh,inDialog,conserve=false){
   if(freeze?.open)return;
   const host=displayHost(inDialog);
   buffer.sample(now,idle||fresh||!host||hall.busy,conserve);
   meter(now,host,buffer.scale,idle,fresh,buffer.capped,conserve);
   if(fresh)frames=0;
   if(compassGame?.active){compassGame.frame();return}
   if(nook?.active){nook.frame();return}
   if(catwalk?.active){catwalk.frame(step,fresh);return}
   if(catwalk&&(match?.active||range?.active||party?.active||lawn?.active||football?.active||shuttle?.active||gala?.active||ascent?.active||
     post?.active||lantern?.active||watch?.active||putting?.active||kitchen?.active||fishing?.active||
     kite3d?.active||reel.active||hall.active))catwalk.pets.hide();
   if(match?.active){sounds.frame(step,time,0,false,true);match.frame(step);return}
   if(lawn?.active){lawn.frame(step,fresh);return}
   if(football?.active){football.frame(step,fresh);return}
   if(shuttle?.active){shuttle.frame(step,fresh);return}
   if(gala?.active){gala.frame(step,fresh);return}
   if(ascent?.active){ascent.frame(step,fresh);return}
   if(post?.active){post.frame(step,fresh);return}
   if(lantern?.active){lantern.frame(step,fresh);return}
   if(watch?.active){watch.frame(step,fresh);return}
   if(putting?.active){putting.frame(step,fresh);return}
   if(kitchen?.active){kitchen.frame(step,fresh);return}
   if(fishing?.active){fishing.frame(step,fresh);return}
   if(kite3d?.active){kite3d.frame(step);return}
   if(range?.active){
     const centre=range.pose(step),day=daylight(state.hour);
     actor.root.visible=peer.root.visible=false;
     shadow(foot,ground,false,true);
     sounds.frame(step,time,0,false,true);
     sky(camera,centre,state.hour,state.weather,time,state.quality,state.frameLimit,state.season);
     update(centre,time,state.hour,[180,260,350][state.quality],state.quality);
     render(scene,camera,state.quality,day,state.weather===2&&state.season!==4);
     range.foreground(day);
     return;
   }
   if(kite?.active){sounds.frame(step,time,0,false,!kite.game||kite.game.finished);kite.frame(step);return}
   if(party.active){
     if(party.game?.kind==='hide'&&party.dialog.dataset.view==='play'){
       party.look.yaw-=padMove.u*2.57*step;
       party.look.pitch=clamp(party.look.pitch+padMove.v*1.68*step,.09,1.1);
     }
     party.frame(now,step);return;
   }
   if(arrival.active&&(garage.driving||paused()||reel.active||hall.busy||seat||bus.riding||state.bike||state.skate||swim.active))arrival.stop();
   if(reel.active){
     if(swim.active||swim.strength)swim.clearWaves();
     const hour=reel.frame(step);
     if(hour!==null){
       viewHour=hour;time+=step;
       actor.root.visible=false;wake(time,0,0);
       shadow(foot,ground,false,true);
       population(camera.position,time,hour,step);
       garage.frame(camera.position,1-daylight(hour),step);
       sounds.frame(step,time,0,false,true);
       sky(camera,camera.position,hour,reel.weather,time,state.quality,state.frameLimit,state.season);
       update(camera.position,time,hour,[590,910,1170][state.quality],state.quality,null,reel.nextEye?.());
       render(scene,camera,state.quality,daylight(hour),reel.weather===2&&state.season!==4);
       frames=0;
       return;
     }
   }
   hall.step?.(step);
   let stepSpeed=0;
   if(!paused()){
     time+=step;acc+=step;
     let travelled=0,ticks=0;
     while(acc>=dt){tick();acc-=dt;travelled+=footSpeed;ticks++}
     flightBlend=T.MathUtils.damp(flightBlend,flight.active?1:0,5,step);
     const walking=!garage.driving&&!state.bike&&!state.skate&&!swim.active&&!flight.active&&!bus.riding&&!seat;
     if(walking)footing.update(foot,state.angle,speed,step,grounded,vertical);
     else footing.reset();
     const supported=grounded||footing.y!=null;
     const strideSpeed=walking&&supported?Math.min(ticks?travelled/ticks:footSpeed,Math.abs(speed)):speed;
     if(walking&&supported)stepSpeed=strideSpeed;
     if(seat?.rising){
       const rise=seat.rising;rise.elapsed+=step;
       sitBlend=rise.from*(1-T.MathUtils.smoothstep(rise.elapsed,0,.445));
       if(!sitBlend)stand();
     }else if(seat)sitBlend=T.MathUtils.damp(sitBlend,1,9,step);
     const yawDelta=diff(actor.root.rotation.y,state.angle);
     const turn=step>.001&&Math.abs(yawDelta)<.72?clamp(yawDelta/step,-3.7,3.7):0;
     if(!garage.driving)actor.animate(step,strideSpeed,state.bike,!supported,lean,Math.max(flightBlend,fall.glide),state.skate,swim.active,pushing,seat?.standing?0:sitBlend,true,turn,vertical,fall.brace);
     if(time-saveAt>8){save();saveAt=time}
   }
   actor.root.position.copy(foot);actor.root.rotation.y=state.angle;
   if(footing.y!=null)actor.root.position.y=footing.y;
   flight.pose?.(actor.root,acc/dt);
   skate(state.skate,paused()?0:step,speed,lean,vertical);
   swim.frame(daylight(state.hour),atPool()?hall.scene:scene);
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
   const focus=actor.root.position.clone().add(v3(0,garage.driving?1.55:bus.riding?2.38:1.28-.29*sitBlend,0));
   // Shift past the right shoulder without letting the camera pivot cross a wall.
   const aim=garage.driving||bus.riding||state.bike||state.skate||hall.active?0:gum.blend;
   if(aim){
     const right=v3(Math.cos(state.yaw),0,-Math.sin(state.yaw));
     const shift=Math.min(.79,.21+.88*camera.aspect)*aim;
     focus.addScaledVector(right,Math.max(0,(cast(focus,right,shift+.12)??shift+.12)-.12));
     focus.y+=.127*aim;
   }
   // Keep the camera ray clear of the lip of the bank while the body dips.
   if(swim.active)focus.y=(atPool()?.74:.36)-.218*settling;
   else if(!hall.active&&!flight.active&&foot.y<0)focus.y=Math.max(.36,focus.y);
   focus.y-=.128*fall.brace;
   const back=v3(Math.sin(state.yaw),0,Math.cos(state.yaw));
   const inside=hall.active||foot.y<2.2&&nearCollege(foot.x,foot.z);
   insideBlend=T.MathUtils.damp(insideBlend,inside?1:0,9,step);
   stairPitch=T.MathUtils.damp(stairPitch,grounded&&!hall.active&&!flight.active&&!garage.driving?stairView(foot,state.yaw):0,8,step);
   const pitch=clamp(stairPitch+(garage.driving?Math.min(state.pitch,.035):state.pitch)-.072*insideBlend-Math.max(flightBlend*.39,fall.glide*.31)-(swim.active?.243+.061*settling-.16*surface:.243*falling),-1.29,swim.active?.044:.69);
   const baseDist=T.MathUtils.lerp(state.zoom,Math.min(4.13,state.zoom),insideBlend)*(1-.33*sitBlend)+(garage.driving?2.64+.042*Math.abs(speed):bus.riding?5:state.bike?1.28:swim.active?1.13*swim.strength*(1.-settling):Math.max(flightBlend,fall.glide)*(1.1+speed*.042));
   const dist=T.MathUtils.lerp(baseDist,Math.min(baseDist,2.68),aim);
   // Keep the car above the instruments, including the rear tyres. If a
   // bay backs onto a wall, let the chase camera rise above the obstruction.
   back.y=Math.tan((garage.driving?.015:.164-.14*aim)-pitch);back.normalize();
   const obstruction=cast(focus,back,dist+.26);
   let zoom=Math.max(.24,Math.min(dist,(obstruction??dist+.26)-.26)),carPitch=pitch;
   if(garage.driving&&zoom<Math.min(5.2,dist)){
     const raised=back.clone();
     for(let a=pitch-.14;a>=-1.33;a-=.14){
       raised.set(Math.sin(state.yaw),Math.tan(.015-a),Math.cos(state.yaw)).normalize();
       const free=Math.min(dist,(cast(focus,raised,dist+.26)??dist+.26)-.26);
       if(free>zoom){back.copy(raised);zoom=free;carPitch=a}
       if(zoom>=Math.min(5.2,dist))break;
     }
   }
   const descentView=fall.camera(focus,back,pitch,dist,zoom,cast,step);
   if(descentView){zoom=descentView.zoom;carPitch=descentView.pitch}
   let walkView;
   const onFoot=!garage.driving&&!bus.riding&&!state.bike&&!state.skate&&!swim.active&&!flight.active&&!seat;
   if(onFoot&&!descentView&&!aim&&!arrival.active&&!entering){
     walkView=wallView.frame(focus,back,state.yaw,pitch,dist,zoom,step);
   }else wallView.reset();
   camera.position.copy(focus).addScaledVector(back,walkView?.zoom??zoom);
   camera.rotation.set(walkView?.pitch??carPitch-(swim.active?.141-.057*settling+.013*surface:falling*.141),walkView?.yaw??state.yaw,0,'YXZ');
   actor.root.visible=!garage.driving&&!bus.riding&&(walkView?walkView.zoom>.65:zoom>2.25-.95*insideBlend);
   if(seat?.activity)indoor.frame(paused()?0:step,sitBlend,camera,cast);
   // Seated hand IK also tilts the neck. Hair needs the final head and shoulder transforms.
   gum.frame(paused()?0:step,daylight(state.hour));
   actor.finishHair();
   const checkingIn=state.academy&&$('episode').open&&$('episode').dataset.office==='true';
   if(hall.active)hall.room.adviser?.frame(paused()&&!$('mentorChat').open&&!checkingIn?0:step,foot,camera,actor.root,hall.busy||paused());
   if(checkingIn)actor.root.visible=false;
   arrival.frame(step,camera);
   wake(time,Math.max(flightBlend,fall.glide)*arrival.wake,speed);
   if(online)population.lawn.kite(online.flying);
   nearby=hall.active?null:population(foot,time,state.hour,paused()?0:step,chat?.partner,
     garage.driving||((state.bike||state.skate)&&Math.abs(speed)>1.1)?{angle:state.angle,speed,car:garage.driving}:null);
   if(!hall.active)garage.frame(foot,1-daylight(state.hour),paused()?0:step);
   const action=hallAction();
   const prompt=action==='football'?'桃园三人足球':action==='shuttle'?'羽毛球 · 前往三号馆':action==='post'?postAt(foot).area+' · 湖畔邮差':action==='fish'?'湖畔垂钓 · '+banks[nearBank(foot)].name:action==='disc'?'大草坪 · 飞盘接力':action==='basket'?(hall.active?'主馆篮球 · 练习与对战':'半场篮球 · 练习与对战'):action==='cards'?'宿舍牌桌 · 斗地主与国标麻将':action==='duel'?'异能对决 · 单机挑战':action==='range'?'射箭场 · 开始打靶':action==='classMeeting'?pocket.scene.label():action==='lostBook'?pocket.forum.near():'';
   showRange(daylight(state.hour));
   gate?.update(foot,time,!hall.active&&!gum.aiming&&!flight.active&&!garage.driving&&!activities.active);
   // The hall owns ordinary prompts, including quests. Only override it
   // while a special activity actually owns the interaction.
   const kitePrompt=action==='kite';
   hall.hint?.(foot,time,prompt||kitePrompt?'':action);
   study.frame();
   $('kiteUse').hidden=!kitePrompt;
   if(prompt){if($('academyLabel').textContent!==prompt)$('academyLabel').textContent=prompt;$('academyUse').hidden=false}
   else if(network)$('academyUse').hidden=true;
   if(frames%6===0&&!paused())pocket?.tick();
   hall.frame?.(foot,time,seat,garage.driving||bus.riding||activities.active,frames);
   candidate=seat||(!action&&closestSeat());
   if(action)$('board').hidden=true;
   $('rest').hidden=!candidate;
   if(candidate){
     const label=seat?(seat.standing?'离开':'起身'):(candidate.lakeCourt?'坐下看湖':seatLabels[candidate.activity]||'坐下');
     if($('restLabel').textContent!==label)$('restLabel').textContent=label;
     if($('rest').getAttribute('aria-pressed')!==String(!!seat))$('rest').setAttribute('aria-pressed',String(!!seat));
   }
   roadHud.frame(!gum.aiming&&canTake()&&!action&&!candidate&&$('board').hidden);
   $('talk').hidden=!!network||gum.aiming||garage.driving||!$('vehicleUse').hidden||!!action||!!candidate||!nearby||!grounded||bus.riding||!$('board').hidden||state.skate||state.bike||flight.active||swim.active;
   (hall.active?hall.room.shadow:shadow)(foot,ground,state.bike,garage.driving||bus.riding||swim.active||!!seat);
   sounds.frame(step,time,Math.abs(speed),grounded||footing.y!=null,paused(),swim.active,stepSpeed>0&&actor.landed,fall.glide,garage.driving?garage.current:null,state,stepSpeed);
   const eyeAnchor=flight.active?actor.root.position:foot;
   if(!hall.active)sky(camera,eyeAnchor,state.hour,state.weather,time,state.quality,idle?15:conserve?30:state.frameLimit,state.season);
   printSnow(foot,time,state,grounded&&!garage.driving&&!hall.active&&!seat&&!bus.riding&&!swim.active&&!flight.active,daylight(state.hour));
   viewHour=state.hour;
   $('sun').style.display=daylight(viewHour)>.5?'':'none';
   $('moon').style.display=daylight(viewHour)>.5?'none':'';
   const altitude=T.MathUtils.smoothstep(foot.y,8,110);
   if(hall.active)hall.room.update(paused()?0:step,state,daylight(viewHour));
   else update(eyeAnchor,time,state.hour,[280,510,815][state.quality]+altitude*400,state.quality,
     flight.active?flight:null,null,{distance:actor.root.visible&&!bus.riding?zoom:0});
   if(nook){
     const suite=hall.active&&state.interior?.id==='suite';
     const near=suite&&!paused()&&!hall.busy&&Math.hypot(foot.x-plans.suite.x+1.17,foot.z-1.31)<1.23;
     nook.inSuite(suite?hall.room.scene:null,!(seat?.activity==='study'),near);
   }
   social?.frame(foot,time,camera,paused()?0:step);
   pocket?.scene.frame(now*.001);pocket?.forum.frame(time);
   online?.frame(now,step,camera,1-daylight(viewHour),{
     car:garage.driving?garage.current:null,bus:bus.riding,speed,lean,flight:flight.active,air:!grounded,
     swim:swim.active,push:pushing,glide:Math.max(flightBlend,fall.glide),sit:sitBlend,rise:vertical,paused:paused()
   });
   catwalk?.pets.frame(paused()?0:step,!hall.active&&!hall.busy&&!reel.active&&!bus.riding&&!garage.driving&&
     !flight.active&&!swim.active&&!activities.active&&!state.bike&&!state.skate&&!seat&&!$('handset')?.open);
   const view=hall.active&&$('mentorChat').open?hall.room.adviser.portrait:(pocket?.scene.view(camera)||social?.view(camera)||hall.view?.(camera)||camera);
   render(hall.scene,view,state.quality,daylight(state.hour),!hall.active&&state.weather===2&&state.season!==4);
   if(blink.dialog.open)arrival.prime(renderer,camera,hall.scene,state.quality);
   if(frames%5===0){
     if(hall.active)hall.draw(foot);else map.update(foot.y);
     $('clock').textContent=clock(state.hour);
     $('kmh').textContent=Math.round((state.bike||state.skate?footSpeed:Math.abs(speed))*3.6);
   }
   frames++;
 }
 if(!phone)await stage('正在绘制校园',.985);
 if(location.hash==='#qa'||location.hash==='#title-qa'||window.smokeTest)window.qa={online,gum,garage,actor,fall,guide,population,get velocity(){return speed},clear,cast,sounds,stepGround,peer,social,blink,arrival,resolveLanding,hd,reel,visit,state,hall,indoor,enterHall,enterRoom,seats,foot,teleport,places,renderer,ground,scene,world,camera,keys,tick,bus,flight,swim,overWater,kite,photo,get kite3d(){return kite3d}};
 if(window.qa)Object.assign(window.qa,{range,party,duel:match,dorm,lawn,fishing,kitchen,putting,watch,lantern,post,ascent,gala,shuttle,depot,catwalk,nook,sketch,fair,football,meet,compassGame});
 if(phone)await phone.connect({canvas,renderer,state,notify,save,resize,clockwork,reel,paused,resetInput,look,
   setDrag(e){drag=e;lastDrag=performance.now()}});
 if(hd){
   hd.observe(reason=>{
     if(reason){
       settings.preferences.change({textures:0});
       settings.materials(hd.astc,reason);notify(reason);
     }
     syncOptions();
     if(readyToSave)clockwork.redraw();
   });
   settings.materials(hd.astc);
   hd.setEnabled(device.textures===1&&window.materialPack!==false);
   syncOptions();
 }
 clockwork.start();readyToSave=true;
 if(!phone)runProgress('欢迎来到九龙湖',1);
 $('boot').remove();
 if(phone)phone.ready(()=>{if(nook?.active)nook.refresh()});
 if(session?.activities)bookcase?.open();
}
main().catch(e=>{network?.close();console.error(e);if(phone){phone.fail(e);return}$('boot').textContent='加载失败：'+e.message;
 if(session){const b=document.createElement('button');b.textContent='返回标题';b.className='action';b.onclick=()=>location.reload();$('boot').append(b)}})
}
