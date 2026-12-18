import {mapFont} from './settings/map-font.js';
import css from './ride.css';
import {lakeRide as route} from './lake-ride.js';

const $=id=>document.getElementById(id);
const two=n=>String(n).padStart(2,'0');
const kms=n=>(n/1000).toFixed(2)+' km';
const metres=n=>n>=1000?kms(n):Math.max(0,Math.round(n))+' m';
const stops=route.stops;

export function installRide(){
 const style=document.createElement('style');style.textContent=css;document.head.append(style);
 $('transit').insertAdjacentHTML('afterend','<button id="cycleTab" aria-pressed="false"><i data-lucide="bike"></i>骑行</button>');
 $('trip').insertAdjacentHTML('afterend',`
 <section id="cycleTrip" aria-label="骑行路线" hidden>
   <div class="cycleHead"><span>从桃园到湖畔</span><small>${kms(route.length)}　约 5 分钟</small></div>
   <div id="cycleStops" role="group" aria-label="选择出发站"></div>
   <p>选择一站开始自动骑行。拖动环视，按方向键或推动摇杆接管。</p>
   <button id="cycleStart" class="primary"><i data-lucide="bike"></i><span id="cycleAction"></span></button>
 </section>`);
 $('ride').insertAdjacentHTML('afterend',`
 <div id="cycleGuide" hidden>
   <div id="cycleLabel"><small id="cycleCounter"></small><strong id="cycleNext"></strong></div>
   <button id="cycleAuto" type="button"></button>
   <button id="cycleEnd" title="结束导航" aria-label="结束导航"><i data-lucide="x"></i></button>
   <div class="cycleTrack"><div id="cycleBar"></div></div>
 </div>`);
}

function track(g,project,width,progress=null){
 g.save();
 g.lineJoin='round';g.lineCap='round';
 const line=(stop,color,w)=>{
   g.beginPath();
   for(const p of route.path){
     if(p.m>stop)break;
     g.lineTo(...project(p));
   }
   g.lineWidth=w;g.strokeStyle=color;g.stroke();
 };
 line(Infinity,'#fff7da',width*1.63);
 line(Infinity,'#006663',width);
 if(progress>0)line(progress,'#bd5735',width*.87);
 g.restore();
}
export function rideSheet(map,draw,notify){
 let selection=0,guide;
 const factor=1.81,left=-404,top=-617;
 const project=p=>[(p.x-left)*factor,(p.z-top)*factor];
 const buttons=stops.map(s=>{
   const b=document.createElement('button');
   b.innerHTML='<b>'+two(s.i+1)+'</b><span>'+s.name+'<small>'+s.en+'</small></span><em>'+(s.i?metres(s.m):'起点')+'</em>';
   b.onclick=()=>choose(s.i);$('cycleStops').append(b);return b;
 });
 function choose(i){
   selection=i;draw();
   buttons[i].scrollIntoView({block:'nearest'});
 }
 $('cycleStart').onclick=()=>{
   if(guide.start(selection))$('atlas').close();
   else notify('暂时无法出发');
 };
 const marks=[];
 function paint(g){
   for(const [i,b] of buttons.entries())b.setAttribute('aria-pressed',i===selection);
   $('cycleAction').textContent=selection===5?'直达九龙湖畔':'从'+stops[selection].name+'出发';
   g.save();
   const dpi=map.width/2160;
   g.drawImage(map,dpi*(940+left),dpi*(780+top),map.width/factor,map.height/factor,0,0,2160,1740);
   g.fillStyle='rgba(249,242,211,.22)';g.fillRect(0,0,2160,1740);
   track(g,project,19,guide.active?guide.m:null);
   const add=(x,z)=>{g.beginPath();g.arc(x,z,5,0,Math.PI*2);g.fill()};
   for(let m=29;m<route.length;m+=41){
     const [x,z]=project(route.at(m));g.fillStyle='#fbefd4';add(x,z);
   }
   g.textAlign='center';g.textBaseline='middle';
   for(const s of stops){
     const [x,z]=project(s),chosen=selection===s.i;
     const dir=s.i===0||s.i===4?-1:1;
     const w=s.name.length*47+44,ux=x+dir*(w/2+55);
     const tint=chosen?'#a64526':'#113e40';
     marks[s.i]={x,z,ux,w};
     g.beginPath();g.roundRect(ux-w/2,z-42,w,84,15);g.fillStyle=tint;g.fill();
     g.fillStyle='#fffbed';g.font='600 47px '+mapFont('"PingFang SC",sans-serif');g.fillText(s.name,ux,z+2);
     g.beginPath();g.arc(x,z,chosen?52:41,0,Math.PI*2);
     g.fillStyle=tint;g.fill();g.lineWidth=chosen?11:8;g.strokeStyle=chosen?'#ffdc80':'#fffdf2';g.stroke();
     g.fillStyle='#fff9e7';g.font='bold 49px system-ui';g.fillText(s.i+1,x,z+3);
   }
   g.restore();
 }
 function mini(g,x,z){
   if(!guide?.active)return;
   g.save();g.translate(180-x*360/224,180-z*360/224);g.scale(360/224,360/224);
   g.lineJoin='round';g.lineCap='round';
   g.strokeStyle='#fff7da';g.lineWidth=5.4;g.stroke(trace);
   g.strokeStyle='#056a62';g.lineWidth=3.3;g.stroke(trace);
   const next=stops.find(s=>s.m>guide.m+1);
   if(next){g.beginPath();g.arc(next.x,next.z,6,0,2*Math.PI);g.fillStyle='#b84626';g.fill();g.strokeStyle='#fef8d4';g.lineWidth=1.6;g.stroke()}
   g.restore();
   updateHud(guide);
 }
 const trace=new Path2D();
 route.path.forEach((p,i)=>{if(i%3===0||i===route.path.length-1)trace.lineTo(p.x,p.z)});
 return {paint,mini,bind(g){
   guide=g;
   $('cycleAuto').onclick=()=>guide.toggle();
   $('cycleEnd').onclick=()=>guide.end();
 },pick(u,v){
   const i=marks.findIndex(({x,z,ux,w})=>Math.hypot(x-u,z-v)<62||Math.abs(ux-u)<w/2&&Math.abs(z-v)<50);
   if(i>=0)choose(i);
 }};
}

export function updateHud(g){
 $('cycleGuide').hidden=!g.active;
 if(!g.active)return;
 const m=g.m,close=stops.find(s=>Math.abs(m-s.m)<(s.i===0?20:15)||(s.i===4&&m>s.m&&route.length-m>84));
 const dest=close||stops.find(s=>s.m>=m)||stops.at(-1);
 const remaining=g.offset>3?'距路线 '+metres(g.offset):g.ended?'路线终点':close?'还剩 '+metres(route.length-m):metres(dest.m-m);
 const counter=two(dest.i+1)+' / 06　'+remaining;
 const name=(close||g.ended?'':'下一站　')+dest.name;
 const set=(id,v)=>{const el=$(id);if(el.textContent!==v)el.textContent=v};
 set('cycleCounter',counter);set('cycleNext',name);
 $('cycleBar').style.transform='scaleX('+(m/route.length)+')';
 set('cycleAuto',g.ended?'已到达':g.auto?'接管':'跟骑');
 $('cycleAuto').disabled=g.ended;
 $('cycleAuto').setAttribute('aria-label',g.ended?'已到达':g.auto?'手动接管':'继续自动骑行');
}
