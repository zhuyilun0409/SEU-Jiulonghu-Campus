import * as T from 'three';
import {basketballCourts} from '../court-sites.js';
import {guestStudent} from './crowd.js';
import {pieces} from '../party/art.js';

const {cos,sin,PI,min,max,atan2,hypot}=Math,{lerp,smoothstep}=T.MathUtils;
function makeRims(){
  const m=pieces(),iron=0xef581a,white=0xfff7da;
  m.add(new T.TorusGeometry(.226,.014,5,18).rotateX(-PI/2),iron);
  m.box(0,-.01,-.296,.105,.043,.18,iron);
  m.box(0,.059,-.377,.156,.20,.023,iron);
  for(let i=0;i<10;i++)for(const d of [-1,1]){
    const a=i*PI/5;
    const upper=new T.Vector3(.22*sin(a),0,.22*cos(a));
    const lower=new T.Vector3(.14*sin(a+d*.61),-.378,.14*cos(a+d*.61));
    const mid=upper.clone().lerp(lower,.5),diff=upper.sub(lower);
    const rot=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),diff.normalize());
    m.add(new T.CylinderGeometry(.005,.004,.419,3,1,true).applyQuaternion(rot).translate(...mid.toArray()),white);
  }
  m.add(new T.TorusGeometry(.14,.005,3,10).rotateX(-PI/2).translate(0,-.38,0),white);
  return m.geometry();
}
function rimInstances(scene,c){
  const mesh=new T.InstancedMesh(makeRims(),new T.MeshStandardMaterial({vertexColors:true,roughness:.68}),2*c.columns*c.rows);
  mesh.name='篮球场 · 日常篮网';
  const o=new T.Object3D();
  let index=0;
  for(let i=0;i<c.columns;i++)for(let j=0;j<c.rows;j++)for(const end of [-1,1]){
    const u=c.dx*i,v=c.dz*j+end*(c.board-.379);
    o.position.set(c.x+u*c.cos+v*c.sin,3.366,c.z+v*c.cos-u*c.sin);
    o.rotation.y=c.yaw+(end>0?PI:0);o.updateMatrix();
    mesh.setMatrixAt(index++,o.matrix);
  }
  scene.add(mesh);return mesh;
}

function courtBalls(scene){
  // Wrap the same seam pattern around the practice balls with a single draw.
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=128;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#d96a2f';ctx.fillRect(0,0,256,128);
  ctx.lineWidth=3;ctx.strokeStyle='#572f2b';ctx.beginPath();
  for(let i=0;i<=4;i++){
    ctx.moveTo(i*64,0);ctx.lineTo(i*64,128);
  }
  ctx.moveTo(0,64);ctx.lineTo(256,64);
  for(const side of [-1,1]){
    ctx.moveTo(0,64+side*37);
    for(let x=0;x<=256;x++)ctx.lineTo(x,64+side*(27+10*Math.cos(x*Math.PI/64)));
  }
  ctx.stroke();
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  const mesh=new T.InstancedMesh(new T.SphereGeometry(.12,16,12),new T.MeshStandardMaterial({map,roughness:.78}),4);
  mesh.name='篮球场 · 日常篮球';mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);return mesh;
}

// One pair works on catch-and-shoot repetitions. Two students practise
// ball handling on the other half. Times are in seconds on the campus
// clock, so all three balls meet the correct hands at any frame rate.
export function basketballLife(scene,ground){
  let people,balls,court;
  const rims=new Map(),ball=new T.Object3D();
  const rotate=(v,x,y,z)=>v.set(court.x+x*court.cos+z*court.sin,y,court.z+z*court.cos-x*court.sin);
  function addBall(angle,yaw){
    ball.rotation.set(angle,yaw,angle*.24);ball.updateMatrix();balls.setMatrixAt(balls.count++,ball.matrix);
  }
  function shoot(t,add){
    const a=people[0],b=people[1],phase=t%5.42;
    const hoopZ=-court.board+.379;
    const u=-2.46,v=-5.09,rx=.62,rz=hoopZ+.48;
    const yaw=atan2(u,v-hoopZ),sn=sin(yaw),cs=cos(yaw);
    const angle=atan2(rx-u,rz-v);
    const gather=smoothstep(phase,1.065,1.46),extend=smoothstep(phase,1.46,1.8);
    const lower=1-smoothstep(phase,2.13,2.58);
    const jump=sin(PI*min(1,max(0,(phase-1.53)/.55)));
    const warm=1-smoothstep(phase,0,.14),feed=smoothstep(phase,4.33,4.76);
    a.atChest=max(max(warm,feed),gather*lower);
    a.bounce=1-4*Math.pow((phase*1.84+.5)%1-.5,2);
    a.release=extend*lower;
    a.lean=.038*a.release;
    a.root.rotation.y=court.yaw+yaw;
    rotate(a.root.position,u,.326+.195*jump,v);
    b.atChest=smoothstep(phase,2.68,3.14)*(1-smoothstep(phase,4.17,4.47));
    b.pass=smoothstep(phase,3.72,3.984)*(1-smoothstep(phase,4.045,4.26));
    b.root.rotation.y=court.yaw+angle;
    rotate(b.root.position,rx,.33,rz);
    add(a,0,t);add(b,1,t);
    const x=u-.49*sn,z=v-.49*cs,releaseY=.326+.195+1.927*a.size;
    const x1=rx-.5*sin(angle),z1=rz-.5*cos(angle),y1=.33+1.225*b.size;
    if(phase<1.80){
      const h=a.atChest;
      const arm=.356*(1-h)+.055*extend,right=.416+.07*h;
      const y=lerp(.121+.818*a.size*a.bounce,1.20*a.size,h);
      rotate(ball.position,u+arm*cs-right*sn,.326+.195*jump+lerp(y,1.927*a.size,extend),v-arm*sn-right*cs);
    }else if(phase<3.34){
      const age=phase-1.80;
      const fly=1.153,vy=(3.366-releaseY)/fly+4.905*fly;
      const f=min(1,age/fly),g=smoothstep(age,fly,1.54);
      rotate(ball.position,lerp(x,0,f)+x1*g,max(y1,releaseY+age*(vy-4.905*age)),lerp(z,hoopZ,f)+(z1-hoopZ)*g);
    }else if(phase<3.984){
      const reach=-.13*sin((phase-3.34)*PI/.644);
      rotate(ball.position,x1-sin(angle)*reach,y1+.22*reach,z1-cos(angle)*reach);
    }else{
      const f=min(1,(phase-3.984)/.776);
      rotate(ball.position,lerp(x1,x,f),lerp(y1,.326+1.20*a.size,f)+1.71*f*(1-f),lerp(z1,z,f));
    }
    addBall(t*5,yaw);
  }
  return function update(point,time,hour,dt,add){
    court=null;
    for(const c of basketballCourts){
      const dx=point.x-c.x,dz=point.z-c.z,r2=dx*dx+dz*dz;
      const show=point.y<75&&r2<156*156;
      if(show&&!rims.has(c))rims.set(c,rimInstances(scene,c));
      if(rims.has(c))rims.get(c).visible=show;
      if(r2<92*92&&hour>=7.5&&hour<22&&point.y<47)court=c;
    }
    if(!court){if(balls)balls.visible=false;return}
    if(!people){
      people=[10,4,8,1].map((swatch,i)=>{
        const person=guestStudent(160+i,4+i%2,swatch,'basket');
        person.activityPose=i<2?'shoot':'basket';return person;
      });
      balls=courtBalls(scene);
    }
    balls.count=0;shoot(time,add);
    for(let i=2;i<4;i++){
      const a=people[i],phase=time*(.72+i*.07)+i*1.7;
      const x=court.x+(i===2?-2.9:3.1)+sin(phase)*(.72+i*.08),z=court.z+(i===2?2.12:2.7)+cos(phase*1.13)*.66;
      const y=ground(x,z,2.2);
      if(y==null)continue;
      const dx=cos(phase)*(.72+i*.08),dz=-sin(phase*1.13)*.746;
      const yaw=atan2(-dx,-dz),sn=sin(yaw),cs=cos(yaw);
      a.root.position.set(x,y+.01,z);a.root.rotation.y=yaw;
      a.speed=hypot(dx,dz)*(.72+i*.07);a.motion=min(1,a.speed);
      a.stride=(a.stride+dt*(.66+.27*a.speed))%1;
      const u=(time*(1.58+i*.065)+i*.31)%1;
      a.bounce=4*u*(1-u);a.lean=-.055+.026*sin(phase*1.9);
      add(a,i,time);
      ball.position.set(x+(.358*cs-.42*sn)*a.size,y+.124+.818*a.size*a.bounce,z-(.358*sn+.42*cs)*a.size);
      addBall(phase*4,yaw);
    }
    balls.visible=true;balls.instanceMatrix.needsUpdate=true;balls.computeBoundingSphere();
  };
}
