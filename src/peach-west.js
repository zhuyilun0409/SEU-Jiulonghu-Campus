// The four longer wings beside the roundabout have a shallower pitch, a
// different bearing and staggered stair towers (overlapping frames 1892–94).
import * as T from 'three';
import {nursery} from './survey-gardens.js';

export function westSlopes(name,p,ids,materials,color,surface,index){
  if(!/^桃园公寓 · 0[2-5]$/.test(name))return index;
  const old=new Set(['校准 · 光伏蓝','校准 · 灰色窗间墙']);
  for(let j=0;j<ids.length;j++){
    const key=materials[ids[j]][0];
    if(key==='校准 · 深靛瓦面'){
      color.set([54,113,159],3*j);surface[j]=17;
    }
  }
  let next=0;
  for(let j=0;j<index.length;j+=3){
    const a=index[j];
    if(p[a*3+1]>22.85&&old.has(materials[ids[a]][0]))continue;
    index[next++]=a;index[next++]=index[j+1];index[next++]=index[j+2];
  }
  return index.subarray(0,next);
}

export function westCourts(ctx){
  const {scene,frame,put,solidBox,planting}=ctx;
  const {at,detail,tree}=nursery(ctx,8291);
  const list=[];
  const stats=scene.userData.peachWest={wings:0,panels:0,gardens:0};
  for(const m of scene.children){
    const code=+m.name.match(/^桃园公寓 · 0([2-5])$/)?.[1];
    if(!code)continue;
    const pos=m.geometry.attributes.position;
    const a=new T.Vector3().fromBufferAttribute(pos,0),b=new T.Vector3().fromBufferAttribute(pos,1);
    const c=new T.Vector3().fromBufferAttribute(pos,2),p=a.clone().lerp(c,.5);
    const yaw=Math.atan2(a.z-b.z,b.x-a.x),w=a.distanceTo(b)*.5,d=b.distanceTo(c)*.5;
    const f=frame(p.x,p.z,yaw);
    list[code]=[p.x,p.z,yaw,w];
    const edge=w-8.56,delta=d+.87,pitch=Math.atan2(2.53,delta);
    for(const sign of [-1,1]){
      const q=new T.Quaternion().setFromEuler(new T.Euler(pitch*sign,yaw,0,'YXZ'));
      const width=(edge-.29)/5;
      // The middle section of the roof nearest the roundabout is bare.
      for(let i=-5;i<5;i++){
        const k=(i+.5)*width;
        if(sign===-1&&code===3||sign===-1&&code===5&&Math.abs(k)<7)continue;
        put('光伏组件',f.point(k,21.994,sign*(delta*.51+.1)),q,width-.105,.113,delta*.672,sign>0?0x485975:0x405574);
        stats.panels++;
      }
      detail(f,0,20.435,sign*(delta+.13),2*w+1.9,.19,.183,0xe3e3df,'宿舍山墙');
      const block=at(f,sign*(w-3.077),code%2?1.4:-1.4);
      detail(block,0,22.204,0,8.633,.229,10.571,0xdddacf,'宿舍山墙');
      detail(block,0,22.35,0,8.803,1.687,10.728,0x6298b6,'宿舍檐顶');
    }
    detail(f,0,23.105,0,2*edge+.37,.126,.252,0x739fb7,'宿舍山墙');
    stats.wings++;
  }
  const slab=(f,y,w,d,color)=>{
    detail(f,0,.073,0,w,2*(y-.073),d,color,'铺装');
    solidBox(f,0,y*.5,0,w,y,d);
  };
  // These are footpaths in shared residential courtyards. Avoid invisible
  // barriers and leave all cross connections at ground level.
  for(const i of [2,4]){
    const a=list[i],b=list[i+1];if(!a||!b)continue;
    const f=frame((a[0]+b[0])*.5,(a[1]+b[1])*.5,(a[2]+b[2])*.5);
    const width=i===2?51.86:55.26;
    slab(f,.179,width+.275,17.47,0x714c49);
    for(const sign of [-1,1]){
      const g=at(f,sign*width*.25,0);
      detail(g,0,.183,.06,width*.5-4.88,.061,10.742,0x4b6a32,'花境');
      detail(g,0,.208,-5.443,width*.5-4.34,.114,.182,0xcdcaba,'庭院石缘');
      for(const s of [-1,1]){
        detail(g,s*(width*.25-2.385),.211,0,.164,.13,10.916,0xe5d7bd,'庭院石缘');
        const h=at(g,s*4.47,.27,-s*.519);
        detail(h,0,.225,0,10.639,.092,2.663,0x7b5048,'铺装');
        for(const edge of [-1,1])detail(h,0,.252,edge*1.353,10.718,.068,.225,0xdcd7c1,'庭院石缘');
        detail(g,s*(width*.25-3.71),.331,-2.87,1.81,.312,3.67,0x37582b,'花境');
      }
      stats.gardens++;
    }
    tree(f,0,.33,6.352,2.685,3.26,.174);
    planting.shade(f.point(0,0,.3).x,f.point(0,0,.3).z,3.5);
  }
  if(list[3]&&list[4]){
    const a=list[3],b=list[4],f=frame((a[0]+b[0])*.5,(a[1]+b[1])*.5,(a[2]+b[2])*.5);
    slab(f,.178,85.48,13.49,0x785352);
    for(const t of [-1,1]){
      detail(f,0,.181,t*3.14,85.3,.025,.154,0xdacfc1,'庭院石缘');
      for(let k=-6;k<=6;k++){
        if(Math.abs(k)<1)continue;
        detail(f,6.19*k,.21,t*5.731,5.57,.115,1.77,0x456536,'花境');
      }
    }
  }
}
