import {collegeAt} from './taoyuan-plan.js';
import * as T from 'three';
import {places,$} from './map.js';

export function explore(scene,state,notify,store,ground){
  const route=[[61,397],[64.5,451],[68,511],[72,576],[75,632],[78,685]];
  const gate=new T.Group(),aqua=new T.MeshBasicMaterial({color:0x32f4dd,transparent:true,opacity:.8});
  const band=new T.Mesh(new T.TorusGeometry(4,.113,8,56,Math.PI),aqua);
  gate.add(band);
  const line=new T.Mesh(new T.BoxGeometry(8,.065,.29),aqua);
  gate.add(line);scene.add(gate);gate.visible=false;
  let index=0,elapsed=0,prevPin=null;
  function checkpoint(){
    const [x,z]=route[index];
    gate.visible=true;gate.position.set(x,(ground(x,z)??0)+.04,z);gate.rotation.y=-.062;
    aqua.color.set(index===route.length-1?0xffc94b:0x32f4dd);
  }
  function end(done=false){
    if(!index)return;
    if(done){
      const best=elapsed<(state.record??Infinity);
      if(best)state.record=elapsed;
      notify((best?'新纪录 · ':'骑行完成 · ')+elapsed.toFixed(2)+' 秒');
    }
    state.pin=prevPin;gate.visible=false;index=0;
    $('raceTime').hidden=true;
    store();
  }
  return {
    get active(){return index>0},
    start(teleport){
      if(!teleport(['中央大道',...route[0],-Math.PI+.062]))return;
      prevPin=state.pin;state.pin=null;
      index=1;elapsed=0;
      checkpoint();$('raceTime').hidden=false;
    },
    end,
    menu(){
      $('trialName').textContent=index?'退出骑行计时':'中央大道 · 骑行计时';
      $('best').textContent=state.record?state.record.toFixed(2)+' s':'288 m';
    },
    tick(foot,dt,speed){
      if(!index)return;
      if(!state.bike){end();return}
      if(elapsed>0||Math.abs(speed)>.01)elapsed+=dt;
      const [x,z]=route[index];
      const distance=Math.hypot(foot.x-x,foot.z-z);
      $('raceTime').textContent=index+' / '+(route.length-1)+'   ·   '+Math.round(distance)+' m   ·   '+elapsed.toFixed(2)+' s';
      if(distance<4.1){
        index++;
        if(index===route.length)end(true);else checkpoint();
      }
    },
    stamp(foot){
      const campusRoom=foot.y<3&&collegeAt(foot.x,foot.z);
      let place=campusRoom&&places.find(p=>p[0]===campusRoom),best=place?0:48;
      for(const pin of places){
        const d=Math.hypot(pin[1]-foot.x,pin[2]-foot.z);
        if(d<best){place=pin;best=d}
      }
      if(!place)return;
      if(!state.album.includes(place[0])){
        state.album.push(place[0]);store();
        notify('校园留影  '+state.album.length+' / '+places.length+'  ·  '+place[0]);
      }
    }
  };
}
