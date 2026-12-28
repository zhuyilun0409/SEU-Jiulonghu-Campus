import * as T from 'three';
import {cityCycle} from '../city-cycle.js';
import {pieces,panelTexture,label,ring} from './art.js';
import {isPower,powerNames} from './rush.js';
import {paperWing} from './rush-wing.js';

const {PI}=Math;
const dark=0x193e47,white=0xfff1d5,yellow=0xffc95d,red=0xe75925,teal=0x168778;
export function ginkgo(g,x,y,size,color){
  g.save();g.translate(x,y);g.scale(size,size);
  g.fillStyle=color;g.beginPath();
  g.moveTo(0,.23);g.quadraticCurveTo(-.14,.08,-.39,.055);
  g.bezierCurveTo(-.66,-.08,-.32,-.45,-.07,-.44);
  g.lineTo(-.008,-.25);g.lineTo(.061,-.445);
  g.bezierCurveTo(.32,-.45,.62,-.132,.415,.028);
  g.quadraticCurveTo(.16,.088,.027,.22);
  g.lineTo(.101,.46);g.lineTo(.034,.46);g.closePath();g.fill();g.restore();
}
function badge(){
  const base=new T.Group(),{add,solid}=pieces();
  add(new T.CylinderGeometry(.28,.28,.079,32).rotateX(PI/2),0xe59524);
  for(const s of [1,-1])add(new T.TorusGeometry(.259,.024,6,32).translate(0,0,s*.04),0xffdf6b);
  const rim=solid(base,'银杏章 · 烤漆铜边');
  rim.material.metalness=.32;rim.material.roughness=.36;rim.material.emissive.setHex(0x602304);
  const map=panelTexture(192,192,(g,w,h)=>{
    const fill=g.createLinearGradient(0,0,90,h);
    fill.addColorStop(0,'#fffee1');fill.addColorStop(.5,'#ffe479');fill.addColorStop(1,'#ffb72b');
    g.fillStyle=fill;g.beginPath();g.arc(96,96,95,0,2*PI);g.fill();
    ginkgo(g,96,106,154,'#fff0a6');ginkgo(g,96,101,154,'#ac571b');
  });
  for(const s of [1,-1])label(base,.486,.486,map,0,0,s*.046,s<0?PI:0);
  return base;
}
// The enamel face, reverse and edge share one instance buffer per material.
// This keeps even the long chain over the plaza at three draw calls.
export function medals(parent){
  const medal=badge(),leaf=new T.Object3D();
  const batch=(geo,mat,name)=>{
    const o=new T.InstancedMesh(geo,mat,48);o.count=0;
    o.name=name;o.frustumCulled=false;o.instanceMatrix.setUsage(T.DynamicDrawUsage);
    parent.add(o);return o;
  };
  const faces=medal.children.map(part=>{
    part.updateMatrix();
    if(part.material.map){
      part.material.transparent=false;part.material.depthWrite=true;part.material.alphaTest=.5;
    }
    return batch(part.geometry.applyMatrix4(part.matrix),part.material,'银杏章');
  });
  const map=panelTexture(80,80,g=>{
    ginkgo(g,40,40,77,'#ffae32');ginkgo(g,40,40,62,'#ffec85');
  });
  const leaves=batch(new T.PlaneGeometry(.13,.13),new T.MeshBasicMaterial({map,side:T.DoubleSide,alphaTest:.45}),'银杏 · 顺风');
  const sky=batch(new T.RingGeometry(.31,.341,32),new T.MeshBasicMaterial({color:0x85ffed,side:T.DoubleSide}),'空中银杏章');
  const all=[...faces,leaves,sky];
  function stamp(part,o){
    if(part.count<part.instanceMatrix.count)part.setMatrixAt(part.count++,o.matrix);
  }
  return {
    medal,
    start(){for(const o of all)o.count=0},
    place(air){medal.updateMatrix();for(const o of faces)stamp(o,medal);if(air)stamp(sky,medal)},
    flutter(q,t,height,side,scale){
      leaf.position.set(q.x+Math.cos(q.yaw)*side,q.y+height,q.z-Math.sin(q.yaw)*side);
      leaf.rotation.set(.72*Math.sin(t*1.7),q.yaw+.85*Math.cos(t),t*1.34);
      leaf.scale.setScalar(scale);leaf.updateMatrix();stamp(leaves,leaf);
    },
    finish(){for(const o of all){o.visible=o.count>0;if(o.visible)o.instanceMatrix.needsUpdate=true}}
  };
}
function warning(type){
  const bar=type==='banner'||type==='wide',stack=type==='stack',wide=type==='wide';
  const w=wide?6.84:1.98,h=bar?.78:stack?.52:.315;
  const center=bar?1.96:stack?1.358:.529;
  const base=new T.Group(),{box,round,solid}=pieces();
  const sides=[-1,1];
  for(const s of sides){
    const x=s*(w/2-.081);
    box(x,.055,0,.19,.11,.727,dark);
    round(x,bar?1.192:.282,0,.038,.047,bar?2.38:.555,dark,8);
    if(bar){
      round(x,2.385,0,.062,.062,.123,yellow,10);
      for(const y of [1.18,.98,.78])round(x,y,0,.052,.052,.087,white,8);
    }
  }
  if(stack){
    for(let j=0;j<3;j++){
      const y=.283+.556*j;
      box(0,y,0,w-.143,.521,.86,j===1?0xb94623:0xeb7635);
      box(0,y+.224,0,w-.096,.062,.918,0xff944a);
      for(const s of sides)box(s*.63,y,0,.081,.537,.894,0xffcd82);
      if(j<2)box(0,y,.435,.41,.141,.03,dark);
    }
  }
  const z=stack?.47:.072;
  box(0,center,0,w,h,z*2,bar?teal:red);
  if(!bar&&!stack){
    box(0,.265,0,w,.083,.077,white);
    for(const s of sides)box(s*(w/2-.081),.758,0,.142,.146,.158,yellow);
  }
  solid(base,bar?'社团招新横幅':stack?'物资箱':'路栏');
  const map=panelTexture(wide?2048:640,Math.round(h*320),(g,width,height)=>{
    g.fillStyle=bar?'#007d71':'#ea5322';g.fillRect(0,0,width,height);
    g.fillStyle=bar?'#80ead8':'#ffd188';g.fillRect(0,0,width,8);g.fillRect(0,height-8,width,8);
    g.strokeStyle='#fff9df';g.lineWidth=bar?26:20;g.lineJoin='round';
    const count=wide?3:1,band=width/count;
    for(let j=0;j<count;j++){
      const x=band*(j+.5),s=bar?1:-1;
      const chevron=y=>{
        g.beginPath();g.moveTo(x-72,y-20*s);g.lineTo(x,y+20*s);g.lineTo(x+72,y-20*s);g.stroke();
      };
      if(bar||stack){chevron(height*.33);chevron(height*.67)}
      else chevron(height*.5);
      for(const direction of sides){
        g.save();g.beginPath();g.rect(x+direction*(band/2-90)-90,10,180,height-20);g.clip();
        g.fillStyle=bar?'#75dcc2':'#fff3d8';
        for(let k=-2;k<4;k++){
          const a=x+direction*(band/2-k*88);
          g.beginPath();g.moveTo(a,0);g.lineTo(a+43,0);
          g.lineTo(a+43+height*.54,height);g.lineTo(a+height*.54,height);g.fill();
        }
        g.restore();
      }
    }
  });
  label(base,w,h,map,0,center,z+.006);
  return base;
}
export const powerTint={bike:0x37dec2,coffee:0xffb341,wing:0x7effee,watch:0xc6abff,card:0xff9c94};
function watch(parent){
  const {add,round,solid}=pieces();
  add(new T.CylinderGeometry(.394,.394,.129,48).rotateX(PI/2).translate(0,.866,0),0x573997);
  add(new T.TorusGeometry(.37,.04,8,48).translate(0,.866,.066),0xffcf72);
  add(new T.TorusGeometry(.11,.026,8,24).translate(0,1.39,0),0xffd682);
  round(0,1.278,0,.06,.06,.107,0xffc554);
  solid(parent,'慢时怀表');
  const dial=panelTexture(256,256,(g,w,h)=>{
    g.translate(w/2,h/2);g.fillStyle='#3e277b';g.beginPath();g.arc(0,0,127,0,2*PI);g.fill();
    for(let i=0;i<12;i++){
      g.fillStyle=i%3?'#d1c7ff':'#ffd97d';g.fillRect(-4,-120,8,i%3?14:24);g.rotate(PI/6);
    }
    g.strokeStyle='#fff2cb';g.lineWidth=14;g.lineCap='round';
    g.beginPath();g.moveTo(-54,-37);g.lineTo(0,0);g.lineTo(42,-70);g.stroke();
    g.fillStyle='#ffb341';g.beginPath();g.arc(0,0,12,0,2*PI);g.fill();
  });
  label(parent,.676,.676,dial,0,.866,.08);
}
function card(parent){
  const map=panelTexture(448,286,(g,w,h)=>{
    const grad=g.createLinearGradient(0,0,w,h);
    grad.addColorStop(0,'#fa7967');grad.addColorStop(.75,'#b32b53');grad.addColorStop(1,'#79244d');
    g.fillStyle=grad;g.strokeStyle='#ffe5a8';g.lineWidth=11;
    g.beginPath();g.roundRect(9,9,w-18,h-18,32);g.fill();g.stroke();
    g.fillStyle='#ffcf8c';g.fillRect(15,60,w-30,26);
    ginkgo(g,103,181,121,'#ffeab8');
    g.fillStyle='#fff6dd';g.textBaseline='middle';g.font='900 149px system-ui';g.fillText('×2',179,168);
  });
  const face=label(parent,1.087,.694,map,0,.895,0);
  face.rotation.z=.13;face.material.side=T.DoubleSide;
}
function powerup(kind){
  const base=new T.Group(),pedestal=new T.Group();base.add(pedestal);
  const {add,round,solid}=pieces(),tint=powerTint[kind],bike=kind==='bike';
  if(bike){
    cityCycle(({geometry,color})=>add(geometry,color==='enamel'?0xffac10:color),true);
    const model=solid(pedestal,'校园单车');
    model.rotation.y=-1.12;model.position.y=.22;model.scale.setScalar(1.06);
  }else if(kind==='watch')watch(pedestal);
  else if(kind==='card')card(pedestal);
  else if(kind==='wing'){
    const model=paperWing();model.position.y=.924;
    model.rotation.set(.16,-.05,.07);model.scale.setScalar(.435);pedestal.add(model);
  }else{
    round(0,.76,0,.32,.231,.815,0xffecce);
    round(0,.777,0,.315,.269,.388,0xa95a36);
    round(0,1.16,0,.343,.345,.09,dark);
    round(0,1.238,0,.287,.317,.074,0x32505a);
    round(0,1.303,0,.056,.062,.17,red);
    solid(pedestal,'早八咖啡');
    const map=panelTexture(160,160,(g,w,h)=>ginkgo(g,w/2,h/2,145,'#fff1ce'));
    label(pedestal,.3,.3,map,0,.795,.317);
  }
  for(let n=0;n<2;n++){
    const circle=ring(n?tint:0xfff3b6);circle.scale.setScalar((bike?.956:.64)-n*.12);
    circle.position.y=.035;base.add(circle);
  }
  const token=panelTexture(448,145,(g,w,h)=>{
    g.fillStyle={bike:'#075c53',coffee:'#9a4d1f',watch:'#492981',card:'#9a2e4a',wing:'#076579'}[kind];
    g.beginPath();g.roundRect(5,5,w-10,h-10,62);g.fill();
    g.lineWidth=7;g.strokeStyle='#'+tint.toString(16).padStart(6,'0');g.stroke();
    g.fillStyle='#fffbe4';g.font='bold 73px system-ui';g.textAlign='center';g.textBaseline='middle';
    g.fillText(powerNames[kind],w/2,h/2);
  });
  label(pedestal,1.6,.518,token,0,1.917,0);
  return base;
}
export function propFactory(parent){
  const models=new Map(),pool={},counts={};
  function start(){
    for(const key of Object.keys(pool))counts[key]=0;
  }
  function take(kind){
    if(!models.has(kind)){
      const mesh=isPower(kind)?powerup(kind):warning(kind);
      models.set(kind,mesh);pool[kind]=[];counts[kind]=0;
    }
    const index=counts[kind]++;
    if(!pool[kind][index]){
      const o=models.get(kind).clone();pool[kind].push(o);parent.add(o);
      if(!isPower(kind)){
        for(const child of o.children){
          const m=child.material=child.material.clone();
          if(!m.transparent)m.alphaHash=true;
        }
      }
    }
    const o=pool[kind][index];o.visible=true;return o;
  }
  function finish(){
    for(const key of Object.keys(pool))for(let i=counts[key];i<pool[key].length;i++)pool[key][i].visible=false;
  }
  return {start,take,finish};
}
