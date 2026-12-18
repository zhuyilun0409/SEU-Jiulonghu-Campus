import {compact,lightMode} from './web-bridge.js';
import * as T from 'three';
import {pavilionCourt,drawPavilion} from './pavilion-lawn.js';
import {southRotunda,sealStation} from './south-rotunda.js';

// Dimensions fitted to the two existing roads. The view in image1955 looks south.
const yaw=.063,origin=-2,stone=0xe4ddcc,bronze=0x866548,slate=0x575a55;
const main=[402.8,585.1,8],south=[605,694.6,4];
const ranges=[main,south];
const centre=([a,b])=>(a+b)*.5;
const ring=([a,b,n])=>n===8?centre(main):sealStation;
const c=Math.cos(yaw),s=Math.sin(yaw);
export function inGarden(x,z){
  const u=x*c-z*s-origin,v=x*s+z*c;
  return Math.abs(u)<33.3&&ranges.some(([a,b])=>v>a-.45&&v<b+.45);
}

// Remove scattered forest from the new beds before leaf anchors and shade are baked.
export function transplant(p,ids,materials){
  if(ids.length%39)return;
  for(let k=0;k<ids.length;k+=39){
    if(materials[ids[k]][0]!=='Wood')continue;
    const x=p[3*k],z=p[3*k+2],u=c*x-s*z-origin,v=s*x+c*z;
    const parterre=inGarden(x,z),north=Math.abs(u)<32&&v< -139&&v> -248;
    if(!parterre&&!north)continue;
    const offset=(u<0?-1:1)*(north?29.6:27.7)-u;
    for(let j=k;j<k+39;j++){
      p[j*3]+=offset*c;
      p[j*3+2]-=offset*s;
    }
  }
}

function paving(small=false){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=lightMode?384:compact?768:1536;
  const g=canvas.getContext('2d'),tau=Math.PI*2;
  g.scale(canvas.width/1536,canvas.width/1536);
  g.translate(768,768);g.scale(56,56);
  g.fillStyle='#e4ded1';g.fillRect(-14,-14,28,28);
  function arc(r,w,a,b,col){
    g.beginPath();g.arc(0,0,r,a,b);g.strokeStyle=col;g.lineWidth=w;g.stroke();
  }
  // Radial setts with continuous pale passages from all four approaches.
  for(let i=0;i<26;i++){
    const r=i*.52+.26,n=8*Math.max(1,Math.round(r*.92));
    for(let j=0;j<n;j++){
      const a=(j+i%2*.5)*tau/n;
      arc(r,.504,a+.01/r,a+tau/n-.01/r,(i*23+j*37)%13<5?'#e9e2d4':'#dbd4c7');
    }
  }
  for(const [r,w] of small?[[12.98,.19],[4.1,.16]]:[[12.97,.19],[11.1,1.38],[8.07,1.45],[5.15,1.28],[2.55,.22]]){
    for(let i=0;i<8;i++){
      const a=i*tau/8,b=a+tau/8,d=.48/r;
      arc(r,w,a+d,b-d,'#555a57');
      for(const dir of [-1,1])arc(r+w*.56*dir,.074,a+d,b-d,'#9b7750');
      for(let j=1;j<8;j++){const h=a+(b-a)*j/8;if(h>a+d&&h<b-d)arc(r,w,h,h+.005,'#b6ada0')}
    }
  }
  if(!small)for(let i=0;i<16;i++){
    g.rotate(tau/16);g.fillStyle=i%2?'#b39260':'#474f4f';
    g.beginPath();g.moveTo(0,2.32);g.lineTo(-.265,.65);g.lineTo(0,.25);g.lineTo(.265,.65);g.fill();
  }
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=8;
  return texture;
}

export function axisGarden(ctx,grass,paths){
  const {scene,type,put,solidBox,frame,bloom,planting,seats,random,stats,tree,light}=ctx;
  const f=frame(c*origin,-s*origin,yaw),pt=f.point;
  const item=(id,x,y,z,w,h,d,col,a=yaw)=>put(id,pt(x,y,z),a,w,h,d,col);
  const box=new T.BoxGeometry();
  type('中轴石径',box,new T.MeshStandardMaterial({map:light.libraryPaving.value,roughness:.8}),620,0,false,'stone');
  type('花园草坪',box,new T.MeshStandardMaterial({map:light.peachLawn.value}),620,0,false,'turf');
  type('花园路缘',box,new T.MeshStandardMaterial({roughness:.7}),280,0,false,'curb');
  type('中轴拼花',new T.CircleGeometry(.5,128).rotateX(-Math.PI/2),new T.MeshStandardMaterial({map:paving(),roughness:.63}),620,0,false);
  type('南门圆庭',new T.CircleGeometry(.5,128).rotateX(-Math.PI/2),new T.MeshStandardMaterial({map:paving(true),roughness:.63}),620,0,false);
  type('花境',box,new T.MeshLambertMaterial({map:light.crownMap.value}),620,0,true,'hedge');
  const route=(x,z,a,b)=>paths.push([[x,z],[a,b]].map(([u,v])=>{const p=pt(u,0,v);return [p.x,p.z]}));
  const edging=(x,z,w,d,col=0xb7ac9e)=>item('花园路缘',x,.185,z,w,.043,d,col);
  function hedge(x,z,width,len,height,color,angle=0,flowers=false){
    const dx=Math.sin(angle),dz=Math.cos(angle);
    item('花境',x,.16+height*.5,z,width,height,len,color,yaw+angle);
    const point=(u,y,v)=>pt(x+dz*u+dx*v,y,z+dz*v-dx*u);
    for(let i=0;i<len*width*1.2;i++){
      const u=(random()-.5)*width,v=(random()-.5)*len;
      const p=point(u,.086+height,v);
      bloom(p,.7+random()*.5,.18+random()*.26,flowers&&random()<.45?(i%3?0xf090a5:0xffebd7):null);
    }
    // Continuous arcs are split into short straight beds, each matching its collider.
    const o=pt(x,0,z);
    solidBox(frame(o.x,o.z,yaw+angle),0,.16+height*.5,0,width-.13,height,len-.15);
    for(let j=0;j<len;j+=1.8){
      const p=point(0,0,j-len*.5+.6);planting.shade(p.x,p.z,1.63+width*.4);
    }
    scene.userData.aerial.hedges++;
  }
  function seat(x,v,sign){
    const q=pt(x,0,v),a=yaw-sign*Math.PI/2,local=frame(q.x,q.z,a);
    const beam=(xx,y,z,w,h,d,col,key='构件')=>put(key,local.point(xx,y,z),a,w,h,d,col);
    for(const k of [-1,1]){
      beam(1.19*k,.386,0,.22,.45,.65,0x514e46);
      seats.push({point:local.point(k*.67,.18,.076),yaw:a,facing:a+Math.PI});
    }
    for(let i=0;i<6;i++)beam(0,.611,i*.106-.264,2.97,.092,.098,i%2?0x99512e:0xab6946);
    beam(0,.52,.224,2.63,.036,.1,0xffd69a,'灯');
    solidBox(local,0,.398,0,2.94,.486,.62);stats.benches++;scene.userData.aerial.benches++;
  }
  function bollard(x,z){
    item('构件',x,.565,z,.155,.8,.155,0x394344);
    item('灯',x,.948,z,.172,.19,.172,0xffe5bd);
    item('构件',x,1.075,z,.215,.068,.215,bronze);
    const p=pt(x,0,z);planting.shine(p.x,p.z,4.4);
  }
  function plaza(spec){
    const [a,b,n]=spec,d=b-a,l=d/n,mid=centre(spec),r=ring(spec);
    item('中轴石径',0,.123,mid,66.32,.093,d,stone);
    solidBox(f,0,.095,mid,66.3,.15,d);
    item(n===8?'中轴拼花':'南门圆庭',0,.233,r,26.8,1,26.8,0xffffff);
    route(-31,r,31,r);
    for(let i=0;i<n;i++){
      const z=a+(i+.5)*l,depth=l-2.02;
      const close=Math.abs(r-z)<13.5,sign=Math.sign(z-r);
      if(i&&Math.abs(r-(z-l/2))>5)route(-30,z-l/2,30,z-l/2);
      if(n===4&&i===3){
        for(const side of [-1,1]){
          hedge(side*15.94,670.1,4.38,5.04,.73,0x693441,-.14*side);
          hedge(side*11.33,669,1.09,3.16,.48,0x698e39,-.1*side);
          hedge(side*21.58,671.2,1.08,7.38,.78,0x426738);
        }
        continue;
      }
      if(!close&&!(n===4&&i===2)){
        item('花园草坪',0,.169,z,4.16,.058,depth,0x839745);
        for(const dir of [-1,1])edging(dir*2.1,z,.18,depth);
        hedge(0,z,2.94,depth-1.32,.48,0x658038,0,true);
      }
      if(n===4&&i===2)hedge(0,655.48,2.94,16.51,.48,0x658038,0,true);
      for(const side of [-1,1]){
        const dx=close?1.9:0;
        item('花园草坪',side*19.14,.17,z,26.2,.058,depth,0x83954a);
        for(const u of [6.08,32.24])edging(u*side,z,.159,depth);
        for(const k of [-1,1])edging(19.14*side,z+k*depth*.5,26.27,.18);
        const len=depth-(close?2.6:1.6);
        const bend=side*(close?-.22*sign:.046*Math.cos(i*.9));
        hedge((14.9+dx)*side,z,4.72,len,.75,0x703640,bend);
        hedge((11.32+dx)*side,z,1.19,len,.52,0x68842f,bend);
        hedge((18.42+dx)*side,z,1.28,len,.47,0x3e693e,bend);
        hedge(22.8*side,z,1.08,depth-.85,.82,0x3c592c);
        if(!close){
          const x=side*7.72;
          item('中轴石径',x,.19,z,3.8,.039,7,stone);
          seat(x,z,side);
          for(const k of [-1,1])bollard(x,z+2.54*k);
        }
        // Small specimen trees within the plan's outer strip.
        if(i%2===0)tree(pt(27.6*side,.18,z),6.7+random()*1.9,i%4?0x6a943c:0x65904c);
      }
    }
    for(const side of [-1,1]){
      for(const x of [2.36,5.44])edging(side*x,mid,.12,d,slate);
      route(side*3.78,a+1,side*3.78,b-1);
      for(let j=0;j<32;j++){
        const t=(j+(side===1?32:0))*Math.PI/32;
        item('花园路缘',Math.sin(t)*13.31,.228,r+Math.cos(t)*13.31,1.34,.022,.14,bronze,yaw+t);
      }
    }
    // Grass instances read the same plan, including the central disc and seat pads.
    for(let j=Math.floor((a+792)*2);j<(b+807)*2;j++)for(let i=1750;i<1990;i++){
      const x=i*.5-899.75,z=j*.5-799.75,u=Math.abs(x*c-z*s-origin),v=x*s+z*c;
      if(u>33.2||v<a||v>b)continue;
      if(n===4&&v>663.28){grass[j*4096+i]=0;continue}
      const dist=Math.abs(((v-a)%l)-l/2);
      const turf=dist<l*.5-1.35&&Math.hypot(u,v-r)>13.69&&((u>6.38&&u<32&&!(u<9.94&&dist<3.83))||u<1.8&&Math.abs(v-r)>l);
      grass[j*4096+i]=turf?21:0;
    }
  }
  for(const spec of ranges)plaza(spec);
  southRotunda(ctx,f,paths);
  pavilionCourt(ctx,grass,paths,hedge);
}

export function drawAxis(g){
  g.save();g.rotate(-yaw);g.translate(origin,0);
  drawPavilion(g);
  for(const spec of ranges){
    const [a,b,n]=spec;
    g.fillStyle='#fffaec';g.fillRect(-33,a,66,b-a);
    for(let j=0;j<n;j++)for(const k of [-1,1]){
      const h=(b-a)/n,v=a+j*h+1;
      if(n===4&&j===3)continue;
      g.fillStyle='#819b65';g.fillRect(k*19-13,v,26,h-2);
      g.fillStyle='#955659';g.fillRect(k*15-2.2,v+1,4.4,h-4);
      g.fillStyle='#88a060';g.fillRect(-2,v,4,h-2);
    }
    if(n===4){
      g.fillStyle='#819b65';g.beginPath();g.moveTo(-32,664);g.lineTo(32,664);g.lineTo(32,682);
      g.quadraticCurveTo(0,719,-32,682);g.fill();
    }
    for(const r of n===4?[13,4]:[13,9,5]){
      g.beginPath();g.arc(0,ring(spec),r,0,2*Math.PI);g.fillStyle='#fff5df';g.fill();
      g.strokeStyle='#726558';g.lineWidth=1.6;g.stroke();
    }
  }
  g.restore();
}
