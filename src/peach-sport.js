import {compact} from './web-bridge.js';
import {relocateIsland} from './peach-roundabout.js';
import {blueCourt,canopy,rangeColliders} from './range/plan.js';
import * as T from 'three';

// Floor plans visible in 1810–1813. The labels in the original export are
// retained; the large blue playing surface has no legible name in the photos.
export const renewedField=name=>['桃园北侧球场','桃园排球场','沙滩排球场'].includes(name);
export const inBlueCourt=(x,z)=>x>985&&x<1014.3&&z< -455.92&&z> -499.86;
export function sportTrees(p,ids,materials){
  if(ids.length%39)return;
  for(let j=0;j<ids.length;j+=39){
    if(materials[ids[j]][0]!=='Wood')continue;
    let x=0,z=0;
    for(let k=j;k<j+5;k++){x+=.2*p[3*k];z+=.2*p[3*k+2]}
    const replanted=relocateIsland(x,z);
    if(replanted){
      for(let k=j;k<j+39;k++){p[k*3]+=replanted[0]-x;p[k*3+2]+=replanted[1]-z}
      continue;
    }
    const stands=x>896&&x<923&&z<-208&&z>-342;
    if(!inBlueCourt(x,z)&&!stands)continue;
    const toZ=stands?-277.2:x>1007?-487.31:z<-480?-496.65:-459.52;
    for(let k=j;k<j+39;k++){
      p[3*k]+=(stands?890.679:1015.123)-x;p[3*k+2]+=toZ-z;
    }
  }
}

// A compact tile of pigment variation and edge wear. True court lines are
// drawn in metre coordinates below, never baked from an aerial photograph.
function deck(ctx,f,w,d,name,draw){
  const canvas=document.createElement('canvas');
  const scale=compact?.5:1;
  canvas.width=(w>70?2048:768)*scale;canvas.height=1024*scale;
  const g=canvas.getContext('2d');
  g.translate(canvas.width/2,canvas.height/2);g.scale(canvas.width/w,canvas.height/d);
  draw(g);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=6;
  const m=new T.MeshStandardMaterial({map,roughness:.841});
  m.onBeforeCompile=s=>{
    s.uniforms.wet=ctx.light.wet;
    const v='varying vec2 pitch;\n';
    s.vertexShader=v+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npitch=position.xz;');
    s.fragmentShader=v+`uniform float wet;
      float fleck(vec2 p){vec3 h=fract(p.xyx*vec3(.117,.127,.133));h+=dot(h,h.yzx+31.14);return fract((h.x+h.y)*h.z);}
      float fleckNoise(vec2 p){
        vec2 h=floor(p),q=smoothstep(0.,1.,fract(p));
        return mix(mix(fleck(h),fleck(h+vec2(1.,0.)),q.x),mix(fleck(h+vec2(0.,1.)),fleck(h+1.),q.x),q.y);
      }
    `+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float worn=.58*fleckNoise(pitch*.352)+.29*fleckNoise(pitch*.818)+.13*fleckNoise(pitch*3.19);
      float granule=fleck(floor(pitch*113.))-.51;
      float mark=length(vViewPosition);
      float dry=1.-smoothstep(13.,63.,mark);
      float peel=smoothstep(.625,.765,worn);
      float pale=fleckNoise(pitch*vec2(.21,.112));
      diffuseColor.rgb*=.908+.23*worn+.179*granule*dry-.267*peel-.194*wet;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.167,.171,.16),.396*peel);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.591,.586,.56),.053+.116*pale*pale);
    `);
  };
  const plane=new T.Mesh(new T.PlaneGeometry(w,d).rotateX(-Math.PI/2),m);
  plane.name=name;plane.receiveShadow=true;plane.position.copy(f.point(0,.282,0));
  plane.rotation.y=f.yaw;ctx.scene.add(plane);
  ctx.solidBox(f,0,.188,0,w,.19,d,name.includes('沙排')?'sand':'rubber');
}

export function peachFields(ctx){
  const {frame,put,solidBox}=ctx;
  const pale=0xe9ebe3,pole=0x446978,azure=0x497fa0;
  const colour=(f,u,y,v,w,h,d,c)=>put('体育钢架',f.point(u,y,v),f.yaw,w,h,d,c);
  const net=(f,u,v,w)=>{
    put('场地围网',f.point(u,2.03,v),f.yaw,w,1.06,1,0x465054);
    colour(f,u,2.534,v,w,.086,.067,pale);colour(f,u,1.532,v,w,.041,.058,pale);
    solidBox(f,u,1.779,v,w,.94,.058);
    for(const s of [-1,1]){
      const x=u+s*w*.5;
      colour(f,x,1.498,v,.102,2.491,.109,pale);
      colour(f,x,.996,v,.26,1.45,.26,azure);
      colour(f,x,.352,v,.422,.184,.446,pole);
      solidBox(f,x,1.404,v,.232,2.33,.232);
    }
  };
  for(const beach of [false,true]){
    const f=beach?frame(999,-421,.02):frame(934,-420,.02);
    const w=beach?28.46:96.43,d=beach?59.75:63.52,n=beach?1:7;
    deck(ctx,f,w,d,beach?'桃园 · 沙排':'桃园 · 双排场地',g=>{
      g.fillStyle=beach?'#d7b875':'#64b89d';g.fillRect(-w/2,-d/2,w,d);
      g.lineWidth=.104;g.strokeStyle=beach?'#d1ad72':'#32534c';g.strokeRect(-w/2+.12,-d/2+.12,w-.24,d-.24);
      g.fillStyle=beach?'#cca463':'#467369';g.fillRect(-w*.5,-.31,w,.62);
      for(const t of [-1,1])for(let i=0;i<n;i++){
        const u=(i-(n-1)*.5)*w/n,v=t*d/4,r=beach?4:4.5,l=beach?8:9;
        g.fillStyle=beach?'#dcc597':'#98b790';g.fillRect(u-r,v-l,r*2,l*2);
        g.strokeStyle=beach?'#ae8b60':'#f9f6d6';g.lineWidth=.097;
        g.strokeRect(u-r,v-l,r*2,l*2);
        if(!beach)for(const j of [-1,0,1]){g.beginPath();g.moveTo(u-r,v+j*3);g.lineTo(u+r,v+j*3);g.stroke()}
        net(f,u,v,r*2+1.114);
      }
    });
  }
  const f=frame(...blueCourt);
  const centre=15.49,wide=51.78,high=39.51,r=4.92;
  deck(ctx,f,125.94,41.61,'桃园 · 北侧蓝色场地',g=>{
    g.fillStyle='#92a4a9';g.fillRect(-63,-21,126,42);
    for(const x of [-48.5,-24.69]){
      g.fillStyle='#6d87b2';g.fillRect(x-10.14,-18.48,20.28,36.96);
      g.strokeStyle='#dcded5';g.lineWidth=.077;
      g.strokeRect(x-10.14,-18.48,20.28,36.96);g.strokeRect(x-10.14,0,20.28,18.48);
      g.beginPath();g.arc(x,0,3,0,2*Math.PI);g.stroke();
      for(const y of [-1,1]){
        g.beginPath();g.arc(x,18.48*y,5.54,y<0?0:Math.PI,y<0?Math.PI:Math.PI*2);g.stroke();
      }
    }
    g.fillStyle='#4080ac';g.fillRect(-11.83,-21,54.27,42);
    g.fillStyle='#77bbe3';g.beginPath();g.roundRect(centre-wide/2,-high/2,wide,high,r);g.fill();
    g.fillStyle='#d9ddcd';g.fillRect(-11.55,-21,.287,42);
    for(let j=0;j<14;j++){
      g.fillStyle=j%2?'#698fc1':'#a0abbb';
      g.fillRect(42.53,-20.29+2.89*j,20.113,2.912);
    }
  });
  // Low curved perimeter with two openings on the same axis as the paths.
  const pts=[];
  for(const [a,signX,signZ] of [[0,1,1],[1,-1,1],[2,-1,-1],[3,1,-1]]){
    const p=[centre+signX*(wide*.5-r),signZ*(high*.5-r)];
    for(let j=0;j<=9;j++){
      const t=(a+j/9)*Math.PI/2;
      pts.push([p[0]+r*Math.cos(t),p[1]+r*Math.sin(t)]);
    }
  }
  function rail([u,v],[a,b]){
    const w=Math.hypot(a-u,b-v),p=f.point((u+a)/2,0,(v+b)/2);
    const g=frame(p.x,p.z,f.yaw+Math.atan2(v-b,a-u));
    for(const [y,h,c] of [[.377,.173,azure],[.941,.981,0xf3f3ec],[1.45,.055,0x98b2bd]])
      colour(g,0,y,0,w+.048,h,.181,c);
    solidBox(g,0,.853,0,w+.033,1.132,.198);
    colour(g,-w*.5,.865,0,.094,1.21,.228,0xadc1c7);
  }
  pts.forEach((p,i)=>{
    const q=pts[(i+1)%pts.length];
    if(Math.abs(q[0]-p[0])>24){
      const s=Math.sign(q[0]-p[0]);
      rail(p,[centre-s*1.487,p[1]]);rail([centre+s*1.487,p[1]],q);
    }else rail(p,q);
  });
  for(const x of [-48.5,-24.69])for(const s of [-1,1]){
    for(const k of [-1,1]){
      colour(f,x+k*1.5,1.31,18.43*s,.091,2.089,.091,pale);
      colour(f,x+k*1.5,2.319,18.967*s,.078,.077,1.093,pale);
      solidBox(f,x+k*1.5,1.36,18.43*s,.121,2.176,.161);
    }
    colour(f,x,2.336,18.43*s,3.102,.084,.109,pale);
    put('场地围网',f.point(x,1.31,19.467*s),f.yaw,3.1,2.03,1,0xbccbc9);
    solidBox(f,x,1.31,19.467*s,3.08,2.03,.074);
  }
  // The white canopy shelters the firing line. Keep its centre bay open.
  for(const t of [-1,1])for(const u of [43.71,61.5]){
    colour(f,u,2.287,14.37+t*5.04,.137,4.11,.131,pole);
    solidBox(f,u,2.287,14.37+t*5.04,.143,4.11,.138);
    colour(f,u,4.398,14.37,.122,.218,10.739,metalGrey);
  }
  for(let j=0;j<8;j++){
    const k=j-3.5,q=new T.Quaternion().setFromEuler(new T.Euler(.044*k,f.yaw,0,'YXZ'));
    put('体育钢架',f.point(canopy,4.94-.0315*k*k,14.37+1.399*k),q,19.68,.142,1.466,j%2?pale:0xf7f5ee);
  }
  rangeColliders(ctx);
  ctx.scene.userData.peachFields={volleyball:14,sand:2,blue:f.point(centre,0,0).toArray()};
}
const metalGrey=0x899791;
