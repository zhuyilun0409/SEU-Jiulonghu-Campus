import * as T from 'three';
import {v3} from './world.js';
import {$} from './map.js';

function buildShuttle(){
  const bus=new T.Group();
  const paint=new T.MeshStandardMaterial({color:0x007466}),white=new T.MeshStandardMaterial({color:0xfff9eb}),trim=new T.MeshStandardMaterial({color:0x1a252b});
  const glass=new T.MeshStandardMaterial({color:0x335c6a,metalness:.32,roughness:.14}),amber=new T.MeshBasicMaterial({color:0xffc142}),red=new T.MeshBasicMaterial({color:0xff462a});
  const block=new T.BoxGeometry(1,1,1);
  const part=(mat,x,y,z,w,h,d)=>{
    const box=new T.Mesh(block,mat);
    box.scale.set(w,h,d);box.position.set(x,y,z);box.castShadow=true;
    bus.add(box);return box;
  };
  part(paint,0,.67,0,1.95,.8,4.76);
  part(white,0,1.08,0,1.97,.21,4.78);
  part(amber,0,.94,0,1.982,.048,4.8);
  part(glass,0,1.67,0,1.89,1.08,4.67);
  part(white,0,2.29,0,2.035,.2,4.89);
  part(white,0,2.44,.5,1.43,.14,1.8);
  const wheels=[];
  for(const d of [-1,1]){
    part(trim,0,.365,d*2.4,1.99,.145,.09);
    part(trim,0,1.99,d*2.34,1.9,.33,.05);
    part(red,d*.76,.68,2.395,.26,.22,.05);
    part(white,d*.76,.68,-2.395,.28,.18,.05);
    for(const z of [-2.31,-1.34,-.3,.76,1.73,2.31])part(white,d*.94,1.68,z,.086,1.03,.065);
    part(trim,d*1.086,1.72,-2.22,.18,.31,.13);
    for(const z of [-1.47,1.47]){
      const wheel=new T.Mesh(new T.CylinderGeometry(.353,.353,.24,22),trim);
      wheel.position.set(d*.941,.355,z);wheel.rotation.z=Math.PI/2;bus.add(wheel);
      const cap=new T.Mesh(new T.CylinderGeometry(.206,.206,.252,14),white);
      wheel.add(cap);wheels.push(wheel);
    }
  }
  part(amber,0,.695,2.397,.48,.158,.025);
  const cv=document.createElement('canvas');cv.width=640;cv.height=100;
  const ctx=cv.getContext('2d');
  ctx.fillStyle='#101f26';ctx.fillRect(0,0,640,100);
  ctx.font='bold 68px system-ui';ctx.textAlign='center';ctx.fillStyle='#ffde76';ctx.fillText('01   中央大道环线',320,74);
  const tx=new T.CanvasTexture(cv);tx.colorSpace=T.SRGBColorSpace;
  for(const d of [-1,1]){
    const sign=new T.Mesh(new T.PlaneGeometry(1.69,.275),new T.MeshBasicMaterial({map:tx}));
    sign.position.set(0,1.99,d*2.37);sign.rotation.y=d===1?0:Math.PI;bus.add(sign);
  }
  return {bus,wheels};
}

export function shuttle(scene,ground){
  // Local route on the two carriageways, not an official transit timetable.
  const loop=[[-18,395,'中央大道西'],[-12,478,'计算机楼'],[-5,588,'两江南路'],[2,690],[6,703],[14,709],[34,714,'南门'],[48,712],[73,699],[78,690],[73,588,'田家炳楼西'],[66,461,'电子电工实验楼'],[61,396],[57,389],[23,391,'中央大道北'],[-12,389]];
  const nodes=loop.map(([x,z])=>v3(x,0,z));
  const track=new T.CatmullRomCurve3(nodes,true,'catmullrom',.24);
  track.arcLengthDivisions=1600;track.updateArcLengths();
  const distances=track.getLengths(),length=track.getLength();
  const stops=loop.map((p,i)=>({label:p[2],s:distances[i*100]})).filter(o=>o.label);
  const {bus,wheels}=buildShuttle();scene.add(bus);
  let s=0,target=1,speed=0,wait=4,rider=false;
  const tangent=v3(),point=v3();
  function pose(){
    track.getPointAt(s/length,point);track.getTangentAt(s/length,tangent);
    bus.position.set(point.x,ground(point.x,point.z,1.4)??.18,point.z);
    bus.rotation.y=Math.atan2(-tangent.x,-tangent.z);
  }
  pose();
  function hud(){
    $('ride').hidden=!rider;
    $('departure').textContent=rider?'下车':'乘坐校园接驳车';
    $('rideLabel').textContent=wait>0?'停靠 · '+stops[(target+stops.length-1)%stops.length].label:'下一站 · '+stops[target].label;
    $('controls').classList.toggle('onBus',rider);
  }
  return {
    get riding(){return rider},
    get position(){return bus.position},
    get yaw(){return bus.rotation.y},
    get moving(){return speed},
    board(fromHere=false){
      if(!fromHere){s=0;target=1;wait=3;speed=0;pose()}
      rider=true;hud();
    },
    exit(teleport){
      for(const side of [-1,1]){
        const x=point.x+tangent.z*2.3*side,z=point.z-tangent.x*2.3*side;
        if(!teleport(['自定义标记',x,z,bus.rotation.y]))continue;
        rider=false;hud();return true;
      }
      return false;
    },
    tick(dt,foot,canBoard){
      const waiting=wait>0;
      const remaining=(stops[target].s-s+length)%length;
      const here=bus.position.distanceTo(foot);
      const obstructed=!rider&&here<4.5&&tangent.dot(foot.clone().sub(bus.position))>.3;
      if(wait>0)wait=Math.max(0,wait-dt);
      else if(!obstructed){
        speed=Math.min(8.6,speed+dt*2.85,Math.sqrt(5.6*remaining));
        const step=Math.min(speed*dt,remaining);
        s=(s+step)%length;
        if(remaining<.025){
          s=stops[target].s;target=(target+1)%stops.length;wait=3.5;speed=0;
        }
        for(const w of wheels)w.rotation.x-=step/.353;
        pose();
      }else speed=0;
      $('board').hidden=rider||!canBoard||here>6;
      if(rider&&waiting!==(wait>0))hud();
    }
  };
}
