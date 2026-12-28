import * as T from 'three';
import {createFlight,normalizeKite,stepFlight,field,windLabel,landKite} from './model.js';
import {kiteControls} from './controls.js';
import {kiteRig} from './rig.js';
import {company} from './company.js';
import {starTeam} from './team.js';
import {windGate} from './gate.js';

export function kiteWorld({scene,camera,render,sky,update,daylight,state,actor,anchor,yaw,design,notify,save,sounds,free=false,redraw,edit,capture,population,online=null}){
  const kite=normalizeKite(design),rig=kiteRig(scene,actor,yaw,kite);
  const {root,worldPosition}=rig;
  const game=createFlight(free),target=free?null:windGate(scene,yaw);
  let active=true,time=0,overview=!free||!!online;
  const hud=id=>document.getElementById(id),panel=hud('kite3dHud'),pause=hud('kiteBreak');
  const lift=hud('kite3dLift'),hint=hud('kite3dHint'),exit=hud('kite3dExit'),hold=hud('kite3dPause');
  const cameraButton=hud('kite3dView');
  const controls=kiteControls(hud('kite3dPad'),hud('kite3dBoost'),hud('kite3dReel'),hud('kite3dStick'));
  const guide=matchMedia('(pointer:coarse)').matches?'拖动控制方向 · 长按借风或收线':'WASD 或方向键　·　Shift 借风　·　空格收线';
  lift.hidden=false;panel.hidden=false;
  hud('kite3dName').textContent=kite.name||'我的风筝';
  hud('kite3dMode').textContent=free?(online?'好友房 · 草坪同飞':'中央大草坪 · 自由放飞'):'中央大草坪 · 穿圈';
  hud('kiteClockLabel').textContent=free?'已飞':'剩余';
  hud('kiteScoreBox').hidden=hud('kiteCountBox').hidden=free;
  exit.textContent='收线';hold.textContent='暂停';hint.textContent=guide;
  cameraButton.hidden=!free;cameraButton.textContent=overview?'跟随':'全景';
  actor.root.visible=true;actor.root.position.copy(anchor);
  const back=new T.Vector3(Math.sin(yaw),0,Math.cos(yaw)),side=new T.Vector3(Math.cos(yaw),0,-Math.sin(yaw));
  const plane=anchor.clone().addScaledVector(back,-field.depth),up=new T.Vector3(0,1,0);
  const focus=plane.clone().addScaledVector(up,9.6),aim=new T.Vector3(),targetPoint=new T.Vector3();
  const group=online?company(online,panel,camera,rig,game,controls,kite,anchor,side,back):null;
  const button=hud('kiteStars');
  const team=online?.room.stars&&free?starTeam({room:online.room,sounds,scene,anchor,yaw,button,panel}):null;
  let follow=overview?0:1;
  function view(dt){
    const horizontal=camera.aspect*Math.tan(camera.fov*Math.PI/360);
    const maxD=Math.max(22.5,14.5/horizontal);
    if(free)group?.view(dt,horizontal,maxD);
    follow=T.MathUtils.damp(follow,overview?0:1,3.84,dt);
    const nearD=Math.max(11.35,4.61/horizontal);
    const distance=maxD+(group?.extra||0);
    // A narrow six-player view can back past the red campus photo frame
    // at the south end of the lawn. Rise before the crossbeam, including
    // while the view transitions back from a close follow shot.
    const elevation=1.32+12*T.MathUtils.smoothstep(distance,49,74);
    targetPoint.copy(plane).addScaledVector(up,elevation).addScaledVector(back,distance).addScaledVector(side,group?.offset||0);
    if(follow>.001){
      aim.copy(root.position).addScaledVector(back,nearD).addScaledVector(up,-3.31);
      targetPoint.lerp(aim,follow);
    }
    camera.position.copy(targetPoint);
    aim.copy(focus).addScaledVector(side,group?.offset||0).lerp(root.position,follow).addScaledVector(up,-.67*follow);
    camera.lookAt(aim);
  }
  const cells=Object.fromEntries(['Altitude','Wind','Stability','Rings','Score','Time','Hint'].map(k=>[k,hud('kite3d'+k)]));
  const fill=(id,text)=>{if(cells[id].textContent!==String(text))cells[id].textContent=text};
  function updateHud(){
    fill('Altitude',Math.round(game.altitude));fill('Wind',windLabel(game.wind));
    fill('Stability',Math.round(game.stability*100));fill('Rings',game.rings);fill('Score',Math.round(game.score));
    fill('Time',free?Math.floor(game.time):Math.ceil(game.limit-game.time));
    if(game.finished)return;
    if(online&&!online.room.connected){fill('Hint','连接已断开 · 可继续独自放飞');return}
    if(team?.hint){fill('Hint',team.hint);return}
    if(group&&free&&game.time>4){
      fill('Hint',group.others?(group.others+1)+' 人同飞 · '+(team?'点连星一起闯关':'暂停可合影'):'好友可从聊天面板加入放飞');return;
    }
    const elapsed=game.time-game.lastRing;
    fill('Hint',free?(game.time<5?guide:Math.round(game.line)+' 米线 · 暂停可拍照'):
      elapsed<1.25?game.chain+' 连穿  +'+game.reward:game.chain?'再穿一圈 · 剩余 '+(4-elapsed).toFixed(1)+' 秒':
      game.time<4?guide:'让风筝中心穿过金圈 · 4 秒内连穿加分');
  }
  population.lawn.kite(true);
  function draw(step){
    const input=controls.input();
    rig.fly(game,input,time,step,anchor,camera,view);
    target?.frame(game,worldPosition);
    group?.draw(step,1-daylight(state.hour),follow<.65,team?.enabled);
    team?.draw(time);
    updateHud();
    population(anchor,time,state.hour,step);
    sky(camera,anchor,state.hour,state.weather,time,state.quality,state.frameLimit,state.season);
    update(anchor,time,state.hour,[280,510,815][state.quality],state.quality);
    render(scene,camera,state.quality,daylight(state.hour),state.weather===2&&state.season!==4);
  }
  function frame(step){
    if(!active)return;
    team?.refresh();
    if(pause.open||game.finished){draw(0);return}
    time+=step;
    sounds.frame(step,time,0,false,false,false,false,Math.abs(game.wind)*.4);
    const rings=game.rings;
    const input=controls.input();
    stepFlight(game,team?.locked?{}:input,step);
    team?.advance(game,input,step);
    if(game.rings>rings)sounds.kiteRing(game.chain);
    if(game.finished){
      controls.clear();lift.hidden=true;
      hint.textContent=landKite(game,state);exit.textContent='返回校园';hold.textContent='再放一次';
      sounds.frame(0,time,0,false,true);panel.dataset.still='true';save?.();
    }
    draw(step);
  }

  const events=new AbortController();
  const on=(node,kind,fn)=>node.addEventListener(kind,fn,{signal:events.signal});
  function resume(){controls.clear();if(pause.open)pause.close();redraw()}
  function restart(){
    Object.assign(game,createFlight(free));time=0;
    hold.textContent='暂停';exit.textContent='收线';lift.hidden=false;delete panel.dataset.still;
    resume();
  }
  function stop(){
    if(!active||pause.open||game.finished)return;
    controls.clear();sounds.frame(0,time,0,false,true);
    hud('kiteBreakMode').textContent=free?'中央大草坪　/　自由放飞':'中央大草坪　/　穿圈挑战';
    hud('kiteBreakTitle').textContent='放飞暂停';
    hud('kiteBreakText').textContent=team?.enabled?team.hint:free?'风筝停在这里，继续时再乘风而起。':
      '穿过 '+game.rings+' 个风圈，最高连穿 '+game.bestChain+' 次。';
    hud('kiteBreakAlt').textContent=game.altitude.toFixed(1)+' m';
    hud('kiteBreakLine').textContent=game.line.toFixed(1)+' m';
    hud('kiteBreakTime').textContent=Math.round(game.time)+' s';
    hud('kite3dPhoto').textContent=online?'保存合影到本机':'存到游戏相册';
    hud('kiteFreeze').hidden=!!online||!!game.finished;
    pause.showModal();
  }
  function end(){
    if(!active)return;
    active=false;events.abort();controls.dispose();panel.hidden=true;delete panel.dataset.still;
    if(pause.open)pause.close();
    population.lawn.kite(false);
    rig.dispose(target?.group||team?.group);team?.dispose();
    actor.root.rotation.y=yaw;
    group?.dispose();
    if(!game.finished){const summary=landKite(game,state);save?.();notify?.(summary)}
    else notify?.('已回到中央大草坪');
    redraw();
  }
  function switchView(){
    if(!free||pause.open)return;
    overview=!overview;cameraButton.textContent=overview?'跟随':'全景';
  }
  function join(){
    if(!team||pause.open)return;
    team.toggle();
    if(team.enabled&&!overview)switchView();
  }
  if(team)on(button,'click',join);
  on(exit,'click',end);
  on(hold,'click',()=>game.finished?restart():stop());
  on(cameraButton,'click',switchView);
  on(hud('kite3dContinue'),'click',resume);
  on(hud('kite3dNext'),'click',restart);
  on(hud('kite3dReturn'),'click',end);
  on(hud('kite3dEdit'),'click',()=>{end();edit()});
  on(hud('kite3dPhoto'),'click',()=>{
    if(online){capture(false);hud('kite3dPhoto').textContent='再次保存合影';return}
    const ok=capture(true);
    hud('kite3dPhoto').textContent=ok?'已存到游戏相册':'存储不足，请重试';
    if(ok)save?.();
  });
  on(window,'blur',stop);on(document,'visibilitychange',()=>{if(document.hidden)stop()});
  function keydown(event){
    if(!active||event.metaKey||event.altKey||event.ctrlKey)return false;
    if(event.code==='KeyP'){if(!event.repeat)pause.open?resume():game.finished?restart():stop();return true}
    if(pause.open)return false;
    if(event.code==='Escape'||event.code==='KeyE'){if(!event.repeat)end();return true}
    if(team&&event.code==='KeyG'){if(!event.repeat)join();return true}
    if(event.code==='KeyV'){if(!event.repeat)switchView();return true}
    return !game.finished&&controls.key(event,true);
  }
  function keyup(event){controls.key(event,false)}
  return {frame,keydown,keyup,end,game,get goal(){return team?.goal},get active(){return active},
    get busy(){return !free||!!group||controls.steering}};
}
