import * as T from 'three';
import {turnBank} from './rush-contact.js';

const {sin,cos}=Math;
const {smoothstep}=T.MathUtils;
export const spread=p=>p.glide?smoothstep(p.air,0,.28)*smoothstep(p.glide,0,.37):0;

// Fold the two halves of a paper ginkgo fan along the centre of the back.
// Thin contrasting sheets make the mountain and valley folds readable
// against both a pale sky and the dark road, without transparent sorting.
export function paperWing(){
  const root=new T.Group(),verts=[],rgb=[];
  root.name='银杏纸翼';
  function face(a,b,c,tint){
    const color=new T.Color(tint);
    for(const v of [a,b,c]){verts.push(...v);rgb.push(color.r,color.g,color.b)}
  }
  const anchor=[0,0,.04],keel=[0,-.21,.57];
  for(const s of [-1,1]){
    const head=[s*.21,.13,-.21],edge=[s*1.64,.49,.24],tip=[s*1.84,.55,.29];
    const fold=[s*.63,.025,.58],valley=[s*.83,-.157,.89],inner=[s*.18,-.13,.55];
    const trailing=[s*1.31,.062,.85],gold=[s*1.49,.206,.661];
    face(anchor,head,fold,0xffeda9);face(anchor,fold,inner,0xffb749);
    face(anchor,inner,keel,0x147780);face(inner,fold,valley,0x399e9e);
    face(head,edge,fold,0xfff9df);face(edge,fold,gold,0x7ee9cc);
    face(fold,valley,trailing,0xb4f6e2);face(fold,trailing,gold,0x31b7a6);
    face(edge,tip,gold,0xffbd45);face(gold,tip,trailing,0x147f7e);
    face(head,[s*.52,.257,-.224],edge,0x25a7a3);
    face(inner,keel,[s*.55,-.47,1.16],0x76daba);
    face(inner,[s*.55,-.47,1.16],valley,0xfff4c9);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  const sheet=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
  root.add(sheet);return root;
}
function streamer(root,sign){
  const n=17,geo=new T.BufferGeometry(),index=[];
  const pos=new T.BufferAttribute(new Float32Array(n*6),3).setUsage(T.DynamicDrawUsage);
  for(let i=2;i<n*2;i+=2)index.push(i-2,i,i-1,i,i+1,i-1);
  geo.setIndex(index);geo.setAttribute('position',pos);
  const mat=new T.MeshBasicMaterial({color:0xa9ffed,transparent:true,opacity:.81,side:T.DoubleSide,depthWrite:false});
  const mesh=new T.Mesh(geo,mat);mesh.frustumCulled=false;root.add(mesh);
  return (p,t)=>{
    for(let i=0;i<n;i++){
      const u=i/(n-1),x=sign*(1.8+u*(.21+.084*sin(6*u-t*7)))-p.side*.07*u*u;
      const y=.53-.53*u+.12*sin(u*10-t*9)*u,z=.29+u*2.26,w=.033*(1-u);
      pos.setXYZ(i*2,x-w,y+w,z);pos.setXYZ(i*2+1,x+w,y-w,z);
    }
    pos.needsUpdate=true;
  };
}
export function wings(parent){
  const root=paperWing(),tails=[-1,1].map(s=>streamer(root,s));
  parent.add(root);
  return (q,p,t)=>{
    const k=spread(p);
    root.visible=k>.005;
    if(!root.visible)return;
    const bank=turnBank(p),yaw=q.yaw-bank;
    root.position.set(q.x+.138*sin(yaw),q.y+p.y+1.22,q.z+.138*cos(yaw));
    root.rotation.set(-.09+.039*sin(t*4.2),yaw,-.88*bank+.021*sin(t*3.9),'YXZ');
    root.scale.set(k,k*(1+.06*sin(5*t)),k);
    for(const draw of tails)draw(p,t);
  };
}
