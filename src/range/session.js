import * as T from 'three';
import html from './session.html';
import css from './range.css';
import {rangeOrigin,eye,floor} from './plan.js';
import {trial,advance,markKey,begin,release,cancel,aim,walk,faceAt} from './match.js';
import {rangeControls} from './controls.js';
import {equipmentView} from './gear.js';
import {rangeBoard} from './board.js';

export function installRange(){
  const style=document.createElement('style');style.textContent=css;document.head.append(style);
  document.body.insertAdjacentHTML('beforeend',html);
}

export function targetPractice({$,state,renderer,camera,sounds,save,resize,redraw}){
  const dialog=$('rangeSession'),board=rangeBoard($,dialog);
  let g=trial(),field,gear=null,zoom=0,clock=0,metresPerPixel=.01,delay=0,stridePhase=0,bob=0;
  const live=()=>dialog.open&&dialog.dataset.view==='play';
  function fire(){
    if(!release(g))return;
    sounds.range(g.tool,g.releaseDraw);
    // A pistol scores at the displayed frame, without waiting on the next
    // slow render. An arrow stays in local flight until its impact.
    simulate(0);
  }
  function simulate(step){
    const prior=g.shots.length,draw=g.draw,ready=g.ready,queued=g.queued;
    advance(g,step);
    if(g.tool==='bow'&&!g.done){
      if(ready>0&&!g.ready)sounds.range('nock');
      if(queued&&g.held)sounds.range('draw');
      if(draw<1&&g.draw===1)sounds.range('anchor');
    }
    if(g.shots.length!==prior){
      board.progress(g);sounds.range('mark',g.last.points);
    }
    if(g.done&&delay===0){
      const key=markKey(g),bests=(state.rangeBests??={}),previous=bests[key];
      g.record=previous===undefined||g.score>previous;
      if(g.record){bests[key]=g.score;save()}
      delay=.77;
    }
  }
  const controls=rangeControls({$,dialog,live,pause,
    move(dx,dy){if(!g.done&&Number.isFinite(dx+dy))aim(g,g.x+dx*metresPerPixel,g.y+dy*metresPerPixel)},
    stride(right,forward){
      const speed=(g.held?1.15:2.44)*(1-.54*zoom);
      const travel=walk(g,right*speed,forward*speed);
      stridePhase+=travel*5.7;
      if(travel>.001)bob=Math.min(1,bob+travel*6);
    },
    draw(){
      if(!begin(g,true))return false;
      if(g.tool==='pistol')fire();else if(g.held)sounds.range('draw');
      return true;
    },loose:fire,cancel:gently=>cancel(g,gently)
  });
  function setup(){
    board.show('setup');controls.reset();g=trial(g);zoom=0;delay=0;
    board.choices(g,state.rangeBests);
    if(dialog.open)$('rangeStart').focus({preventScroll:true});
    redraw();
  }
  function start(){
    g=trial(g);zoom=0;delay=0;bob=stridePhase=0;
    board.begin(g);board.frame(g);controls.capture();
  }
  function pause(){
    if(!live())return;
    if(g.done){finish();return}
    board.show('pause');controls.reset();$('rangeResume').focus({preventScroll:true});
  }
  function finish(){
    board.result(g,g.record);controls.reset();sounds.range('end',g.score);
  }
  $('rangeStart').onclick=$('rangeReplay').onclick=$('rangeReset').onclick=start;
  $('rangeStop').onclick=pause;
  $('rangeResume').onclick=()=>{board.show('play');controls.capture()};
  for(const button of dialog.querySelectorAll('[data-repick]'))button.onclick=setup;
  for(const button of dialog.querySelectorAll('[data-leave]'))button.onclick=()=>dialog.close();
  for(const key of ['tool','mode','distance']){
    for(const b of dialog.querySelectorAll('[data-'+key+']')){
      b.onclick=()=>{
        g=trial({...g,[key]:key==='distance'?Number(b.dataset[key]):b.dataset[key]});
        board.choices(g,state.rangeBests);redraw();
      };
    }
  }
  dialog.addEventListener('close',()=>{
    controls.reset();field.targets.frame(null);resize();redraw();
  });
  const [x,z,a]=rangeOrigin,centre=new T.Vector3(x,floor+eye,z),point=new T.Vector3();
  const sin=Math.sin(a),cos=Math.cos(a);
  function pose(step){
    const preview=dialog.dataset.view==='setup',aspect=camera.aspect;
    if(live()){
      clock+=step;
      if(g.done){
        advance(g,step);
        delay-=step;
        if(delay<=0)finish();
      }else{
        bob*=Math.exp(-step*7);controls.step(step);simulate(step);
        zoom=T.MathUtils.damp(zoom,controls.zoom?1:0,15,step);
      }
      board.frame(g);
    }
    field.targets.frame(g,preview);
    const narrow=aspect<.89,d=g.distance+g.back;
    // Use the same plane for camera rotation and scoring. The centre pixel
    // goes through exactly (g.x, g.y) even on a tall phone or while zooming.
    const hitWidth=g.mode==='fixed'&&!preview?2.6:5.91;
    const halfHeight=Math.max(.311*d,hitWidth/aspect)*(1-.52*zoom);
    metresPerPixel=2*halfHeight/Math.max(1,innerHeight);
    centre.set(x+cos*g.side+sin*g.back,floor+eye,z-sin*g.side+cos*g.back);
    camera.position.copy(centre);
    if(preview){
      camera.fov=narrow?55:36;
      camera.rotation.set(narrow?-.217:-.009,a+(narrow?0:.136),0,'YXZ');
    }else{
      camera.fov=2*Math.atan(halfHeight/d)*180/Math.PI;
      camera.rotation.set(Math.atan2(g.y,Math.hypot(d,g.x-g.side)),a-Math.atan2(g.x-g.side,d),0,'YXZ');
    }
    camera.updateProjectionMatrix();
    return centre;
  }
  return {get active(){return dialog.open},
    open(site){
      if(dialog.open)return;
      field=site;gear??=equipmentView();
      setup();dialog.showModal();
    },
    pose,
    foreground(day){
      const preview=dialog.dataset.view==='setup';
      if(live())board.guide(point.set(faceAt(g),eye,-g.distance).applyMatrix4(field.root.matrixWorld).project(camera),g.done);
      if(!preview||camera.aspect>=.89)gear(renderer,preview,clock,g,zoom,day,camera.aspect,stridePhase,bob);
    },
    snapshot:()=>({view:dialog.open?dialog.dataset.view:'campus',...g,zoom,metresPerPixel})
  };
}
