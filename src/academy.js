import * as T from 'three';
import {adviser,spot} from './mentor.js';
import {axis,campus,academyFront,academyArrival,atAcademyDoor} from './taoyuan-plan.js';
import {interior,exhibits,bays} from './academy-interior.js';
import {origin} from './academy-kit.js';
import {contactShadow} from './life.js';
import {rng} from './world.js';

const $=id=>document.getElementById(id);
export const porch=[...academyArrival.slice(0,3),axis+Math.PI];
export function academy(scene,world,actor,seats,state){
  const button=$('academyUse'),fade=$('academyFade'),map=$('mini').getContext('2d');
  const outside=$('place').querySelector('span').textContent;
  let room,elapsed=0,change=null,switched=false;
  const pin=new T.Group();
  const [x,z]=campus(academyFront.door,academyFront.marker);
  pin.position.set(x,.199,z);pin.rotation.y=axis;scene.add(pin);
  const gold=new T.MeshBasicMaterial({color:0xffdf82,transparent:true,depthWrite:false});
  for(const [r,w] of [[1.11,.042],[1.215,.013]]){
    const circle=new T.Mesh(new T.RingGeometry(r-w,r,64),gold);circle.rotation.x=-Math.PI/2;pin.add(circle);
  }
  for(const side of [-1,1]){
    const line=new T.Mesh(new T.BoxGeometry(.6,.016,.073),gold);
    line.rotation.y=-side*.58;line.position.set(.25*side,0,.09);pin.add(line);
  }
  const inside=()=>!!state.academy;
  function useScene(value){
    if(value&&!room){
      room=interior(world,seats,rng(1957));
      room.shadow=contactShadow(room.scene);
      room.adviser=adviser(room.scene,world,state);world.step();
    }
    if(value)room.scene.add(actor.root);else scene.add(actor.root);
    $('mentorTag').hidden=true;
    document.body.classList.toggle('jx-inside',value);
    $('place').querySelector('span').textContent=value?'健雄书院 · 一层':outside;
    $('target').hidden=true;button.hidden=true;
  }
  function switchRoom(fn){
    if(change)return;
    change=fn;elapsed=0;switched=false;
    fade.hidden=false;fade.style.opacity=0;
    document.body.classList.add('jx-moving');
  }
  function step(dt){
    if(!change)return;
    elapsed+=dt;
    const t=elapsed/.31;
    if(t>=1&&!switched){
      switched=true;change();elapsed=.31;
    }
    fade.style.opacity=String(Math.min(1,t,Math.max(0,2.24-t)));
    if(t>=2.24){change=null;fade.hidden=true;document.body.classList.remove('jx-moving')}
  }
  function action(p){
    if(inside()){
      const u=p.x-origin;
      if(u< -20.78&&Math.abs(p.z+.94)<1.86)return 'exit';
      if(room.adviser.near(p))return 'mentor';
      if(p.z>4.89){
        const panel=bays.findIndex(x=>Math.abs(x-2.17-u)<1.747);
        if(panel>=0)return 'panel'+panel;
      }
      if(u>16.5&&u<22.24&&p.z> -3.12&&p.z< -1.286)return 'coffee';
    }else if(p.y<.64&&atAcademyDoor(p.x,p.z))return 'enter';
    return '';
  }
  function hint(p,t,option){
    pin.visible=!inside()&&Math.abs(p.x-x)<48&&Math.abs(p.z-z)<48;
    if(pin.visible)gold.opacity=.72+.201*Math.cos(t*3.14);
    button.hidden=!option||!!change;
    if(!option)return;
    const label={mentor:'与林老师交谈',enter:'进入健雄书院',exit:'返回桃七八',
      coffee:'来杯热咖啡',dismount:'下车步行'}[option]||'看展 · '+exhibits[+option.at(-1)][0];
    if($('academyLabel').textContent!==label)$('academyLabel').textContent=label;
  }
  function draw(p){
    const u=p.x-origin,v=p.z;
    $('area').textContent=u< -17.65?'门厅':u< -9?'多功能报告厅':u>13.56?'健雄咖啡厅':
      v>4.66?'吴健雄文化展廊':v< -2.63?'导师与讨论室':'共享学习区';
    const c=map;
    c.fillStyle='#12272b';c.fillRect(0,0,360,360);
    c.fillStyle='#f1edde';c.fillRect(19,112,322,136);
    const label=(name,x,z,color='#fff6df',sz=20)=>{
      c.textAlign='center';c.font='600 '+sz+'px system-ui';c.fillStyle=color;c.fillText(name,x,z);
    };
    for(const [x,z,w,h,title] of [[21,116,36,128,'门'],[60,116,55,128,'报告'],[119,116,154,37,'导师 · 讨论'],[119,160,154,46,'阅读'],[119,210,154,34,'展廊'],[276,116,62,128,'咖啡']]){
      c.fillStyle=h>100?'#89644b':'#476c71';c.fillRect(x,z,w,h);label(title,x+w/2,z+h/2+7);
    }
    label('健雄书院',180,88);label('←  西侧出口',155,286);
    c.beginPath();c.arc(180+6.935*spot.x,180+9.16*spot.z,7,0,2*Math.PI);
    c.fillStyle='#ffda79';c.fill();c.strokeStyle='#654825';c.lineWidth=2;c.stroke();
    c.save();c.translate(180+6.935*u,180+9.16*v);c.rotate(-state.yaw);
    c.fillStyle='#ffe083';c.strokeStyle='#182f35';c.lineWidth=4;
    c.beginPath();c.moveTo(0,-17);c.lineTo(12,12);c.lineTo(0,7);c.lineTo(-12,12);c.closePath();c.fill();c.stroke();c.restore();
  }
  return {useScene,switchRoom,step,action,hint,draw,
    get scene(){return inside()?room.scene:scene},
    get room(){return room},get active(){return inside()},get busy(){return !!change}};
}
