import * as T from 'three';
import {flightX,flightY,field} from './model.js';
import {trace,lights,edges} from './paths.js';
import {holdRadius,mark,reelX,reelZ} from './stars.js';

// A single transparent atlas for the six approach rings. The thin inner
// circle coincides with the capture radius. A dark rim keeps it legible
// against both a white cloud and the night sky.
function seal(){
  const c=document.createElement('canvas');c.width=c.height=384;
  const g=c.getContext('2d');
  g.translate(192,192);
  const halo=g.createRadialGradient(0,0,88,0,0,172);
  halo.addColorStop(0,'#ffffff00');halo.addColorStop(.54,'#ffffff55');halo.addColorStop(1,'#ffffff00');
  g.fillStyle=halo;g.fillRect(-192,-192,384,384);
  const arc=(r,w,a,b)=>{
    g.beginPath();g.arc(0,0,r,a,b);
    g.strokeStyle='#493515b8';g.lineWidth=w+4;g.stroke();
    g.strokeStyle='#fff';g.lineWidth=w;g.stroke();
  };
  arc(128,5,0,Math.PI*2);
  g.save();
  for(let i=0;i<8;i++){
    g.rotate(Math.PI/4);arc(145,2,.082,.71);
    g.fillStyle='#fff';g.strokeStyle='#433928bc';g.lineWidth=3;
    g.beginPath();g.moveTo(136,0);g.lineTo(148,-6);g.lineTo(i%2?177:161,0);
    g.lineTo(148,6);g.closePath();g.stroke();g.fill();
  }
  g.restore();
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
}
function flare(){
  const c=document.createElement('canvas');c.width=c.height=96;
  const g=c.getContext('2d');g.translate(48,48);
  const fade=g.createRadialGradient(0,0,1,0,0,47);
  fade.addColorStop(0,'#fffffffa');fade.addColorStop(.36,'#ffffff6a');fade.addColorStop(1,'#ffffff00');
  g.fillStyle=fade;g.fillRect(-48,-48,96,96);g.fillStyle='#ffffff';
  g.beginPath();g.moveTo(0,-47);
  for(let i=0;i<4;i++){g.quadraticCurveTo(3,-3,47,0);g.rotate(Math.PI/2)}
  g.fill();return new T.CanvasTexture(c);
}
const gold=new T.Color(0xffdb52),ice=new T.Color(0x8adfff),jade=new T.Color(0x86ffcc),white=new T.Color(0xfff6c9);
export function constellation(scene,slot,anchor,yaw){
  const group=new T.Group();group.name='风筝 · 连星';
  const plane=anchor.clone(),side=new T.Vector3(Math.cos(yaw),0,-Math.sin(yaw)),back=new T.Vector3(Math.sin(yaw),0,Math.cos(yaw));
  // Work in lawn-local coordinates and precompute target positions only
  // when the room changes the roster, a light, or a formation.
  plane.addScaledVector(side,-reelX(slot)).addScaledVector(back,-reelZ(slot)-field.depth);
  group.position.copy(plane);group.rotation.y=yaw;
  const place=new T.Object3D(),pos=new T.Vector3(),points=Array.from({length:6},()=>new T.Vector3());
  const flat=new T.PlaneGeometry(1,1);
  function layer(map,count,order){
    const material=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false,fog:false});
    const cloud=new T.InstancedMesh(flat,material,count);
    cloud.renderOrder=order;cloud.frustumCulled=false;cloud.instanceMatrix.setUsage(T.DynamicDrawUsage);
    group.add(cloud);return cloud;
  }
  const rings=layer(seal(),6,12),stars=layer(flare(),196,13);
  function put(obj,p,size,spin,color){
    place.position.copy(p);place.rotation.z=spin;place.scale.setScalar(size);place.updateMatrix();
    const i=obj.count++;
    obj.setMatrixAt(i,place.matrix);obj.setColorAt(i,color);
  }
  // Two layers of ribbon provide an outline and a fine luminous centre.
  function ribbon(color,alpha,order){
    // Five gaps, two 40-segment curves, plus at most seven bridge posts.
    const g=new T.BufferGeometry(),v=new T.BufferAttribute(new Float32Array(5*87*6*3),3).setUsage(T.DynamicDrawUsage);
    g.setAttribute('position',v);
    const r=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide,color,transparent:true,opacity:alpha,depthWrite:false,toneMapped:false,fog:false}));
    r.frustumCulled=false;r.renderOrder=order;group.add(r);return r;
  }
  const rim=ribbon(0x73511a,.86,10),line=ribbon(0xffef98,.99,11);
  const u=new T.Vector3(),v=new T.Vector3(),light=new T.Color();
  function links(mesh,width,count,lit,round){
    const attr=mesh.geometry.attributes.position;
    let j=0;
    const edge=(p,dx,dy,sign)=>attr.setXYZ(j++,p.x-sign*dy,p.y+sign*dx,p.z);
    function segment(a,b,factor=1){
      const dx=b.x-a.x,dy=b.y-a.y,s=width*factor/Math.max(.001,Math.hypot(dx,dy));
      edge(a,dx*s,dy*s,1);edge(a,dx*s,dy*s,-1);edge(b,dx*s,dy*s,1);
      edge(b,dx*s,dy*s,1);edge(a,dx*s,dy*s,-1);edge(b,dx*s,dy*s,-1);
    }
    for(let i=1;i<count;i++){
      if(((lit>>(i-1))&3)!==3)continue;
      const a=points[i-1],b=points[i];
      for(let strand=0;strand<2;strand++){
        trace(u,a,b,round,0,strand);
        for(let k=1;k<=40;k++){
          trace(v,a,b,round,k/40,strand);
          segment(u,v,strand?.68:1);
          u.copy(v);
        }
      }
      if(round===2)for(let k=1;k<8;k++){
        segment(trace(u,a,b,round,k/8),trace(v,a,b,round,k/8,1),.46);
      }
    }
    mesh.visible=j>0;mesh.geometry.setDrawRange(0,j);attr.needsUpdate=true;
  }
  let previous=null,mine=-1,since=0;
  scene.add(group);
  function draw(state,time,near){
    group.visible=!!state;
    if(!state){previous=null;return}
    const {slots,lit,round}=state,n=slots.length,all=lit===(1<<n)-1;
    if(state!==previous){
      previous=state;mine=slots.indexOf(slot);since=time;
      slots.forEach((id,i)=>{
        const a=mark(round,i,n);
        points[i].set(reelX(id)+flightX(a.x),flightY(a.y),reelZ(id));
      });
      rim.material.color.setHex(edges[round]);line.material.color.setHex(lights[round]);
      light.copy(line.material.color);
      links(rim,.087,n,lit,round);links(line,.048,n,lit,round);
    }
    stars.count=rings.count=0;
    const age=time-since;
    for(let i=0;i<n;i++){
      const p=points[i],active=!!(lit&(1<<i)),local=i===mine;
      const color=all?light:active?jade:local?gold:ice;
      const size=active?6.36:local?3*holdRadius:4.65;
      put(rings,p,size,(i%2?1:-1)*time*.41,color);
      if(!active){
        pos.copy(p);pos.z+=.31;
        put(stars,pos,local?1.55:1.05,time*.48,white);
        if(local){
          for(let j=0;j<8;j++){
            const a=time*.73+j*Math.PI*.25;
            pos.set(p.x+2.98*Math.cos(a),p.y+2.98*Math.sin(a),p.z+.02);
            put(stars,pos,near?.86:.54,a,near?jade:gold);
          }
        }
      }
      if(active){
        for(let j=0;j<18;j++){
          const q=(j*.381966+i*.234+age*.45)%1;
          const angle=j*2.4+time*.42+i*.73;
          const r=all?2.95+1.68*q:2.66+.87*q;
          pos.set(p.x+r*Math.cos(angle),p.y+r*Math.sin(angle),p.z+.26*Math.sin(angle));
          put(stars,pos,(all?.96:.57)*Math.sin(q*Math.PI),angle*.56,j%3?color:white);
        }
      }
      if(i&&((lit>>(i-1))&3)===3){
        for(let j=0;j<8;j++){
          const t=(j*.25+time*(j<4?.35:-.35)+1000)%1;
          trace(pos,points[i-1],p,round,t,j>=4?1:0);
          pos.z+=.07;
          put(stars,pos,j%2?.97:.61,time*.55,j%3?white:light);
        }
      }
    }
    for(const mesh of [stars,rings]){
      mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;
    }
  }
  return {draw,group};
}
