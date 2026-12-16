import {inlayWidth} from './lake-bridge.js';
// Coordinates shared by the locator, the collision layer and the rail camera.
export const drumCentre=[795.804,-425.387],drumYaw=.06184;
export const underDrum=(x,z)=>(x-drumCentre[0])**2+(z-drumCentre[1])**2<13.64**2;
export const ginkgoStop=['银杏湖岸',-135,69,Math.PI/2];
export const autumnPlaces=[
  ['桃园环岛',452.38,-393.41,.391],
  ['桃园田径场',932.84,-306.94,-.142],
  ginkgoStop,
  ['桃园圆廊',drumCentre[0]-21*Math.cos(drumYaw),drumCentre[1]+21*Math.sin(drumYaw),drumYaw-Math.PI/2],
  ['桃园北侧球场',953.66,-465.83,-.848]
];
export function drawAutumn(c,walk){
  c.save();
  c.lineJoin='miter';c.lineCap='butt';
  c.beginPath();walk.forEach(([x,z],i)=>i?c.lineTo(x,z):c.moveTo(x,z));
  for(const [w,col] of [[8.34,'#73847d'],[7.24,'#f7ecdf'],[inlayWidth,'#ac6e63']]){
    c.lineWidth=w;c.strokeStyle=col;c.stroke();
  }
  c.beginPath();c.arc(439.13,-425.17,15.31,0,2*Math.PI);
  c.fillStyle='#8d593f';c.fill();
  c.beginPath();c.arc(439.13,-425.17,10.51,0,2*Math.PI);
  c.fillStyle='#7a985e';c.fill();
  c.translate(...drumCentre);
  c.beginPath();c.arc(0,0,12.4,0,2*Math.PI);
  c.fillStyle='#ac9981';c.fill();c.strokeStyle='#fff5e5';c.lineWidth=2.4;c.stroke();
  c.restore();
}
