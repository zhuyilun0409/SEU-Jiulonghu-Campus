import {topics,classmates} from './people/topics.js';
import {colleges} from './taoyuan-plan.js';
import * as T from 'three';
import {lightPeople} from './night.js';
import {population} from './people/population.js';
import {rng} from './world.js';
import {places,$} from './map.js';
import {basketballLife} from './people/practice.js';
import {lawnLife} from './lawn/life.js';

export function students(scene,ground,footpaths){
  const lawn=lawnLife(scene),basketball=basketballLife(scene,ground);
  const walkers=population(scene,ground,footpaths,rng(1919),lightPeople,(foot,t,hour,dt,add)=>{
    lawn(foot,t,hour,dt,add);
    basketball(foot,t,hour,dt,add);
  });
  walkers.lawn=lawn;
  return walkers;
}

export function conversation(state,notify){
  let partner=null;
  const dialog=$('chat');
  dialog.addEventListener('close',()=>{partner=null});
  function open(actor){
    if(!actor?.root.visible||!actor.lane)return;
    partner=actor;
    const topic=topics[actor.lane.activity];
    const [name,story,...ids]=topic?
      [topic[0],topic[1],...topic[2].map(n=>places.findIndex(p=>p[0].includes(n))).filter(i=>i>=0)]:
      actor.lane.taoyuan?
      ['陶同学','从桃七走到中庭，面向桃八，左边是秉文的圆窗，右边白色雨棚下是健雄书院正门。',...colleges.map(n=>places.findIndex(p=>p[0]===n))]:
      classmates[Math.floor(Math.abs(actor.lane.phase))%classmates.length];
    const greeting=state.hour<6||state.hour>=18?'晚上好':state.hour<11?'早上好':'你好';
    $('classmate').textContent=name;
    $('line').textContent=greeting+'！'+story;
    $('directions').replaceChildren();
    for(const id of ids){
      const pin=places[id],button=document.createElement('button');
      button.className='action';button.textContent='问路 · '+pin[0];
      button.onclick=()=>{
        const dx=pin[1]-state.pos[0],dz=pin[2]-state.pos[1];
        const dir=['北','东北','东','东南','南','西南','西','西北'][(Math.round(Math.atan2(dx,-dz)*4/Math.PI)+8)%8];
        const dist=Math.round(Math.hypot(dx,dz));
        $('line').textContent=dist<20?'我们就在附近。':pin[0]+'在'+dir+'边，直线约 '+dist+' 米。我给你标在地图上吧？';
        const mark=document.createElement('button');
        mark.className='action primary';mark.textContent='标记目的地';
        mark.onclick=()=>{state.pin=pin;dialog.close();notify('已标记 · '+pin[0])};
        $('directions').replaceChildren(mark);
      };
      $('directions').append(button);
    }
    dialog.showModal();
  }
  return {open,get partner(){return partner}};
}

export function contactShadow(scene){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=96;
  const ctx=canvas.getContext('2d'),g=ctx.createRadialGradient(48,48,0,48,48,48);
  g.addColorStop(0,'#17202ae0');g.addColorStop(.35,'#17202a8a');g.addColorStop(1,'#17202a00');
  ctx.fillStyle=g;ctx.fillRect(0,0,96,96);
  const s=new T.Mesh(new T.PlaneGeometry(1.25,1.16),new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:new T.CanvasTexture(canvas),polygonOffset:true,polygonOffsetFactor:-1}));
  s.rotation.x=-Math.PI/2;scene.add(s);
  function update(foot,ground,bike,riding){
    if(riding){s.visible=false;return}
    const floor=ground(foot.x,foot.z,foot.y+.16);
    s.visible=floor!=null;
    if(!s.visible)return;
    s.position.set(foot.x,floor+.013,foot.z);
    s.scale.y=bike?1.4:1;s.material.opacity=.87/(1+Math.max(0,foot.y-floor));
  }
  update.dispose=()=>{s.geometry.dispose();s.material.map.dispose();s.material.dispose()};
  return update;
}
