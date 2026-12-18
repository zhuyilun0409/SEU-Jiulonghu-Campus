import {axis,cos,sin,campusPoint,courtPin} from './library-plan.js';

// Local metres. The old outline joined the main building to its open-sided
// entrance. Only the enclosed volumes belong on the pedestrian mask.
// Views 956 / 1052 / 1240 and the overlapping vertical strip 1944–1951.
export const office='行政办公楼';
export const oval={u:-139,v:689.35,rx:40.33,rz:25.94,y:.224};
export const wings=[
  [-150.4,-95.5,620,647.48,17.51],   // central block
  [-176.97,-146.32,627.42,652.87,17.51],
  [-96.41,-78.6,614.86,651.55,10.86]
];
export const officeEntry=courtPin(office,oval.u,699.38);
export const arcadeU=oval.u,arcadeV=674.91;
export const arcadePosts=[
  ...[-5.88,5.88].flatMap(x=>[-5.8,0,5.8].map(z=>[arcadeU+x,arcadeV+z])),
  ...[-3.07,3.07].flatMap(x=>[649.71,655.59,665.32].map(z=>[arcadeU+x,z]))
];
export const treeWells=[-1,1].flatMap(side=>[16.34,25.63].flatMap(x=>
  [-1,1].map(d=>[oval.u+x*side,oval.v+9.93*d])));
export const officeFootprints=wings.map(([l,r,a,b])=>
  [[l,a],[r,a],[r,b],[l,b]].map(([u,v])=>{const [x,,z]=campusPoint(u,0,v);return [x,z]}));
export function underOffice(x,z){
  const u=cos*x-sin*z,v=sin*x+cos*z;
  return Math.abs(u-arcadeU)<8.89&&v>665.83&&v<684.05 ||
    Math.abs(u-arcadeU)<4.54&&v>647.14&&v<666.66 ||
    Math.abs(u+128.33)<4.64&&v>615.93&&v<620.22;
}
export function officeArea(x,z){
  if(x< -207||x> -15||z<601||z>749)return false;
  const u=cos*x-sin*z,v=sin*x+cos*z;
  return (u> -182&&u< -64&&v>612&&v<656) ||
    (u> -185&&u< -91&&v>=656&&v<720) ||
    (u> -237&&u< -202&&v>=611&&v<725);
}

// Retain the wind weights, winter foliage and shadows of existing trees.
// Move trunks out of the paving to the two shaded approaches and car park.
const transplants=[
  [-167.9,712.4,-181.6,696.74],[-106,714.2,-91.2,681.72],
  [-92.1,697.9,-91.2,697.39],[-176.8,668.5,-183.4,682.51],
  [-100.4,669.9,-101.1,666.62],[-177.3,681.2,-188.4,682.42],
  [-126.6,719.8,-129.1,720.42],[-158.3,719.2,-180.6,709.65],
  [-120.3,652.5,-127.64,653.42],[-119.6,608.2,-123.88,609.19],
  [-74.8,685.1,-76.1,682.38],[-67.3,711.7,-79.26,700.74]
];
export function officeTrees(p,ids,materials){
  if(ids.length%39)return;
  for(let i=0;i<ids.length;i+=39){
    if(materials[ids[i]][0]!=='Wood')continue;
    const x=p[i*3],z=p[i*3+2],u=cos*x-sin*z,v=sin*x+cos*z;
    if(u< -238||u> -63||v<600||v>730)continue;
    let target=transplants.find(([a,b])=>Math.hypot(u-a,v-b)<.42)?.slice(2);
    if(!target&&u> -237&&u< -202&&v>612&&v<724){
      target=[u< -226?-237.67:-200.1,Math.abs(v-660.49)<4.71?670.92:Math.abs(v-641)<4?635.9:v];
    }
    if(!target)continue;
    const [dx,,dz]=campusPoint(target[0]-u,0,target[1]-v);
    for(let j=i*3;j<(i+39)*3;j+=3){p[j]+=dx;p[j+2]+=dz}
  }
}

export function drawOffice(g){
  g.save();g.rotate(-axis);
  g.fillStyle='#d6cebc';g.fillRect(-234,615,29,106);
  g.beginPath();g.ellipse(oval.u,oval.v,oval.rx,oval.rz,0,0,Math.PI*2);g.fill();
  g.fillStyle='#f4ebd6';g.fillRect(oval.u-3,646,6,67);g.fillRect(oval.u-41,oval.v-3.4,82,6.8);
  g.fillStyle='#829fa7';
  for(const [l,r,a,b] of wings)g.fillRect(l,a,r-l,b-a);
  g.fillStyle='#cad9d3';g.fillRect(-148.6,628.2,44.9,10.8);g.fillRect(-168.8,634.6,16,10.48);
  g.fillStyle='#7e9aa6';g.fillRect(arcadeU-4.2,647,8.4,21);g.fillRect(arcadeU-8.48,666.3,16.96,17.22);
  g.fillStyle='#efe6d0';g.fillRect(arcadeU-3,arcadeV-3,6,6);
  g.fillStyle='#6f9053';for(const [u,v] of treeWells)g.fillRect(u-1.2,v-1.2,2.4,2.4);
  g.restore();
}
