import * as T from 'three';
import {carPark,cycleOutline} from './parked.js';

// All courts use the local axes of their actual buildings. The additional
// random stream must not move trees, parked cycles or pedestrians elsewhere.
export function nursery(ctx,seed){
  const {put,planting,solidBox,frame}=ctx;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const clump=[0x3b5c3e,0x597843,0x667d35,0x536d3b,0x436437,0x48693d];
  function at(f,u,v,turn=0){
    const p=f.point(u,0,v);return frame(p.x,p.z,f.yaw+turn);
  }
  function detail(f,x,y,z,w,h,d,tint,key='构件'){
    const name=key==='铺装'?'庭院铺装':key==='花园路缘'?'庭院石缘':key;
    put(name,f.point(x,y,z),f.yaw,w,h,d,tint);
  }
  function bed(f,u,v,w,d,height,tone,base=.158){
    detail(f,u,base+height*.5,v,w,height,d,tone,'花境');
    // Small sprays break the straight clipped edge, with the same wind as
    // the existing beds. Red bands use tinted rather than green foliage.
    const red=(tone>>16)>((tone>>8)&255);
    for(let i=0;i<w*d*.62;i++){
      const x=u+(rand()-.5)*(w-.09),z=v+(rand()-.5)*(d-.09);
      const k=.7+rand()*.32;
      if(red){
        const q=new T.Quaternion().setFromEuler(new T.Euler(-.5-rand(),rand()*6.28,.42));
        put('冠',f.point(x,base+height+.018,z),q,k*.83,k*.63,1,0x9c4450);
      }else put('叶',f.point(x,base+height-.132,z),rand()*6.28,k,.197+rand()*.17,k,0xffffff);
    }
    for(let i=0;i<w;i+=2.5){
      const s=f.point(u-w*.5+i+1,0,v);planting.shade(s.x,s.z,1.25+d*.39);
    }
  }
  function tree(f,u,v,height,rad,min=3.4,y=.012){
    const p=f.point(u,y,v);
    if(planting.trunks.some(([x,,z])=>(p.x-x)**2+(p.z-z)**2<min*min))return false;
    const tint=clump[Math.floor(clump.length*rand())];
    planting.trunks.push([p.x,y,p.z,height,rad,tint,.022*height]);
    planting.shade(p.x,p.z,rad*1.38);
    put('行道树干',f.point(u,y+.313*height,v),f.yaw,height*.022,height*.648,height*.022,0x645347);
    for(let j=0;j<6;j++){
      const a=j*2.4+rand()*.62,r=j===5?.06:rad*(.294+.216*rand());
      const crown=f.point(u+Math.sin(a)*r,(j===5?.812:.57+rand()*.152)*height+y,v+Math.cos(a)*r);
      const size=rad*(.46+rand()*.149);
      const hue=new T.Color(tint).multiplyScalar((j===5?1.13:.66)+rand()*.36);
      put('林荫',crown,a,size,height*(.139+.074*rand()),size*.97,hue);
    }
    // The canopy itself is permeable. Only the actual stem stops the player.
    solidBox(f,u,1.47+y,v,height*.031,2.91,height*.031);
    return true;
  }
  return {at,rand,tree,bed,detail};
}

const beds=[[-76,-45],[-37.8,-11.3],[12.4,34.3],[42.8,74.5]];
export const libraryCycleRows=beds.flatMap(([lo,hi],j)=>{
  const racks=[],n=Math.floor((hi-lo-1)/6);
  // A gap between every pair gives access to both sides of the racks.
  for(let i=0;i<n;i++)for(const side of [-1,1]){
    if((i+j)%3===0&&side===1)continue;
    racks.push([(lo+hi)*.5+(i-(n-1)*.5)*6.12,-68.4+side*2.333,side]);
  }
  return racks;
});

export function libraryGardens(ctx){
  const {solidBox,put,frame,scene,planting}=ctx,{rand,at,detail,tree,bed}=nursery(ctx,4749);
  const f=frame(0,0,.063);
  const paving=new T.BoxGeometry();
  ctx.type('庭院铺装',paving,new T.MeshStandardMaterial({roughness:.81,map:ctx.light.libraryPaving.value}),614,0,false,'stone');
  ctx.type('庭院石缘',paving,new T.MeshStandardMaterial({roughness:.775}),614,0,false,'curb');
  // The three recessed bays between the stone piers have no projecting roof.
  for(const x of [-7.28,0,7.28]){
    const w=4.266;
    for(let i=-2;i<=2;i++)detail(f,x+i*w*.25,2.376,-47.164,.071,4.398,.187,0x343535);
    for(const h of [.274,2.96,4.51])detail(f,x,h,-47.155,w+.03,.11,.22,0x45453e);
    for(const h of [1.32,1.413])detail(f,x,h,-47.194,w,.031,.01,0xc0be98);
    for(const k of [-1,1]){
      detail(f,x+k*.126,1.461,-47.311,.041,.82,.05,0xcab185);
      for(const h of [1.047,1.871])detail(f,x+k*.126,h,-47.277,.043,.043,.177,0xcab185);
    }
    detail(f,x,.17,-47.589,w,.114,1.151,0x434541,'花园路缘');
    detail(f,x,3.949,-47.587,w+.117,.129,1.35,0x6a655b);
    detail(f,x,3.865,-47.877,w-.37,.042,.078,0xffdea4,'灯');
    solidBox(f,x,1.581,-47.072,w,3.143,.161);
  }
  const stone=0xbab3a6,slate=0x928c80;
  const stats=scene.userData.libraryGardens={parked:0,trees:0,beds:0,bikeRows:libraryCycleRows.length};
  // Photo 1980. Keep the three short pedestrian crossings and both
  // footbridges unobstructed. The central axis lines up with the doors.
  for(const [lo,hi] of beds)for(const v of [-61.47,-75.15]){
    const w=hi-lo,u=(lo+hi)/2;
    detail(f,u,.127,v,w,.249,5.47,stone,'花园路缘');
    detail(f,u,.272,v,w-.24,.059,5.19,0x624a35,'花园路缘');
    solidBox(f,u,.52,v,w-.09,.973,5.32);
    for(const side of [-1,1]){
      bed(f,u,v+side*1.622,w-.32,1.75,.51,side===1?0x698638:0x587536,.25);
      detail(f,u,.251,v+side*2.651,w,.052,.129,0xd2ccc1,'花园路缘');
    }
    bed(f,u,v,w-.32,1.548,.702,0x6c3841,.23);
    stats.beds++;
  }
  for(const v of [-64.8,-72]){
    detail(f,-.25,.091,v,151,.14,1.14,0xb4afa5,'铺装');
    solidBox(f,-.25,.083,v,151,.153,1.14);
  }
  for(const [x,z] of libraryCycleRows){
    detail(f,x,.102,z,5.872,.118,2.215,0x99978f,'铺装');
    solidBox(f,x,.075,z,5.874,.164,2.216);
    for(const side of [-1,1])detail(f,x+side*2.895,.169,z,.053,.019,2.162,0xece8df);
  }
  // On the compact edition, the long-range silhouette is also the near bicycle.
  if(!ctx.highDetail){
    ctx.type('车架',cycleOutline(),new T.MeshStandardMaterial({vertexColors:true,roughness:.57}),518);
    for(const [x,z,side] of libraryCycleRows){
      solidBox(f,x,.633,z,5.62,.91,1.959);
      for(let i=0;i<8;i++){
        if((i+Math.round(x))%4===0)continue;
        put('车架',f.point(x+(i-3.5)*.672,.179,z),f.yaw+(side<0?0:Math.PI),.96,.96,.96,i%5===0?0xf9a37b:0xe8f8ff);
      }
    }
  }
  const car=carPark(ctx,rand);
  function bays(g,count,used){
    const margin=1.311,w=count*margin*2,d=5.42;
    detail(g,0,.054,0,w,.193,d,0x858787,'铺装');
    solidBox(g,0,.058,0,w,.178,d);
    for(let j=0;j<=count;j++){
      const x=j*margin*2-w*.5;
      detail(g,x,.163,0,.095,.021,d-.167,0xf2eede,'花园路缘');
      if(j===count)break;
      detail(g,x+margin,.169,-d*.489,margin*2,.021,.091,0xe5e3d8,'花园路缘');
      detail(g,x+margin,.168,d*.46,margin*2,.02,.069,0xe5e3d8,'花园路缘');
      for(const k of [-1,1]){
        detail(g,x+margin+k*.692,.215,-1.94,.542,.133,.127,0x444442);
        detail(g,x+margin+k*.692,.282,-1.94,.161,.018,.132,0xdab943);
      }
      if(used.includes(j)){
        car(g,x+margin,.161,0,rand()<.27?Math.PI:0);
        stats.parked++;
      }
    }
  }
  bays(at(f,-39.5,-85.36),19,[1,2,4,7,8,9,11,12,14,15,16,17]);
  bays(at(f,34.73,-85.36),16,[0,1,3,5,7,8,9,12,13,15]);
  bays(at(f,-120.12,-1.572,Math.PI/2),19,[0,1,4,5,13,16,17]);
  for(const x of [-122.98,-112.91])detail(f,x,.112,1.04,.163,.134,55.42,slate,'花园路缘');
  for(const side of [-1,1])for(let i=0;i<9;i++){
    if(tree(f,side*(14.23+6.28*i),-90.24-.84*rand(),7.87+3.52*rand(),3.33+1.21*rand(),3.21))stats.trees++;
  }
  for(const v of [-92.93,-88.64,-84.35,-80.06]){
    detail(f,.376,.13,v,9.8,.236,3.93,stone,'花园路缘');
    bed(f,.376,v,9.553,3.73,.44,v===-88.64||v===-80.06?0x713c44:0x668336,.217);
    solidBox(f,.376,.371,v,9.728,.698,3.861);
  }
  // The two small aprons at either end of the stand in 1816 have
  // perpendicular white parking stripes and clear central pedestrian lanes.
  let parkedAtStand=0;
  for(const side of [-1,1]){
    const stand=frame(907.38,-274.72,.02);
    const apron=at(stand,-10.224,side*79.84);
    detail(apron,0,.066,0,28.71,.171,34.94,0x7e6861,'铺装');
    solidBox(apron,0,.066,0,28.71,.17,34.94);
    for(let i=-2;i<=2;i++)detail(apron,0,.159,i*7.37,28.26,.023,.492,0xc9bdaf,'庭院石缘');
    for(const t of [-1,1]){
      const row=at(apron,10.51*t,0,Math.PI/2);
      for(let j=-6;j<=6;j++){
        const u=2.72*j;
        detail(row,u,.165,0,.085,.015,5.19,0xbbaea5,'庭院石缘');
        if(![-5,-4,3,5].includes(j)||j===5&&t<0)continue;
        const pt=row.point(u+1.36,0,0);
        if(planting.trunks.some(([x,,z])=>Math.abs(x-pt.x)<3.81&&Math.abs(z-pt.z)<2.72))continue;
        car(row,u+1.36,.159,0,t<0?Math.PI:0);parkedAtStand++;
      }
    }
  }
  scene.userData.peachStand.parked=parkedAtStand;
  // The west service wing has a paved apron. The existing trunks are kept
  // on the two flanking islands, away from the parked cars.
  detail(f,-110.331,.071,.84,13.947,.16,49.68,0xb2aea7,'铺装');
  solidBox(f,-110.331,.069,.84,13.94,.155,49.67);
  for(const s of [-1,1]){
    const z=s*21.1;
    for(let i=0;i<4;i++){
      if(tree(f,-108+i*5.823,z+(rand()-.5)*2.49,7.24+rand()*3.06,3.31+.82*rand(),3.52))stats.trees++;
    }
    detail(f,-99.11,.163,z,20.28,.174,6.09,stone,'花园路缘');
    detail(f,-99.11,.253,z,19.863,.034,5.773,0x716246,'花园路缘');
    bed(f,-99.11,z,19.83,5.716,.409,0x4f6c30,.247);
    solidBox(f,-99.11,.335,z,20.16,.653,5.97);
  }
}
