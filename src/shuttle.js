import * as T from 'three';
import {v3} from './world.js';
import {$} from './map.js';
import {title,fan,translations,sans} from './lettering.js';
import {routes} from './routes.js';

function buildShuttle(line){
  const bus=new T.Group();
  const paint=new T.MeshStandardMaterial({color:line.color}),white=new T.MeshStandardMaterial({color:0xfff9eb}),trim=new T.MeshStandardMaterial({color:0x1a252b});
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
  ctx.fillStyle='#ffde76';ctx.fillRect(99,15,2,70);
  title(ctx,line.number,50,50,81,58,2,sans,700);
  title(ctx,line.name,366,50,493,69,7,'system-ui',600);
  const tx=new T.CanvasTexture(cv);tx.colorSpace=T.SRGBColorSpace;
  for(const d of [-1,1]){
    const sign=new T.Mesh(new T.PlaneGeometry(1.69,.275),new T.MeshBasicMaterial({map:tx}));
    sign.position.set(0,1.99,d*2.37);sign.rotation.y=d===1?0:Math.PI;bus.add(sign);
  }
  return {bus,wheels};
}

function vehicle(scene,ground,line){
  const nodes=line.path.map(([x,z])=>v3(x,0,z));
  const track=new T.CatmullRomCurve3(nodes,!!line.loop,'catmullrom',.24);
  track.arcLengthDivisions=(nodes.length-(line.loop?0:1))*100;
  const distances=track.getLengths(),length=track.getLength();
  const stops=line.stops.map(stop=>({...stop,s:distances[stop.index*100]}));
  const {bus,wheels}=buildShuttle(line);scene.add(bus);
  let s=0,dir=1,current=0,target=1,speed=0,wait=4;
  const tangent=v3(),point=v3();
  function pose(){
    track.getPointAt(s/length,point);track.getTangentAt(s/length,tangent);
    tangent.multiplyScalar(dir);
    bus.position.set(point.x,ground(point.x,point.z,2.1)??.18,point.z);
    bus.rotation.y=Math.atan2(-tangent.x,-tangent.z);
  }
  function stopAt(index,direction=1){
    current=index;s=stops[index].s;speed=0;wait=3.5;
    dir=line.loop||index===0?1:index===stops.length-1?-1:direction;
    target=(index+dir+stops.length)%stops.length;pose();
  }
  stopAt(line===routes[2]?stops.length-1:0);
  return {line,bus,stops,track,tangent,stopAt,get speed(){return speed},get next(){return target},
    get parked(){return wait>0?current:-1},
    advance(dt,foot,riding){
      bus.visible=riding||bus.position.distanceToSquared(foot)<340**2;
      if(wait>0){wait=Math.max(0,wait-dt);return}
      if(!riding&&bus.position.distanceToSquared(foot)<20&&tangent.dot(foot.clone().sub(bus.position))>.3){speed=0;return}
      const remaining=line.loop?(stops[target].s-s+length)%length:Math.abs(stops[target].s-s);
      speed=Math.min(line.loop?8.6:12,speed+dt*2.85,Math.sqrt(5.6*remaining));
      const step=Math.min(speed*dt,remaining);
      if(remaining<=step+.001){stopAt(target,dir);return}
      s+=dir*step;if(s>=length)s-=length;
      for(const w of wheels)w.rotation.x-=step/.353;
      pose();
    }};
}

function stationSigns(scene,ground){
  const stations=new Map();
  for(const route of routes)for(const stop of route.stops){
    if(!stations.has(stop.label))stations.set(stop.label,{...stop,route,lines:[]});
    stations.get(stop.label).lines.push(route.number);
  }
  const pole=new T.CylinderGeometry(.048,.072,2.86,8),metal=new T.MeshStandardMaterial({color:0x293e40});
  const panel=new T.PlaneGeometry(1.84,.94);
  for(const {route,index,x,z,label,lines} of stations.values()){
    const [u,v]=route.path[index+1]||route.path[index-1];
    const yaw=Math.atan2(u-x,v-z),px=x+Math.cos(yaw)*4.7,pz=z-Math.sin(yaw)*4.7;
    const y=ground(px,pz,2.1)??.11;
    const sign=new T.Group();sign.name='接驳站牌 · '+label;scene.add(sign);
    const post=new T.Mesh(pole,metal);post.position.set(px,y+1.43,pz);sign.add(post);
    const c=document.createElement('canvas');c.width=768;c.height=384;
    const ctx=c.getContext('2d');
    ctx.fillStyle='#f5efdc';ctx.fillRect(0,0,768,384);
    ctx.fillStyle='#103736';ctx.fillRect(0,0,768,100);
    fan(ctx,65,66,35,'#efd79d');ctx.fillStyle='#ffefd1';
    title(ctx,'校园接驳',228,51,222,45,6,'system-ui',600);
    for(const [i,n] of lines.entries()){
      const center=696-i*124;
      ctx.fillStyle=routes.find(r=>r.number===n).color;ctx.fillRect(center-52,12,104,76);
      ctx.fillStyle='#fff';title(ctx,n,center,51,90,51,2,sans,700);
    }
    ctx.fillStyle='#133e39';title(ctx,label,384,208,679,124,9);
    ctx.fillStyle='#526456';title(ctx,translations[label]||'JIULONGHU CAMPUS',384,305,679,28,4,sans,600);
    ctx.fillStyle=route.color;ctx.fillRect(0,365,768,19);
    ctx.fillStyle='#ad8848';ctx.fillRect(40,349,688,2);
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
    const mat=new T.MeshStandardMaterial({map,roughness:.58,emissiveMap:map,emissive:0xafa18a});
    const casework=new T.Mesh(new T.BoxGeometry(1.906,1.011,.15),metal);
    casework.name='接驳站 · '+label;
    casework.rotation.y=yaw;casework.position.set(px,y+2.48,pz);
    casework.castShadow=true;casework.receiveShadow=true;sign.add(casework);
    for(const d of [-1,1]){
      const face=new T.Mesh(panel,mat);face.rotation.y=yaw+(d===1?0:Math.PI);
      face.position.set(px+.08*d*Math.sin(yaw),y+2.48,pz+.08*d*Math.cos(yaw));sign.add(face);
    }
  }
}

export function shuttle(scene,ground){
  const fleet=routes.map(line=>vehicle(scene,ground,line));
  stationSigns(scene,ground);
  let active=fleet[0],rider=false,destination=-1;
  function hud(){
    $('ride').hidden=!rider;
    $('departure').textContent=rider?'下车':'乘坐校园接驳车';
    const {parked,next,stops,line}=active;
    $('rideLabel').textContent=parked>=0?'停靠 · '+stops[parked].label:'下一站 · '+stops[next].label;
    $('rideLine').textContent=line.number+' '+line.name+(destination>=0?' → '+stops[destination].label:'');
    $('direct').hidden=destination<0;
    $('controls').classList.toggle('onBus',rider);
  }
  return {
    fleet,
    get riding(){return rider},
    get position(){return active.bus.position},
    get yaw(){return active.bus.rotation.y},
    get moving(){return active.speed},
    get arrived(){return rider&&destination>=0&&active.parked===destination},
    get stop(){return active.stops[active.parked]?.label},
    direct(){if(rider&&destination>=0)active.stopAt(destination)},
    board(fromHere=false,trip){
      destination=trip?.to??-1;
      if(!fromHere){
        active=fleet[trip?.line??0];const start=trip?.from??0;
        active.stopAt(start,destination>=0&&destination<start?-1:1);
      }
      rider=true;active.bus.visible=true;$('board').hidden=true;hud();
    },
    exit(teleport){
      const {bus,tangent}=active,point=bus.position;
      for(const side of [-1,1]){
        const x=point.x+tangent.z*2.3*side,z=point.z-tangent.x*2.3*side;
        if(!teleport(['自定义标记',x,z,bus.rotation.y]))continue;
        rider=false;destination=-1;hud();return true;
      }
      destination=-1;hud();
      return false;
    },
    tick(dt,foot,canBoard){
      const parked=active.parked;
      for(const v of fleet)v.advance(dt,foot,rider&&active===v);
      if(!rider)active=fleet.reduce((a,b)=>a.bus.position.distanceToSquared(foot)<b.bus.position.distanceToSquared(foot)?a:b);
      $('board').hidden=rider||!canBoard||active.bus.position.distanceTo(foot)>6;
      if(!$('board').hidden)$('nearLine').textContent=active.line.number+' 上车';
      if(rider&&parked!==active.parked)hud();
    }
  };
}
