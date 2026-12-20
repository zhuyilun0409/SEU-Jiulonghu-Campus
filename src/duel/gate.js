import * as T from 'three';
import {courtCenter,stoneY} from '../stone-court-plan.js';
import {paint,group,mesh,pi} from '../range/geometry.js';

const tau=2*pi;
function seal(floating){
  return paint(512,512,c=>{
    c.translate(256,256);
    const gold='#ffdd94',aqua='#aeffff',ink='#0c2541';
    const circle=(r,col,w)=>{
      c.lineWidth=w;c.strokeStyle=col;
      c.beginPath();c.arc(0,0,r,0,tau);c.stroke();
    };
    circle(202,ink,floating?87:35);circle(185,gold,5);circle(216,aqua,5);
    if(floating){
      c.fillStyle=ink;c.fill();
      circle(205,gold,11);circle(188,aqua,3);
      c.lineWidth=14;c.lineJoin=c.lineCap='round';c.strokeStyle=gold;
      for(const d of [-1,1]){
        c.save();c.scale(d,1);
        c.stroke(new Path2D('M-99 -99 L-57 -90 L72 39 L39 72 L-90 -57 Z M18 91 L91 18 M56 56 L100 100'));
        c.restore();
      }
    }else{
      circle(131,ink,7);
      for(let i=0;i<32;i++){
        c.fillStyle='#a7f8ff';c.fillRect(-3,190,6,i%4?13:31);
        if(i%4===0){
          const p=new Path2D('M0 91L18 129L0 177L-18 129Z');
          c.fillStyle=ink;c.fill(p);c.strokeStyle=gold;c.lineWidth=3;c.stroke(p);
          c.fillStyle=gold;c.fillRect(-3,119,6,23);
        }
        c.rotate(tau/32);
      }
    }
  });
}
function build(scene){
  const root=group(scene,courtCenter[0],stoneY+.018,courtCenter[1]);
  root.name='湖畔石坪 · 异能对决';
  const disk=mesh(root,new T.PlaneGeometry(4.9,4.9),
    new T.MeshBasicMaterial({map:seal(false),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));
  disk.rotation.x=-pi/2;
  const sign=new T.Sprite(new T.SpriteMaterial({map:seal(true),transparent:true,depthWrite:false}));
  sign.scale.setScalar(.68);root.add(sign);
  return {root,disk,sign};
}
// This prompt is purely visual. The campus floor, benches, physics and
// saved position stay the same while entering and returning from a duel.
export function courtGate(scene){
  let entry;
  const distance=p=>Math.hypot(p.x-courtCenter[0],p.z-courtCenter[1]);
  return {
    here:p=>p.y<1.15&&distance(p)<4.4,
    update(p,time,enabled){
      const d=enabled&&p.y<5?distance(p):100;
      if(d>=34){if(entry)entry.root.visible=false;return}
      entry??=build(scene);
      const {root,disk,sign}=entry;
      root.visible=true;disk.rotation.z=time*.19;
      disk.material.opacity=.83*(1-T.MathUtils.smoothstep(d,24,34));
      sign.position.y=2.41+.083*Math.sin(time*2.65);
      sign.material.opacity=disk.material.opacity*T.MathUtils.smoothstep(d,.73,2.36);
    }
  };
}
