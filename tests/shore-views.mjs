// Rephotograph the same outdoor views across builds. Run after npm run build.
// Example: OUT=.tmp/library node tests/shore-views.mjs doors pool 1978
// Fixed simulation frames make the results suitable for visual checks, not FPS.
import fs from 'node:fs';
import {aerialViews} from './shore-cameras.mjs';
import assert from 'node:assert/strict';
import {replay} from './blink-replay.mjs';
import {campusPoint as L} from '../src/library-plan.js';
import {bridgeWalk as line} from '../src/lake-bridge.js';

const dir=process.env.OUT||'.tmp/shore-views',width=Number(process.env.W||1216);
fs.mkdirSync(dir,{recursive:true});
const eye=([x,z],h,u=0,v=0)=>[x+u,h,z+v];
const up=[0,1,0];
const poses={
  ...aerialViews,
  round:[[-321.4,34.89,-111.6],[-341.85,2.02,-68.59],up,52,15.01],
  roundTop:[[-324,35,-118],[-327,.2,-68],up,49,14.63],
  roundFly:[[-356.52,23.26,-34.19],[-330.12,.28,-73.75],up,47,16.75],
  roundGate:[[-308.72,2.23,-91.38],[-326.98,2.21,-75.11],up,50,16.34],
  roundLake:[[-317.46,3.824,-84.76],[-346.81,1.041,-68.16],up,52,16.34],
  roundSide:[[-343.89,1.57,-52.51],[-318.03,1.23,-83.1],up,60,16.34],
  roundLit:[[-333.26,1.42,-63.15],[-319.62,1.82,-84.37],up,54,19.22],
  roundSeats:[[-328.63,3.18,-86.48],[-321.77,1.15,-71.87],up,56,18.24],
  pebble:[[-145.81,1.72,77.13],[-141.044,-.29,71.56],up,46,14.56],
  pull:[L(-.92,7.764,49.9),L(-.06,7.783,47.87),up,54,19.11],
  jetRing:[L(-.68,1.274,142.94),L(.07,.75,141.94),up,54,15.74],
  poolLamp:[L(.631,1.15,143.82),L(.04,.755,143.36),up,51,19.26],
  stairEdge:[L(-6.51,2.976,73.03),L(-4.98,2.542,71.836),up,46,17.03],
  bench:[L(36.606,1.36,142.54),L(37.94,.915,141.55),up,47,16.61],
  lampTop:[eye(line[3],2.07,1.4,1.04),eye(line[3],1.87,3.56,3.24),up,39,18.89],
  grate:[L(-201.21,1.58,136.66),L(-199.36,.235,138.16),up,51,15.14],
  plaza:[L(-6.82,3.3,121.61),L(1.04,1.226,95.25),up,48,16.1],
  paving:[L(-5.62,8.99,117.1),L(.34,1.426,94.11),up,54,14.36,2],
  promenade:[L(-206,2.03,132.4),L(-123,2.54,132.036),up,56,14.3],
  rowTop:[L(-146,88,126),L(-146,.2,126.06),[0,0,1],47,14.72],
  cycle:[L(-104,2.65,112),L(-50,3.1,123.85),up,56,16.37],
  tow:[L(-77.3,2.06,29.28),L(-75,3.1,101.7),up,54,15.67],
  courtMap:[L(-32.34,150,99),L(-32,1,99.67),[0,0,1],50,14.56],
  below:[L(-4.45,3.6,120.24),L(-4.45,9.07,70.01),up,51,15.82],
  nearWest:[L(-1.41,1.9,84.27),L(-76.842,1.76,81.1),up,48,14.82],
  close:[L(-1.36,8.13,50.51),L(.46,7.93,47.48),up,53,18.82],
  stair:[L(-9.06,2.17,80.07),L(-1.2,11.33,52),up,54,18.73],
  entrance:[L(-1.3,7.96,63.04),L(.08,10.01,48.45),up,47,19.07],
  forecourt:[L(14.82,2.13,101.42),L(-12.42,11.75,46.34),up,48,12.81],
  poolEdge:[L(6.84,1.139,141.77),L(.655,1.851,133.13),up,52,18.93],
  jets:[L(-3.43,1.64,143.72),L(.04,1.75,133.13),up,52,16.56],
  inlay:[L(.21,16.38,142),L(.33,.71,133.51),up,53,14.01],
  bay:[L(-12.56,1.99,183.23),L(.66,8.315,61.43),up,46,14.62],
  bayNight:[L(21.1,1.98,179.88),L(-.86,6.345,70.87),up,43,19.37],
  seat:[L(35.21,1.77,144.18),L(38.49,.842,140.81),up,49,15.63],
  lakeRim:[[-227.16,.02,79.66],[-237.16,.98,75.06],up,46,16.17],
  floating:[[-195.68,.11,-7.54],[-198.63,.361,-10.36],up,58,15.94],
  lantern:[eye(line[3],1.74,1.46,1.18),eye(line[3],1.55,3.61,3.25),up,59,18.93],
  through:[L(-3.37,2.11,-291.24),L(.28,4.94,-309.27),up,52,16.38],
  ceiling:[L(-.576,2.45,-308.64),L(-.569,12.01,-308.648),[0,0,-1],54,19.27],
  footing:[L(-1.93,1.69,-305.7),L(-4.17,1.4,-303.55),up,55,19.19],
  tablet:[L(-.547,2.65,-297.01),L(-.569,1.12,-301.046),up,43,18.96],
  under:[[-19.99,2.29,-307.75],[-20,11.977,-308.007],[.001,.005,-1],81,13.29],
  marker:[L(1.631,2.378,-296.36),L(-.573,.84,-301),up,48,14.76],
  pool:[L(6,2.15,146),L(0,9,60),up,44,15.16],
  blue:[L(7.22,2.15,147.06),L(-2.15,3.46,109.16),up,43,19.21],
  rain:[L(-13,2.3,145),L(1,6.45,79),up,46,18.34,2],
  steps:[L(-10.2,3.29,79.62),L(-3.3,8.93,52.86),up,51,14.44],
  facade:[L(32.21,6.2,71.34),L(6.7,12.44,47.5),up,53,15.73],
  side:[L(-49.66,4.7,63.47),L(-23.5,12.7,48),up,60,14.8],
  plaque:[L(4.21,8.45,63.77),L(.45,11.63,51.5),up,39,15.28],
  doors:[L(2,8.47,55.4),L(-1,8.79,46.9),up,58,14.4],
  doorsBlue:[L(-4.31,8.55,58.73),L(-.32,9.63,49.2),up,57,19.46],
  column:[L(15.72,7.26,53.4),L(9.8,10.63,48),up,61,13.34],
  approach:[L(-24.95,4.62,110.84),L(1.2,11.71,45),up,44,16.4],
  evening:[L(15.3,4.3,99.8),L(2.8,10.66,48.2),up,41,18.77],
  axis:[L(10,2.3,293),L(-3.4,9.7,45),up,39,14.5],
  path:[L(46,1.71,201),L(38,1.92,125),up,52,16.31],
  lawn:[L(-41,9,303),L(7,6,110),up,42,16.87],
  bridge:[[-158.1,65,24],[-207.88,.27,-6.17],up,48,13.03],
  bend:[eye(line[1],2.1,.84,-6.4),eye(line[1],1.05,-4.11,.81),up,59,14.84],
  turn:[eye(line[3],2.16,-.3,-.13),eye(line[4],1.43,-.55,.62),up,55,15.34],
  stone:[eye(line[1],1.42,.74,-2.82),eye(line[1],.98,-3.93,-.26),up,58,11.8],
  bridgeBlue:[eye(line[1],2.16,.34,-1.8),eye(line[2],1.9,1.6,1.62),up,54,19.28],
  toShore:[eye(line[6],2.08,0,1),eye(line[7],1.43),up,48,16.02],
  deck:[[-204.3,2.08,-41.1],eye(line[1],1.75),up,54,14.32],
  amber:[[-144,1.86,73],[-237,2.1,55],up,54,12.74],
  golden:[[-169,1.95,72],[-226,.72,98],up,48,16.89],
  cove:[[-181,.39,77],[-209,3.3,105],up,43,13.4],
  inlet:[[-203,2.29,89],[-198,.72,121],up,52,15.6],
  west:[[-241,2.03,76],[-236,1.53,38],up,55,14.17],
  ginkgo:[[-137,2.34,81],[-157,1.03,54],up,60,11.92],
  forest:[[-235.5,2.4,71],[-164,2.45,42],up,54,13.54],
  wood:[[-232,14,76],[-190,0,121],up,50,11.96],
  lake:[[-188,51,143],[-184,0,88],up,56,14.35],
  pavilion:[[-18,2.5,-280],[-20,5,-308],up,50,14.7],
  pagoda:[[-9.35,2.42,-288.95],[-20,6.93,-307.8],up,52,15.39],
  edge:[[-12,2.66,-298],[-20,5,-308.7],up,58,13.6],
  eaves:[[-19.6,2.2,-304],[-20,8.4,-310],up,75,15.45],
  lamp:[[-13.05,2.31,-287.4],[-20,6.97,-308],up,51,19.44],
  glade:[L(-81,7.81,-197),L(-86,1.51,-260),up,58,14.65],
  gate:[[-18,3.8,-281],[-20,4.18,-306],up,44,9.85,1],
};
const names=process.argv.length>2?process.argv.slice(2):Object.keys(poses);
const output={};
await replay({width,height:Math.round(width*9/16)},async p=>{
  p.on('console',m=>{if(m.type()==='error')console.log('WebGL',m.text().slice(-600))});
  p.on('pageerror',e=>console.error(e.message.slice(0,265)));
  await p.evaluate(async ([quality,season])=>{
    const {camera,renderer,state}=qa,org=camera.updateMatrixWorld;
    const q=document.getElementById('quality');
    q.value=quality;q.dispatchEvent(new Event('change'));
    Object.assign(state,{cycle:false,season});
    document.getElementById('hud').style.display='none';
    camera.updateMatrixWorld=function(force){
      if(window.shot){
        const [a,b,u,f]=shot;
        qa.actor.root.visible=qa.peer.root.visible=false;
        this.position.fromArray(a);
        this.quaternion.setFromRotationMatrix(this.matrix.clone().lookAt(this.position,this.position.clone().fromArray(b),this.up.clone().fromArray(u)));
        this.fov=f;this.near=a[1]>160?4:.12;this.updateProjectionMatrix();
      }
      return org.call(this,force);
    };
    for(let i=0;i<4;i++)await advance();
    if(renderer.getContext().isContextLost())throw Error('WebGL unavailable');
  },[Number(process.env.Q??2),Number(process.env.SEASON||0)]);
  for(const name of names){
    assert(poses[name],name);
    const m=await p.evaluate(async ([pose,hour,weather])=>{
      const {renderer:r,camera,foot,state,hd}=qa;
      const [a,b]=pose;
      qa.teleport(['拍摄点',a[0],a[2],Math.atan2(a[0]-b[0],a[2]-b[2])]);
      Object.assign(state,{hour:hour??pose[4]??14.72,weather:weather??pose[5]??0});
      window.shot=pose;
      let k=0,total=0;
      do{
        foot.fromArray(a);
        await advance();
        if(hd&&!hd.ready){k=0;await new Promise(r=>setTimeout(r,8))}else k++;
      }while(k<9&&++total<300);
      const gl=r.getContext();
      return {visible:r.info.render.triangles,calls:r.info.render.calls,err:gl.getError(),lost:gl.isContextLost(),
        width:gl.drawingBufferWidth,images:r.info.memory.textures,geometry:r.info.memory.geometries,frame:camera.position.toArray(),hd:hd?.stats().errors};
    },[poses[name],process.env.HOUR?+process.env.HOUR:null,process.env.WEATHER?+process.env.WEATHER:null]);
    console.log(name,m.visible,m.calls,m.err,m.width);output[name]=m;
    assert(!m.err&&!m.lost&&m.visible>2000&&!m.hd?.length,name);
    await p.screenshot({path:dir+'/'+name+'.jpg',quality:94});
    fs.writeFileSync(dir+'/render.json',JSON.stringify(output,null,1));
  }
});
