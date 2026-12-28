import * as T from 'three';
import {spotLabels,spotIndex,position,angleFor,rackPosition,goldBall,balls} from './three-point.js';
import {panelTexture,blob} from './art.js';

// Share a small mesh pool across the two practice venues. Build it only
// on first use. Only the active and last spent balls are animated.
export function threeArt(root,ball,hoopZ){
  const group=new T.Group();
  group.name='五点三分赛 · 球架';root.add(group);
  const stand=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({roughness:.55}),100);
  stand.name='投篮点 · 金属架';stand.count=0;group.add(stand);
  const jig=new T.Object3D(),color=new T.Color(),origin=new T.Object3D();
  function beam(x,y,z,w,h,d,tone){
    jig.position.set(x,y,z);jig.scale.set(w,h,d);jig.updateMatrix();
    const i=stand.count++;
    stand.setMatrixAt(i,jig.matrix.premultiply(origin.matrix));stand.setColorAt(i,color.setHex(tone));
  }
  const floor=new T.InstancedMesh(new T.RingGeometry(.56,.61,40),
    new T.MeshBasicMaterial({color:0xfff4cd,transparent:true,opacity:.56,depthWrite:false}),5);
  floor.name='三分站点';group.add(floor);
  const shadows=new T.InstancedMesh(new T.PlaneGeometry(1.59,.91),blob(),5);
  shadows.name='球架投影';group.add(shadows);
  spotLabels.forEach((label,i)=>{
    const target=position(i,hoopZ),rack=rackPosition(i*3+1,hoopZ);
    origin.position.set(target.x,.011,target.z);origin.rotation.set(-Math.PI/2,0,0);origin.updateMatrix();
    floor.setMatrixAt(i,origin.matrix);
    origin.position.set(rack.x,.009,rack.z);
    origin.rotation.set(-Math.PI/2,0,angleFor(i));origin.updateMatrix();
    shadows.setMatrixAt(i,origin.matrix);
    origin.position.set(rack.x,0,rack.z);origin.rotation.set(0,angleFor(i),0);origin.updateMatrix();
    for(const side of [-1,1]){
      const x=.477*side;
      beam(x,.511,0,.052,.91,.069,0x153746);
      beam(x,.094,0,.091,.078,.48,0x354353);
      beam(x,.945,0,.063,.15,.31,0xe4a949);
      beam(0,.912,side*.078,1.01,.036,.036,0xbdc9cb);
      beam(0,.412,side*.078,.954,.04,.04,0x314d5d);
      for(const end of [-1,1])beam(x,.042,end*.19,.074,.084,.08,0x19262c);
    }
    beam(0,.745,0,.959,.177,.028,0x143646);
    beam(0,.78,.017,.727,.021,.016,0xffc973);
    beam(0,.72,.017,.41,.014,.016,0xf8ecd6);
  });
  const gameBall=ball.material;
  const map=panelTexture(256,128,(g,w,h)=>{
    g.fillStyle='#ffc84d';g.fillRect(0,0,w,h);
    g.strokeStyle='#41214c';g.lineWidth=3;
    for(let n=-1;n<=1;n++){
      g.beginPath();
      for(let x=0;x<=w;x++)g.lineTo(x,h*(.5+n*(.226+.128*Math.cos(x*4*Math.PI/w))));
      g.stroke();
    }
    g.fillStyle='#4a2b4f';
    for(const x of [0,w/2,w])g.fillRect(x-1,0,2,h);
    g.fillStyle='#fff5b9';
    for(const x of [w/4,w*.75]){
      g.beginPath();
      for(let k=0;k<10;k++){
        const r=k%2?4:10,a=(k-2.5)*Math.PI/5;
        g.lineTo(x+Math.cos(a)*r,h*.31+Math.sin(a)*r);
      }
      g.fill();
    }
  });
  const gold=new T.MeshStandardMaterial({map,emissive:0x7e4701,roughness:.47,metalness:.21});
  const rack=[gameBall,gold].map(m=>{
    const obj=new T.InstancedMesh(new T.SphereGeometry(.12,20,12),m,10);
    obj.frustumCulled=false;obj.name='待投篮球';group.add(obj);return obj;
  });
  const spent=new T.Mesh(ball.geometry,gameBall),shade=new T.Mesh(new T.PlaneGeometry(.51,.51),blob());
  shade.rotation.x=-Math.PI/2;
  group.add(spent,shade);
  const glow=new T.Mesh(new T.RingGeometry(.66,.75,48),new T.MeshBasicMaterial({transparent:true,depthWrite:false}));
  glow.rotation.x=-Math.PI/2;group.add(glow);
  let last=-1;
  return (g,dt)=>{
    const c=g.contest;
    group.visible=!!c;
    if(!c){ball.material=gameBall;return}
    if(last!==c.index){
      last=c.index;
      for(const obj of rack)obj.count=0;
      for(let i=last+1;i<balls;i++){
        const start=rackPosition(i,hoopZ),mesh=rack[+goldBall(i)];
        jig.position.set(start.x,start.y,start.z);jig.scale.setScalar(1);
        jig.rotation.set(.18*i,1.17*i,.46*i);jig.updateMatrix();mesh.setMatrixAt(mesh.count++,jig.matrix);
      }
      for(const obj of rack)obj.instanceMatrix.needsUpdate=true;
      const point=position(spotIndex(last),hoopZ);
      glow.position.set(point.x,.017,point.z);
      glow.material.color.setHex(goldBall(last)?0xffcd39:0x6fffe0);
    }
    glow.material.opacity=.72+.19*Math.sin(g.elapsed*5.3);
    ball.material=goldBall(c.index)?gold:gameBall;
    spent.visible=shade.visible=!!c.spent;
    if(c.spent){
      const {x,y,z,age,gold:isGold}=c.spent;
      spent.position.set(x,y,z);spent.material=isGold?gold:gameBall;
      spent.scale.setScalar(Math.min(1,(1.75-age)*4.7));
      shade.position.set(x,.017,z);shade.scale.copy(spent.scale);shade.material.opacity=.9/(.8+y*.55);
      spent.rotateZ(-3.51*dt);spent.rotateX(6*dt);
    }
  };
}
