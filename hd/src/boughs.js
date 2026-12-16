import {goldenBank} from '../../src/shore-planting.js';
// Close detail is generated once per habit, then instanced at the trunk
// coordinates from the export and the tree survey. Both use street wind.
import * as T from 'three';
import {sprayTexture} from './planting.js';

function habit(rand,kind){
  const bark={xyz:[],n:[],uv:[],rgb:[],index:[]},leaves={xyz:[],n:[],uv:[],rgb:[],index:[]};
  const vec=(...a)=>new T.Vector3(...a),radial=(a,r,y)=>vec(r*Math.cos(a),y,r*Math.sin(a));
  function add(g,v,n,u,w,k){
    g.xyz.push(...v.toArray());g.n.push(...n.toArray());g.uv.push(u,w);
    if(g===bark)g.rgb.push(k,k,k);else g.rgb.push(k*(.73+.32*w),k,k*(.74+.19*w));
  }
  function limb(p,q,r,t,n=5){
    const base=bark.xyz.length/3,axis=q.clone().sub(p).normalize();
    const u=axis.clone().cross(vec(1,0,0)).normalize(),v=axis.clone().cross(u);
    for(let i=0;i<=n;i++){
      const a=i*6.2831853/n,b=u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v,Math.sin(a));
      const k=.81+rand()*.27;
      add(bark,p.clone().addScaledVector(b,r),b,i/n,0,k);
      add(bark,q.clone().addScaledVector(b,t),b,i/n,1,k);
      if(!i)continue;
      const j=base+2*i;bark.index.push(j-2,j,j+1,j-2,j+1,j-1);
    }
  }
  function tuft(p,rad,a,tilt){
    const first=leaves.xyz.length/3,along=radial(a,rad,0);
    const upward=radial(a+Math.PI/2,rad*Math.sin(tilt),rad*.37*Math.cos(tilt));
    const n=vec(p.x,.44+p.y,p.z).normalize(),tone=(.53+rand()*.55)*(.24+1.15*p.y);
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
      const tip=p.clone().addScaledVector(along,u-.5).addScaledVector(upward,v-.5);
      add(leaves,tip,n,u,v,tone*(.78+.39*v));
    }
    leaves.index.push(first,first+1,first+2,first,first+2,first+3);
  }
  const pine=kind===2,low=kind===1?.31:.386;
  if(pine)limb(vec(0,0,0),vec(0,1,0),.048,.009,8);
  for(let j=0;j<13;j++){
    const a=j*2.399+rand()*.51,h=j/13;
    const y=low+h*(.8-low),r=(.91+rand()*.17)*(pine?1.14-.85*h:Math.sqrt(1-h*h*.89));
    const origin=vec(0,Math.min(y,pine?.84:.57),0),knee=radial(a,r*.42,y+(pine?.021:.088));
    limb(origin,knee,.033-.014*h,.017);
    for(let i=-1;i<=1;i++){
      const angle=a+i*.61+rand()*.33;
      const tip=knee.clone().add(radial(angle,r*(.37+rand()*.23),pine?.02+rand()*.045:.06+rand()*.119));
      limb(knee,tip,.015,.003,4);
      for(let k=0;k<3;k++){
        const t=angle+k*2.09;
        const point=tip.clone().add(radial(t,.13+rand()*.11,(rand()-.5)*(pine?.031:.108)));
        tuft(point,(pine?.79:.64)+rand()*.32,t,pine?1.29+rand()*.44:-1.26+rand()*2.52);
      }
    }
  }
  function bundle(obj){
    const g=new T.BufferGeometry();
    for(const [key,array,size] of [['position',obj.xyz,3],['normal',obj.n,3],['color',obj.rgb,3],['uv',obj.uv,2]])
      g.setAttribute(key,new T.Float32BufferAttribute(array,size));
    g.setIndex(obj.index);return g;
  }
  return [bundle(bark),bundle(leaves)];
}
export function boughs({type,put,scene,planting,lawn,level,road}){
  // Keep the planting RNG independent of furnishings and ambient animation.
  let seed=1201902;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const atlas=sprayTexture(rand);
  for(let k=0;k<3;k++){
    const [wood,crown]=habit(rand,k);
    type('分枝'+k,wood,new T.MeshLambertMaterial({vertexColors:true}),k===2?250:84,2,true,'bark');
    const foliage=new T.MeshLambertMaterial({map:atlas,vertexColors:true,side:T.DoubleSide,alphaTest:.334});
    type('树梢'+k,crown,foliage,k===2?250:95,2,true,'tips');
  }
  const stats=scene.userData.boughs={trees:0,pines:0};
  for(const [x,y,z,h,r,tone] of planting.trunks){
    const kind=rand()<.5?0:1,rotation=rand()*6.28;
    const pos=new T.Vector3(x,y,z),width=r*(.88+.19*rand()),d=r*(.89+.15*rand());
    if(goldenBank(x,z)){planting.ginkgo.push([x,y,z,h,r]);continue}
    for(const key of ['分枝','树梢'])
      put(key+kind,pos,rotation,width,h,d,key==='分枝'?0x6c5847:new T.Color(tone).multiplyScalar(1.24));
    stats.trees++;
  }
  // The open lawn in the peach yard photograph has two low spreading pines.
  for(const [x,z] of [[708,-252],[711,-237],[706,-188],[695,-214],[583,575],[586,563]]){
    const p=new T.Vector3(x,0,z);
    if(!lawn(p)||road(p)||planting.trunks.some(([u,,v])=>(u-x)**2+(v-z)**2<16))continue;
    p.y=level(p)-.042;
    if(Math.abs(p.y)>.61)continue;
    const a=rand()*6.28,r=2.31+rand()*.63,h=4.4+rand()*.88;
    put('分枝2',p,a,r,h,r,0x65513c);put('树梢2',p,a,r,h,r,0x46753c);
    planting.shade(p.x,p.z,r*1.14);stats.pines++;
  }
  // Carry only nearby root positions forward to the bark and buttress layer.
  planting.boles=planting.trunks.filter(([x,y,z,h,r,tone,radius])=>y>-.2&&y<.24&&radius>.069&&h>3.25&&(
    (x>454&&x<906&&z> -408&&z<93)||(x> -417&&x<132&&z> -201&&z<189)));
}
