import * as T from 'three';
import {lightMode} from '../web-bridge.js';

const {clamp,damp}=T.MathUtils;
const {PI,abs}=Math;

// One lazy portrait stage, isolated from the two students in the campus scene.
// Closing the dialog stops the loop. No renderer or third rig at game startup.
export function mirror(root,makeActor){
  const $=id=>root.getElementById(id);
  const canvas=$('model'),stage=$('stage'),status=$('loading');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const camera=new T.PerspectiveCamera(19,1,.04,18),scene=new T.Scene();
  const key=new T.DirectionalLight(0xfff1da,2.1),edge=new T.DirectionalLight(0xd2eeff,1.06);
  key.position.set(-3,5,-4);edge.position.set(4,2,4);
  scene.add(key,edge,new T.HemisphereLight(0xf9fbff,0xe3d4c2,1.33));
  let rig,head,renderer,loading,active=false,ticket=0,last=0,dirty=true;
  let wardrobe,role,focus='face',speed=0,yaw=0,pitch=0,zoom=1;
  let targetY=0,height=0,distance=0;
  const center=new T.Vector3(),point=new T.Vector3();
  const pointers=new Map();
  function fit(){
    if(!renderer||!active)return;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    const ratio=Math.min(devicePixelRatio,lightMode?1.25:2,Math.sqrt((lightMode?440000:1320000)/(w*h)));
    const width=Math.round(w*ratio),length=Math.round(h*ratio);
    if(canvas.width!==width||canvas.height!==length)renderer.setSize(width,length,false);
    camera.aspect=w/h;
    dirty=true;
  }
  function apply(){
    if(!active||!head)return;
    if(rig.gender!==role){
      rig.setGender(role);
      rig.animate(0,0,false,false);
    }
    rig.dress(wardrobe);
    dirty=true;
  }
  async function init(){
    if(!renderer){
      renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'default'});
      renderer.setClearColor(0,0);
    }
    rig=makeActor(scene);
    await rig.ready;
    head=rig.root.getObjectByName('J_Bip_C_Head');
  }
  function draw(now){
    if(!active)return;
    ticket=requestAnimationFrame(draw);
    const elapsed=now-last;
    if(!dirty&&elapsed<(speed?31:reduced.matches?240:48))return;
    const dt=last?clamp(elapsed/1000,0,.075):.016;
    last=now;
    if(!head||renderer.getContext().isContextLost())return;
    rig.animate(reduced.matches&&!speed?0:dt,speed,false,false);
    rig.root.updateMatrixWorld(true);
    head.getWorldPosition(point);
    const tall=wardrobe[role].hat==='bunny'?.11:['grad','ears','halo'].includes(wardrobe[role].hat)?.053:0;
    const portrait=focus==='face',full=focus==='all';
    const h=canvas.clientHeight;
    const top=h<470?23:49,bottom=h<470?58:h<736?75:87;
    const ui=Math.min(.42,(top+bottom)/Math.max(180,h));
    const span=full?(1.895+tall)/(1-ui):portrait?.529+tall:1.038+tall;
    const y=full?.88+tall*.47-span*(bottom-top)/(2*h):portrait?point.y+.015+tall*.53:1.314+tall*.5;
    const width=full?(speed?1.23:.81):portrait?.402:.72;
    const targetHeight=Math.max(span,width/camera.aspect)/zoom;
    const tween=(a,b)=>reduced.matches||!height?b:damp(a,b,16,dt);
    targetY=tween(targetY,y);
    distance=tween(distance,full?4.5:portrait?1.46:2.53);
    height=tween(height,targetHeight);
    center.set(portrait?point.x:0,targetY,portrait?point.z:0);
    const r=Math.cos(pitch)*distance;
    camera.position.set(Math.sin(yaw)*r,Math.sin(pitch)*distance+.019,-Math.cos(yaw)*r).add(center);
    camera.lookAt(center);
    camera.fov=2*Math.atan(height*.5/distance)*180/PI;
    camera.updateProjectionMatrix();renderer.render(scene,camera);
    dirty=false;
  }
  function pose(v){
    speed=v;
    stage.dataset.motion=speed?'run':'still';
    $('run').setAttribute('aria-pressed',String(!!v));
    $('run').title=v?'恢复站姿':'试跑';
    $('run').setAttribute('aria-label',$('run').title);
    dirty=true;
  }
  function frame(v){
    if(v!=='all')pose(0);
    focus=v;stage.dataset.focus=v;zoom=1;pitch=0;
    for(const b of root.querySelectorAll('[data-frame]'))b.setAttribute('aria-pressed',String(v===b.dataset.frame));
    dirty=true;
  }
  function front(){yaw=pitch=0;zoom=1;dirty=true}
  function scale(value){
    zoom=clamp(value,.68,1.85);
    dirty=true;
  }
  canvas.onwheel=e=>{e.preventDefault();scale(zoom*Math.exp(-clamp(e.deltaY,-125,125)*.0036))};
  const gap=()=>{
    const [a,b]=pointers.values();
    return Math.hypot(a.x-b.x,a.y-b.y);
  };
  canvas.onpointerdown=e=>{
    if(e.button!==0||pointers.size>1)return;
    canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  };
  canvas.onpointermove=e=>{
    const p=pointers.get(e.pointerId);if(!p)return;
    const d=pointers.size===2?gap():0;
    if(!d){
      yaw+=(e.clientX-p.x)*.012;
      pitch=clamp(pitch+(e.clientY-p.y)*.005,-.28,.36);
    }
    p.x=e.clientX;p.y=e.clientY;
    if(d>8)scale(zoom*gap()/d);
    dirty=true;
  };
  canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=e=>pointers.delete(e.pointerId);
  root.querySelectorAll('[data-frame]').forEach(b=>b.onclick=()=>frame(b.dataset.frame));
  $('front').onclick=front;
  $('run').onclick=()=>{frame('all');pose(speed?0:4.85)};
  $('left').onclick=()=>{yaw-=PI/6;dirty=true};
  $('right').onclick=()=>{yaw+=PI/6;dirty=true};
  canvas.onkeydown=e=>{
    const action={ArrowLeft:'left',ArrowRight:'right',Home:'front'}[e.key];
    if(action){e.preventDefault();$(action).click()}
    if(e.key==='+'||e.key==='-'){e.preventDefault();scale(zoom*(e.key==='+'?1.1:.91))}
  };
  canvas.addEventListener('webglcontextrestored',()=>{fit();dirty=true});
  new ResizeObserver(fit).observe(canvas);
  return {
    async start(data,gender,view){
      wardrobe=data;role=gender;active=true;
      front();pose(0);frame(view);last=height=0;
      status.textContent='准备试衣镜…';status.hidden=!!head;
      try{
        loading??=init();await loading;
      }catch(e){
        console.warn('试衣镜暂时不可用',e);loading=null;
        status.textContent='预览未能加载，重新打开可重试。';return;
      }
      if(!active)return;
      fit();apply();status.hidden=true;
      cancelAnimationFrame(ticket);draw(performance.now());
    },
    stop(){
      active=false;
      cancelAnimationFrame(ticket);pointers.clear();
      if(renderer)renderer.setSize(1,1,false);
    },
    update(data,gender=role){
      wardrobe=data;role=gender;apply();
    },
    frame,front
  };
}
