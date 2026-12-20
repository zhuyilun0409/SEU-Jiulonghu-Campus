import * as T from 'three';
import {vec,pi} from '../range/geometry.js';
import {intro,intermission,facing} from './battle.js';
import {getSchool} from './powers.js';
import {combatant} from './fighter.js';
import {platform} from './platform.js';
import {effects} from './fx.js';
import {penumbra} from './light.js';

const {lerp,smoothstep}=T.MathUtils;
function viewpoint(g,camera,preview,end,t,aspect){
  const [a,b]=g.fighters,small=1-smoothstep(aspect,.57,1.47);
  // Keep the horizon and fighting axis stable during a left/right slip.
  const w=lerp(1,.64,small);
  const origin=vec(a.x*lerp(.82,1.425,small),0,a.z);
  const target=vec();
  if(preview){
    // Three-quarter portrait, leaving the left third clear for the roster.
    const portrait=aspect<=.8;
    camera.fov=portrait?46:40;
    const offset=portrait?0:-aspect*.443;
    camera.position.set(-.47+.115*Math.sin(t*.31),1.19,a.z+(portrait?2.66:3.04));
    target.set(offset,.926,a.z);
  }else if(g.stage==='done'){
    const focus=g.fighters[g.winner],dir=facing(focus,g.fighters[1-g.winner]);
    const a=Math.atan2(dir.x,-dir.z)-.64;
    camera.fov=39+small*15;
    camera.position.set(focus.x+Math.sin(a)*1.59,1.32,focus.z-Math.cos(a)*1.59);
    target.set(focus.x+Math.cos(a)*aspect*.25,aspect>.8?1.29:1.09,focus.z+Math.sin(a)*aspect*.25);
  }else{
    const opening=g.stage==='ready'?smoothstep(g.wait/intro,.04,.98):0;
    let shake=0,kick=0;
    for(const e of g.events){
      const age=g.clock-e.t;
      if(e.tag==='impact'&&age<16){
        const weight=e.slot===3?1.34:e.slot===0?.36:.86;
        const k=weight*(1-age/16)**2;
        shake=Math.max(k,shake);kick=Math.max(k*(e.n===0?1:.64),kick);
      }
    }
    const launch=a.motion,blast=launch&&launch.slot?1-smoothstep(Math.abs(g.tick-launch.at),1,14):0;
    const dist=lerp(1.71,2.96,small)+opening*1.27+end*.8+.105*kick-.057*blast+.14*Math.abs(a.x);
    const side=1.22*w;
    const yaw=-Math.atan(side/dist)-.63*opening-.22*end;
    const axis=vec(Math.sin(yaw),0,-Math.cos(yaw)),range=Math.hypot(dist,side);
    camera.position.copy(origin).addScaledVector(axis,-range);
    camera.position.y=1.55+.23*small+.33*opening-.38*end+.017*Math.sin(t*92)*shake;
    const offset=lerp(.29,.151,small)+.21*opening+.12*end;
    const pan=-offset+.009*shake*Math.cos(t*128)+(.048*b.x-.084*a.x)*small;
    camera.fov=lerp(39,53,small)+4*opening+1.4*kick-1.23*blast-2.4*end;
    const overhead=launch&&['fall','nova','storm'].includes(launch.move.kind)?
      smoothstep(g.tick-launch.start,0,14)*(1-smoothstep(g.tick-launch.at,9,34)):0;
    const pitch=.116+.073*small+.068*opening-.073*end-.117*overhead;
    target.copy(camera.position).add(vec(Math.sin(pan),-pitch,-Math.cos(pan)));
  }
  camera.aspect=aspect;camera.near=.045;camera.far=180;
  camera.lookAt(target);camera.updateProjectionMatrix();camera.updateMatrixWorld();
}
export function arena(renderer,state){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera();
  const soft=penumbra(),actors=[0,1].map(i=>combatant(scene,i,soft));
  const ready=Promise.all(actors.map(a=>a.ready));
  const stage=platform(scene,state.quality===0),draw=effects(scene,actors);
  let time=0;
  function render(g,dt,preview){
    time+=dt;
    const end=g.stage==='done'?1:g.stage==='break'?smoothstep(intermission-g.wait,4,51):0;
    const aspect=innerWidth/innerHeight;
    stage(time,g.fighters.map(f=>getSchool(f.id).tone));
    viewpoint(g,camera,preview,end,time,aspect);
    for(const actor of actors)actor.update(g,time,dt,preview,end,state);
    draw(g,time,preview,camera);
    renderer.info.reset();
    renderer.render(scene,camera);
  }
  return {ready,render,camera,actors};
}
