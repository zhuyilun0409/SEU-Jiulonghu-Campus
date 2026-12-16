import {lakeRide as route} from './lake-ride.js';
import {updateHud} from './ride-ui.js';

export function rideGuide({state,foot,launch,notify}){
 let active=false,auto=false,m=0,offset=0,waiting=0,ended=false;
 function end(){active=false;auto=false;ended=false;updateHud(api)}
 function start(i){
   const s=route.stops[i];
   if(!s||!launch([s.name,s.x,s.z,s.yaw]))return false;
   active=true;auto=i<5;ended=i===5;waiting=0;m=s.m;offset=0;
   const frame=route.view(m,foot,0);
   state.yaw=frame.yaw;state.pitch=frame.pitch;
   updateHud(api);
   return true;
 }
 function toggle(){
   if(!active||ended)return;
   if(!auto&&offset>2.75){notify('请靠近小地图上的绿色路线');return}
   waiting=0;auto=!auto;updateHud(api);
 }
 function update(dt,speed,takeOver){
   if(!active)return;
   if(takeOver){
     if(ended){end();return}
     if(auto)toggle();
   }
   const q=route.project(foot,auto?m:null);
   waiting=auto&&Math.abs(q.m-m)<.005?waiting+dt:0;
   m=q.m;offset=q.d;
   if(auto&&(offset>3.5||waiting>3.4)){
     auto=false;notify('前方受阻，可手动骑行');
   }
   if(!auto)return;
   if(route.length-m<.075){
     auto=false;ended=true;updateHud(api);return {target:0,turn:0,finish:true};
   }
   return {...route.drive(m,foot,state.angle,speed),...route.view(m,foot,speed)};
 }
 const api={route,start,end,toggle,update,get m(){return m},get offset(){return offset},get active(){return active},get auto(){return auto},get ended(){return ended}};
 return api;
}
