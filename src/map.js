import {outdoorCourt} from './court-sites.js';
import {office,officeEntry,officeFootprints,drawOffice} from './office-plan.js';
import {galleryFootprint,drawPond,pondMap} from './east-bank.js';
import {courtPin,courtDistrict,signV,kitePin} from './library-plan.js';
import {mapFont} from './settings/map-font.js';
import {atlasMotion,paperRect,clearPulse,pulse,selectTab} from './interface-motion.js';
import {compact} from './web-bridge.js';
import {diningArea,diningPlaza,diningArcade} from './taobei-plan.js';
import {rideSheet} from './ride-ui.js';
import {autumnPlaces,drawAutumn} from './autumn-plan.js';
import {drawStoneCourt,onStoneCourt} from './stone-court-plan.js';
import {bridgePin,bridgeWalk} from './lake-bridge.js';
import {peachPlaces,peachMatch,drawCourt,districtAt} from './taoyuan-plan.js';
import {drawLab,lab,labFootprints} from './engineering.js';
import {drawAxis} from './axis-garden.js';
import geo from '../references/map-data.geojson';
import {gatePlaces} from './gates.js';
import {routes} from './routes.js';
import {courtLocations} from './academics.js';
import {destinations,termMatch,newDoorPins} from './term-plan.js';
import {rangePin} from './range/plan.js';
export const $=s=>document.getElementById(s);
export const places=[
 ['李文正图书馆',6,119,.059],['至善亭',-18,-278,.07],['纪忠楼',-353,134,0],['九龙湖体育馆',710,192,0],
 ['南门',43.7,770,.063],['焦廷标馆',630,-25,0],['梅园',571,408,-1.51],['桃园',511,-158,-Math.PI/2],['橘园',-574,565,.03],
 ['人文社科科研楼',-329,-185,-.65],['教学区',402,85,.06],['橘园田径场',-380,698,Math.PI],gatePlaces[0],
 bridgePin,...gatePlaces.slice(1),
 courtPin('中央大草坪',0,signV+11.72),kitePin,['游泳馆',777,-14,0],['大学生活动中心',650,-140,Math.PI],
 destinations.teaching,['教学楼8',449,-135,Math.PI],officeEntry,
 ['计算机楼',-15,435,Math.PI/2],['电子电工实验楼',66,462,-Math.PI/2],['田家炳楼',328,514,0],
 ['梅园食堂',664.1,445.2,.042],['橘园食堂',-558.5,566.5,.063],['桃园食堂',598.1,-129.5,-.63],
 diningPlaza,['兰园',514,-547,-Math.PI/2],['东门快递服务中心',558,222,-Math.PI/2],
 ['九龙湖宾馆',-697,-462,0],['图书馆北',-50,-121,Math.PI],...courtLocations,
 ['桃园1A',765.5,-113,.063],['梅园1A',640,659,.064],['橘园1A',-536.12,731.1,.075],
 ['社科楼湖畔阅读区',-326.5,-269.8,.063],['焦廷标馆剧场',666.9,-32.3,.056],
 ['体育馆南广场',713.35,172,.064],['软件楼',-68.9,492.48,.07],...peachPlaces,destinations.welcome,destinations.dorm,...autumnPlaces,
 ...newDoorPins,rangePin
];
export function project([x,y]){return [(x-118.814083615)*94500,(31.88984205-y)*110900]}
export const roads=geo.features.filter(f=>f.properties.kind==='road').map(f=>f.geometry.coordinates.map(project));
const pathTest=document.createElement('canvas').getContext('2d');
const solids=new Path2D(),boundary=new Path2D();
for(const {geometry,properties} of geo.features){
  if(!['campus','building','construction'].includes(properties.kind))continue;
  if(properties.name===lab||properties.name===galleryFootprint||properties.name===office)continue;
  const path=properties.kind==='campus'?boundary:solids;
  for(const polygon of geometry.type==='Polygon'?[geometry.coordinates]:geometry.coordinates){
    const ring=polygon[0].map(project);
    if(ring.reduce((s,[x,z],i)=>i?s+ring[i-1][0]*z-ring[i-1][1]*x:s,0)<0)ring.reverse();
    path.moveTo(...ring[0]);
    for(const pt of ring.slice(1))path.lineTo(...pt);
    path.closePath();
  }
}
for(const polygon of [...labFootprints,...officeFootprints]){
  solids.moveTo(...polygon[0]);
  for(const p of polygon.slice(1))solids.lineTo(...p);
  solids.closePath();
}
export const southPlaza={x:42.75,z:755,width:122,depth:62};
export function onCampus(x,z){
  const u=x-southPlaza.x,v=z-southPlaza.z;
  return pathTest.isPointInPath(boundary,x,z)||
    (Math.abs(u*Math.cos(.063)-v*Math.sin(.063))<southPlaza.width/2&&
     Math.abs(u*Math.sin(.063)+v*Math.cos(.063))<southPlaza.depth/2);
}
export function outdoors(x,z){
  return onCampus(x,z)&&(diningArcade(x,z)||!pathTest.isPointInPath(solids,x,z));
}
const X=940,Y=780;
function paint(){
 const map=document.createElement('canvas');
 const dpi=compact?1:2;
 map.width=2160*dpi;map.height=1740*dpi;
 const c=map.getContext('2d');
 c.fillStyle='#ced6bf';c.fillRect(0,0,map.width,map.height);
 c.scale(dpi,dpi);c.translate(X,Y);
 function path(coords,water=false){
   for(const [i,pt] of coords.entries()){
     const [x,z]=water?pondMap(...project(pt)):project(pt);
     if(!i)c.moveTo(x,z);else c.lineTo(x,z);
   }
 }
 for(const [kind,color] of Object.entries({campus:'#acc8a0',water:'#73b6c2',road:'#fff9df',running_track:'#c47e65',pitch:'#649c7f',construction:'#d7caab',building:'#e6e3cd'})){
   for(const {geometry:g,properties:p} of geo.features){
     if(p.kind!==kind||p.name===lab||p.name===galleryFootprint||p.name===office)continue;
     c.beginPath();
     if(g.type==='LineString'){
       path(g.coordinates);c.strokeStyle=color;c.lineWidth=9;c.lineCap='round';c.lineJoin='round';c.stroke();
     }else{
       const polygons=g.type==='MultiPolygon'?g.coordinates:[g.coordinates];
       for(const poly of polygons)for(const ring of poly){path(ring,kind==='water');c.closePath()}
       c.fillStyle=color;c.fill('evenodd');c.lineWidth=kind==='campus'?4:1.6;c.strokeStyle=kind==='water'?'#589aa5':'#728c78';c.stroke();
     }
   }
 }
 c.save();c.translate(southPlaza.x,southPlaza.z);c.rotate(-.063);
 c.fillStyle='#e6e3cd';c.fillRect(-southPlaza.width/2,-16,southPlaza.width,47);
 c.fillStyle='#79796e';c.fillRect(-8,-20,16,3);
 for(const d of [-1,1])c.fillRect(23*d-3,-22,6,6);
 c.restore();
 drawLab(c);
 drawAxis(c);
 drawPond(c);
 drawOffice(c);
 drawCourt(c);
 drawAutumn(c,bridgeWalk);drawStoneCourt(c);
 return map;
}

export function setupMap(state,teleport,notify,bus,takeTrip,social){
 const map=paint(),cycling=rideSheet(map,draw,notify);
 const mini=$('mini').getContext('2d'),big=$('large').getContext('2d');
 const atlas=$('atlas'),paper=atlasMotion(atlas,big.canvas);
 let tab='landmarks',line=1,from=0,to=1,visible=[],hits=[];
 const distance=(x,z)=>Math.hypot(x-state.pos[0],z-state.pos[1]);
 const isGate=name=>name.endsWith('门');
 function labels(points){
   const boxes=[];
   hits=[];
   big.font='bold 38px '+mapFont();big.textAlign='center';big.lineWidth=10;big.lineJoin='round';
   for(const [name,x,z,index] of points){
     const u=X+x,v=Y+z,half=big.measureText(name).width*.5+12;
     const tx=Math.max(half,Math.min(2160-half,u));
     const row=[-38,61,-88,112].find(d=>{
       const y=v+d;
       return y>40&&y<1725&&!boxes.some(([a,b,w])=>Math.abs(tx-a)<half+w&&Math.abs(y-b)<53)
         &&!points.some(([,px,pz])=>Math.abs(tx-X-px)<half+12&&Math.abs(y-13-Y-pz)<35);
     });
     hits.push({u,v,index,tx,y:v+row-14,half});
     if(row===undefined)continue;
     boxes.push([tx,v+row,half]);
     big.strokeStyle='#fafff6';big.fillStyle=isGate(name)?'#984015':'#153331';
     big.strokeText(name,tx,v+row);big.fillText(name,tx,v+row);
   }
 }
 function drawLine(){
   const route=routes[line];
   const path=bus.fleet[line].track.getPoints(route.path.length*6);
   big.beginPath();for(const p of path)big.lineTo(X+p.x,Y+p.z);
   big.strokeStyle='#fff';big.lineWidth=22;big.stroke();big.strokeStyle=route.color;big.lineWidth=13;big.stroke();
   labels(route.stops.map(({label,x,z},i)=>[label,x,z,i]));
   route.stops.forEach(({x,z},i)=>{
     big.beginPath();big.arc(x+X,z+Y,i===to||i===from?23:14,0,2*Math.PI);
     big.fillStyle=i===from?'#086554':i===to?'#f8552c':'white';big.fill();big.strokeStyle=i===to||i===from?'white':route.color;big.lineWidth=7;big.stroke();
     const button=$('stopList').children[i];button.disabled=i===from;
     button.classList.toggle('active',i===to);button.dataset.note=i===from?'上车':i===to?'下车':'';
   });
   $('tripTitle').textContent='乘车到 '+route.stops[to].label;
 }
 function station(index){
   if(index===from)return;
   to=index;draw();$('stopList').children[to].scrollIntoView({block:'nearest'});
 }
 function timetable(){
   const stops=routes[line].stops;
   $('lineChoice').value=String(line);
   from=stops.reduce((best,s,i)=>distance(s.x,s.z)<distance(stops[best].x,stops[best].z)?i:best,0);
   to=from===stops.length-1?0:stops.length-1;
   $('startStop').replaceChildren();$('stopList').replaceChildren();
   stops.forEach(({label},i)=>{
     $('startStop').add(new Option(label,i));
     const b=document.createElement('button');b.textContent=label;b.onclick=()=>station(i);$('stopList').append(b);
   });
   $('startStop').value=String(from);
 }
 routes.forEach((r,i)=>$('lineChoice').add(new Option(r.number+'  '+r.name+' · '+r.stops.length+' 站',i)));
 $('lineChoice').onchange=e=>{line=Number(e.target.value);timetable();draw()};
 $('startStop').onchange=e=>{from=Number(e.target.value);if(to===from)to=(from+1)%routes[line].stops.length;draw()};
 $('takeLine').onclick=()=>{if(takeTrip({line,from,to}))$('atlas').close()};
 function mode(id){
   clearPulse(big.canvas);
   tab=id;
   selectTab(atlas.querySelector('.map-tabs'),$(tab));
   $('trip').hidden=tab!=='transit';$('discover').hidden=tab==='transit'||tab==='cycleTab';$('cycleTrip').hidden=tab!=='cycleTab';
   $('poiQuery').value='';$('places').scrollTop=0;
   if(tab==='transit')timetable();
   draw();
 }
 for(const id of ['landmarks','gateTab','transit','cycleTab'])$(id).onclick=()=>mode(id);
 $('poiQuery').oninput=()=>{draw();$('places').scrollTop=0};
 $('poiQuery').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&visible.length)choose(visible[0])};
 function avatar(c,x,z,yaw,size){
   c.save();c.translate(x,z);c.rotate(-yaw);c.scale(size,size);c.beginPath();c.moveTo(0,-1);c.lineTo(.72,.8);c.lineTo(0,.52);c.lineTo(-.72,.8);c.closePath();
   c.strokeStyle='#fff';c.lineWidth=.19;c.stroke();c.fillStyle='#154d52';c.fill();c.restore();
 }
 function mark(c,x,y,r){
   c.fillStyle='#e95731';c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();c.lineWidth=4;c.strokeStyle='#fff';c.stroke();
 }
 function partnerDot(c,x,z,r,who=''){
   c.save();c.beginPath();c.arc(x,z,r,0,Math.PI*2);
   c.fillStyle='#a13559';c.fill();c.strokeStyle='#fff0d7';c.lineWidth=r*.26;c.stroke();
   if(who){c.font='bold 35px '+mapFont();c.textAlign='center';c.lineWidth=11;c.lineJoin='round';c.strokeText(who,x,z-33);c.fillText(who,x,z-33)}
   c.restore()
 }
 function draw(){
   $('album').textContent='校园留影  '+state.album.length+' / '+places.length;
   const [x,z]=state.pos;
   if(tab==='cycleTab'){cycling.paint(big);return}
   big.drawImage(map,0,0,2160,1740);
   if(tab==='transit'){drawLine();return}
   visible=[];
   const query=$('poiQuery').value.trim();
   places.forEach((place,i)=>{
     const [name,u,v]=place,button=$('places').children[i];
     button.hidden=tab==='gateTab'&&!isGate(name)||(!termMatch(name,query)&&!peachMatch(name,query));
     button.dataset.note=Math.round(distance(u,v))+' m';
     if(!button.hidden)visible.push(place);
   });
   const companion=social?.marker();
   if(companion){
     fellow.textContent=companion[0];
     fellow.hidden=tab!=='landmarks'||!['主角 同学 同行 好友',companion[0]].some(s=>s.includes(query));
     fellow.dataset.note=Math.round(distance(companion[1],companion[2]))+' m';
     if(!fellow.hidden)visible.push(companion);
   }
   $('noPlaces').hidden=visible.length>0;
   labels(visible.map((place,i)=>[...place.slice(0,3),i]));
   for(const [name,u,v] of visible){
     if(state.album.includes(name))mark(big,X+u,Y+v,15);
     else {big.fillStyle=isGate(name)?'#a3421b':'#184743';big.fillRect(X+u-10,Y+v-10,20,20)}
   }
   avatar(big,X+x,Y+z,state.yaw,28);
   if(companion&&!fellow.hidden)partnerDot(big,X+companion[1],Y+companion[2],19);
   if(state.pin)mark(big,X+state.pin[1],Y+state.pin[2],15);
   $('selection').textContent=state.pin?.[0]||'当前位置';
   $('travel').disabled=$('unmark').disabled=!state.pin;
   $('travel').hidden=$('unmark').hidden=!state.pin;
   for(const el of $('places').children){
     el.classList.toggle('active',el.textContent===state.pin?.[0]);
     el.classList.toggle('visited',state.album.includes(el.textContent));
   }
 }
 function choose(pin){
   paper.finish();state.pin=pin;draw();
   if(!pin){clearPulse(big.canvas);return}
   const r=paperRect(big.canvas);
   pulse(big.canvas,r,(X+pin[1])*r.scale,(Y+pin[2])*r.scale);
 }
 for(const place of places){
   const b=document.createElement('button');b.textContent=place[0];b.onclick=()=>choose(place);$('places').append(b);
 }
 const fellow=document.createElement('button');fellow.id='partnerPlace';
 if(social){fellow.onclick=()=>choose(social.marker());$('places').append(fellow)}
 $('large').onclick=e=>{
   const r=paperRect(e.target);
   const x=(e.clientX-r.left)/r.scale,y=(e.clientY-r.top)/r.scale;
   if(x<0||y<0||x>2160||y>1740)return;
   if(tab==='cycleTab'){cycling.pick(x,y);return}
   const hit=hits.find(h=>Math.abs(h.tx-x)<h.half&&Math.abs(h.y-y)<27)||
     hits.filter(h=>Math.hypot(h.u-x,h.v-y)<58).sort((a,b)=>Math.hypot(a.u-x,a.v-y)-Math.hypot(b.u-x,b.v-y))[0];
   if(tab==='transit'){if(hit)station(hit.index);return}
   choose(hit?visible[hit.index]:['自定义标记',x-X,y-Y,0]);
   if(hit)$('places').querySelector('.active')?.scrollIntoView({block:'nearest'});
 };
 $('unmark').onclick=()=>choose(null);
 $('travel').onclick=()=>{
   if(!state.pin)return;
   const pin=state.pin;
   if(teleport(pin)){choose(null);$('atlas').close();notify(pin[0])}
   else $('selection').textContent='此处无法落脚';
 };
 const open=(tab='landmarks')=>{mode(tab);atlas.showModal();paper.open()};
 $('radar').onclick=()=>open();
 $('mapOpen').onclick=()=>{$('panel').close();open()};
 return {
   draw,bindRide:cycling.bind,sheet:map,onCampus,match:(name,q)=>termMatch(name,q)||peachMatch(name,q),
   open,close:paper.close,update(height=0){
     const [x,z]=state.pos;
     mini.fillStyle='#ced6bf';mini.fillRect(0,0,360,360);
     const dpi=map.width/2160;
     mini.drawImage(map,(X+x-112)*dpi,(Y+z-112)*dpi,224*dpi,224*dpi,0,0,360,360);
     cycling.mini(mini,x,z);
     for(const {line,bus:vehicle} of bus.fleet){
       const u=180+(vehicle.position.x-x)*360/224,v=180+(vehicle.position.z-z)*360/224;
       if(Math.hypot(u-180,v-180)>165)continue;
       mini.beginPath();mini.arc(u,v,13,0,Math.PI*2);mini.fillStyle=line.color;mini.fill();
       mini.strokeStyle='white';mini.lineWidth=3;mini.stroke();
     }
     if(social){
       const [,u,v]=social.marker(),dx=(u-x)*360/224,dz=(v-z)*360/224;
       if(Math.hypot(dx,dz)<170)partnerDot(mini,180+dx,180+dz,10);
     }
     avatar(mini,180,180,state.yaw,24);
     let best=Infinity,name='九龙湖校区';
     for(const [n,u,v] of places){
       const d=Math.hypot(x-u,z-v);
       if(d<best&&d<205){
         best=d;
         name=diningArea(n,d,height,innerWidth<520);
       }
     }
     for(const poi of geo.features){
       if(poi.properties.kind!=='building'||/配套用房|门房/.test(poi.properties.name))continue;
       const [a,b]=project(poi.geometry.coordinates[0][0]);
       const d=Math.hypot(x-a,z-b);
       if(d<best-18 && d<78){best=d;name=poi.properties.name.split(' ·')[0]}
     }
     name=onStoneCourt(x,z)?'湖畔石坪':outdoorCourt(x,z)?.label||courtDistrict(x,z)||districtAt(x,z)||name;
     if($('area').textContent!==name)$('area').textContent=name;
     if(state.pin){
       const [label,u,v]=state.pin,d=Math.hypot(u-x,v-z),f=Math.min(1.6,154/Math.max(1,d));
       mark(mini,180+f*(u-x),180+f*(v-z),11);
       $('distance').textContent=label+'  '+Math.round(d)+' m';
       if(d<5){notify('已到达 · '+label);state.pin=null}
     }
     $('target').hidden=!state.pin;
   }
 };
}
