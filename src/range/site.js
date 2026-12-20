import * as T from 'three';
import {batch,paint,group,mesh,pi} from './geometry.js';
import {eye,floor,rangeOrigin} from './plan.js';
import {makeTargets} from './targets.js';

const ink=0x193b43,blue=0x2a5460,mint=0x89afb0,cream=0xf4edd7,oak=0xb57243,gold=0xeeaf43;
const font='"PingFang SC","Microsoft YaHei",sans-serif';
function panel(g,w,h){
  g.fillStyle='#103942';g.fillRect(0,0,w,h);
  g.lineWidth=3;g.strokeStyle='#d0ae71';g.strokeRect(13,13,w-26,h-26);
  g.save();g.translate(152,h/2);
  for(const r of [70,46,21]){
    g.strokeStyle='#ffe3a0';g.lineWidth=8;g.beginPath();g.arc(0,0,r,0,2*pi);g.stroke();
  }
  g.rotate(-pi/4);g.fillStyle='#ffde86';g.fillRect(-4,-5,115,10);
  for(const d of [-1,1]){
    g.beginPath();g.moveTo(70,0);g.lineTo(93,24*d);g.lineTo(122,24*d);g.lineTo(103,0);g.fill();
  }
  g.restore();
  g.textAlign='center';g.fillStyle='#fff4d8';g.font='bold 113px "Songti SC","STSong",serif';
  [...'桃园射箭场'].forEach((c,i)=>g.fillText(c,328+i*130,144));
  g.fillStyle='#f4cc81';g.font='600 29px system-ui';g.fillText('T A O Y U A N    /    A R C H E R Y',588,202);
}
function floorPrint(g,w,h){
  g.fillStyle='#4477a1';g.fillRect(0,0,w,h);
  for(let j=0;j<14;j++){
    g.fillStyle=j%2?'#5279a3':'#6288ad';g.fillRect(0,h*j/14,w,h/14+1);
  }
  g.scale(w/19.55,h/40.38);g.translate(9.775,30.05);
  g.fillStyle='#c1d8d9';g.textAlign='center';g.font='600 0.7px system-ui';
  for(const x of [-8.51,-6,-2,2,6,8.51]){
    g.strokeStyle='rgba(230,247,239,.54)';g.lineWidth=.034;g.setLineDash([.42,.26]);
    g.beginPath();g.moveTo(x,.04);g.lineTo(x,-29.4);g.stroke();
  }
  for(const z of [5,10,15,18,20,25]){
    for(const x of [-7.3,7.3])g.fillText(z+' M',x,-z+.8);
    g.fillRect(-8.5,-z,17,.048);
    for(let i=-8;i<=8;i++)g.fillRect(i-.02,-z,.04,.18);
  }
  for(const x of [-8.62,8.62])g.fillRect(x,-30,.085,30);
  g.fillStyle='#274958';g.fillRect(-9.8,.03,19.6,10.4);
  for(let i=0;i<14;i++){
    g.fillStyle=i%2?'#385966':'#325260';g.fillRect(-9.7,.46+.71*i,19.4,.68);
  }
  g.fillStyle='#f8c465';g.fillRect(-9.72,.15,19.44,.15);
  for(const x of [-4,0,4]){
    g.fillStyle='#acc5bf';g.fillRect(x-1.41,.57,2.82,2.8);g.fillStyle='#253f49';g.fillRect(x-1.35,.62,2.7,2.7);
    g.fillStyle='#fff1be';g.fillText('0'+(x/4+2),x,2.24);
    g.fillStyle='#deae54';g.beginPath();g.moveTo(x,7.85);g.lineTo(x-.65,8.43);
    g.lineTo(x,8.15);g.lineTo(x+.65,8.43);g.closePath();g.fill();
  }
}
function cloth(g,w,h){
  g.fillStyle='#214b50';g.fillRect(0,0,w,h);
  for(let i=0;i<w;i++){
    const v=40+13*Math.sin(i*.129)+7*Math.sin(i*.25)+3*Math.sin(i*.673);
    g.fillStyle='rgb('+(v*.57)+','+(v+31)+','+(v+33)+')';g.fillRect(i,0,1,h);
  }
  g.fillStyle='#e0b668';g.fillRect(0,22,w,3);g.fillRect(0,h-19,w,3);
  g.textAlign='center';
  // Keep the central sight line clear at every target distance.
  g.fillStyle='#b8d9ce26';g.font='bold 140px system-ui';g.fillText('02',w/2,h*.68);
  for(const s of [-1,1]){
    g.fillStyle='#efd48abb';
    for(let i=0;i<5;i++)g.fillRect(w*(.5+s*.318)+(i-2)*14,55,7,18);
    g.fillStyle='#b8d9ce33';g.font='bold 140px system-ui';g.fillText(s<0?'01':'03',w*(.5+.319*s),h*.68);
    for(let j=0;j<4;j++)g.fillRect(w/2+s*(196+15*j),57,5,19);
  }
}
function railBanner(g,w,h){
  g.fillStyle='#164445';g.fillRect(0,0,w,h);
  g.fillStyle='#f5c569';g.fillRect(0,0,w,6);g.fillRect(0,h-6,w,6);
  g.fillStyle='#fff1ce';g.textAlign='center';g.font='bold 49px '+font;g.fillText('射 位 线     ·     请 勿 进 入 靶 道',w/2,81);
}
function placard(g,w,h){
  g.fillStyle='#142f35';g.fillRect(0,0,w,h);
  g.fillStyle='#ffdc88';g.font='bold 32px '+font;g.fillText('射箭场',34,64);
  g.fillStyle='#eee9d8';g.font='500 22px '+font;
  for(const [i,t] of ['01    选择器材','02    挑战十环','03    查看成绩'].entries())g.fillText(t,34,124+i*42);
  g.strokeStyle='#cba966';g.strokeRect(12,12,w-24,h-24);
}
function addStructure(root){
  const b=batch(),{box,rod}=b;
  // Slender white truss over the striped deck, low counters and bow racks.
  for(const z of [0,4.07,8.97]){
    for(const y of [3.78,4.14])box(cream,0,y,z,18.12,.089,.107);
    for(let i=0;i<24;i++)rod(cream,[-8.95+i*.746,3.78+(i%2)*.36,z],[-8.95+(i+1)*.746,4.14-(i%2)*.36,z],.028,.028,6);
    for(const x of [-8.89,-4.45,4.45,8.89]){
      if(z===0)box(ink,x,1.95,z,.13,3.98,.152);
      if(Math.abs(x)>8||z===0)rod(mint,[x,3.05,z],[x-Math.sign(x)*.63,3.77,z],.067,.067,6);
    }
  }
  box(ink,0,3.48,9.24,7.72,1.69,.24,.049);
  box(gold,0,2.627,9.24,7.67,.035,.26);
  for(const side of [-1,1]){
    const x=side*9.82;
    for(let i=0;i<=7;i++){
      const z=-29.9+i*4.27;
      box(blue,x,2.12,z,.11,4.24,.12);box(mint,x,4.22,z,.146,.12,.145);
      box(ink,x,.21,z,.23,.42,.225);
    }
    for(const y of [.24,2.04,4.11])box(blue,x,y,-15,.11,.075,30);
    box(blue,x,.18,-15,.15,.35,30);
    for(const d of [10,18,25]){
      box(ink,side*9.5,1.34,-d,.16,2.64,.21);
      box(gold,side*9.4,2.56,-d,.22,.096,.33);
    }
    // Slatted wood equipment cabinets.
    box(ink,7.96*side,.565,3.96,1.26,1.13,5.5);
    for(let i=0;i<34;i++)box(i%3?oak:0xd4965c,7.32*side,.604,1.35+i*.158,.055,.956,.124);
    box(cream,7.96*side,1.17,3.96,1.44,.096,5.62);
    for(let j=0;j<3;j++){
      const z=2.16+j*1.71;
      box(blue,7.97*side,1.27,z,.91,.094,1.35);
      for(let i=0;i<5;i++){
        const u=7.95*side+.078*i-.16;
        rod(ink,[u,1.32,z],[u,1.32,z+.85],.024);
        rod(i%2?gold:0xea6445,[u,1.32,z+.75],[u,1.32,z+1.04],.038);
      }
    }
    for(const x of [4.28,7.12]){
      box(ink,x*side,.276,7.68,.09,.55,.59);box(ink,x*side,.54,7.94,.083,.92,.076);
    }
    for(let i=0;i<4;i++)box(i%2?oak:0xca9154,5.7*side,.52,7.42+i*.14,3.47,.084,.124,.016);
    for(let i=0;i<2;i++)box(oak,5.7*side,.814+i*.19,8,3.47,.16,.067);
    for(const z of [1.38,6.95]){
      box(ink,4.32*side,4,z,5.14,.123,.302);
    }
    // Braced uprights, side returns and felt-covered rear wall.
    for(const x of [1.64,4.87,8.21]){
      box(blue,x*side,2.54,-30,.127,5.08,.14);
      rod(mint,[x*side,4.97,-30],[x*side,4.25,-29.46],.04);
      box(ink,x*side,4.24,-29.31,1.64,.19,.46);
    }
  }
  box(blue,0,2.17,-30.05,19.71,4.34,.38);
  box(ink,0,4.39,-29.88,19.88,.16,.55);
  for(let i=0;i<16;i++)box(i%2?blue:ink,-9.11+i*1.215,.22,-29.72,1.19,.39,.35);
  for(const x of [-9.7,-6,-2,2,6,9.7])box(ink,x,.47,-.69,.09,.94,.11);
  box(blue,0,.87,-.68,19.61,.091,.107);
  box(ink,0,.39,-.68,19.61,.055,.06);
  for(const x of [-4,0,4])box(blue,x,.636,-.594,3.43,.435,.09);
  for(const s of [-1,1]){
    box(blue,3.93*s,.98,9.27,.13,1.96,.13);
    box(ink,3.93*s,1.45,9.39,1.15,1.15,.105,.03);
    rod(blue,[3.93*s,2.27,9.27],[3.93*s,4,9.27],.07);
  }
  return b.finish(root,.16,.61,true);
}
export function rangeSite(scene){
  const [x,z,a]=rangeOrigin;
  const root=group(scene,x,floor,z);
  root.name='桃园射箭场';root.rotation.y=a;
  const steel=addStructure(root),lamps=new T.MeshBasicMaterial({color:0xfff3cf});
  const surface=(fn,w,h,weight=0)=>new T.MeshBasicMaterial({map:paint(w,h,fn),color:new T.Color().setScalar(1-weight)});
  const sign=surface(panel,1024,256),rail=surface(railBanner,1024,128),poster=surface(placard,256,256);
  function plane(material,w,h,x,y,z){return mesh(root,new T.PlaneGeometry(w,h),material,x,y,z)}
  plane(sign,7.58,1.58,0,3.48,9.371);
  for(const x of [-4,0,4])plane(rail,3.39,.412,x,.636,-.542);
  for(const side of [-1,1]){
    plane(poster,1.07,1.07,3.93*side,1.45,9.451);
    for(const z of [1.38,6.95])plane(lamps,4.86,.19,4.32*side,3.93,z).rotation.x=pi/2;
    for(const x of [1.64,4.87,8.21])plane(lamps,1.52,.143,x*side,4.203,-29.072);
  }
  const deckMap=paint(768,1536,floorPrint);
  const deck=new T.MeshStandardMaterial({map:deckMap,emissiveMap:deckMap,emissive:0xffffff,emissiveIntensity:0,roughness:.79});
  const ground=plane(deck,19.55,40.38,0,.009,-9.86);
  ground.rotation.x=-pi/2;ground.receiveShadow=true;
  const wall=surface(cloth,1536,384);
  plane(wall,19.57,4.11,0,2.125,-29.84);
  const net=paint(64,64,g=>{g.fillStyle='#c7d7ce';g.fillRect(0,0,3,64);g.fillRect(0,0,64,3)});
  net.wrapS=net.wrapT=T.RepeatWrapping;net.repeat.set(174,24);
  const wire=new T.MeshBasicMaterial({map:net,transparent:true,opacity:.38,side:T.DoubleSide,depthWrite:false});
  for(const side of [-1,1])plane(wire,30,4,9.82*side,2.06,-15).rotation.y=pi*.5;
  const targets=makeTargets(root);
  return {root,targets,
    light(day){
      wall.color.setScalar(.33+day*.55);
      steel.material.emissive.setRGB(.018,.038,.049).multiplyScalar(1-day);
      deck.emissiveIntensity=.45*(1-day);
      lamps.color.setScalar(1.65-.5*day);
    }
  };
}
