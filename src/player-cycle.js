import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {cityCycle,bikeDims} from './city-cycle.js';

const {radius,hub,axle,chainZ,crank,gripY,gripZ}=bikeDims;
const pivot=(p,name,x=0,y=0,z=0)=>{
  const joint=new T.Group();joint.name=name;joint.position.set(x,y,z);p.add(joint);return joint;
};
let cached;
// Mesh coordinates from cityCycle are in bicycle space. Move each group
// origin to its physical axle once, not in the simulation loop.
export function playerCycle(parent,paint){
  const p=pivot(parent,'九龙湖 · 通勤车');
  const fork=pivot(p,'转向柱',0,.766,-.447);
  const front=pivot(fork,'前轮',0,radius-.766,-hub+.447);
  const rear=pivot(p,'后轮',0,radius,hub);
  const arm=pivot(p,'曲柄',0,axle,chainZ);
  const pedals=[-1,1].map(s=>pivot(arm,s<0?'左脚踏':'右脚踏',s*.131,crank*s,0));
  const grips=[-1,1].map(s=>pivot(fork,s<0?'左握把':'右握把',s*.253,gripY-.766,gripZ+.447));
  const nodes={frame:p,front,rear,fork,crank:arm,leftPedal:pedals[0],rightPedal:pedals[1]};
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.414,metalness:.18});
  const frame=mat.clone();frame.color.setHex(paint);
  if(!cached){
    p.updateMatrixWorld(true);
    const lists={};
    cityCycle(({geometry,color,axis})=>{
      const tint=new T.Color(color==='enamel'?0xffffff:color);
      const n=geometry.attributes.position.count,values=new Float32Array(n*3);
      for(let i=0;i<n;i++)tint.toArray(values,i*3);
      geometry.setAttribute('color',new T.BufferAttribute(values,3));
      geometry.applyMatrix4(new T.Matrix4().copy(nodes[axis].matrixWorld).invert());
      (lists[axis+(color==='enamel'?'_paint':'')]??=[]).push(geometry);
    },true,true);
    const parts=Object.entries(lists).map(([name,list])=>{
      const g=mergeGeometries(list);list.forEach(a=>a.dispose());return [name,g];
    });
    cached={parts};
  }
  for(const [key,g] of cached.parts){
    const [name,tint]=key.split('_');
    const part=new T.Mesh(g,tint?frame:mat);part.name='单车 · '+name;part.castShadow=part.receiveShadow=true;nodes[name].add(part);
  }
  let phase=.83,rolling=0,steer=0,roll=0;
  const yawAxis=new T.Vector3(0,1,.267).normalize();
  // All targets are evaluated in actor space, including on an already turned
  // character or a second avatar sharing the same mesh buffers.
  const targets=grips.map((g,i)=>({hand:new T.Vector3(),foot:new T.Vector3(),bar:new T.Quaternion(),platform:new T.Quaternion()}));
  const product=new T.Matrix4();
  function joint(anchor,matrix,point,rot){
    anchor.updateMatrix();
    product.multiplyMatrices(matrix,anchor.matrix);
    point.setFromMatrixPosition(product);rot.setFromRotationMatrix(product);
  }
  function move(dt,speed,lean,turn){
    rolling=(rolling-speed*dt/radius)%(2*Math.PI);
    // Freewheel in reverse and while slowing. Gear the crank for a commuting cadence.
    phase=(phase-Math.min(9.18,Math.max(0,speed)*1.166)*dt)%(2*Math.PI);
    steer=T.MathUtils.damp(steer,T.MathUtils.clamp(Math.atan2(turn*hub*2,Math.max(2.84,Math.abs(speed))),-.39,.39),12,dt);
    roll=T.MathUtils.damp(roll,T.MathUtils.clamp(-lean*.88+turn*Math.min(.039,Math.abs(speed)*.007),-.277,.277),9.6,dt);
    fork.quaternion.setFromAxisAngle(yawAxis,steer);
    front.rotation.x=rear.rotation.x=rolling;
    p.rotation.z=roll;
    arm.rotation.x=phase;
    p.updateMatrix();arm.updateMatrix();fork.updateMatrix();
    for(let i=0;i<2;i++){
      const {hand,foot,bar,platform}=targets[i];
      const d=i*2-1;
      pedals[i].rotation.x=-phase-.077-.102*d*Math.sin(phase)+.047*d*Math.cos(phase);
      joint(grips[i],product.multiplyMatrices(p.matrix,fork.matrix),hand,bar);
      joint(pedals[i],product.multiplyMatrices(p.matrix,arm.matrix),foot,platform);
    }
    return {targets,phase,roll,steer};
  }
  p.visible=false;
  return {p,move,repaint(color=paint){frame.color.setHex(color)},wheels:[rear,front]};
}
