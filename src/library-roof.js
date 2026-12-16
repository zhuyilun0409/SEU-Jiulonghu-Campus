// The three roof levels and the west service wing are read from 1978, 1980
// and 1294. Keep all structural walls, the old rooftop cores and walkable
// roof slabs. Only the previous generic panels and their supports retire.
import {roofKit} from './roof-kit.js';

export function libraryStructure(index,p,ids){
  let n=0;
  for(let i=0;i<index.length;i+=3){
    const j=index[i],k=ids[j];
    if(k===129||k===133||k===157||(k===148||k===151)&&p[3*j+1]<28)continue;
    index[n++]=j;index[n++]=index[i+1];index[n++]=index[i+2];
  }
  return index.subarray(0,n);
}
const marble=0xe2ddce,aluminium=0xc1c8c6,steel=0x686b69,black=0x25282d,brick=0x985c4c;
function arrays({box,array,round,glass,solid}){
  // Black roof membranes, maintenance aisles, parapet coping and conduits.
  function sheet(x,z,w,d,y){
    box(x,y+.028,z,w,.055,d,black);
    for(let k=1;k<d/2;k++)box(x,y+.06,z-d*.5+k*1.98,w,.015,.032,0x4d5156);
  }
  for(const s of [-1,1]){
    sheet(0,s*35.84,109,20.04,25.282);
    sheet(s*54.26,0,17.91,51.08,25.282);
    sheet(s*59.27,s*29.83,8.1,8.28,25.28);
    sheet(s*59.27,-s*29.83,8.1,8.28,25.28);
    box(0,25.53,s*25.45,90.12,.256,.211,marble);
    box(s*45.21,25.56,0,.243,.38,50.91,marble);
    box(0,25.69,s*45.5,109,.22,.27,marble);
    // Longitudinal pipes turn into both ribs and the roof lantern.
    box(s*44.68,25.56,0,.124,.09,50.12,aluminium);
    box(0,25.479,s*44.37,104,.091,.177,aluminium);
    box(s*63.24,25.545,0,.24,.355,65.88,marble);
    box(s*62.62,25.475,0,.136,.117,65.29,aluminium);
    for(const t of [-1,1])box(s*54.31,25.479,t*12.25,17.24,.126,.206,aluminium);
    for(let i=0;i<9;i++)box(s*44.68,25.426,(i-4)*5.68,.24,.105,.372,steel);
  }
  const y=25.719;
  array(-51.7,51.7,39.01,44.07,y,7,2,.065);
  array(-45.96,45.96,26.27,38.27,y,9,4,.065);
  array(-61.59,-52.72,13.95,32.23,y,2,6);
  array(-51.69,-46.68,12.88,25.2,y,1,4);
  array(46.55,59.58,12.91,23.25,y,2,3);
  array(46.55,61.8,-11.45,11.47,y,2,7);
  array(-51.8,-46.54,-11.45,11.47,y,1,7);
  array(-61.94,-52.39,-3.5,11.5,y,1,5);
  array(13.6,47.5,-34.12,-26.22,y,3,3);
  array(13.6,51.8,-43.95,-38.9,y,3,2);
  for(const s of [-1,1]){
    sheet(0,s*21.5,22.66,7.21,25.28);
    array(-11.1,11.1,s*21.5-3.12,s*21.5+3.12,y,2,2,.04);
  }
  // Thin ridge glazing between stepped panel fields.
  sheet(0,0,22.5,23.55,28.925);
  array(-10.33,-1.44,-10.97,10.8,29.276,2,7);
  array(1.44,10.33,-10.97,10.8,29.276,2,7);
  glass(0,29.175,0,2.413,.32,18.12,0x94b7c0);
  for(const s of [-1,1])box(s*1.251,29.38,0,.118,.094,18.57,marble);
  for(let i=0;i<=8;i++)box(0,29.38,-9.05+2.26*i,2.51,.094,.111,marble);
  for(let i=0;i<8;i++)box(0,29.37,-7.921+2.26*i,.071,.078,3.29,i%2?marble:aluminium,i%2?.811:-.811);
  // The north-west plant room occupies a double bank in photo 1980.
  for(let k=0;k<5;k++){
    const x=-47.4+k*6.01;
    for(const side of [-1,1])box(x+side*1.65,25.59,-33.89,.097,.111,16.82,aluminium);
    for(let i=0;i<2;i++){
      const z=-30.18-i*7.61;
      box(x,25.573,z,2.96,.388,6.964,steel);
      box(x,26.12,z,2.88,1.013,6.91,0xc2c6bd);
      box(x,26.685,z,3.03,.168,7.04,marble);
      solid(x,26.056,z,2.94,1.42,6.94);
      for(let line=0;line<5;line++)for(const d of [-1,1])
        box(x+d*1.449,25.83+line*.14,z,.041,.056,6.68,0x66685e);
      for(const d of [-1,1])for(let j=0;j<5;j++){
        const fx=x+d*.647,fz=z+(j-2)*1.303;
        round(fx,26.794,fz,1.129,.058,1.129,0xa6a8a2);
        round(fx,26.831,fz,.951,.041,.951,0x494f53);
        round(fx,26.861,fz,.398,.043,.398,0x787b75);
      }
    }
    box(x,25.655,-42.1,.168,.138,2.55,aluminium);
    box(x+1.6,25.841,-42.9,.81,1.015,1.17,0xad6e56);
  }
  for(let i=0;i<8;i++){
    const x=-53.1-i%4*2.28,z=-10+Math.floor(i/4)*3.29;
    box(x,25.75,z,1.55,.91,2.56,marble);
    for(const d of [-1,1])round(x,26.22,z+.564*d,.88,.058,.88,steel);
  }
}

function courts({box,glass,solid,origin},planting){
  for(const side of [-1,1]){
    // Open-air courts. The curved silver screen is on the *outside* wing.
    const east=side===1;
    const arc=(angle,r,y)=>[side*(51-r*Math.cos(angle)),y,r*Math.sin(angle)];
    const lane=(angle,r,y,w,h,d,tone)=>box(...arc(angle,r,y),w,h,d,tone,side*angle);
    box(29.9*side,.072,0,30.16,.152,49.84,east?0x979585:0x89847a);
    solid(29.9*side,.072,0,30.16,.152,49.84);
    for(let j=-7;j<=7;j++)box(29.9*side,.159,j*2.91,30.08,.025,.081,0x777268);
    const segments=28;
    for(let i=0;i<segments;i++){
      const t=1.963*((i+.5)/segments-.5),r=15.03,span=r*1.963/segments;
      const x=side*(51-r*Math.cos(t)),z=r*Math.sin(t);
      const width=Math.max(1.14,45.42-Math.abs(x));
      const ht=east?16.89:15.32;
      box(side*(45.2-width*.5),ht-.29,z,width,.46,span*Math.cos(t)+.12,0x525357);
      // Segmented outer skin with very thin reveals.
      lane(t,r,ht/2,.611,ht,span+.046,0xe3e2dc);
      lane(t,r+.329,ht/2,.056,ht-.17,span-.006,0xc9ced0);
      lane(t,r+.387,ht,.184,.236,span+.061,marble);
      lane(t,r+.422,.43,.181,.518,span+.073,0x958f84);
      for(let j=1;j<7;j++)lane(t,r+.369,j*ht/7,.041,.057,span+.05,0x9d9d99);
      solid(x,ht*.5,z,.67,ht,span+.087,side*t);
      if(east&&(i===12||i===14))lane(t,r+.391,ht*.51,.068,ht*.666,.254,0x485057);
    }
    for(const d of [-1,1]){
      const t=.993*d;
      lane(t,12.83,east?8.35:7.59,5.32,east?16.68:15.08,.63,marble);
      glass(43*side,8.22,15.05*d,.196,16.19,4.95,0x324850,-d*side*.14);
    }
    const levels=east?8:3,step=east?.819:2.31;
    const sweep=east?1.75:1.57;
    for(let i=0;i<levels;i++){
      const radius=17.65+(i+.5)*step,h=(i+1)*(east?.244:.163);
      const pieces=36;
      for(let j=0;j<pieces;j++){
        const t=sweep*((j+.5)/pieces-.5);
        const color=east?[0x936457,0x9d6959,0xae7664][i%3]:0xb77e66;
        lane(t,radius,.15+h/2,step+.012,h,radius*sweep/pieces+.068,color);
        lane(t,radius-step*.44,.15+h,step*.07,.038,radius*sweep/pieces+.029,0xce9984);
      }
    }
    if(!east)for(const t of [-.64,-.24,.21,.61]){
      lane(t,21,.784,4.6,.411,.668,0x725548);
      lane(t,21,1.187,4.48,.521,.59,0x466333);
    }
    for(const [u,v,h] of [[18.63,-17.5,7.4],[19.21,15.3,6.63],[22.11,20.3,6.94],[18.82,-6.88,5.31],[17.66,2.2,6.47]]){
      const [x,z]=origin(u*side,v);
      box(u*side,.249,v,3.18,.227,4.38,0x526438);
      planting.trunks.push([x,.25,z,h,h*.34,0x4e7239,.11]);planting.shade(x,z,4.2);
    }
    for(let i=-2;i<=2;i++){
      box(side*16.21,.582,i*8.43,1.16,.812,7.76,0x435938);
    }
  }
}
function wings({box,round,solid}){
  // Photo 1980 shows a pale gridded terrace on the lake side. The other
  // wing, visible in 1294, has a triangular brick terrace.
  for(const side of [-1,1]){
    const x=side*76.23;
    const y=16.51;
    box(x,y,0,21.79,.075,30.85,side===1?0xb17158:0x878079);
    for(const d of [-1,1]){
      box(x,16.923,d*15.42,22.26,.96,.28,marble);
      box(x,17.44,d*15.42,22.47,.128,.42,0xf0e6d5);
    }
    box(side*91.96,17.174,0,11.57,1.45,31.64,0xb5aca2);
    solid(side*91.96,17.174,0,11.57,1.45,31.64);
    for(const d of [-1,1]){
      box(side*91.96,18.21,d*15.97,12.63,1.38,.57,marble);
      box(side*91.96+d*6.17,18.21,0,.57,1.38,32.34,marble);
    }
    if(side===1){
      for(const d of [-1,1]){
        box(x,16.79,d*7.88,24.93,.47,.6,marble,.628*d);
        box(x,16.72,d*7.12,24.4,.31,.36,0x6e4034,.628*d);
      }
      continue;
    }
    for(let j=-2;j<=2;j++)box(x,y+.052,6*j,21.45,.024,.211,marble);
    for(let j=-1;j<=1;j++)box(x+6*j,y+.061,0,.196,.021,30.76,marble);
    for(let j=0;j<3;j++)box(-68.21-j*5.72,16.81,1.01+(j===2?1.43:0),6.14,.36,1.26,brick);
    for(let j=0;j<5;j++)box(-74.1-j*.33,17.01,1.22+j*.277,1.282,.134,.388,0xaf6651);
    for(const s of [-1,1])for(let j=0;j<6;j++){
      round(-68-j*2.95,16.92,s*13.83,1.03,.684,1.03,0x915d43);
      round(-68-j*2.95,17.43,s*13.83,1.26,.736,1.26,0x4b642a);
    }
  }
}

export function libraryRoof(scene,world,light,planting){
  const kit=roofKit(scene,world,light,'李文正图书馆 · 双庭与屋顶');
  arrays(kit);courts(kit,planting);wings(kit);
  const [stone,vents,panels,glass]=kit.finish();
  scene.userData.libraryRoof={stone,vents,panels,glass};
}
