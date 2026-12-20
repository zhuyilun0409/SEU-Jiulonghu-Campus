import * as T from 'three';
import {automobile} from '../road-models.js';
import {roadPoint,bendAt,gates,lap,paints,strips} from './circuit.js';
import {pieces,label,panelTexture} from './art.js';

const {sin,cos,abs,PI,min,max,atan2}=Math;
const drift=(a,b)=>atan2(sin(b-a),cos(b-a));
const zero=0x103e43,white=0xfff7da,gold=0xffbd54,red=0xb7463c;
const roadY=.272;

// Temporary race markings, barriers and control gantries only live in the
// party group. Leave the walkable campus and the shuttle route untouched.
function road(root){
  const pts=[],colors=[],paint=new T.Color();
  const count=Math.ceil(lap/.88),ds=lap/count;
  function strip(d0,d1,left,right,y,tint){
    const a=roadPoint(d0,left),b=roadPoint(d1,left),c=roadPoint(d0,right),d=roadPoint(d1,right);
    paint.setHex(tint);
    for(const p of [a,c,b,b,c,d]){
      pts.push(p.x,y,p.z);colors.push(paint.r,paint.g,paint.b);
    }
  }
  const {add,solid}=pieces();
  const wall=(d,lane,y,w,h,len,tint)=>{
    const p=roadPoint(d,lane);
    add(new T.BoxGeometry(w,h,len).rotateY(p.yaw).translate(p.x,y+roadY,p.z),tint);
  };
  for(let i=0;i<count;i++){
    const d=i*ds,next=(i+1)*ds;
    strip(d,next,-4.38,4.38,roadY,0x50555c);
    for(const s of [1,-1]){
      strip(d,next,s*3.8-.069,s*3.8+.069,roadY+.009,white);
      strip(d,next,s*4.1-.209,s*4.1+.209,roadY+.011,i%4<2?red:white);
      if(i%5===0)wall(d,4.31*s,.182,.089,.364,.083,zero);
      if(i%5===0)wall(d,4.31*s,.388,.121,.094,.115,gold);
      if(abs(bendAt(d))>.015)wall(d,4.4*s,.18,.149,.356,ds*1.27,i%4<2?red:white);
    }
    if(i%10<5)strip(d,next,-.047,.047,roadY+.011,0xe3d7bd);
    if(i%3===0)for(const side of [-1,1])strip(d,next,side*1.7-.02,side*1.7+.02,roadY+.012,0x464b50);
  }
  for(let i=0;i<18;i++)for(let j=0;j<3;j++){
    strip(j*.42,(j+1)*.42,-3.78+i*.42,-3.78+(i+1)*.42,roadY+.023,(i+j)%2?white:0x1c2934);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(pts,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const ribbon=new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,roughness:.91}));
  geometry.computeVertexNormals();ribbon.receiveShadow=true;root.add(ribbon);
  for(const {d,lane} of strips){
    const p=roadPoint(d,lane),q=new T.Group();q.rotation.y=p.yaw;q.position.set(p.x,roadY+.024,p.z);root.add(q);
    const map=panelTexture(256,512,(g,w,h)=>{
      g.fillStyle='#057c83';g.fillRect(0,0,w,h);
      g.fillStyle='#30ebcc';g.fillRect(0,0,7,h);g.fillRect(w-7,0,7,h);
      g.strokeStyle='#e7fff6';g.lineWidth=34;
      for(let y=92;y<500;y+=128){g.beginPath();g.moveTo(37,y);g.lineTo(128,y-48);g.lineTo(219,y);g.stroke()}
    });
    label(q,2.92,5.94,map,0,0,0).rotation.x=-PI/2;
  }
  const arrows=[1,-1].map(s=>panelTexture(256,224,(g,w,h)=>{
    g.fillStyle='#152b33';g.fillRect(0,0,w,h);
    g.strokeStyle='#ffbd54';g.lineWidth=42;g.beginPath();
    g.moveTo(128+s*46,18);g.lineTo(128-s*45,112);g.lineTo(128+s*46,206);g.stroke();
  }));
  for(let d=0;d<lap;d+=5){
    const bend=bendAt(d);
    if(abs(bend)<.026)continue;
    const s=Math.sign(bend),p=roadPoint(d,4.52*s);
    wall(d,4.52*s,.72,.077,1.18,.081,zero);
    label(root,1.52,1.33,arrows[s>0?0:1],p.x,roadY+1.19,p.z,p.yaw-s*.79);
  }
  for(const [index,gate] of gates.entries()){
    const {d:dist,label:text}=gate;
    const finish=dist===lap,p=roadPoint(dist),tint=finish?gold:0x53e4c1;
    // The chase lens rises when boosting. Keep the gantry above it.
    const level=6.14;
    for(const s of [-1,1]){
      wall(dist,4.25*s,level/2,.26,level,.26,zero);wall(dist,4.25*s,2.84,.31,4.36,.269,tint);
      wall(dist,4.25*s,.31,.58,.64,.57,zero);
    }
    wall(dist,0,level,8.86,1,.34,zero);wall(dist,0,level-.545,8.86,.092,.35,tint);
    const map=panelTexture(1536,160,(g,w,h)=>{
      g.fillStyle='#10383e';g.fillRect(0,0,w,h);
      g.font='bold 85px system-ui';g.textAlign='center';g.textBaseline='middle';
      g.fillStyle=finish?'#ffca65':'#83efd4';g.fillText(finish?'九龙湖   /   START    FINISH':'0'+(index+1)+'     '+text,w/2,83);
      for(const s of [0,w-224])for(let j=0;j<5;j++)for(let k=0;k<7;k++)if((j+k)%2===0)g.fillRect(s+k*32,j*32,32,32);
    });
    label(root,8.8,.95,map,p.x+.18*sin(p.yaw),roadY+level,p.z+.18*cos(p.yaw),p.yaw);
  }
  solid(root,'中央大道 · 赛道护栏与计时门');
}
// One soft plume shared by every exhaust. The bright core narrows into a
// cool halo. Both edges fade all the way out before the texture boundary.
function exhaust(){
  return panelTexture(96,256,(g,w,h)=>{
    const image=g.createImageData(w,h);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const t=y/h,u=(x+.5)/w-.5;
      const core=Math.exp(-((u/(.087-.047*t))**2)-4*t);
      const halo=Math.exp(-((u/(.138+.102*t))**2));
      const alpha=min(1,core+halo*.76)*(1-t)**1.56;
      const i=(y*w+x)*4;
      image.data[i]=31+225*core;
      image.data[i+1]=228-90*t+57*core;
      image.data[i+2]=255;
      image.data[i+3]=255*alpha;
    }
    g.putImageData(image,0,0);
  });
}
function raceCar(parent,i,glow){
  const car=automobile(parent),{box,solid}=pieces(),ink=0x17282f;
  const number='0'+(i+1);
  const map=panelTexture(256,232,(g,w,h)=>{
    g.fillStyle='#fff3d3';g.beginPath();g.arc(w/2,h/2,110,0,2*PI);g.fill();
    g.font='italic 900 133px system-ui';g.textAlign='center';g.fillStyle='#17343d';
    g.fillText(number,123,162);
  });
  const plate=panelTexture(352,124,(g,w,h)=>{
    g.fillStyle='#122730';g.fillRect(0,0,w,h);g.fillStyle='#fff6e0';
    g.font='italic bold 91px system-ui';g.textAlign='center';g.fillText('JLH '+number,176,96);
  });
  label(car.hull,.81,.73,map,0,1.422,-.32,PI).rotation.set(-PI/2,0,PI);
  label(car.hull,.437,.147,plate,0,.459,-2.315,PI);
  for(const d of [-1,1]){
    box(.573*d,.976,-1.873,.046,.227,.135,ink);
    box(.843*d,1.115,-1.936,.042,.135,.327,ink);
    box(.447*d,1.423,-.289,.056,.01,1.128,white);
    box(.447*d,.883,-1.812,.062,.01,.305,white);
    box(.447*d,.883,1.291,.062,.01,.163,white);
    box(.618*d,.244,-2.289,.172,.102,.139,ink);
  }
  box(0,1.095,-1.929,1.674,.075,.268,ink);
  box(0,1.099,-2.069,1.59,.024,.012,i%2?gold:white);
  solid(car.hull,'赛用尾翼与车身条纹');
  const jets=[-1,1].map(d=>{
    const m=label(car.hull,.84,2.18,glow,d*.618,.239,-3.44);
    m.rotation.set(-PI/2,0,PI);m.material.blending=T.AdditiveBlending;
    return m;
  });
  return {...car,boost(v){
    for(const m of jets){
      m.visible=v.boost;
      if(m.visible){
        m.material.opacity=.88+.1*sin(v.d*1.85);
        m.scale.y=.91+.09*sin(v.d*1.17);
        m.position.z=-2.35-1.09*m.scale.y;
      }
    }
  }};
}
export function raceArt({scene}){
  const root=new T.Group();root.visible=false;root.name='九龙湖校园杯 · 中央大道环线';scene.add(root);
  road(root);
  const fleet=[],markers=[],glow=exhaust();
  let yaw=0;
  function draw(g,me,dt,camera,look,first){
    root.visible=true;
    const p=roadPoint(me.d,me.lane);
    const forward=roadPoint(me.d+min(12,3+me.speed*.44),me.lane*.67);
    const desired=p.yaw+.38*drift(p.yaw,forward.yaw)-Math.atan2(me.slip,24)*.41;
    yaw=first?desired:yaw+drift(yaw,desired)*(1-Math.exp(-dt*10.8));
    const a=yaw+look.yaw;
    const distance=(camera.aspect<1?9.4:7.64)+me.speed*.041;
    const h=min(5.25,3.38+me.speed*.038+look.pitch*3);
    camera.position.set(p.x+sin(a)*distance,roadY+h,p.z+cos(a)*distance);
    camera.rotation.set(-Math.atan2(h-1.19,distance)+.044,a,0,'YXZ');
    const base=camera.aspect<1?68:55;
    const fov=base+me.speed*.225+Number(me.boost)*4;
    camera.fov=first?fov:T.MathUtils.damp(camera.fov,fov,6.8,dt);
    camera.updateProjectionMatrix();
    markers.length=0;
    for(let i=0;i<6;i++){
      const v=g.players[i];
      if(!v||v.out||v.finish&&i!==me.index){if(fleet[i])fleet[i].show(null);continue}
      const point=roadPoint(v.d,v.lane);
      // Do not let a following car fill the chase camera. Keep its
      // simulation, collision, map marker and overtaking line intact.
      const dx=point.x-p.x,dz=point.z-p.z;
      const depth=dx*sin(a)+dz*cos(a),side=dx*cos(a)-dz*sin(a);
      if(i!==me.index&&depth>3.25&&depth<distance+2.7&&abs(side)<2.25){
        fleet[i]?.show(null);continue;
      }
      const car=fleet[i]??=raceCar(root,i,glow);
      car.boost(v);
      const angle=point.yaw-atan2(v.slip,max(7,v.speed))*.76,turn=-v.steer*.36+bendAt(v.d)*2;
      car.show({x:point.x,y:roadY+.024,z:point.z,angle,color:paints[i],variant:0,length:1,height:1,
        turn,speed:v.speed,acceleration:v.accel},0,v.brake,dt,v.speed*dt);
      if(i!==me.index)markers.push({index:i,point:new T.Vector3(point.x,roadY+1.96,point.z)});
    }
    return {centre:new T.Vector3(p.x,roadY,p.z),markers,speed:abs(me.speed),car:{acceleration:me.accel}};
  }
  return {draw,hide(){root.visible=false}};
}
