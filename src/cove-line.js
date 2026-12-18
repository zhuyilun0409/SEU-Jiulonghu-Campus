import {CatmullRomCurve3,ShapeUtils,Vector2,Vector3} from 'three';

// Survey 1973 / 1978 looking south, cross-checked from the opposite direction
// in 1253. Only the west pool between these two fixed tie points is re-cut.
// Coordinates are metres in world XZ. Keep the bridge approach and the trail.
const marks=[
  [-258.42,21.51],[-252.3,24.42],[-245.16,27.44],[-238.2,31.87],
  [-234.24,35.74],[-229.11,39.18],[-227.62,42.38],[-230.67,46.64],
  [-232.04,52.42],[-235.72,60.71],[-235.14,70.12],[-234.46,76.38],
  [-232.8,84.2],[-229.55,93.58],[-224.9,99.17],[-218.25,102.76],
  [-210.32,103.82],[-203.2,104.02],[-196.47,103.05],[-191.41,105.74],
  [-187.96,111.32],[-182.81,115.66],[-178.4,120.08],[-175.51,122.32],
  [-172.94,121.91],[-172.28,118.8],[-173.44,111.16],[-172.36,105.38],
  [-169.4,102.68],[-166.33,103.35],[-161.59,107.48],[-156.44,107.8],
  [-150.77,105.26],[-146.35,99.16],[-143.73,92.13],[-142.19,83.63],
  [-141.71,75.46],[-141.16,67.38],[-142.62,55.02],[-144.07,47.01],
  [-146.36,37.42],[-149.2,29.31],[-151.9,17.93],[-152.8,7.66],
  [-151.83,-3.75],[-148.57,-16.27],[-143.39,-27.48],[-137.61,-35.15],[-129.03,-48.63]
];
const curve=new CatmullRomCurve3(marks.map(([x,z])=>new Vector3(x,0,z)));
curve.arcLengthDivisions=800;
export const coveLength=curve.getLength();
export const swimSites=[45,81,203,239,294];
export function shoreAt(d){
  const t=Math.max(0,Math.min(1,d/coveLength));
  const v=curve.getTangentAt(t),p=curve.getPointAt(t);
  const impact=Math.min(1,d/3,(coveLength-d)/3);
  const shift=(.158*Math.sin(1.24*d)+.279*Math.sin(.48*d)+.071*Math.sin(3.67*d))*impact;
  const gap=Math.min(...swimSites.map(s=>Math.abs(d-s)));
  const a=Math.max(0,Math.min(1,(3.67-gap)/2.57));
  const shelf=a*a*(3-2*a);
  const width=.715+.136*Math.sin(.68*d+.75)+.076*Math.cos(.116*d);
  return {x:p.x-v.z*shift,z:p.z+v.x*shift,nx:-v.z,nz:v.x,d,gap,shelf,
    width:impact*(width+(1.326-width)*shelf)};
}
const steps=Math.ceil(coveLength/1.17);
export const bankLine=Array.from({length:steps+1},(_,i)=>shoreAt(i*coveLength/steps));

// Close the new bank along a chord across open water. Horizontal scan
// lines keep every lobe of the inlet, including the thin strip of land
// where a vertical ray would intersect the shoreline three times.
const rootLimit=bankLine.map(q=>{
  const margin=q.width+.15;
  return [q.x+margin*q.nx,q.z+margin*q.nz];
});
export function wetCuts(z){
  const cuts=[];
  for(let i=0,j=rootLimit.length-1;i<rootLimit.length;j=i++){
    const [a,b]=rootLimit[i],[u,v]=rootLimit[j];
    if((b>z)!==(v>z))cuts.push(a+(z-b)*(u-a)/(v-b));
  }
  return cuts.sort((a,b)=>a-b);
}
export function inletWater(x,z){
  if(x< -260||x> -127||z< -50||z>125)return false;
  const cuts=wetCuts(z);
  for(let i=0;i<cuts.length;i+=2)if(x>=cuts[i]&&x<cuts[i+1])return true;
  return false;
}

// The pre-survey water and grass meshes each have an oriented triangle fan
// touching the same edge, with different vertex numbering/quantisation.
// Replace those two fans, leaving islands, east pond and all other shores intact.
export const oldEdge=[
  [-258.42,21.51],[-247,27.45],[-233.6,36.18],[-229.35,41.78],[-237.03,61.3],
  [-236.64,75.46],[-229.72,93.44],[-215.89,100.72],[-176.27,111.44],[-162.81,110.3],
  [-148.58,101.88],[-142.44,89.62],[-140.9,71.25],[-141.28,54.8],[-145.56,37.87],
  [-150.94,22.56],[-151.71,-1.56],[-147.48,-19.92],[-129.03,-48.63]
];
function boundary(x,z){
  for(let i=0;i<oldEdge.length;i++){
    const [u,v]=oldEdge[i];
    if(Math.abs(x-u)<.05&&Math.abs(z-v)<.05)return i;
  }
  return -1;
}
export function oldBand(x,z){
  if(x< -261||x> -126||z< -50||z>115)return false;
  for(let i=1;i<oldEdge.length;i++){
    const [u,v]=oldEdge[i-1],dx=oldEdge[i][0]-u,dz=oldEdge[i][1]-v;
    const k=Math.max(0,Math.min(1,((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz)));
    if(i===1&&k===0||i===oldEdge.length-1&&k===1)continue;
    if((x-u-k*dx)**2+(z-v-k*dz)**2<6.14)return true;
  }
  return false;
}
function stitch(fan,row,positions,out){
  const edges=new Map();
  for(const [a,b,c] of fan)for(const [u,v] of [[a,b],[b,c],[c,a]]){
    if(!edges.delete(v*65536+u))edges.set(u*65536+v,[u,v]);
  }
  const next=new Map(edges.values());
  const loop=row.slice();
  let i=next.get(row.at(-1));
  while(i!==row[0]){
    if(i==null||loop.length>row.length+next.size)throw Error('湖岸测绘控制点未闭合');
    loop.push(i);i=next.get(i);
  }
  const poly=loop.map(j=>new Vector2(positions[3*j],positions[3*j+2]));
  const faces=ShapeUtils.triangulateShape(poly,[]);
  if(faces.length!==loop.length-2)throw Error('湖岸网格未闭合');
  for(const [a,b,c] of faces)out.push(loop[c],loop[b],loop[a]);
}

export function cutCove(water,indices,p,ids,sky,color,surface){
  const rowSize=bankLine.length,extra=water?rowSize:rowSize*5;
  const grow=(a,n=1)=>{const b=new a.constructor(a.length+extra*n);b.set(a);return b};
  let size=ids.length;
  p=grow(p,3);ids=grow(ids);sky=grow(sky);surface=grow(surface);color=grow(color,3);
  const fan=[],out=[],edge=new Int8Array(size);
  let head,tail;
  for(let i=0;i<size;i++){
    const x=p[3*i],z=p[3*i+2],y=p[3*i+1];
    const onPlane=water?y< -1.02:ids[i]===16;
    const k=onPlane?boundary(x,z):-1;
    if(k===0)head=i;
    else if(k===oldEdge.length-1)tail=i;
    else if(k!==-1)edge[i]=1;
  }
  if(head==null||tail==null)throw Error('缺少西岸锚点');
  for(let i=0;i<indices.length;i+=3){
    const a=indices[i],b=indices[i+1],c=indices[i+2];
    if(edge[a]||edge[b]||edge[c]){fan.push([a,b,c]);continue}
    if(water?p[a*3+1]>-1.02:ids[a]===2){
      // Trim the former inner water ribbon, rim and wall. Leave the subsoil.
      const y=(p[3*a+1]+p[3*b+1]+p[3*c+1])/3;
      if(y> -1.48&&oldBand((p[a*3]+p[b*3]+p[c*3])/3,(p[a*3+2]+p[b*3+2]+p[c*3+2])/3))continue;
    }
    out.push(a,b,c);
  }
  const add=(q,h,shift,kind,shade,rgb)=>{
    const n=size++;p.set([q.x+q.nx*shift,h,q.z+q.nz*shift],3*n);
    sky[n]=shade;surface[n]=kind;ids[n]=kind===23?2:ids[head];color.set(rgb,3*n);
    return n;
  };
  const row=bankLine.map((q,i)=>{
    if(i===0)return head;
    if(i===steps)return tail;
    // The water extends a few cm under the lip so walking off, swimming and
    // climbing out use the same section even where the ground slopes away.
    return add(q,water?-1.03:0,q.width*(water?.52+.207*q.shelf:1),surface[head],231,color.subarray(head*3,head*3+3));
  });
  stitch(fan,water?row:row.reverse(),p,out);
  if(!water){
    let prev;
    for(const q of bankLine){
      // Splay the five gaps into small sloping beaches. Spread the contour
      // above and below water equally to keep the visible bank registered.
      const shade=Math.round(195+17*Math.cos(.21*q.d));
      const now=[
        add(q,0,q.width,23,231,[49,76,21]),
        add(q,-.068-.025*Math.sin(q.d),q.width*(.49+.354*q.shelf),23,shade,[27,45,12]),
        add(q,-.54+.092*Math.cos(q.d*.66),q.width*(.22+.172*q.shelf),23,shade-21,[39,33,23]),
        add(q,-1.525,-q.width*(.23+.186*q.shelf),23,123,[13,14,11])
      ];
      if(prev)for(let j=0;j<3;j++)out.push(prev[j],now[j],now[j+1],prev[j],now[j+1],prev[j+1]);
      prev=now;
    }
  }
  return {p:p.subarray(0,size*3),ids:ids.subarray(0,size),sky:sky.subarray(0,size),
    color:color.subarray(0,size*3),surface:surface.subarray(0,size),indices:new indices.constructor(out)};
}

// Leaves, dirt, damp layers and wet stone share the world's light and shadow.
export const bankFinish=`
  float bed=noise2(p*1.8+wp.y*2.7);
  float mud=noise2(p*14.8+wp.y*17.);
  float sand=noise2(p*97.+wp.y*71.);
  float cover=smoothstep(-.59,-.09,wp.y+bed*.36+mud*.092-.186);
  float stain=smoothstep(-.98,-.767,wp.y+.078*bed+.056*mud);
  vec3 loam=mix(vec3(.052,.043,.029),vec3(.245,.187,.114),bed*.57+.43*mud);
  vec3 moss=mix(vec3(.065,.098,.018),vec3(.198,.281,.057),bed);
  diffuseColor.rgb=mix(loam,moss,cover)*(.53+.29*mud+.44*sand)*(.35+.65*stain)*(1.-.32*wet);
  diffuseColor.rgb=mix(diffuseColor.rgb,seasonalGrass(diffuseColor.rgb),cover);
`;
