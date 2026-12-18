import {axis,cos,sin,campusPoint} from './library-plan.js';

// Survey frames 1987–1991 look *south*. Anchor offsets to the existing
// platform (-0.57,-308.65) and the three cross walks, not to image pixels.
const centre=-1.6;
const sidePath=v=>8.35+(v+246)*.058;
const grove=[
  [13.5,-240.72],[21.2,-240.5],[27.3,-240.38],
  [14.3,-210.8],[21.4,-211.25],[27.2,-210.5],
  [14.8,-200.7],[22.35,-200.52],[27.51,-200.62],
  [16.4,-171.17],[22.2,-171.31],[27.3,-171.1],
];
const saplings=[
  [5.36,-144.4],[5.36,-156.84],[6.28,-172.8],[6.28,-179.59],
  [29.8,-181.64],[29.8,-191.67],[29.8,-221.61],[29.8,-231.72]
];
function destination(n,side,small,platform,counters){
  if(platform)return [side>0?30.55:32.05,[-259,-278,-304.8,-335.45][n]];
  if(n<20)return small?saplings[counters.small++]:grove[counters.tall++];
  // Keep the mature canopy, transplanted across the perimeter road into
  // the continuous tree line. No trees are left in the sight line at either end.
  if(n<32)return [3.8+(n-20)*6.82,-379.5-((n-20)%3)*4.25];
  return [49.42,[-254.73,-275.8,-295.9,-317.85,-337.37][n-32]];
}
function move(p,start,count,du,dv){
  const dx=du*cos+dv*sin,dz=dv*cos-du*sin;
  for(let i=start*3;i<(start+count)*3;i+=3){p[i]+=dx;p[i+2]+=dz}
}
function centerOf(p,start){
  let x=0,z=0;
  for(let j=start*3;j<(start+8)*3;j+=3){x+=p[j]/8;z+=p[j+2]/8}
  return [x*cos-z*sin,x*sin+z*cos];
}

// Each detailed tree is a 16-vertex trunk followed by 22 ten-sided leaf
// clusters. Move complete instances before the leaf, shadow and physics passes.
export function restorePavilion(name,p,ids,materials,indices){
  const platform=name==='至善亭 · 花岗岩台基与踏步';
  if(!platform&&name!=='至善亭 · 林荫中轴')return indices;
  const counts=[0,0],beds=[0,0],ranks=[{small:0,tall:0},{small:0,tall:0}];
  for(let i=0;i<ids.length;){
    const label=materials[ids[i]][0];
    if(label==='精修 · 树干'&&i+676<=ids.length){
      const [x,v]=centerOf(p,i),side=x<-.57?-1:1;
      const n=counts[side>0?1:0]++;
      let top=0;
      for(let j=i;j<i+676;j++)top=Math.max(top,p[3*j+1]);
      const [u,z]=destination(n,side,top<6.5,platform,ranks[side>0?1:0]);
      move(p,i,676,centre+side*u-x,z-v);
      i+=676;
    }else if(!platform&&label==='精修 · 墙脚'){
      const [x,v]=centerOf(p,i),side=x<-.57?-1:1,k=beds[side>0?1:0]++;
      // Two strips flank the converging paths, interrupted at the crosswalk.
      const z=k<4?-235.67+k*6.64:-196.26+(k-4)*6.64;
      move(p,i,64,centre+side*(sidePath(z)+5.04)-x,z-v);
      i+=64;
    }else i++;
  }
  if(platform)return indices;
  // Stretch the grass patch across the old strip walk. Its southern edge
  // meets the crosswalk, its northern edge butts against the existing lawn.
  const discard=new Uint8Array(ids.length);
  for(let i=0;i<ids.length;i++){
    const label=materials[ids[i]][0];
    if(label==='精修 · 暖灰')discard[i]=1;
    if(label!=='精修 · 中轴新草')continue;
    const x=cos*p[3*i]-sin*p[3*i+2],v=sin*p[3*i]+cos*p[3*i+2];
    const u=centre+(x<-.57?-32.79:32.79),z=v< -282?-284.31:-247.63;
    move(p,i,1,u-x,z-v);
  }
  let n=0;
  for(let i=0;i<indices.length;i+=3){
    if(discard[indices[i]])continue;
    indices[n++]=indices[i];indices[n++]=indices[i+1];indices[n++]=indices[i+2];
  }
  return indices.subarray(0,n);
}


// The loop in front of the pavilion is grass. Three paths end together at
// the crosswalk. Cut only their old north/south runs out of the shared mesh.
export function pavilionPaths(p,indices){
  let n=0;
  for(let i=0;i<indices.length;i+=3){
    const a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3;
    const x=(p[a]+p[b]+p[c])/3,z=(p[a+2]+p[b+2]+p[c+2])/3;
    const u=cos*x-sin*z-centre,v=sin*x+cos*z;
    if(Math.abs(u)<22.8&&v< -141.68&&v> -296.3)continue;
    indices[n++]=indices[i];indices[n++]=indices[i+1];indices[n++]=indices[i+2];
  }
  return indices.subarray(0,n);
}

export function pavilionCourt(ctx,grass,paths,hedge){
  const {frame,put,solidBox,planting}=ctx;
  const origin=campusPoint(centre,0,0),f=frame(origin[0],origin[2],axis);
  const item=(key,x,h,v,w,t,d,tint,yaw=0)=>put(key,f.point(x,h,v),axis+yaw,w,t,d,tint);
  const pale=0xe0dfd9,border=0xbcbab1,stone=0x979a96;
  function paving(x,z,w,d,y=.165,tint=pale,yaw=0){
    item('中轴石径',x,y-.024,z,w,.048,d,tint,yaw);
  }
  function route(x,z,u,v){
    paths.push([[x,z],[u,v]].map(([a,b])=>{const p=f.point(a,0,b);return [p.x,p.z]}));
  }
  for(const [v,reach] of [[-166.16,66.1],[-205.54,66.5],[-245.86,66.3],[-329.57,63.94]]){
    const h=v< -245?.244:.169;
    paving(0,v,reach,3.53,h);
    for(const side of [-1,1])paving(0,v+side*1.737,reach,.116,h+.006,border);
    route(-reach*.48,v,reach*.48,v);
    solidBox(f,0,h-.052,v,reach,.104,3.53);
  }
  paving(.96,-287.72,10.27,13.12,.243,0xe1ded4);
  paving(.96,-326.08,10.23,4.643,.251,0xe1ded4);
  solidBox(f,.96,.195,-287.72,10.27,.091,13.12);
  solidBox(f,.96,.2,-326.08,10.23,.096,4.643);
  // The southern apron is flanked by dark inset squares in pairs with
  // raised tree wells. Keep the median free for pedestrians.
  for(const side of [-1,1]){
    paving(side*9.35,-153.94,14.14,23.9,.153,0xbcbdb7,side*.06);
    const apron=f.point(side*9.35,0,-153.94);
    solidBox(frame(apron.x,apron.z,axis+side*.06),0,.09,0,14.14,.13,23.9);
    for(const [v,step] of [[-144.4,0],[-150.6,1],[-156.84,2],[-163,3],[-172.8,4],[-179.59,5],[-186.31,6]]){
      const x=step<4?9.84:7.42;
      const tree=step===0||step===2||step===4||step===5;
      const width=step>3?5.1:6.07;
      paving(side*x,v,width,5.74,.178,0xcdcdc7);
      paving(side*x,v,width-.38,5.28,.186,step%2?0x858988:0x696e6a);
      for(const offset of [-1,1])paving(side*(x+offset*(width/2-.54)),v,.098,5.12,.192,border);
      if(!tree)continue;
      const u=side*(step>3?6.28:5.36);
      item('花园路缘',u,.299,v,3.11,.275,3.36,stone);
      item('花园路缘',u,.436,v,3.24,.12,3.44,0xd4d3cb);
      item('花境',u,.563,v,2.78,.24,2.89,0x5c8732);
      solidBox(f,u,.32,v,3.18,.354,3.39);
      const p=f.point(u,0,v);planting.shade(p.x,p.z,2.36);
    }
    const yaw=side*Math.atan(.058),mid=-206.34;
    paving(side*sidePath(mid),mid,3.06,79.85,.161,0xd6d6cd,yaw);
    const lane=f.point(side*sidePath(mid),0,mid);
    solidBox(frame(lane.x,lane.z,axis+yaw),0,.096,0,3.06,.13,79.85);
    for(const sign of [-1,1])paving(side*sidePath(mid)+sign*1.5,mid,.126,79.81,.169,border,yaw);
    route(side*sidePath(-245),-245,side*sidePath(-166),-166);
    for(const z of [-186.23,-225.83]){
      const u=z> -205?22.6:21.75;
      hedge(side*u+.4,z,4.07,28.26,.81,0x652f3e,.023*side);
      hedge(side*(u-3.07)+.4,z,1.42,28.25,.56,0x618130,.023*side);
      hedge(side*(u+3.1)+.4,z,1.346,28.25,.47,0x5d832f,.023*side);
    }
    for(let j=0;j<10;j++){
      const x=side*(34.49+j*.816);
      item('花园路缘',x,.194,-145.33,.424,.02,3.66,0xebe9e0);
      item('花园路缘',x,.194,-344.16,.424,.02,3.66,0xebe9e0);
    }
  }
  paving(0,-193.01,3.21,106.69,.17);
  solidBox(f,0,.105,-193.01,3.21,.13,106.69);
  route(0,-142,0,-245.86);
  // Re-seed the grass map before its cells become merged wind instances.
  for(let j=876;j<1326;j++)for(let i=1674;i<1860;i++){
    const x=i*.5-899.75,z=j*.5-799.75,u=Math.abs(x*cos-z*sin-centre),v=x*sin+z*cos;
    if(u>32.5||v< -347.5||v> -142)continue;
    const distance=Math.abs(x*cos-z*sin+.57);
    let isTurf=v< -248.2&&Math.abs(v+329.57)>2.18&&(distance>5.68||v> -280.6||v< -331.84)
      &&(distance>15.25||Math.abs(v+308.65)>5.41);
    if(v> -244){
      isTurf=u>1.87&&Math.abs(u-sidePath(v))>1.79&&Math.abs(v+205.54)>2.1&&
        Math.abs(v+166.16)>2.1&&(v< -189.5||u>17);
    }
    const raised=v< -247.64&&(v> -284.31||v> -333.35&&distance<24.68);
    grass[j*4096+i]=isTurf?(raised?(v> -284.31?24:21):1):0;
  }
}

export function drawPavilion(g){
  g.save();g.translate(centre+2,0);
  g.fillStyle='#92a973';g.fillRect(-32.6,-347,65.2,204);
  g.fillStyle='#fffaec';
  for(const v of [-166,-205.5,-245.8,-329.57])g.fillRect(-32.5,v-1.7,65,3.4);
  g.fillRect(-1.58,-245.9,3.16,104);
  g.fillRect(-4.1,-329.5,10.1,48.3);g.fillRect(-13.5,-313.8,29,10.4);
  g.strokeStyle='#fffaec';g.lineWidth=3;
  for(const side of [-1,1]){
    g.beginPath();g.moveTo(side*sidePath(-245),-245);g.lineTo(side*sidePath(-166),-166);g.stroke();
    g.fillStyle='#955659';
    for(const v of [-186,-226])g.fillRect(22*side-2,v-14,4,28);
    g.fillStyle='#9c9e98';
    for(let j=0;j<4;j++)g.fillRect(9.84*side-3,-146.9-j*6.2,6,5.5);
  }
  g.restore();
}
