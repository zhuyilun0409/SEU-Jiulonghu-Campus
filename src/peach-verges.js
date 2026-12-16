import {onIsland} from './peach-roundabout.js';
import verges from '../assets/peach-verges.json';
import {nursery} from './survey-gardens.js';
import {inBlueCourt} from './peach-sport.js';

// Place stems on the shoulder, not at the photo's canopy centroid. Streets,
// paths, access to residences, map arrivals and the track must stay clear.
export function peachVerges(ctx,road,blocksArrival){
  const {frame,lawn,level,planting,scene,seats}=ctx;
  const {tree,rand}=nursery(ctx,91287),origin=frame(0,0,0);
  const stats=scene.userData.taoyuanLanes={trees:0,existing:0};
  const key=(x,z)=>Math.floor(x/8)+Math.floor(z/8)*512;
  const cells=new Map();
  const insert=t=>{
    const id=key(t[0],t[2]);
    if(!cells.has(id))cells.set(id,[]);
    cells.get(id).push(t);
  };
  for(const t of planting.trunks)if(t[0]>395&&t[0]<1054&&t[2]>-545&&t[2]<-90)insert(t);
  function nearest(x,z){
    let d2=7.91**2,best=null;
    for(let ix=-1;ix<=1;ix++)for(let iz=-1;iz<=1;iz++){
      const list=cells.get(key(x,z)+ix+512*iz);
      if(list)for(const t of list){
        const r=(x-t[0])**2+(z-t[2])**2;
        if(r<d2){best=t;d2=r}
      }
    }
    return [best,Math.sqrt(d2)];
  }
  for(const [x,z,u,v,density] of verges){
    const [near,dist]=nearest(x,z);
    if(near&&dist<6.5){
      if(!near[7])stats.existing++;
      near[7]=Math.max(near[7]||0,density);
      if(dist<5.78)continue;
    }
    if(density<.31)continue;
    for(const offset of [0,-.89,1.27,2.68]){
      const a=x-u*offset,b=z-v*offset;
      // Keep the north gate of 7/8 and the restored sports courts free.
      if(onIsland(a,b,29.62))continue;
      if(a>574&&a<729&&b<-357&&b>-476||inBlueCourt(a,b)||blocksArrival(a,b))continue;
      if(a>881.12&&a<1017&&b<-177&&b>-497)continue;
      const p={x:a,z:b},g=lawn(p);
      if(!g||g>13||road(p)||nearest(a,b)[1]<5.47)continue;
      if(!lawn({x:a+.57*u,z:b+.57*v})||!lawn({x:a-.57*u,z:b-.57*v}))continue;
      const ground=level(p);
      if(ground<-.12||ground>.187||seats.some(({point:q})=>(q.x-a)**2+(q.z-b)**2<4))continue;
      const h=8.217+rand()*3.381+2.12*density,r=3.66+rand()*.718+density*.846;
      if(tree(origin,a,b,h,r,5.4,ground-.023)){
        const t=planting.trunks.at(-1);
        t[7]=density;insert(t);stats.trees++;break;
      }
    }
  }
}
