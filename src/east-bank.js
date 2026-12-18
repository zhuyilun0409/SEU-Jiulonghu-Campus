import {axis,sin,cos,courtPin} from './library-plan.js';

// Frames 457, 1361 and 1409 show the low covered walk under tree canopies.
// 1919–1924 resolve the red path, the narrow roof edge and the water lilies.
export const galleryFootprint='配套用房 · 38';
export const gardenPath=[[217.6,119.5],[217.55,112.8],[217.11,105.2],[219.22,99.16],
  [225.03,91.2],[228.66,82.3],[228.34,75.19],[224.37,64.37],[217.65,53.82],
  [211.61,44.57],[203.37,36.09],[196.18,33.38],[192.36,31.61]];
export const galleryWalk=[[217.65,53.82],[208.68,53.74],[202.53,53.69],[191.88,53.55]];
export const promenadeRows=[127.6,135,142.4,149.8,157.2,164.6,172,179.4,186.8,200.1,207.5,214.9,222.3,229.7,237.1];
export const shoreTrees=[
  [190.03,60.27,9.92,11.3],[190.96,81.61,10.97,12.41],[191.76,91,9.87,9.2],[190.7,102.47,10.2,10.2],
  [199.84,72.44,10.52,10.8],[199.66,83.67,11.47,13.23],[208.55,90.82,9.9,10.73],
  [200.13,96.44,12.42,12.67],[212.55,97.6,9.76,9.86],[209.4,44.45,9.47,8.89],
  [201.23,41.45,11.14,12.63],[161.95,89.78,7.21,7.16],[160.05,47.68,6.58,6.02],
  [156.13,70.32,5.9,6.85],[173.42,104.27,6.76,7.16],[149.91,109.91,9.93,11.53],
  [126.91,111.42,9.55,12.74],[193.21,114.77,8.2,8.84],[211.41,113.26,8.4,9.6],
  [169.2,113.59,8.32,9.71],[233.91,97.64,10.12,10.04],[221.46,80.23,5.27,6.46],
];
export const pondPin=courtPin('图书馆东 · 临水廊',198.16,46.27,Math.PI-.133);
export function underGallery(x,z){
  const u=cos*x-sin*z,v=sin*x+cos*z;
  return v>50.71&&v<55.86&&Math.abs(u-198.21)<8.18 ||
    v>55.61&&v<66.51&&(Math.abs(u-195.3)<2.1||Math.abs(u-203.66)<2.09);
}
export function gardenReserve(x,z){
  if(x<118||x>261||z<7||z>144)return false;
  const u=cos*x-sin*z,v=sin*x+cos*z;
  return v>118.05&&v<145.9&&u>118&&u<245 ||
    v>18.5&&v<119&&u>122.5&&u<228.8;
}

// Displace the *same* vertices on all channels of the shore. Keep bridge
// abutments fixed. The oblique lawn edge gets wider toward the middle.
export function pondShift(u,v){
  if(u<154||u>199||v<33||v>112)return 0;
  const mid=171.64+.00565*(v-67)*(v-67);
  const weight=Math.min(1,(v-33)/20,(112-v)/30);
  return (u<mid?-6.02:8.83)*weight*weight*(3-2*weight);
}
export function pondMap(x,z){
  const dx=pondShift(cos*x-sin*z,sin*x+cos*z);
  return [x+cos*dx,z-sin*dx];
}

export function adjustPond(name,p,index){
  if(name.endsWith(' | 水面')||name==='校园绿地 | 岸线'){
    for(let j=0;j<p.length;j+=3){
      const x=p[j],z=p[j+2],dx=pondShift(cos*x-sin*z,sin*x+cos*z);
      p[j]+=cos*dx;p[j+2]-=sin*dx;
    }
  }else if(name==='楼前铺地'||name==='步道与自行车道'){
    const paving=name==='楼前铺地';
    let n=0;
    for(let i=0;i<index.length;i+=3){
      const a=3*index[i],b=3*index[i+1],c=3*index[i+2];
      const x=(p[a]+p[b]+p[c])/3,z=(p[a+2]+p[b+2]+p[c+2])/3;
      const u=cos*x-sin*z,v=sin*x+cos*z;
      if(paving?(u>177.5&&u<206&&v>45.6&&v<94):(u>190&&u<243&&v>31.15&&v<117.9))continue;
      index[n++]=index[i];index[n++]=index[i+1];index[n++]=index[i+2];
    }
    return index.subarray(0,n);
  }
  return index;
}

// Move whole trunks with the tree crowns. Keep the photographed opening
// west of the pond, and leave both landings of the short wooden bridge free.
const relocated=[
  [157,83.3,153.12,96.4],[149.4,81.8,143.45,106.41],
  [135.7,54.4,130.4,50.12],[155.1,47.8,157.9,40.46],
  [133.5,91,130.68,101.47],[164.1,77.6,154.32,85.26],
  [143.5,87.3,139.16,96.01],[145.4,56.8,152.09,59.35],
  [182.2,64,190.4,69.6],[171.8,34.3,168.9,35.33],
  [192.5,36.8,194.68,41.37],[204.6,80.9,204.44,73.62],
  [202.9,44.5,209.46,35.65],[211.9,33,215.34,31.62],
  [212.2,71,212.7,64.65],[235.7,85.6,238.21,81.5],
  [181.3,127.4,160.1,114.03],[181.1,138.3,187.27,111.27],
  [235.8,128.3,232.7,108.98],[188.9,137.2,135.71,112.82],
  [210.1,138.7,204.1,109.26],[225.2,127.6,242,108.07],
];
export function pondTrees(p,ids,materials){
  if(ids.length%39)return;
  for(let k=0;k<ids.length;k+=39){
    if(materials[ids[k]][0]!=='Wood')continue;
    const x=p[3*k],z=p[3*k+2];
    if(x<108||x>253||z<0||z>151)continue;
    const u=cos*x-sin*z,v=sin*x+cos*z;
    for(const [a,b,c,d] of relocated){
      if(Math.abs(u-a)>.52||Math.abs(v-b)>.52)continue;
      for(let j=k*3;j<(k+39)*3;j+=3){
        p[j]+=cos*(c-u)+sin*(d-v);p[j+2]+=cos*(d-v)-sin*(c-u);
      }
      break;
    }
  }
}

export function drawPond(g){
  g.save();g.rotate(-axis);
  for(const trail of [gardenPath,galleryWalk]){
    g.beginPath();
    trail.forEach(([u,v],i)=>i?g.lineTo(u,v):g.moveTo(u,v));
    g.lineWidth=trail===gardenPath?3.1:5.38;
    g.strokeStyle=trail===gardenPath?'#b2705e':'#f8f0dc';g.stroke();
  }
  g.fillStyle='#818c81';g.fillRect(193.41,50.35,10.91,5.08);g.fillRect(193.48,50.35,3.57,38.16);
  g.fillRect(201.42,50.35,3.58,16.29);
  g.fillStyle='#f6efe0';g.fillRect(123.31,120.41,118.67,22.73);
  g.fillStyle='#608658';
  for(const u of promenadeRows)for(const v of [123.92,138.84]){
    g.beginPath();g.arc(u,v,2.76,0,Math.PI*2);g.fill();
  }
  g.restore();
}
