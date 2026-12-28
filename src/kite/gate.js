import * as T from 'three';
import {field,kiteRing} from './model.js';

// All pieces stay on the flight plane. The inner gold band is the scoring
// radius, the moving dashes are decoration, and an echo marks the last hit.
export function windGate(scene,yaw){
  const group=new T.Group(),gate=new T.Group(),echo=new T.Group();
  group.name='风筝 · 金色风圈';gate.name='穿圈目标';echo.name='穿圈回声';
  group.add(gate,echo);scene.add(group);
  gate.rotation.y=echo.rotation.y=yaw;
  const r=field.radius;
  const make=(parent,geometry,color,opacity=1)=>{
    const item=new T.Mesh(geometry,new T.MeshBasicMaterial({color,transparent:true,
      opacity,depthWrite:false,side:T.DoubleSide,toneMapped:false,fog:false}));
    parent.add(item);return item;
  };
  const halo=make(gate,new T.RingGeometry(r-.1,r+.22,64),0xffde79,.21);
  make(gate,new T.TorusGeometry(r+.066,.105,8,64),0x88441b,.84).renderOrder=2;
  make(gate,new T.TorusGeometry(r+.056,.072,8,64),0xffdf62).renderOrder=3;
  const trim=make(gate,new T.TorusGeometry(r+.18,.02,6,64),0xfff7d7,.9);
  const dashes=new T.Group();gate.add(dashes);
  const segment=new T.RingGeometry(r+.31,r+.36,16,1,0,.47);
  for(let i=0;i<8;i++){
    const arc=make(dashes,segment,i%2?0xffcf5b:0xfff6ce);
    arc.rotation.z=i*Math.PI/4;
  }
  const gem=new T.OctahedronGeometry(.16);
  for(let i=0;i<4;i++){
    const a=i*Math.PI*.5,stone=make(gate,gem,0xffec9a);
    stone.position.set(Math.cos(a)*(r+.34),Math.sin(a)*(r+.34),.04);
    stone.scale.set(1.65,.8,.8);stone.rotation.z=a;
  }
  make(echo,new T.RingGeometry(r-.06,r+.06,48),0xfff6cd);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6,spark=make(echo,gem,i%2?0xffdf68:0xf4ffeb);
    spark.position.set(r*Math.cos(a)*1.22,r*Math.sin(a)*1.22,.04);
    spark.scale.set(.8,.32,.4);spark.rotation.z=a;
  }
  function frame(g,point){
    gate.visible=!g.finished;
    gate.position.copy(point(...kiteRing(g.ringIndex)));
    dashes.rotation.z=g.time*.69;
    halo.material.opacity=.25+.11*Math.cos(g.time*3.8);
    trim.material.opacity=.77+.18*Math.sin(g.time*3.8);
    const age=(g.time-g.lastRing)/.62;
    echo.visible=age<1;
    if(echo.visible){
      echo.position.copy(point(...kiteRing(g.ringIndex-1)));
      echo.scale.setScalar(.94+1.18*(1-(1-age)**2));
      for(const item of echo.children)item.material.opacity=1-age*age;
    }
  }
  return {group,frame};
}
