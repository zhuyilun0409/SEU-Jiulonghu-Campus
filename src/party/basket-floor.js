import * as T from 'three';
import {basketCourt as court} from './basket.js';

const {width,depth,baseline,midcourt,line,freeZ,freeWidth,laneWidth,hoopZ,boardZ,cornerX,three,circle,noCharge}=court;
const apron=2, floorW=width+2*apron, floorD=depth+2*apron, ppm=100;
const pi=Math.PI;

// Everything below, including stroke widths and offsets, is in court metres.
// The apron shares the surface so there is no raised seam or clipped baseline.
function insideArc(ctx){
  const r=three-line/2,x=cornerX-line/2,a=Math.acos(x/r);
  ctx.beginPath();
  ctx.moveTo(x,baseline);
  ctx.arc(0,hoopZ,r,a,pi-a);
  ctx.lineTo(-x,baseline);
}

function maple(ctx,random){
  const colors=['#c68c51','#ce995e','#dfa972','#d59c60','#c48b51','#d49f68','#daa261'];
  ctx.save();
  ctx.beginPath();
  ctx.rect(-width/2,baseline,width,depth);
  ctx.clip();
  ctx.fillStyle='#ad7549';ctx.fillRect(-width/2,baseline,width,depth);
  for(let i=0;i<120;i++){
    const x=i*.125-width/2;
    for(let z=baseline-random()*1.5;z<midcourt;){
      const length=.86+random()*1.38;
      ctx.fillStyle=colors[Math.floor(random()*colors.length)];
      ctx.fillRect(x,z,.121,length-.006);
      for(let j=0;j<6;j++){
        const u=x+.013+.095*random(),v=z+length*random();
        ctx.strokeStyle=j%2?'#fffbe735':'#813b161f';ctx.lineWidth=.003+random()*.008;
        ctx.beginPath();ctx.moveTo(u,v);
        ctx.quadraticCurveTo(u+.015,v+.36,u,v+random()*(z+length-v));ctx.stroke();
      }
      z+=length;
    }
  }
  insideArc(ctx);
  ctx.fillStyle='#fff0c525';ctx.fill();
  const glaze=ctx.createLinearGradient(-6,baseline,4,midcourt);
  glaze.addColorStop(0,'#fff1ca12');glaze.addColorStop(.46,'#fff4d81f');glaze.addColorStop(1,'#a753241a');
  ctx.fillStyle=glaze;ctx.fillRect(-width/2,baseline,width,depth);
  ctx.restore();
}

function emblem(ctx,indoor){
  // The crest sits clear of the arc, the centre circle and the check spot.
  ctx.save();
  ctx.translate(0,3.69);
  ctx.transform(1,0,-.15,1,0,0);
  ctx.lineJoin='round';ctx.textAlign='center';
  ctx.font='900 136px "Arial Black", "Helvetica Neue", sans-serif';
  ctx.scale(.01,.01);
  ctx.strokeStyle=indoor?'#223956':'#163e4c';ctx.lineWidth=16;ctx.strokeText('SEU',0,14);
  ctx.strokeStyle=indoor?'#f3d69e':'#cceee0';ctx.lineWidth=9;ctx.strokeText('SEU',0,14);
  ctx.fillStyle=indoor?'#193950':'#164753';ctx.fillText('SEU',0,14);
  ctx.font='bold 23px "Helvetica Neue", sans-serif';
  ctx.fillStyle=indoor?'#243951':'#cceee0';ctx.fillText('J I U L O N G H U',0,60);
  for(const side of [-1,1]){
    ctx.save();ctx.scale(side,1);
    for(let i=0;i<3;i++)ctx.fillRect(166,-52+i*19,70-16*i,9);
    ctx.restore();
  }
  ctx.restore();
}

function markings(ctx,indoor){
  const half=width/2,key=laneWidth/2,ink=indoor?'#fffdf4':'#fffcf0';
  const paint=indoor?'#183c59f2':'#b94d32';
  ctx.fillStyle=paint;
  ctx.fillRect(-key,baseline,laneWidth,freeZ-baseline);
  ctx.beginPath();ctx.arc(0,midcourt,circle,pi,2*pi);ctx.fill();
  ctx.strokeStyle=ink;ctx.fillStyle=ink;ctx.lineWidth=line;ctx.lineCap='butt';ctx.lineJoin='miter';
  // Outside edges of the markings define the scoring boundary.
  function stroke(){
    if(indoor){
      ctx.strokeStyle='#142c48c4';ctx.lineWidth=line+.036;ctx.stroke();
      ctx.strokeStyle=ink;ctx.lineWidth=line;
    }
    ctx.stroke();
  }
  insideArc(ctx);stroke();
  if(indoor){
    ctx.strokeStyle='#142c48ad';ctx.lineWidth=.033;
    ctx.strokeRect(-key,baseline,laneWidth,freeZ-baseline);
    ctx.strokeStyle=ink;ctx.lineWidth=line;
  }
  ctx.fillRect(-key,baseline,line,freeZ-baseline);
  ctx.fillRect(key-line,baseline,line,freeZ-baseline);
  const extension=key-freeWidth/2;
  ctx.fillRect(-freeWidth/2,freeZ-line,freeWidth,line);
  for(const x of [-key,freeWidth/2])ctx.fillRect(x,freeZ-line,extension,line);
  ctx.beginPath();ctx.arc(0,freeZ-line/2,circle-line/2,0,pi);stroke();
  const r=noCharge-line/2;
  ctx.beginPath();ctx.moveTo(r,boardZ);ctx.arc(0,hoopZ,r,0,pi);ctx.lineTo(-r,boardZ);ctx.stroke();
  for(const s of [-1,1]){
    // The neutral block is 40 cm long. The three rebound spaces are 85 cm each.
    for(const [distance,length] of [[1.75,line],[2.60,.40],[3.85,line],[4.70,line]]){
      ctx.fillRect(s*key,baseline+distance,.1*s,length);
    }
    ctx.fillRect(s*(half+line),baseline+8.325-line,s*.15,line);
  }
  ctx.beginPath();ctx.arc(0,midcourt,circle-line/2,pi,2*pi);stroke();
  ctx.fillRect(-half-line,baseline-line,width+2*line,line);
  for(const x of [-half-line,half])ctx.fillRect(x,baseline,line,depth);
  ctx.fillRect(-half-.15,midcourt-line/2,width+.3,line);
  if(indoor){
    ctx.strokeStyle='#dcae64';ctx.lineWidth=.028;
    ctx.strokeRect(-half-.2,baseline-.2,width+.4,depth+.4);
  }
  emblem(ctx,indoor);
}

export function courtSurface(indoor){
  const canvas=document.createElement('canvas');
  canvas.width=floorW*ppm;canvas.height=floorD*ppm;
  const ctx=canvas.getContext('2d',{alpha:false});
  ctx.setTransform(ppm,0,0,ppm,canvas.width/2,canvas.height/2);
  let seed=173;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  ctx.fillStyle=indoor?'#142f4b':'#163d47';
  ctx.fillRect(-floorW/2,-floorD/2,floorW,floorD);
  if(indoor)maple(ctx,random);
  else{
    ctx.fillStyle='#24626b';ctx.fillRect(-width/2,baseline,width,depth);
    insideArc(ctx);ctx.fillStyle='#438e87';ctx.fill();
  }
  markings(ctx,indoor);
  // Small dithered aggregate and planks remain consistent across reloads.
  const pixels=ctx.getImageData(0,0,canvas.width,canvas.height),data=pixels.data;
  const intensity=indoor?9:27;
  for(let i=0;i<data.length;i+=4){
    const d=(random()-.5)*intensity;
    data[i]+=d;data[i+1]+=d;data[i+2]+=d;
  }
  ctx.putImageData(pixels,0,0);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const floor=new T.Mesh(new T.PlaneGeometry(floorW,floorD),new T.MeshStandardMaterial({
    map,roughness:indoor?.5:.91
  }));
  floor.name='街篮 · 半场地面';floor.rotation.x=-pi/2;floor.receiveShadow=true;
  return floor;
}
