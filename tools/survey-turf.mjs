// Sample aggregate vegetation colour, in campus metres. Originals are only
// needed to repeat this survey, never by a game build. The output carries no
// photographs, path shapes, building texture, or identifiable objects.
// node tools/survey-turf.mjs /path/to/aerial/images
import {createRequire} from 'node:module';
import {writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import * as T from 'three';
import {campusPoint} from '../src/library-plan.js';

const sharp=createRequire(new URL('../web/package.json',import.meta.url))('sharp');
const folder=process.argv[2];
if(!folder)throw Error('需要航拍目录路径');
const width=240,height=120,metres=2,minU=-242,minV=148;
const length=width*height;
const sums=new Float32Array(length*3),weights=new Float32Array(length);
const eye=new T.Vector3();

const flights=[
  [1925,[233.710623,314.471004,155.137561],[243.330284,134.799696,160.205443],[0.058202,0.031261,0.997815],40.3716060189297],
  [1927,[236.364621,316.47198,197.313775],[246.058158,136.870066,204.327183],[0.057539,0.042056,0.997457],40.3716060189297],
  [1928,[250.488935,300.171519,239.89711],[250.488935,0,239.89711],[0.064781,0,0.997899],40.3716060189297],
  [1929,[252.244455,300.907201,266.528178],[252.244455,0,266.528178],[0.065993,0,0.99782],40.3716060189297],
  [1930,[253.913653,300.948858,290.020198],[253.913653,0,290.020198],[0.065182,0,0.997873],40.3716060189297],
  [1931,[256.964268,301.471229,335.142103],[256.964268,0,335.142103],[0.066,0,0.99782],40.3716060189297],
  [1932,[258.490982,301.96818,356.115519],[258.490982,0,356.115519],[0.063898,0,0.997956],40.3716060189297],
  [1963,[-126.744438,324.920647,318.646637],[-123.003527,145.761207,335.61427],[0.051347,0.095223,0.994131],40.3716060189297],
  [1965,[-129.647968,320.316846,287.572372],[-125.740129,140.714741,298.877806],[0.05004,0.063829,0.996706],40.3716060189297],
  [1967,[-131.425613,318.135087,251.904261],[-127.641962,138.476363,262.317073],[0.049623,0.058832,0.997034],40.3716060189297],
  [1968,[-132.758736,316.68375,229.634416],[-129.044099,136.956232,238.811595],[0.049679,0.051956,0.997413],40.3716060189297],
  [1970,[-135.322575,314.195164,184.317663],[-131.739209,134.362635,191.203958],[0.05006,0.039213,0.997976],40.3716060189297]
];

for(const [frame,pos,target,up,angle] of flights){
  const {data,info}=await sharp(resolve(folder,'image'+frame+'.JPG')).removeAlpha().raw().toBuffer({resolveWithObject:true});
  const cam=new T.PerspectiveCamera(angle,info.width/info.height,.3,1200);
  cam.position.fromArray(pos);cam.up.fromArray(up);cam.lookAt(...target);cam.updateMatrixWorld();
  let valid=0;
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const u=minU+metres*(x+.5),v=minV+metres*(y+.5),id=y*width+x;
    if(Math.hypot(u+2.4,v-141)>243)continue;
    eye.fromArray(campusPoint(u,.05,v)).project(cam);
    const edge=Math.min(1-Math.abs(eye.x),1-Math.abs(eye.y));
    if(edge<.021)continue;
    const a=Math.round(info.width*(1+eye.x)*.5),b=Math.round(info.height*(1-eye.y)*.5);
    let red=0,green=0,blue=0,count=0;
    for(let i=-4;i<=4;i+=2)for(let j=-4;j<=4;j+=2){
      const k=3*((b+i)*info.width+a+j);
      const r=data[k],g=data[k+1],q=data[k+2];
      if(g-q<23||r-q<9||g<79||g>202||g-r>59||r-g>21||q>144)continue;
      red+=r;green+=g;blue+=q;count++;
    }
    if(count<15)continue;
    const w=count*Math.min(1,edge*3.5);
    sums[3*id]+=red*w/count;sums[3*id+1]+=green*w/count;sums[3*id+2]+=blue*w/count;
    weights[id]+=w;valid++;
  }
  console.log('Survey',frame,valid);
}
const tones=[],luma=[];
const field=new Float32Array(length).fill(NaN);
for(let i=0;i<length;i++){
  if(!weights[i])continue;
  const r=sums[i*3]/weights[i],g=sums[i*3+1]/weights[i],b=sums[i*3+2]/weights[i];
  const y=.27*r+.62*g+.11*b;
  luma.push(y);tones.push(g-r);
  field[i]=(y-126)*.0074+(.208-(g-r)/g)*1.65+.423;
}
for(const values of [luma,tones,Array.from(field).filter(Number.isFinite)]){
  values.sort((a,b)=>a-b);
  console.log(values.length,[.02,.15,.37,.5,.73,.85,.98].map(t=>+values[Math.floor(values.length*t)].toFixed(3)));
}
// Fill rejected pavement, water and shadow samples using only neighbouring
// meadow observations. The existing radial walks keep their own materials.
for(let pass=0;pass<16;pass++){
  const copy=field.slice();
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const i=y*width+x;
    if(!Number.isNaN(copy[i]))continue;
    let t=0,n=0;
    for(const k of [i-width,i+width,i-1,i+1])if(Number.isFinite(copy[k])){t+=copy[k];n++}
    if(n)field[i]=t/n;
  }
}
const bytes=Buffer.alloc(length);
for(let i=0;i<length;i++)bytes[i]=Math.round(T.MathUtils.clamp(Number.isNaN(field[i])?.46:field[i],.02,.97)*255);
// On the stone forecourt keep one four-bit relative tone per square
// metre. Reject colourful samples and outliers. Shadows and the compass
// above the water steps are supplied by the game, never baked from a photo.
async function paving(){
  const width=40,height=52;
  const {data,info}=await sharp(resolve(folder,'image1973.JPG')).removeAlpha().raw().toBuffer({resolveWithObject:true});
  const cam=new T.PerspectiveCamera(40.371606,info.width/info.height,.3,1200);
  cam.position.set(-138.24957,311.687773,124.116976);
  cam.up.set(.05034,.024026,.998443);cam.lookAt(-135.081486,131.763966,128.286756);cam.updateMatrixWorld();
  const levels=Buffer.alloc(width*height,170);
  for(let j=0;j<height;j++)for(let i=0;i<width;i++){
    const u=i-19.5,v=j+74.5;
    eye.fromArray(campusPoint(u,v<104?1.36:v<119?.83:.4,v)).project(cam);
    const a=Math.round(info.width*(1+eye.x)*.5),b=Math.round(info.height*(1-eye.y)*.5);
    const tones=[];
    for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
      const k=3*((b+dy)*info.width+a+dx);
      const r=data[k],g=data[k+1],q=data[k+2];
      if(Math.max(r,g,q)-Math.min(r,g,q)>33||g<84||g>250)continue;
      tones.push(.22*r+.65*g+.13*q);
    }
    if(tones.length<8)continue;
    tones.sort((a,b)=>a-b);
    const y=tones[Math.floor(tones.length*.5)];
    levels[j*width+i]=17*Math.round(15*T.MathUtils.clamp((y-114)/113,0,1));
  }
  return {width,height,tones:levels.toString('base64')};
}
const data={width,height,metres,minU,minV,tones:bytes.toString('base64'),paving:await paving()};
writeFileSync('assets/lawn-profile.json',JSON.stringify(data)+'\n');
