// Offline in-engine footage, stepped at 30 Hz. No interpolation of images.
// Use SKETCH=1 for contact frames, PICK=walk,sky for individual shots.
// Passing GAME=... selects HD. Each frame also records the listening position.
import {mkdirSync,writeFileSync} from 'node:fs';
import {replay} from './blink-replay.mjs';
import {campusPoint as L,courtPin} from '../src/library-plan.js';
import {bridgeWalk as bridge} from '../src/lake-bridge.js';
import {stoneSeats} from '../src/stone-court-plan.js';
import {shoreAt} from '../src/cove-line.js';
import assert from 'node:assert/strict';

const dir=process.env.OUT||'.tmp/shore-reel',w=Number(process.env.W||1920),h=w*9/16;
const peek=!!process.env.SKETCH,select=process.env.PICK?.split(',');
const quality=Number(process.env.Q??2);
const q=shoreAt(239);
const swim=['石滩',q.x+4.27*q.nx,q.z+4.27*q.nz,Math.atan2(q.nx,q.nz)];
const slot=stoneSeats().find(k=>k.side===1&&k.row===2&&k.slot===3);
const sit=['石座',slot.x+.78*Math.sin(slot.yaw),slot.z+.78*Math.cos(slot.yaw),slot.facing];
const onBridge=['桥上',...bridge[0],Math.PI+.0495];
const edge=([x,z],h,u,v)=>[x+u,h,z+v];
const shots=[
  ['opening',108,14.56,L(-59,66,299),L(-38,49,265),L(-5,6,89),L(-1,6.4,81),43],
  ['walk',102,15.21,null,null,null,null,null,{player:courtPin('图书馆',-1.33,79.65),pitch:.062,zoom:4.83}],
  ['steps',82,16.83,L(-11.27,3.52,77.45),L(-7.27,4.41,73.37),L(-2,10.42,49.9),L(-.9,10.94,50.06),46],
  ['park',92,15.66,L(-206,1.98,132.66),L(-193,1.96,131.91),L(-143.02,2.11,129.74),L(-134,2.03,130.16),52],
  ['willow',106,15.67,[-205.63,1.84,90.59],[-198.44,1.27,92.64],[-194.86,1.94,110.4],[-191.02,1.73,110.12],48],
  ['swim',110,14.13,[-144.5,1.89,77.42],[-147.7,1.04,76.17],[-138.62,.97,71.7],[-146.58,-.74,70.92],51,{player:swim}],
  ['spans',116,15.32,[-158,65.15,34.2],[-167,55.82,17.8],[-207.87,.27,-6.2],[-207.29,.39,-8.7],51],
  ['cross',108,16.24,null,null,null,null,null,{player:onBridge,pitch:-.137,zoom:4.6}],
  ['amphi',86,16.47,[-322.7,35.75,-116.6],[-321.3,31.14,-110.7],[-342.32,2.06,-70.68],[-342.05,1.86,-68.62],52],
  ['sunset',100,16.64,null,null,null,null,null,{player:sit,seated:true,pitch:-.111,zoom:5.93}],
  ['gate',93,17.02,L(3.6,2.43,-276.4),L(.49,2.57,-284.64),L(-.55,5.71,-308.05),L(-.57,5.47,-308.1),44],
  ['sky',93,19.07,L(-.567,1.846,-307.82),L(-.569,3.147,-308.56),
    L(-.57,11.87,-308.68),L(-.569,11.87,-308.648),57,{up:[-.02,0,-1]}],
  ['lanterns',94,19.2,edge(bridge[1],1.72,.07,-5.6),edge(bridge[1],1.98,.23,-1.35),
    edge(bridge[2],1.84,1.3,1.28),edge(bridge[2],1.72,-1.28,1.48),52],
  ['letters',110,19.03,L(-1.47,7.76,65.37),L(-.12,7.87,60.89),L(.02,10.52,49.11),L(.15,10.17,48.33),47],
  ['pool',130,19.11,L(5.31,1.29,142.96),L(-1.31,1.95,144.87),L(-.43,2.52,123.64),L(-.6,3.88,109.81),53]
];
mkdirSync(dir,{recursive:true});
const mix=(p,q,t)=>p?.map((v,i)=>v+(q[i]-v)*t);
const pad=i=>String(i).padStart(5,'0');
let first=0;
const timeline=[];
await replay({width:w,height:h},async page=>{
  await page.evaluate(async quality=>{
    const {camera,state,renderer:r,actor,peer}=qa;
    const menu=document.getElementById('quality');
    menu.value=quality;menu.dispatchEvent(new Event('change'));
    Object.assign(state,{cycle:false,frameLimit:0,idleSaver:false,season:0});
    document.getElementById('hud').style.display='none';
    const original=camera.updateMatrixWorld;
    camera.updateMatrixWorld=function(force){
      const s=window.take;
      if(s?.eye){
        actor.root.visible=!!s.player;
        peer.root.visible=false;
        this.position.fromArray(s.eye);
        this.quaternion.setFromRotationMatrix(this.matrix.clone().lookAt(this.position,this.position.clone().fromArray(s.aim),this.up.clone().fromArray(s.up)));
        this.fov=s.fov;this.near=.135;this.updateProjectionMatrix();
      }
      return original.call(this,force);
    };
    window.frameOf=async(s,save)=>{
      const {foot,swim,hd}=qa;
      window.take=s;
      if(!s.player)foot.fromArray(s.eye);
      await advance();
      const canvas=r.domElement;
      const pos=camera.position;
      return {photo:save?canvas.toDataURL('image/jpeg',.973).split(',')[1]:'',w:canvas.width,h:canvas.height,
        ready:!hd||hd.ready,errors:hd?.stats().errors,gl:r.getContext().getError(),draw:r.info.render.triangles,
        sample:{x:pos.x,y:pos.y,z:pos.z,yaw:s.eye?Math.atan2(pos.x-s.aim[0],pos.z-s.aim[2]):state.yaw,
          hour:state.hour,swim:swim.active,foot:s.player?foot.toArray():null}};
    };
    for(let i=0;i<4;i++)await advance();
  },quality);
  for(const [name,n,hour,start,end,from,to,fov,opt={}] of shots){
    timeline.push({name,n,first,hour,player:!!opt.player});
    if(select&&!select.includes(name)){first+=n;continue}
    const view=t=>({eye:mix(start,end,t),aim:mix(from,to,t),up:opt.up||[0,1,0],fov,player:!!opt.player});
    const pre=await page.evaluate(async({s,hour,opt})=>{
      const {state,keys,foot}=qa;
      keys.clear();
      const pin=opt.player||['观察点',s.eye[0],s.eye[2],Math.atan2(s.eye[0]-s.aim[0],s.eye[2]-s.aim[2])];
      if(!qa.teleport(pin))throw Error('Unable to spawn '+pin[0]);
      Object.assign(state,{hour,weather:0,pitch:opt.pitch??-.08,zoom:opt.zoom??5.1});
      let ready=0,c;
      for(let i=0;i<320&&ready<19;i++){
        c=await frameOf(s,false);
        if(!c.ready){ready=0;await new Promise(r=>setTimeout(r,10))}else ready++;
      }
      if(!c.ready||c.gl||c.errors?.length)throw Error('Stream '+JSON.stringify(c));
      if(opt.player&&!opt.seated)keys.add('KeyW');
      return foot.toArray();
    },{s:view(0),hour,opt});
    const trajectory=[];
    const frames=peek&&!opt.player?[0,Math.floor(n*.5),n-1]:Array.from({length:n},(_,i)=>i);
    for(const i of frames){
      const t=i/(n-1),s=t*.68+.32*t*t*(3-2*t);
      const save=!peek||i===0||i===Math.floor(n*.5)||i===n-1;
      if(opt.seated){
        if(i===14)await page.evaluate(()=>{
          const button=document.getElementById('rest');
          if(button.hidden)throw Error('Seat not available');
          button.click();
        });
        if(i>28)await page.evaluate(yaw=>{qa.state.yaw=yaw},slot.facing-.29*(.5-.5*Math.cos(Math.PI*(i-28)/(n-29))));
      }
      const frame=await page.evaluate(([s,save])=>frameOf(s,save),[view(s),save]);
      const {photo,sample,gl,draw,errors}=frame;
      assert(!gl&&draw>2000&&!errors?.length&&frame.w===w&&frame.h===h,JSON.stringify({gl,draw,errors,w:frame.w,h:frame.h}));
      if(save){
        assert(photo.length>18000,name);
        writeFileSync(dir+'/'+(peek?name+'-'+(i===0?0:i===n-1?2:1):pad(first+i))+'.jpg',Buffer.from(photo,'base64'));
      }
      trajectory.push(sample);
    }
    const last=trajectory.at(-1);
    if(opt.seated){
      assert.equal(await page.locator('#rest').getAttribute('aria-pressed'),'true');
      await page.evaluate(()=>document.getElementById('rest').click());
    }else if(opt.player){
      assert(Math.hypot(last.foot[0]-pre[0],last.foot[2]-pre[2])>7,name+' did not move');
      assert.equal(last.swim,name==='swim');
      if(name==='walk')assert(last.foot[1]-pre[1]>1.21,'missed stairs');
    }
    writeFileSync(dir+'/'+name+'.json',JSON.stringify(trajectory));
    console.log(name,first,n,last.foot||'',last.swim);
    first+=n;
  }
});
writeFileSync(dir+'/timeline.json',JSON.stringify(timeline,null,2));
