import {edges,names,maps} from './graph.js';
import {travelFrames} from './model.js';
const stops=[[219,169],[76,247],[116,374],[412,374],[412,258],[412,150],[412,53],[626,53],[626,259],[575,150]];
const labelOffsets=[[0,-30],[0,-31],[0,39],[0,40],[-33,7],[-33,7],[0,-27],[0,-27],[0,40],[34,7]];
const corners={
 '01':[[219,99],[126,99],[76,149]],'12':[[76,334]],'23':[[168,374],[213,410],[277,410],[310,374]],
 '38':[[511,374],[626,322]],'89':[[626,212],[575,184]],'69':[[499,53],[575,129]]
};
const colors=['#72fbd2','#ffb554'];
const path=(a,b)=>[stops[a],...(corners[String(a)+b]||corners[String(b)+a]?.slice().reverse()||[]),stops[b]];
function join(points){return points.map(p=>p.join(',')).join(' ')}
function connect(a,b){
 return edges.some(e=>e[0]===a&&e[1]===b)?path(a,b):path(b,a).reverse();
}
function drawEdge(a,b,cls){
 return `<polyline class="${cls}" points="${join(path(a,b))}"/>`;
}
const canopy=(x,y,i)=>`<g transform="translate(${x} ${y})"><ellipse rx="11" ry="6" fill="#061f32" cy="6"/>
<path d="M-8 3L0 -16 8 3Q0 8 -8 3Z" fill="${i%3===0?'#2c7663':'#245d60'}"/><path d="M0 -16L0 5 -8 3Z" fill="#68bb89" opacity=".45"/></g>`;
function skyline(){
 let trees='';
 for(const [a,b,n] of [[40,34,3],[147,299,3],[335,65,4],[34,163,2],[477,319,4],[678,364,2],[487,198,2],[40,423,3],[277,383,2],[334,309,2]]){
   for(let i=0;i<n;i++)trees+=canopy(a+(i%2)*15,b+((i+1)%2)*13+Math.floor(i/2)*21,i);
 }
 return `<defs>
  <linearGradient id="dbBay" x1="0" y1="0" x2=".8" y2="1"><stop stop-color="#163951"/><stop offset="1" stop-color="#0b2237"/></linearGradient>
  <linearGradient id="dbLake" x1=".3" x2=".8" y2="1"><stop stop-color="#21678a"/><stop offset="1" stop-color="#164967"/></linearGradient>
  <pattern id="dbGrain" width="32" height="32" patternUnits="userSpaceOnUse"><path stroke="#bad5ff" opacity=".045" d="M0 32V0H32" fill="none"/></pattern>
  </defs>
  <path fill="url(#dbBay)" d="M0 0H720V448H0Z"/>
  <path fill="url(#dbGrain)" d="M0 0H720V448H0Z"/>
  <g stroke="#45667b" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" opacity=".43" fill="none">
   <path d="M-10 70L299 70 338 33H725M-5 359L166 359 184 350H712M520 0V207L562 243V448M383 0V448M0 129H265L302 93V4M292 448V370L372 292M0 182H339L354 127V0M553 148H724M647 0V388L601 441M495 330L556 264H729M88 24V374M50 278H160L223 365M82 337H38V206L139 205V155"/>
  </g>
  <g fill="#28495d" stroke="#537086" stroke-width=".8">
   <path d="M125 148H165V163H125ZM125 174H154V188H125ZM55 296H64V329H55ZM23 287H42V327H23Z"/>
   <path d="M471 123H514V152H501V135H485V152H471ZM465 169H512V182H465Z"/>
   <path d="M467 229H528L539 241V263H467ZM204 371H246V390H211Z"/>
   ${Array.from({length:4},(_,j)=>`<rect x="${547+j*28}" y="87" width="18" height="30" rx="3"/>`).join('')}
   ${Array.from({length:4},(_,j)=>`<rect x="${449+j*24}" y="393" width="13" height="34" rx="3"/>`).join('')}
  </g>
  <path fill="url(#dbLake)" stroke="#3a7193" stroke-width="3" d="M188 206Q238 203 259 230T309 247Q341 258 333 292T287 332Q267 331 247 310Q229 297 180 292Q137 292 139 255Q137 228 188 206Z"/>
  <path fill="none" stroke="#6bb4cf" stroke-width="2" opacity=".49" stroke-linecap="round" d="M151 241h21m-10 7h17m95 52h20m-9-9h26M198 278h16"/>
  <g fill="none" stroke-linejoin="round"><path stroke="#fecc94" stroke-width="6" d="M189 205L206 222 179 258 199 284 196 301"/>
   <path stroke="#c56040" stroke-width="2" d="M189 205L206 222 179 258 199 284 196 301"/></g>
  <text x="257" y="277" fill="#94c9dc" font-size="16" letter-spacing="5" text-anchor="middle">九龙湖</text>
  <g transform="translate(146 42)" stroke="#8db3bf" fill="#22495f" stroke-width="2">
   <path d="M0 22H65M3 22V5L14 2V16H51V2L62 5V22M18 15V-8H47V15M22 12V-3M28 12V-3M35 12V-3M42 12V-3M15 -11H50"/>
  </g>
  <g transform="translate(492,278)" stroke="#548497" fill="none" stroke-width="2">
    <rect x="-36" y="0" width="72" height="36" rx="16"/><rect x="-31" y="5" width="62" height="26" rx="13"/><path d="M0 6V30"/>
  </g>${trees}
  <g transform="translate(680,85)" fill="#9bb8ca" font-size="14" text-anchor="middle">
    <path d="M0 -33L-7 -10L0 -14L7 -10Z"/><text y="8">北</text>
  </g>`;
}
export function busIcon(i=0){
 const c=colors[i];
 return `<g stroke-linejoin="round" transform="translate(-26 -17)">
 <ellipse cx="26" cy="32" rx="28" ry="4" fill="#0b1d29" opacity=".55"/>
 <rect x="6" y="20" width="9" height="14" rx="3" fill="#102637"/>
 <rect x="37" y="20" width="9" height="14" rx="3" fill="#102637"/>
 <rect x="1" y="0" width="50" height="29" rx="8" fill="${c}" stroke="#0c3445" stroke-width="2"/>
 <path d="M8 6H44V19H8Z" fill="#102b43"/>
 <path d="M11 8H19L13 17H10ZM23 8H27L21 17H17Z" fill="#48819c"/>
 <path d="M8 23H14M38 23H44" stroke="#fff5dd" stroke-width="3.4" stroke-linecap="round"/>
 <path d="M21 25H31" stroke="#0a273a" stroke-width="2"/></g>`;
}


function positions(trip){
 return trip.path.slice(1).map((to,n)=>{
   const nodes=connect(trip.path[n],to);
   const length=nodes.slice(1).map((p,j)=>Math.hypot(p[0]-nodes[j][0],p[1]-nodes[j][1]));
   const total=length.reduce((s,v)=>s+v,0);
   return {nodes,length,total};
 });
}
function current(p,t){
 if(!p.segments.length)return stops[p.at];
 const f=Math.min(t,.999999)*p.segments.length,j=Math.floor(f),section=p.segments[j];
 const raw=f-j;
 const portion=p.dwell.has(j)?Math.max(0,(raw-.13)/.87):raw;
 const u0=p.dwell.has(j)||p.dwell.has(j+1)?portion*portion*(3-2*portion):portion;
 let n=u0*section.total,k=0;
 while(section.length[k]<n&&k<section.length.length-1)n-=section.length[k++];
 const a=section.nodes[k],b=section.nodes[k+1],u=n/section.length[k];
 return [a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u];
}
export function transitChart(el){
 let memo='',fleet=[];
 function paint(g){
   const open=maps[g.stops].open;
   const key=g.stops+'/'+g.seed+'/'+g.turn+'/'+g.version+'/'+g.buses.map(b=>b.picks.join('')).join('-');
   if(key===memo)return;
   memo=key;
   const rail=([a,b])=>drawEdge(a,b,!open.includes(a)||!open.includes(b)?'dbCut':a>7||b>7?'dbBranch':'dbTrunk');
   const tracks=g.buses.map(({trip},i)=>{
     if(!trip.people)return '';
     const pts=positions(trip).flatMap(p=>p.nodes);
     return `<polyline class="dbWay" stroke="${colors[i]}" stroke-width="${i?8:14}"
        points="${join(pts)}" stroke-dasharray="${i?'17 9':'none'}"/>`;
   }).join('');
   const pins=stops.map(([x,y],i)=>{
     const [a,b]=labelOffsets[i],up=open.includes(i);
     const riders=g.buses.map(b=>b.trip.tasks.filter(k=>k.node===i));
     const hue=riders[0].length?colors[0]:riders[1]?.length?colors[1]:'#f0f4ec';
     return `<g transform="translate(${x} ${y})" opacity="${up?1:.43}">
       <circle r="${hue===colors[0]||hue===colors[1]?16:12}" fill="${hue}" stroke="#102f42" stroke-width="4"/>
       <circle r="5.2" fill="#17374b"/>
       <text x="${a}" y="${b}" text-anchor="${a<0?'end':a?'start':'middle'}" fill="${hue}" class="dbPlace">${names[i]}</text>
     </g>`;
   }).join('');
   const vans=g.buses.map((b,i)=>`<g class="dbVan">${busIcon(i)}</g>`).join('');
   el.innerHTML=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 448" role="img" aria-label="校园接驳站点与调度路线示意">${skyline()}
     <g stroke-linejoin="round" stroke-linecap="round" fill="none">${edges.map(rail).join('')}${tracks}</g>
     ${pins}${vans}
     <text x="696" y="427" text-anchor="end" font-size="15" fill="#b8cddd">${g.stops?'东门绕行':'调度示意图'}</text>
   </svg>`;
   const vansEl=el.querySelectorAll('.dbVan');
   fleet=g.buses.map((b,i)=>({el:vansEl[i],segments:positions(b.trip),at:b.at,
     dwell:new Set(b.trip.tasks.map(k=>k.at))}));
   animate(g);
 }
 function animate(g){
   const t=g.over?1:Math.min(1,g.age/(travelFrames-9));
   let a;
   for(const [i,one] of fleet.entries()){
     const [x,y]=current(one,t),crowded=a&&Math.hypot(x-a[0],y-a[1])<43;
     one.el.setAttribute('transform',`translate(${(x+(crowded?30:0)).toFixed(2)} ${(y-(crowded?11:0)).toFixed(2)}) scale(.9)`);
     if(g.stage==='ride'){
       const at=Math.floor(t*one.segments.length);
       if(at!==one.notice){
         one.notice=at;
         const b=g.buses[i].trip,load=b.tasks.findLast(v=>v.at<=at)?.load||0;
         const badge=document.querySelector('#dbCards .dbCar'+i+' .dbLine span');
         if(badge)badge.textContent=names[b.path[at]]+' · '+load+'/6 人';
       }
     }
     a=[x,y];
   }
 }
 return {paint,animate,clear(){memo='';fleet=[];el.replaceChildren()}};
}
