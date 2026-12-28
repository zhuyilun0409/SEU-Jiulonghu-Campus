import * as T from 'three';
import {basketCourt as court,basketVenues} from './basket.js';
import {roomOutfit} from '../online/outfits.js';
import {blob,ring,panelTexture} from './art.js';
import {createVenue} from './basket-venue.js';
import {basketPose} from './basket-pose.js';
import {jumpHeight} from './basket-moves.js';
import {threeArt} from './three-art.js';
import {courtSounds} from './basket-audio.js';

const {PI,sin,cos,abs,max,min}=Math;
const {clamp,damp,lerp}=T.MathUtils;
const {ballRadius,boardZ,baseline,midcourt,width}=court;

function basketball(parent){
  const map=panelTexture(512,256,(g,w,h)=>{
    g.fillStyle='#ee762a';g.fillRect(0,0,w,h);
    g.fillStyle='#8e311036';
    for(let y=2;y<h;y+=4)for(let x=y%8?0:2;x<w;x+=4)g.fillRect(x,y,2,2);
    g.strokeStyle='#35231e';g.lineWidth=4;
    for(let i=-1;i<=1;i++){
      g.beginPath();
      for(let x=0;x<=w;x++)g.lineTo(x,h*(.5+i*(.223+.129*cos(x*4*PI/w))));
      g.stroke();
    }
    g.fillStyle='#35231e';for(const x of [0,w/2,w])g.fillRect(x-2,0,4,h);
  });
  const mesh=new T.Mesh(new T.SphereGeometry(ballRadius,32,20),new T.MeshStandardMaterial({
    map,roughness:.81,emissive:0x471604
  }));
  mesh.castShadow=true;mesh.name='篮球 · 比赛用球';parent.add(mesh);return mesh;
}

function crowd(parent,scene,makeActor,inside){
  const colors=[0xc84f51,0xf1bf61,0x25837c,0x426da0,0x865787,0xe27f47];
  const fans=[[-1,-7.12],[-1,-.9],[-1,.13],[1,-7.19],[1,.8],[1,4.62]].map(([s,z],i)=>{
    const a=makeActor(scene,colors[i],false);
    parent.add(a.root);a.root.position.set(s*(inside?8.96:8.35),0,z);
    a.root.rotation.y=s*PI/2;
    return a;
  });
  return (dt,g)=>{
    const t=g.elapsed,v=g.ball;
    const celebrate=['slam','net','block'].includes(g.impact);
    for(const [i,a] of fans.entries()){
      a.animate(dt,0,false,false);
      const pos=a.root.position;
      const face=Math.atan2(pos.x-v.x,pos.z-v.z),delta=face-a.root.rotation.y;
      a.root.rotation.y+=Math.atan2(sin(delta),cos(delta))*(1-Math.exp(-dt*3.4));
      const u=celebrate?clamp((t-g.impactAt-.048*(i%3))/.73,0,1):0;
      const reaction=sin(PI*u);
      a.cheer(reaction*(i%2?.988:.762));
      pos.y=.145*reaction*reaction*(i%3!==1);
      a.root.rotation.z=.016*sin(1.3*t+i*2)+.058*reaction;
    }
  };
}

function shadow(parent,size,material){
  const m=new T.Mesh(new T.PlaneGeometry(size,size),material);
  m.rotation.x=-PI/2;parent.add(m);return m;
}

// Fit the action against the actual asymmetric screen margins. Retreating to
// midcourt or aiming from a corner cannot put the hoop behind the camera.
function broadcast(){
  const target=new T.Vector3();
  let dist=0,overview=0,drive=0,side=0,orbit=0;
  return (g,me,other,dt,camera,look,origin,first)=>{
    const wide=look.overview||g.phase==='ready'&&g.left>1.15;
    overview=first?+wide:damp(overview,+wide,6.5,dt);
    const v=overview,aspect=camera.aspect,portrait=aspect<1;
    const attack=g.players.find(p=>p.motion==='layup'||p.motion==='dunk');
    if(first)drive=side=0;
    if(attack)side=attack.side;
    drive=damp(drive,attack?1:0,attack?4.3:2.42,dt);
    const angle=g.contest?Math.atan2(me.x,me.z-court.hoopZ)*(portrait?.89:.57):0;
    orbit=first?angle:damp(orbit,angle,8.2,dt);
    const yaw=(1-v)*(orbit+clamp(look.yaw,-.33,.33)-side*drive*(portrait?.14:.347));
    const pitch=lerp(clamp((portrait?.397:.32)+(look.pitch-.37)*.58,.195,.78),.965,v);
    const pair=g.localPair;
    // The short landscape layout reserves the bottom edge for two sets of
    // touch pads. Keep shoes clear of the controls even in the wide view.
    const compact=pair&&!portrait?clamp((530-innerHeight)/205,0,1):0;
    const pivot=pair?(me.z+other.z)*.5:me.z;
    const cx=(pair?(me.x+other.x)*(portrait?.349:.289):me.x*(portrait?.48:.42)+(other?.x||0)*.14)*(1-v);
    const cz=lerp(pivot*.54-1.74,1.51,v);
    const cy=lerp(g.contest?1.79:1.42,.32,v)-compact*lerp(.93,1.85,v);
    if(first)target.set(cx,cy,cz);
    else{
      target.x=damp(target.x,cx,6,dt);
      target.y=damp(target.y,cy,6,dt);
      target.z=damp(target.z,cz,6,dt);
    }
    camera.fov=lerp(g.contest&&portrait?58:portrait?50:45,35,v);
    const sy=sin(yaw),cyaw=cos(yaw),sp=sin(pitch),cp=cos(pitch);
    const tan=Math.tan(camera.fov*PI/360);
    let fit=lerp(9.4-1.49*drive+clamp((pivot+4)*.33,0,4),16,v);
    function include(x,y,z){
      x-=target.x;y-=target.y;z-=target.z;
      const along=x*sy+z*cyaw;
      const up=y*cp-along*sp,side=x*cyaw-z*sy;
      const near=y*sp+along*cp;
      const bottom=pair?portrait?.51:lerp(lerp(.53,.73,v),.29,compact):lerp(.65,.86,v);
      fit=max(fit,near+abs(side)/(tan*aspect*.91),near+abs(up)/(tan*(up>0?lerp(.84,.87,v):bottom)));
    }
    for(const s of [-1,1]){
      include(s*.96,4.09,boardZ);
      // With a narrow screen, keep the two players readable. The separate
      // overview still shows all four corners on every aspect ratio.
      if(v>.001){
        include(s*width/2*v,0,baseline);
        include(s*width/2*v,0,lerp(-1,midcourt+.06,v));
      }
    }
    for(const p of g.players){
      include(p.x-.32,0,p.z+.31);include(p.x+.32,0,p.z+.31);
    }
    if(g.contest&&v<.98){
      // Keep the release and the arc in the frame without zooming with
      // the ball. Limit the orbit at the sideline of the indoor venue.
      include(me.x*.49,4.71,lerp(court.hoopZ,me.z,.49));
      if(abs(sy)>.01)fit=min(fit,(12.87-abs(target.x))/(abs(sy)*cp));
    }else if(g.ball.mode!=='held')include(g.ball.x,g.ball.y+.18,g.ball.z);
    dist=first?fit:Math.max(fit-.34,damp(dist,fit,fit>dist?7:4,dt));
    camera.position.set(target.x+sy*cp*dist,target.y+sp*dist,target.z+cyaw*cp*dist).add(origin);
    camera.rotation.set(-pitch,yaw,0,'YXZ');
    camera.updateProjectionMatrix();camera.updateMatrixWorld();
  };
}

export function basketArt({scene,actor,makeActor,sounds}){
  const cues=courtSounds(sounds);
  const root=new T.Group(),origin=new T.Vector3(),views=new Map();
  root.name='篮球场 · 1 对 1';scene.add(root);
  function venue(id){
    if(!views.has(id)){
      const home=new T.Group();home.name='篮球场 · '+basketVenues[id].label;
      root.add(home);
      const inside=id==='gym';
      views.set(id,{home,...createVenue(home,inside),crowd:crowd(home,scene,makeActor,inside)});
    }
    for(const [k,v] of views)v.home.visible=k===id;
    return views.get(id);
  }
  const opponent=makeActor(scene,0x2d78a4,true);
  opponent.root.name='篮球场 · 对手';
  let ready=false;
  opponent.ready.then(()=>{opponent.dress(roomOutfit('team'));ready=true});
  const cameraShot=broadcast(),ball=basketball(root),spinAxis=new T.Vector3();
  let rack;
  const shade=blob(),ballShade=shadow(root,.47,blob());
  const players=[actor,opponent].map((model,i)=>{
    const mark=ring(i?0xff8651:0x72ffe2);mark.scale.setScalar(.46);root.add(mark);
    return {model,mark,shade:shadow(root,1.17,shade),pose:basketPose(model)};
  });
  const centre=new T.Vector3(),meter=new T.Vector3(),opponentScreen=new T.Vector3();
  const tags=[new T.Vector3(),new T.Vector3()];
  function draw(g,me,dt,camera,look,first){
    origin.set(...basketVenues[g.court].origin);
    root.visible=true;root.position.copy(origin);
    const active=venue(g.court);
    cues(g,me,first);
    active.updateScore?.(g);active.crowd(dt,g);
    const other=g.players.find(p=>p.index!==me.index);
    if(ready&&other&&opponent.gender!==(other.female?'female':'male'))opponent.setGender(other.female?'female':'male');
    if(g.contest&&!rack)rack=threeArt(root,ball,court.hoopZ);
    if(rack)rack(g,dt);
    const b=g.ball;
    ball.position.set(b.x,b.y,b.z);
    for(const [i,view] of players.entries()){
      const {model,mark,shade,pose}=view,p=i?other:me;
      model.root.visible=mark.visible=shade.visible=!!p;
      if(!p)continue;
      model.root.position.set(p.x,0,p.z).add(origin);
      mark.position.set(p.x,.012,p.z);mark.material.opacity=p.hasBall?.97:.52;
      shade.position.set(p.x,.007,p.z);
      pose(g,p,dt,ball.position,first);
    }
    // A held ball settles into the hands. Backspin starts on the flick and
    // stays perpendicular to the line of the shot, including corner threes.
    const carrier=g.players[b.owner];
    if(b.mode==='shot'){
      const yaw=carrier.yaw;
      ball.rotateOnWorldAxis(spinAxis.set(cos(yaw),0,-sin(yaw)),dt*(b.kind==='dunk'?1:b.t<b.release?.83:14.1));
    }else if(!carrier?.motion||b.mode==='loose'){
      ball.rotateX(dt*4);ball.rotateZ(dt*2);
    }
    ballShade.position.set(ball.position.x,.014,ball.position.z);
    ballShade.material.opacity=.88/(.8+ball.position.y*.55);
    const swish=b.scored?sin(PI*clamp((b.t-b.release-b.flight)/.34,0,1)):0;
    const slam=b.kind==='dunk'&&b.scored;
    const age=Math.max(0,b.t-b.release-b.flight);
    const flex=slam?Math.sin(age*29)*Math.exp(-age*7):0;
    active.rim.rotation.x=PI/2+.164*flex;
    active.rim.position.y=court.rimHeight-.012-.035*flex;
    active.net.position.y=court.rimHeight-.018-.035*flex;
    active.net.scale.set(1+.09*swish,1+(slam?.43:.26)*swish,1+.09*swish);
    cameraShot(g,me,other,dt,camera,look,origin,first);
    active.sidelines?.(camera.position.x-origin.x);
    centre.set(me.x,1,me.z).add(origin);
    meter.copy(centre).project(camera);
    if(other)opponentScreen.set(other.x,1,other.z).add(origin).project(camera);
    if(g.localPair)for(const p of g.players){
      const lift=jumpHeight(p.motion,p.mt);
      tags[p.index].set(p.x,2.12+lift,p.z).add(origin).project(camera);
    }
    return {centre,speed:me.speed,car:false,blind:false,overview:!!look.overview,meter,
      rivalX:other?opponentScreen.x:undefined,rivalMeter:opponentScreen,tags:g.localPair?tags:null};
  }
  function hide(){root.visible=false;actor.root.visible=false;opponent.root.visible=false}
  return {draw,hide};
}
