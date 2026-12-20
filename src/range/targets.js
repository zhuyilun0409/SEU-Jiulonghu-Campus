import * as T from 'three';
import {batch,paint,group,mesh,pi} from './geometry.js';
import {faceAt,trajectory,radius,roundSize} from './match.js';
import {eye} from './plan.js';

// One coloured annulus for each pair of rings. The review card and the
// physical target use the same paper coordinates and ring boundaries.
export function paper(g,r,labels=true){
  const colors=['#ffce32','#ed493e','#32a8dd','#1f2834','#fff8e5'];
  for(let i=10;i>0;i--){
    g.fillStyle=colors[(i-1)>>1];g.strokeStyle=i===7||i===8?'#dddace':'#29251e';
    g.lineWidth=r*(labels?.005:.008);
    g.beginPath();g.arc(0,0,r*i/10,0,pi*2);g.fill();g.stroke();
    if(labels&&i>1){
      g.font='600 '+r*.047+'px system-ui';g.textAlign='center';g.textBaseline='middle';
      g.fillStyle=g.strokeStyle;
      for(const s of [-1,1])g.fillText(11-i,s*r*(i-.5)/10,0);
    }
  }
  g.fillStyle='#271f1a';g.fillRect(-.022*r,-.004*r,.044*r,.008*r);g.fillRect(-.004*r,-.022*r,.008*r,.044*r);
  if(labels){g.beginPath();g.arc(0,0,r*.05,0,2*pi);g.lineWidth=.003*r;g.stroke()}
}
const charcoal=0x20353b,brass=0xd39441,birch=0xd5aa76;
function standMesh(root){
  const b=batch(),{box,rod,ring}=b;
  for(const s of [-1,1]){
    rod(charcoal,[s*.72,.053,.227],[s*.51,.58,-.147],.056);
    rod(birch,[s*.67,.03,.236],[s*.49,.58,-.131],.026,.043);
    rod(charcoal,[s*.61,.044,-.44],[s*.42,eye,-.20],.061);
    box(charcoal,.685*s,.058,.01,.337,.116,.99);
    box(brass,.685*s,.082,.502,.22,.053,.037);
  }
  box(charcoal,0,.44,-.054,1.3,.19,.115);
  rod(0x8a5738,[0,eye,-.24],[0,eye,-.02],1.086,1.086,64);
  ring(charcoal,0,eye,-.015,1.073,.052);
  ring(birch,0,eye,-.008,1.031,.029);
  box(charcoal,0,eye+1.17,-.097,.71,.155,.115,.038);
  return b.finish(root,.18,.56,true);
}
function shaft(stem){
  const b=batch();
  b.rod(0x222d34,[0,0,0],[0,0,1.03],.012,.013,7);
  b.rod(0xffd369,[0,0,.77],[0,0,1.028],.017);
  for(let i=0;i<3;i++){
    const a=i*pi*2/3;
    b.box(i===0?0xfaf3d4:0xff6d37,.026*Math.sin(a),.026*Math.cos(a),.912,.012,.057,.147,.004,[.18,0,-a]);
  }
  b.finish(stem);
}
export function makeTargets(root){
  const tex=paint(768,768,(g,w)=>{g.translate(w/2,w/2);paper(g,w/2)});
  const geo=new T.CircleGeometry(radius,80);
  const cards=[],model=group(root);
  const frame=standMesh(model);
  const lightGeo=new T.BoxGeometry(.61,.077,.046);
  for(let i=-1;i<=1;i++){
    const pivot=group(root,i*4,0,-18);
    pivot.add(frame.clone());
    const disk=mesh(pivot,geo,new T.MeshBasicMaterial({map:tex}),0,eye,.005);
    const lamp=mesh(pivot,lightGeo,new T.MeshBasicMaterial(),0,eye+1.17,-.025);
    const arrow=new T.Shape();
    arrow.moveTo(-.16,.1);arrow.lineTo(0,0);arrow.lineTo(.16,.1);arrow.lineTo(0,-.106);arrow.closePath();
    const cue=mesh(pivot,new T.ShapeGeometry(arrow),lamp.material,0,eye+1.53,.015);
    cards.push({pivot,disk,lamp,cue,i});
  }
  root.remove(model);
  const sliding=mesh(root,new T.BoxGeometry(9.4,.084,.62),new T.MeshStandardMaterial({color:charcoal}),0,.06,-18);
  const dart=group(root);shaft(dart);
  const hole=mesh(root,new T.CircleGeometry(.034,12),new T.MeshBasicMaterial({color:0x231d1b}));
  const pulse=mesh(root,new T.RingGeometry(.79,1,40),new T.MeshBasicMaterial({transparent:true,depthWrite:false}));
  const marks=Array.from({length:roundSize},(_,i)=>{
    const arrow=dart.clone(),dot=hole.clone();root.add(arrow,dot);
    arrow.rotation.set(-.121-.012*(i%4),-.18+i*.037,0);
    return {arrow,dot};
  });
  hole.visible=false;
  function frameAt(game,preview=false){
    const d=game?.distance??18,active=game?faceAt(game):0;
    const single=game&&!preview&&game.mode!=='signal';
    for(const {pivot,disk,lamp,cue,i} of cards){
      pivot.visible=!single||!i;
      if(!pivot.visible)continue;
      const x=single?active:i*4,on=!game||(!i&&single)||active===x;
      pivot.position.set(x,0,-d);
      disk.material.color.setScalar(on?1.09:.31);
      cue.visible=!!game&&on;
      if(cue.visible)cue.position.y=eye+1.55+.038*Math.sin(game.elapsed*5);
      lamp.material.color.set(!game?0xe4c780:on?0xffcf48:0x465751);
      if(on&&game?.flash>0&&game.mode!=='signal'){
        lamp.material.color.set(game.last.points?0x49ffb5:0xff634d);
      }
    }
    sliding.visible=game?.mode==='track'&&!preview;sliding.position.z=-d;
    const f=game?.flight;
    dart.visible=!!f&&f.duration>0;
    if(dart.visible){
      const {x,y,t}=trajectory(f);
      const span=d+f.back;
      dart.position.set(x,eye+y,f.back-t*span);
      dart.rotation.set(Math.atan((f.y+4*f.arc*(1-2*t))/span),-Math.atan((f.x-f.side)/span),0);
      dart.visible=eye+y>.03;
    }
    pulse.visible=!!game?.last?.points&&game.flash>0;
    if(pulse.visible){
      const {face,x,y,points}=game.last;
      pulse.position.set((game.mode==='track'?active:face)+x,eye+y,-d+.032);
      const k=game.flash/.19;
      pulse.material.opacity=k;pulse.material.color.set(points===10?0xfffcbb:0xffffff);
      pulse.scale.setScalar(.26-.21*k);
    }
    for(let i=0;i<roundSize;i++){
      const shot=game?.shots[i],{arrow,dot}=marks[i];
      arrow.visible=dot.visible=false;
      if(!shot?.points)continue;
      const mark=game.tool==='bow'?arrow:dot;
      mark.visible=true;
      mark.position.set((game.mode==='track'?active:shot.face)+shot.x,eye+shot.y,-d+.014+i*.0007);
    }
  }
  frameAt(null);
  return {frame:frameAt};
}
