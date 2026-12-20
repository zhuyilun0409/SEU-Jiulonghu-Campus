import * as T from 'three';
import {clamp,v3} from './world.js';
import {$,onCampus} from './map.js';
import {flightCeiling as ceiling} from './blink-landing.js';

export function flightControls(state,foot,kcc,ground,notify){
  let active=false,landing=false,lift=0,climb=0;
  const velocity=v3(),previous=v3();
  let priorAngle=0;
  // The fixed-step controller still owns collision and ground contact. Keep
  // its two most recent poses for in-between displays (e.g. 75 Hz WebKit).
  function remember(){
    previous.copy(foot);priorAngle=state.angle;
  }
  function pose(root,fraction){
    if(!active||previous.distanceToSquared(foot)>3.24)return;
    const alpha=clamp(fraction,0,1);
    root.position.lerpVectors(previous,foot,alpha);
    const da=state.angle-priorAngle;
    root.rotation.y=priorAngle+Math.atan2(Math.sin(da),Math.cos(da))*alpha;
  }
  function sync(){
    const button=$('flight');
    button.title=!active?(state.awakened?'御风起飞':'觉醒 · 御风'):landing?'取消降落':'降落';
    button.setAttribute('aria-label',button.title);
    button.setAttribute('aria-pressed',String(active));
    button.classList.toggle('learned',state.awakened);
    $('controls').classList.toggle('flying',active);
    $('controls').classList.toggle('landing',landing);
    $('height').hidden=!active;
    $('jump').title=active?'上升':'跳跃';
    $('jump').setAttribute('aria-label',$('jump').title);
  }
  sync();
  function stop(){
    if(!active)return;
    active=landing=false;lift=climb=0;velocity.set(0,0,0);
    kcc.enableAutostep(.34,.16,false);kcc.enableSnapToGround(.42);
    sync();
  }
  function hover(){
    landing=false;lift=climb=0;sync();
  }
  function toggle(){
    if(active){
      if(landing)return hover();
      if(ground(foot.x,foot.z,foot.y+.32)==null){
        hover();notify('下方是水面 · 已悬停');return;
      }
      lift=0;landing=true;sync();return;
    }
    if(!onCampus(foot.x,foot.z)){notify('校区外无法起飞');return}
    remember();active=true;state.awakened=true;
    lift=Math.min(ceiling,foot.y+6.5);
    kcc.disableAutostep();kcc.disableSnapToGround();
    sync();
  }
  function move(dt,x,y,axis,fast){
    if(axis>0&&landing)hover();
    if(axis)lift=0;
    const yaw=state.yaw,amount=Math.hypot(x,y);
    const s=(fast?34:16)/Math.max(1,amount);
    velocity.x=T.MathUtils.damp(velocity.x,(x*Math.cos(yaw)-y*Math.sin(yaw))*s,6,dt);
    velocity.z=T.MathUtils.damp(velocity.z,(-x*Math.sin(yaw)-y*Math.cos(yaw))*s,6,dt);
    if(velocity.lengthSq()<.0001)velocity.set(0,0,0);
    let target=axis*(fast?23:11);
    if(lift){
      target=clamp((lift-foot.y)*4,0,9);
      if(lift-foot.y<.06)lift=0;
    }
    if(landing){
      const floor=ground(foot.x,foot.z,foot.y+.32);
      if(floor==null){
        hover();notify('下方是水面 · 已悬停');
      }else target=-clamp((foot.y-floor)*2.7,1.6,18);
    }
    climb=T.MathUtils.damp(climb,target,9,dt);
    if(Math.abs(climb)<.008)climb=0;
    return v3(velocity.x*dt,Math.min(ceiling-foot.y,climb*dt),velocity.z*dt);
  }
  function resolve(next,grounded,dy){
    if(!onCampus(next.x,next.z)){
      next.x=foot.x;next.z=foot.z;velocity.set(0,0,0);
    }
    if(climb>0&&dy<.0001){lift=0;climb=0}
    if(next.y<.8&&ground(next.x,next.z,next.y+.35)==null){
      next.y=.8;climb=Math.max(climb,0);
      if(landing)hover();
    }else if(grounded&&climb<0&&landing){
      stop();
    }else if(grounded&&climb<0)climb=0;
    const label=String(Math.round(next.y));
    if($('meters').textContent!==label)$('meters').textContent=label;
  }
  return {get active(){return active},get landing(){return landing},
    get horizontal(){return Math.hypot(velocity.x,velocity.z)},get climb(){return climb},
    remember,pose,toggle,move,resolve,stop,hover};
}

// Keep the trails in world coordinates so turns leave a short curved wake.
export function windWake(scene,actor){
  const duration=.39,count=26,phase={value:0};
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{phase},
    vertexShader:`
      varying vec2 vUv;
      void main(){
        vUv=uv;
        gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 vUv;
      uniform float phase;
      void main(){
        float d=abs(vUv.y-.5);
        vec3 color=mix(vec3(.13,.94,.72),vec3(.91,1.,.95),1.-smoothstep(.0,.14,d));
        gl_FragColor=vec4(color,phase*pow(max(0.,1.-vUv.x),1.45)*(1.-smoothstep(.03,.5,d)));
        #include <colorspace_fragment>
      }`
  });
  const trails=actor.hands.map((hand,i)=>{
    const geo=new T.PlaneGeometry(1,1,count-1,1),mesh=new T.Mesh(geo,material);
    mesh.frustumCulled=false;mesh.visible=false;scene.add(mesh);
    return {hand,mesh,side:i?1:-1,history:Array.from({length:count},()=>v3())};
  });
  let prev=-1;
  return (time,amount,speed)=>{
    phase.value=amount;
    for(const {mesh,hand,history,side} of trails){
      mesh.visible=actor.root.visible&&amount>.03;
      if(!mesh.visible)continue;
      const pos=hand.getWorldPosition(v3());
      if(prev<0||history[0].distanceTo(pos)>5)for(const point of history)point.copy(pos);
      if(prev>=0&&time!==prev){
        const decay=1-Math.exp(-(time-prev)*count/duration);
        for(let j=count-1;j>0;j--)history[j].lerp(history[j-1],decay);
        history[0].copy(pos);
      }
      const attrib=mesh.geometry.attributes.position;
      const angle=actor.root.rotation.y;
      for(let j=0;j<count;j++){
        const p=history[j],u=j/(count-1),width=.117*(1-u*.86);
        const spread=side*u*(.85+.13*Math.sin(time*4+u*5));
        const back=u*(1.24+.018*speed);
        const x=p.x+Math.cos(angle)*spread+Math.sin(angle)*back;
        const y=p.y+u*(.17*Math.sin(u*6-time*3)-.36);
        const z=p.z-Math.sin(angle)*spread+Math.cos(angle)*back;
        attrib.setXYZ(j,x+width*side,y+width,z);
        attrib.setXYZ(j+count,x-width*side,y-width,z);
      }
      attrib.needsUpdate=true;
    }
    prev=amount>.03?time:-1;
  };
}
