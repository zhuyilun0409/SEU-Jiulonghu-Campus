// A single continuous route for the map, minimap and optional bicycle steering.
// Distances are measured along the ride, never along the camera or in screen space.
import {diningPoint,diningRideStop} from './taobei-plan.js';
import {landingV,campusPoint} from './library-plan.js';
import {campus} from './taoyuan-plan.js';
import {bridgeWalk,bridgePin} from './lake-bridge.js';
import {shoreWalks} from './lake-trails.js';
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
const diff=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const yaw=(x,z,u,v)=>Math.atan2(x-u,z-v);
const ease=t=>(t=clamp(t,0,1),t*t*(3-2*t));

// Trim each junction symmetrically. Tight right-angle turns on the bridge
// retain straight approaches and stay in the middle of the parapets.
function route(){
 const east=shoreWalks[0].filter(([x,z])=>z<=99&&z>=-79.5).reverse();
 const north=shoreWalks[2].filter(([x])=>x< -92&&x>=-179);
 const south=shoreWalks[1];
 const ramp=u=>{const [x,,z]=campusPoint(u,0,landingV);return [x,z]};
 const through=[
   campus(-.96,7),campus(-.96,52),[669.76,-343.01,3.3],[653.35,-341.96],[647.85,-340.77],[637.45,-335.45],
   // From the north residences, run south between the bike stands and
   // garden, then round the south canteen before heading to 教一.
   [...diningPoint(51.74,20.71),7.2],diningRideStop,diningPoint(-50.3,20.71),
   [656.54,-196.02],[665.35,-132.35,7.5],[598.71,-124.75],
   [547.23,-126,6.8],[511.84,-124.33],[540.35,-16.1],[543.35,.58],[548.65,92.41,8.54],
   [487.22,96.58],[374.84,104.15],[361.16,102.99],[354.56,103.46],[341.75,106.61],[290,110.17],[265.95,111.83],[260.87,103.7,3],[252.2,104.67],
   [194,108.61],[186,109.18],[176,109.89],[134,112.84],ramp(99),ramp(85),ramp(-85),ramp(-95),[-99.56,126.96],[-115.61,127.74,4.68],[-116.62,101.36,4],
   [-130.89,102.28,2],...east,[-85.01,-80.93,1.67],[-86.38,-100.3,2.43],...north,
   [-183.07,-76.55,3.1],bridgePin.slice(1,3),...bridgeWalk.map(p=>[...p,4.1]),...south
 ];
 const path=[];let length=0;
 function line(p){
   if(!path.length){path.push({x:p[0],z:p[1],m:0});return}
   const a=path.at(-1),l=Math.hypot(a.x-p[0],a.z-p[1]);
   if(l<.01)return;
   const n=Math.ceil(l/.46);
   for(let i=1;i<=n;i++)path.push({x:a.x+(p[0]-a.x)*i/n,z:a.z+(p[1]-a.z)*i/n,m:length+l*i/n});
   length+=l;
 }
 for(let i=0;i<through.length;i++){
   const p=through[i],a=through[i-1],b=through[i+1];
   if(!a||!b||dist(a,p)<1||dist(b,p)<1){line(p);continue}
   const r=Math.min(p[2]??8,dist(a,p)*.45,dist(b,p)*.45);
   const A=mix(p,a,r/dist(a,p)),B=mix(p,b,r/dist(b,p));
   line(A);
   const n=Math.ceil(r*4.6);
   for(let j=1;j<=n;j++){const t=j/n;line(mix(mix(A,p,t),mix(p,B,t),t))}
 }
 function index(m){
   let l=0,h=path.length-1;
   while(h-l>1){const i=(l+h)>>1;if(path[i].m<=m)l=i;else h=i}
   return l;
 }
 function at(m){
   m=clamp(m,0,length);
   const i=index(m),a=path[i],b=path[i+1],t=(m-a.m)/(b.m-a.m);
   return {x:a.x+t*(b.x-a.x),z:a.z+t*(b.z-a.z),m,yaw:yaw(a.x,a.z,b.x,b.z)};
 }
 function project({x,z},near=null){
   let m=0,d2=Infinity;
   const hi=near==null?path.length-1:index(near+8)+1;
   for(let i=near==null?0:index(near-4);i<hi;i++){
     const a=path[i],b=path[i+1],u=b.x-a.x,v=b.z-a.z;
     const t=clamp(((x-a.x)*u+(z-a.z)*v)/(u*u+v*v),0,1);
     const d=(x-a.x-u*t)**2+(z-a.z-v*t)**2;
     if(d<d2){m=a.m+t*(b.m-a.m);d2=d}
   }
   return {m,d:Math.sqrt(d2)};
 }
 const stops=[
   ['桃园宿舍','Taoyuan Residences',through[0],null,0],
   ['桃园北食堂','Taoyuan North Dining Hall',diningRideStop,diningPoint(1.55,4.91),.105],
   ['教学楼一','Teaching Building No. 1',[344.45,106.5],[345,73],.151],
   ['李文正图书馆','Li Wenzheng Library',ramp(0),[3,46],.139],
   ['九曲桥','Nine-Turn Bridge',bridgePin.slice(1,3),null,-.088],
   ['九龙湖畔','Jiulong Lake',south.at(-1),[-200,65],.007]
 ].map(([name,en,[x,z],look,pitch],i)=>({name,en,look,pitch,i,...at(project({x,z}).m)}));
 // Solve the curvature and braking constraints once. The steering loop
 // follows actual tyre position and must wait for collisions and slowdowns.
 const step=.5,limit=new Float32Array(Math.ceil(length/step)+1);
 for(let i=limit.length-1;i>=0;i--){
   const m=i*step;
   const bend=Math.abs(diff(at(m-1.36).yaw,at(m+1.36).yaw))/2.72;
   let v=Math.min(10.36,Math.sqrt(3.3/Math.max(.001,bend)),1.37/Math.max(.001,bend));
   if(m<70)v=Math.min(v,6.13);
   if(m>stops[3].m+115)v=Math.min(v,7.82);
   if(m>=stops[4].m-4&&m<length-66)v=Math.min(v,5.92);
   for(const s of stops.slice(1,4))v=Math.min(v,4.4+Math.max(0,Math.abs(s.m-m)-9)*.178);
   limit[i]=i===limit.length-1?0:Math.min(v,Math.sqrt(limit[i+1]**2+2*step*3.69));
 }
 function drive(m,foot,angle,speed){
   const left=length-m;
   const vmax=limit[Math.floor(m/step)];
   const goal=at(m+clamp(1.07+Math.abs(speed)*.22,1.1,3.3));
   const steer=diff(angle,yaw(foot.x,foot.z,goal.x,goal.z));
   const target=Math.min(vmax,Math.sqrt(Math.max(0,left*6.3)))*clamp(1.21-Math.abs(steer)*.77,0,1);
   return {target,turn:clamp(steer*7.2,-1.67,1.67)};
 }
 function view(m,foot,speed){
   const a=at(m-1),b=at(m+5.1+speed*.79);
   let heading=yaw(a.x,a.z,b.x,b.z),pitch=m>stops[4].m-8?-.115:-.021;
   for(const s of stops)if(s.look){
     const d=m-s.m,range=s.i===3?43:s.i===5?26:31;
     const t=s.i===1&&d<0?ease((d+44)/25):ease(1-Math.max(0,Math.abs(d+1)-5)/range);
     if(t>0){heading+=t*diff(heading,yaw(foot.x,foot.z,...s.look));pitch+=(s.pitch-pitch)*t}
   }
   return {yaw:heading,pitch};
 }
 return {path,at,project,drive,view,length,stops};
}
export const lakeRide=route();
