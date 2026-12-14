import geo from '../references/map-data.geojson';
export const $=s=>document.getElementById(s);
export const places=[
 ['李文正图书馆',6,119,.059],['至善亭',-18,-278,.07],['纪忠楼',-353,134,0],['九龙湖体育馆',710,192,0],
 ['南门',34,678,Math.PI],['焦廷标馆',630,-25,0],['梅园',571,408,-1.51],['桃园',511,-158,-Math.PI/2],['橘园',-574,565,.03],
 ['人文社科科研楼',-329,-185,-.65],['教学区',402,85,.06],['橘园田径场',-380,698,Math.PI],['东门',972,68,-Math.PI/2],
 ['九曲桥',-182,-54,Math.PI-.4]
];
export function project([x,y]){return [(x-118.814083615)*94500,(31.88984205-y)*110900]}
export const roads=geo.features.filter(f=>f.properties.kind==='road').map(f=>f.geometry.coordinates.map(project));
const pathTest=document.createElement('canvas').getContext('2d');
const solids=new Path2D(),boundary=new Path2D();
for(const {geometry,properties} of geo.features){
  if(!['campus','building','construction'].includes(properties.kind))continue;
  const path=properties.kind==='campus'?boundary:solids;
  for(const polygon of geometry.type==='Polygon'?[geometry.coordinates]:geometry.coordinates){
    const ring=polygon[0].map(project);
    if(ring.reduce((s,[x,z],i)=>i?s+ring[i-1][0]*z-ring[i-1][1]*x:s,0)<0)ring.reverse();
    path.moveTo(...ring[0]);
    for(const pt of ring.slice(1))path.lineTo(...pt);
    path.closePath();
  }
}
export function outdoors(x,z){
  return pathTest.isPointInPath(boundary,x,z)&&!pathTest.isPointInPath(solids,x,z);
}
const X=940,Y=780;
function paint(){
 const map=document.createElement('canvas');
 map.width=4320;map.height=3480;
 const c=map.getContext('2d');
 c.fillStyle='#ced6bf';c.fillRect(0,0,map.width,map.height);
 c.scale(2,2);c.translate(X,Y);
 function path(coords){
   for(const [i,pt] of coords.entries()){
     const [x,z]=project(pt);
     if(!i)c.moveTo(x,z);else c.lineTo(x,z);
   }
 }
 for(const [kind,color] of Object.entries({campus:'#acc8a0',water:'#73b6c2',road:'#fff9df',running_track:'#c47e65',pitch:'#649c7f',construction:'#d7caab',building:'#e6e3cd'})){
   for(const {geometry:g,properties:p} of geo.features){
     if(p.kind!==kind)continue;
     c.beginPath();
     if(g.type==='LineString'){
       path(g.coordinates);c.strokeStyle=color;c.lineWidth=9;c.lineCap='round';c.lineJoin='round';c.stroke();
     }else{
       const polygons=g.type==='MultiPolygon'?g.coordinates:[g.coordinates];
       for(const poly of polygons)for(const ring of poly){path(ring);c.closePath()}
       c.fillStyle=color;c.fill('evenodd');c.lineWidth=kind==='campus'?4:1.6;c.strokeStyle=kind==='water'?'#589aa5':'#728c78';c.stroke();
     }
   }
 }
 return map;
}

export function setupMap(state,teleport,notify){
 const map=paint();
 const mini=$('mini').getContext('2d'),big=$('large').getContext('2d');
 function avatar(c,x,z,yaw,size){
   c.save();c.translate(x,z);c.rotate(-yaw);c.scale(size,size);c.beginPath();c.moveTo(0,-1);c.lineTo(.72,.8);c.lineTo(0,.52);c.lineTo(-.72,.8);c.closePath();
   c.strokeStyle='#fff';c.lineWidth=.19;c.stroke();c.fillStyle='#154d52';c.fill();c.restore();
 }
 function mark(c,x,y,r){
   c.fillStyle='#e95731';c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();c.lineWidth=4;c.strokeStyle='#fff';c.stroke();
 }
 function draw(){
   $('album').textContent='校园留影  '+state.album.length+' / '+places.length;
   const [x,z]=state.pos;
   big.drawImage(map,0,0,2160,1740);
   big.font='bold 35px system-ui';big.textAlign='center';big.lineWidth=9;big.lineJoin='round';
   for(const [name,u,v] of places){
     big.strokeStyle='#fbf9ed';big.fillStyle='#153331';
     big.strokeText(name,X+u,Y+v-32);big.fillText(name,X+u,Y+v-32);
     if(state.album.includes(name))mark(big,X+u,Y+v,15);
     else big.fillRect(X+u-6,Y+v-6,12,12);
   }
   avatar(big,X+x,Y+z,state.yaw,28);
   if(state.pin)mark(big,X+state.pin[1],Y+state.pin[2],15);
   $('selection').textContent=state.pin?.[0]||'当前位置';
   $('travel').disabled=$('unmark').disabled=!state.pin;
   $('travel').hidden=$('unmark').hidden=!state.pin;
   for(const el of $('places').children){
     el.classList.toggle('active',el.textContent===state.pin?.[0]);
     el.classList.toggle('visited',state.album.includes(el.textContent));
   }
 }
 function choose(pin){state.pin=pin;draw()}
 for(const place of places){
   const b=document.createElement('button');b.textContent=place[0];b.onclick=()=>choose(place);$('places').append(b);
 }
 $('large').onclick=e=>{
   const r=e.target.getBoundingClientRect(),u=(e.clientX-r.left)/r.width*2160-X,v=(e.clientY-r.top)/r.height*1740-Y;
   choose(places.find(([,x,z])=>Math.hypot(x-u,z-v-17)<65)||['自定义标记',u,v,0]);
 };
 $('unmark').onclick=()=>choose(null);
 $('travel').onclick=()=>{
   if(!state.pin)return;
   const pin=state.pin;
   if(teleport(pin)){choose(null);$('atlas').close();notify(pin[0])}
   else $('selection').textContent='此处无法落脚';
 };
 const open=()=>{draw();$('atlas').showModal()};
 $('radar').onclick=open;
 $('mapOpen').onclick=()=>{$('panel').close();open()};
 return {
   open,update(){
     const [x,z]=state.pos;
     mini.fillStyle='#ced6bf';mini.fillRect(0,0,360,360);
     mini.drawImage(map,(X+x-112)*2,(Y+z-112)*2,448,448,0,0,360,360);
     avatar(mini,180,180,state.yaw,24);
     let best=Infinity,name='九龙湖校区';
     for(const [n,u,v] of places){
       const d=Math.hypot(x-u,z-v);
       if(d<best&&d<205){best=d;name=n}
     }
     for(const poi of geo.features){
       if(poi.properties.kind!=='building'||/配套用房|门房/.test(poi.properties.name))continue;
       const [a,b]=project(poi.geometry.coordinates[0][0]);
       const d=Math.hypot(x-a,z-b);
       if(d<best-18 && d<78){best=d;name=poi.properties.name.split(' ·')[0]}
     }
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
