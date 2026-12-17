// Local metre coordinates on the triangulated edges of the two road meshes.
// One sheet serves both editions. The contours and relief have the same UVs.
import {compact,lightMode} from './web-bridge.js';
import * as T from 'three';

const unit=384,TAU=2*Math.PI;
function pavingMaps(rand){
  const surface=()=>{
    const c=document.createElement('canvas'),s=lightMode ? .25 : compact ? .5 : 1;
    c.width=4*unit*s;c.height=2*unit*s;
    const g=c.getContext('2d');g.scale(s,s);return g;
  };
  const albedo=surface(),relief=surface();
  function paint(id,fn){
    for(const [g,raised] of [[albedo,false],[relief,true]]){
      g.save();g.translate((id%4)*unit,(id>>2)*unit);g.beginPath();g.rect(0,0,unit,unit);g.clip();
      g.translate(unit/2,unit/2);fn(g,raised);g.restore();
    }
  }
  const circle=(g,r,x=0,y=0)=>{g.beginPath();g.arc(x,y,r,0,TAU)};
  const round=(g,x,y,w,h,r)=>{g.beginPath();g.roundRect(x-w*.5,y-h*.5,w,h,r);g.fill()};
  for(const mode of [0,1])paint(mode,(g,h)=>{
    g.fillStyle=h?'#2f2f2f':'#7d7160';g.fillRect(-192,-192,384,384);
    g.fillStyle=h?'#777':'#d0a05e';round(g,0,0,376,376,8);
    g.fillStyle=h?'#888':'#d8ac6e';round(g,0,-1,370,370,7);
    const ridge=(x,y,w,d)=>{
      g.fillStyle=h?'#9a9a9a':'#b08755';round(g,x+2,y+3,w+9,d+10,d/2+5);
      g.fillStyle=h?'#dedede':'#f4cf8e';round(g,x,y,w+4,d+4,d/2+2);
      g.fillStyle=h?'#fff':'#e6b977';round(g,x+1,y+2,w,d,d/2);
    };
    if(mode===0)for(let y=-135;y<=136;y+=90)ridge(0,y,308,33);
    else for(let x=-140;x<=141;x+=70)for(let y=-140;y<=141;y+=70)ridge(x,y,33,33);
  });
  for(const id of [2,3])paint(id,(g,h)=>{
    const disc=(r,color)=>{g.fillStyle=color;circle(g,r);g.fill()};
    const dark=h?'#242424':'#202423',steel=h?'#777':'#414442',edge=h?'#ddd':'#777268';
    disc(189,dark);disc(185,edge);disc(181,steel);disc(172,dark);disc(165,edge);disc(162,steel);
    g.save();
    for(let i=0;i<48;i++){
      g.rotate(TAU/48);g.fillStyle=dark;g.fillRect(-1,174,3,6);
      if(i%8!==0)continue;
      g.fillStyle=edge;circle(g,4,0,177);g.fill();
    }
    g.restore();
    circle(g,159);g.clip();
    for(let i=-7;i<=7;i++)for(let j=-7;j<=7;j++){
      const x=i*24,y=j*24;
      if(x*x+y*y<80*80)continue;
      g.save();g.translate(x,y);g.rotate((i+j)%2?-.74:.74);
      g.fillStyle=dark;round(g,1,2,19,8,4);g.fillStyle=edge;round(g,0,0,18,7,2);g.restore();
    }
    disc(73,dark);disc(69,edge);disc(65,steel);
    g.fillStyle=edge;g.textAlign='center';g.textBaseline='middle';g.font='bold 39px "PingFang SC",sans-serif';
    g.fillText(id===2?'雨 水':'给 水',0,1);
    g.font='600 12px serif';g.fillText('S  E  U',0,37);
    for(const m of [-1,1]){
      g.fillStyle=dark;round(g,0,132*m,32,10,4);
      g.fillStyle=edge;g.fillRect(-22,128*m-2,44,3);
    }
  });
  // Road thermoplastic, with a stippled edge instead of a floating sign.
  for(let id=4;id<=6;id++)paint(id,(g,h)=>{
    g.fillStyle=h?'#999':id===5?'#f8d799':'#f6f1da';
    g.strokeStyle=g.fillStyle;g.lineWidth=21;g.lineCap='round';g.lineJoin='round';
    if(id===4){
      g.beginPath();g.moveTo(-176,-12);g.lineTo(68,-12);g.lineTo(49,-55);g.lineTo(176,0);g.lineTo(49,55);g.lineTo(68,12);g.lineTo(-176,12);g.fill();
    }else if(id===5){
      for(let k=-1;k<=1;k++){g.beginPath();g.moveTo(88*k-24,-154);g.lineTo(88*k+30,0);g.lineTo(88*k-24,154);g.stroke()}
    }else{
      g.lineWidth=13;g.strokeRect(-168,-168,336,336);
      g.font='bold 249px Helvetica,sans-serif';g.textAlign='center';g.fillText('P',0,87);
    }
  });
  paint(7,(g,h)=>{
    g.fillStyle=h?'#404040':'#817462';g.fillRect(-192,-192,384,384);
    g.fillStyle=h?'#888':'#d5cec1';round(g,0,0,381,379,5);
    g.fillStyle=h?'#bcbcbc':'#c9c1b2';round(g,0,0,374,373,3);
    for(let x=-160;x<169;x+=20){g.fillStyle=h?'#999':'#b5ac9c';g.fillRect(x,-180,2,360)}
  });
  const pixels=albedo.canvas.width/4;
  const data=albedo.getImageData(0,0,pixels*4,pixels*2);
  for(let i=0;i<data.data.length;i+=4){
    if(data.data[i+3]<4)continue;
    let k=(rand()-.5)*20+(rand()-.5)*13;
    if(i>=pixels*pixels*16&&i%(pixels*16)<pixels*12&&rand()<.046)data.data[i+3]=0;
    for(let j=0;j<3;j++)data.data[i+j]+=k;
  }
  albedo.putImageData(data,0,0);
  const map=new T.CanvasTexture(albedo.canvas),bumpMap=new T.CanvasTexture(relief.canvas);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;bumpMap.anisotropy=4;
  return {map,bumpMap};
}

export function streetSurface({scene,level,light,stats},road,crossings){
  let seed=120531;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const cells=new Map(),marks=stats.paving={guides:0,caps:0,arrows:0,bays:0};
  const mat=new T.MeshStandardMaterial({...pavingMaps(rand),roughness:.76,bumpScale:.004,
    vertexColors:true,alphaTest:.47,polygonOffset:true,polygonOffsetFactor:-.42,polygonOffsetUnits:-1});
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{wet:light.wet,day:light.day,districtMap:light.districtMap});
    s.vertexShader='varying vec3 kerb;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nkerb=position;');
    // Negative U measures repeated 31 cm slabs. Supply the unwrapped
    // derivatives so mip selection is identical at every expansion joint.
    const sample=`
      vec4 slab(sampler2D sheet,vec2 p){
        vec2 repeatUV=vec2(p.x<0.?(.004+.992*fract(-4.*p.x))*.25:p.x,p.y);
        return textureGrad(sheet,repeatUV,dFdx(p),dFdy(p));
      }
    `;
    const bump=T.ShaderChunk.bumpmap_pars_fragment.replaceAll('texture2D( bumpMap,','slab( bumpMap,');
    s.fragmentShader=sample+'varying vec3 kerb; uniform float wet,day;uniform sampler2D districtMap;\n'+s.fragmentShader
    .replace('#include <map_fragment>',T.ShaderChunk.map_fragment.replace('texture2D( map,','slab( map,'))
    .replace('#include <bumpmap_pars_fragment>',bump)
    .replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 coord=(kerb.xz+vec2(870.,880.))/2048.;
      vec3 glow=texture2D(districtMap,vec2(coord.x,1.-coord.y)).rgb;
      diffuseColor.rgb*=1.-wet*.29;
      totalEmissiveRadiance+=glow*diffuseColor.rgb*(1.-day)*vec3(.55,.41,.25);
    `).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor-=.41*wet;');
  };
  function stamp(f,id,u,y,v,w,d=w,turn=0,reps=1){
    const p=f.point(u,y,v),key=Math.floor(p.x/62)*2048+Math.floor(p.z/62);
    let cell=cells.get(key);if(!cell)cells.set(key,cell={positions:[],uv:[],color:[],tri:[]});
    const {positions,uv,color,tri}=cell,i=positions.length/3;
    const c=Math.cos(f.yaw+turn),s=Math.sin(f.yaw+turn),tone=.86+rand()*.18;
    for(const [a,b] of [[0,0],[0,1],[1,1],[1,0]]){
      const x=w*(a-.5),z=d*(b-.5);
      positions.push(p.x+c*x+s*z,y,p.z-s*x+c*z);
      uv.push(reps>1?-(1+a*reps)*.25:((id%4)+.004+a*.992)*.25,1-((id>>2)+.004+b*.992)*.5);
      color.push(tone,tone,tone);
    }
    tri.push(i,i+1,i+2,i,i+2,i+3);
  }
  function kerb(f,a,b,y,main,median){
    if(b-a<4.1||median)return;
    const transverse=[];
    for(const [x,z] of crossings){
      const ctr=f.point(0,0,0),s=Math.sin(f.yaw),c=Math.cos(f.yaw);
      const u=(x-ctr.x)*c-(z-ctr.z)*s,v=(x-ctr.x)*s+(z-ctr.z)*c;
      if(Math.abs(v)<13.5&&u>a-1.9&&u<b+1.9)transverse.push(u);
    }
    const atCross=(u,d)=>transverse.some(v=>Math.abs(u-v)<d);
    if(main&&b-a>=6.45){
      const n=Math.round((b-a-1.55)/.31),stride=(b-a-1.55)/n;
      const run=(l,r)=>{
        if(r-l<12)return;
        for(let i=l;i<r;){
          const u=a+.775+(i+.5)*stride;
          const pad=i-l<2||r-i<3||atCross(u,1.57);
          let span=1;
          while(!pad&&i+span<r-2&&span<39&&!atCross(u+span*stride,1.57))span++;
          stamp(f,pad?1:0,u+(span-1)*stride*.5,.126,-.921,stride*span,.325,0,span);
          if(pad&&atCross(u,1.57)){
            stamp(f,1,u,.126,-.593,stride,.325);
            stamp(f,1,u,.126,-1.249,stride,.325);
          }
          i+=span;marks.guides+=span;
        }
      };
      let start=-1;
      // Validate the actual paving under the strip, including on split lanes.
      // Exclude grass, pedestrian intersections, crossing road decks and water.
      for(let i=0;i<n;i+=6){
        const p=f.point(a+.775+(i+Math.min(6,n-i)*.5)*stride,0,-.921);
        if(!road(p)&&Math.abs(level(p)-.12)<.003){if(start<0)start=i}
        else if(start>=0){run(start,i);start=-1}
      }
      if(start>=0)run(start,n);
    }
    for(let u=a+Math.min(9.8,(b-a)*.38);u<b-3.6;u+=34.51){
      const v=main?2.59:1.35;
      if(atCross(u,2.81)||Math.abs(level(f.point(u,0,v))-y)>.003)continue;
      stamp(f,2,u,y+.006,v,.791,.791,rand()-.5);marks.caps++;
      if(main&&u+1.61<b&&!atCross(u+1.24,2.05)){
        stamp(f,3,u+1.24,y+.006,1.63,.409,.409,.16);marks.caps++;
      }
    }
    if(main&&b-a>27){
      for(let u=a+16;u<b-7;u+=46){
        if(atCross(u,3.9)||Math.abs(level(f.point(u,0,3.57))-y)>.003)continue;
        stamp(f,4,u,y+.008,3.57,4.86,2.25,Math.PI);marks.arrows++;
      }
    }
  }
  const batches=[];
  function finish(){
    for(const {positions,uv,color,tri} of cells.values()){
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
      geo.setAttribute('color',new T.Float32BufferAttribute(color,3));
      geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      geo.setIndex(tri);geo.computeVertexNormals();geo.computeBoundingSphere();
      const mesh=new T.Mesh(geo,mat);mesh.name='街道 · 导盲砖与铸铁井盖';
      mesh.receiveShadow=true;scene.add(mesh);batches.push(mesh);
    }
    cells.clear();
    marks.batches=batches.length;
    marks.quads=batches.reduce((n,b)=>n+b.geometry.index.count/6,0);
    return (position,q)=>{
      const d=[38,75,120][q];
      for(const mesh of batches)mesh.visible=mesh.geometry.boundingSphere.distanceToPoint(position)<d;
    };
  }
  return {kerb,stamp,finish};
}
