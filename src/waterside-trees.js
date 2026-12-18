import * as T from 'three';
import R from '@dimforge/rapier3d-compat';
import {shoreAt,coveLength} from './cove-line.js';
import {onTrail} from './lake-trails.js';
import {onCrossing} from './lake-bridge.js';
import {lightMode} from './web-bridge.js';
import {leavesGLSL} from './season.js';
import {windGLSL} from './wind.js';

const tau=2*Math.PI,V=(x,y,z)=>new T.Vector3(x,y,z);
const axis=V(0,1,0);
const radial=(a,r,y)=>V(Math.cos(a)*r,y,Math.sin(a)*r);

// Four botanical sprays. The first tile hangs from the tip, the others
// grow from the bottom. Colour, canopy shade and wetness live on the mesh.
function sprays(rand){
  const canvas=document.createElement('canvas');
  const n=lightMode?512:1024;canvas.width=canvas.height=n;
  const g=canvas.getContext('2d');g.scale(n/1024,n/1024);
  function stroke(a,b,c,width,tint){
    g.strokeStyle=tint;g.lineWidth=width;g.beginPath();g.moveTo(...a);g.quadraticCurveTo(...b,...c);g.stroke();
  }
  function leaf(x,y,d,h,w,s,tip){
    g.save();g.translate(x,y);g.rotate(-d);
    g.fillStyle='rgb('+Math.round(s*.95)+','+s+','+Math.round(s*.825)+')';
    g.beginPath();g.moveTo(0,0);
    g.bezierCurveTo(w,.31*h,w*.54,.72*h,tip,h);
    g.quadraticCurveTo(-w*.85,h*.44,0,0);g.fill();
    stroke([0,0],[-.03*w,.51*h],[tip*.641,.81*h],.68,'rgba(245,255,184,.55)');
    g.restore();
  }
  for(let tile=0;tile<4;tile++){
    g.save();g.translate((tile&1)*512,(tile>>1)*512);
    g.beginPath();g.rect(5,5,502,502);g.clip();
    if(tile===0){
      for(let i=0;i<15;i++){
        let x=250+rand()*46,y=7;
        const endX=88+336*rand(),h=251+rand()*219,kink=56*rand()-28;
        const count=Math.floor(21+13*rand());
        for(let j=1;j<=count;j++){
          const t=j/count;
          const u=260+(endX-260)*(1-(1-t)**2)+kink*Math.sin(t*5),v=11+h*t;
          stroke([x,y],[(x+u)/2+1,(y+v)/2],[u,v],2.4-1.53*t,'#94763e');
          x=u;y=v;
          const a=(j%2?-1:1)*(.16+.91*rand()-.1*t);
          leaf(x,y,a,32+47*rand(),3.4+rand()*5.5,Math.floor(142+113*rand()),(rand()-.5)*13);
        }
      }
    }else{
      g.translate(256,507);g.scale(1,-1);
      if(tile===3){
        for(let i=0;i<86;i++){
          const direction=rand()-.5,u=direction*447,h=165+rand()*(309-255*Math.abs(direction));
          const x=direction*148+37*rand()-18;
          const shade=141+Math.floor(113*rand());
          g.fillStyle='rgb('+shade+','+shade+','+Math.round(.84*shade)+')';
          g.beginPath();g.moveTo(x-4,1);g.quadraticCurveTo((x+u)*.54,h*.84,u,h);
          g.quadraticCurveTo((x+u)*.57+15,h*.84,x+4,1);g.closePath();g.fill();
          if(i%6===3){
            for(let j=0;j<9;j++)leaf(u-j*.61,h+j*4,.78*(j%2?-1:1),14,2.8,250,1);
          }
        }
      }else{
        for(let i=0;i<24;i++){
          const u=(rand()-.5)*383,h=246+184*rand()-Math.abs(u)*.42;
          const start=rand()*37-18,k=u*(.29+.17*rand());
          stroke([start,0],[k,242],[u,h],2.5,'#7d6a46');
          for(let j=0;j<19;j++){
            const t=(j+rand())/20;
            const x=start*(1-t)**2+2*(1-t)*t*k+u*t*t,y=484*t*(1-t)+h*t*t;
            const side=j%2?1:-1;
            const a=side*(.47+rand()*1.16)+u*.002;
            leaf(x,y,a,(tile===1?44:24)*(1+rand()*.9),tile===1?21:13,
              Math.min(255,Math.floor(111+rand()*106+t*52)),rand()*9-6);
          }
        }
      }
    }
    g.restore();
  }
  const map=new T.CanvasTexture(canvas);
  map.name='垂柳 · 小叶女贞 · 地被';map.anisotropy=4;
  return map;
}

function foliage(light,rand){
  const atlas=sprays(rand);
  const mat=new T.MeshLambertMaterial({map:atlas,alphaTest:.312,side:T.DoubleSide,vertexColors:true,alphaToCoverage:true});
  const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:atlas,side:T.DoubleSide,alphaTest:.412});
  for(const m of [mat,depth]){
    m.customProgramCacheKey=()=>m===mat?'waterside-spray':'waterside-shade';
    m.onBeforeCompile=s=>{
      Object.assign(s.uniforms,light);
      s.vertexShader=`
        attribute vec2 spring;
        varying vec3 leafWorld;
        uniform float t,wet;
        ${windGLSL}
      `+s.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        float w=gust(position.xz,t);
        float a=.113*sin(t*3.25+position.x*3.41-position.y*2.17);
        float movement=spring.x*(.187+.112*wet)*(w+a+.235);
        transformed+=vec3(.882,-.177*w,.44)*movement;
        leafWorld=transformed;
      `);
      if(m===depth)return;
      s.fragmentShader=`
        varying vec3 leafWorld;
        uniform float day,golden,wet,overcast;
        uniform vec3 solar;
        ${leavesGLSL}
      `+s.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        float top=smoothstep(-.18,6.41,leafWorld.y);
        float high=smoothstep(.06,.79,leafWorld.y);
        vec3 base=diffuseColor.rgb;
        float species=groves(leafWorld.xz*.268);
        diffuseColor.rgb=mix(seasonalGrass(base),seasonalLeaf(base,species),top);
        float facing=dot(normalize(leafWorld-cameraPosition),solar);
        float lit=(1.-.77*overcast)*smoothstep(.026,.31,solar.y);
        float rim=pow(max(0.,facing),3.)*lit;
        diffuseColor.rgb*=(.65+.32*high+.13*top)*(1.-wet*.23);
        vec3 scattering=diffuseColor.rgb*vec3(1.46,1.27,.38);
        totalEmissiveRadiance+=scattering*(.11*day+rim*(.31+.61*top)*(.92+.78*golden));
        if(snowPack>0.)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.657,.719,.789),snowPack*high*.49);
      `).replace('#include <normal_fragment_begin>',`
        #include <normal_fragment_begin>
        normal*=faceDirection;
      `);
    };
  }
  return {mat,depth};
}

function batch(){
  const pos=[],norm=[],uv=[],spring=[],col=[],idx=[];
  return {
    get count(){return pos.length/3},
    vertex(p,n,s,t,v,c,grade){
      pos.push(p.x,p.y,p.z);norm.push(n.x,n.y,n.z);
      uv.push(s,t);spring.push(v,0);
      col.push(c.r*grade,c.g*grade,c.b*grade);
    },
    face(a,b,c,d){idx.push(a,b,d,b,c,d)},
    bake(){
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      g.setAttribute('normal',new T.Float32BufferAttribute(norm,3));
      g.setAttribute('color',new T.Float32BufferAttribute(col,3));
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      g.setAttribute('spring',new T.Float32BufferAttribute(spring,2));
      g.setIndex(idx);g.computeBoundingSphere();return g;
    }
  };
}

// Arc sections follow the limb instead of rotating cards to face the viewer.
// Twigs hang freely, while fine grass is rooted at the first row of vertices.
function spray(geo,tile,base,angle,width,height,bow,tilt,bend,color,grade){
  const rows=tile===0?4:2,side=radial(angle+Math.PI*.5,1,0);
  const steps=geo.count;
  for(let i=0;i<=rows;i++){
    const t=i/rows;
    const axis=angle+tilt*(t-.47);
    const wing=radial(axis+Math.PI/2,width*.5,0);
    const lean=tile===0?bow*(.11*t+Math.sin(t*1.78)):bow*t*t;
    const q=base.clone().add(radial(angle,lean,height*t));
    for(const k of [-1,1]){
      const n=radial(angle,.51,tile===0?.48+.28*(1.-t):.71+.47*t).addScaledVector(side,k*.31).normalize();
      const p=q.clone().addScaledVector(wing,k);
      const s=(tile%2)*.5+.25+k*.247;
      const v=1.-(tile>>1)*.5-.003-.494*(tile===0?t:1-t);
      const gain=tile===0?.92+.34*t:.43+.72*t;
      geo.vertex(p,n,s,v,bend*(tile===0?.45+.71*t*t:t*t),color,grade*gain);
    }
    if(i){const k=steps+2*i;geo.face(k-2,k-1,k+1,k)}
  }
}

function willow(wood,crown,p,height,heading,rand){
  const scale=height/9;
  const bark=new T.Color(0x6a5340),leaf=new T.Color([0x98ad47,0x8f9e3c,0x98b551][Math.floor(3*rand())]);
  function limb(line,radii,n){
    const start=wood.count;
    let ref=V(1,0,0);
    for(let i=0;i<line.length;i++){
      const d=line[Math.min(line.length-1,i+1)].clone().sub(line[Math.max(0,i-1)]).normalize();
      const perp=d.clone().cross(ref).normalize();ref=perp.clone().cross(d);
      for(let j=0;j<n;j++){
        const a=tau*j/n;
        const ray=ref.clone().multiplyScalar(Math.cos(a)).addScaledVector(perp,Math.sin(a));
        const r=radii[i]*scale*(1+.083*Math.cos(5*a+.26*i));
        wood.vertex(line[i].clone().addScaledVector(ray,r),ray,j/n,i,0,bark,.62+.29*rand()+.207*ray.y);
        if(i){
          const k=start+n*(i-1);
          wood.face(k+j,k+(j+1)%n,k+n+(j+1)%n,k+n+j);
        }
      }
    }
  }
  const fork=p.clone().addScaledVector(radial(heading,.42,2.41),scale);
  limb([p.clone().addScaledVector(axis,-.13),p.clone().addScaledVector(axis,.18),p.clone().addScaledVector(radial(heading,.061,.84),scale),
    p.clone().addScaledVector(radial(heading,.143,1.74),scale),fork],[.676,.428,.296,.269,.308],10);
  for(let i=0;i<6;i++){
    const a=heading+i*2.4;
    limb([p.clone().addScaledVector(radial(a,.97,-.096),scale),p.clone().addScaledVector(radial(a,.31,.085),scale),
      p.clone().addScaledVector(axis,.873*scale)],[.063,.168,.126],5);
  }
  const limbs=lightMode?6:8;
  for(let i=0;i<limbs;i++){
    const angle=heading+i*2.399963;
    const spread=(i===limbs-1?.104:1.6+rand()*1.01)*scale;
    const knee=fork.clone().add(radial(angle+.14,spread*.58,(1.55+.98*rand())*scale));
    const elbow=knee.clone().add(radial(angle-.22,spread*.64,(.62+.65*rand())*scale));
    const rise=height*(i===limbs-1?1.:.661+.204*rand());
    const stem=elbow.clone().add(radial(angle+.04,.48*scale,p.y+rise-elbow.y));
    limb([fork.clone().addScaledVector(axis,-.167),knee,elbow,stem],[.147,.124,.074,.033],7);
    const boughs=lightMode?4:6;
    for(let j=0;j<boughs;j++){
      const a=angle+(j===boughs-1?Math.PI:(j%2?1:-1)*(.73+rand()*.855));
      const from=elbow.clone().lerp(stem,(j+rand())/boughs);
      const mid=from.clone().addScaledVector(radial(a,.773,.593+.31*rand()),scale);
      const tip=mid.clone().addScaledVector(radial(a+.19,.67+.53*rand(),-.22-rand()*.37),scale);
      limb([from,mid,tip],[.047,.026,.01],4);
      const brightness=.68+.46*rand();
      for(let k=0;k<(lightMode?4:6);k++){
        const a2=a+2.39996*k;
        const root=k<2?mid:tip;
        const q=root.clone().addScaledVector(radial(a2,.42*rand(),.32*rand()),scale);
        const drop=Math.min(1.38+2.97*rand(),(q.y-.46)/scale);
        spray(crown,0,q,a2,(1.023+.67*rand())*scale,-drop*scale,.17+.63*rand(),rand()*1.35-.667,1.46,leaf,brightness);
      }
      for(let k=0;k<3;k++)spray(crown,1,mid,a+k*2.395,(1.9+.46*rand())*scale,1.31*scale,
        1.1*scale,.51,.89,leaf,.89+rand()*.34);
    }
  }
}

export function thickets({scene,world,light,water,planting,random,report}){
  const {mat,depth}=foliage(light,random);
  const bark=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.91});
  bark.onBeforeCompile=s=>{
    s.fragmentShader='varying vec3 trunk;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float fibre=dot(trunk,vec3(51.2,1.95,67.1))+.64*sin(11.87*trunk.y);
      diffuseColor.rgb*=.984+(.139*cos(fibre)+.127*sin(fibre*2.78))*(1.-smoothstep(.62,3.,fwidth(fibre)));
    `);
    s.vertexShader='varying vec3 trunk;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntrunk=position;');
  };
  const groups=[];
  function install(chunk,kind,limit){
    if(!chunk.count)return;
    const woody=kind==='枝干',low=kind==='草丛';
    const part=new T.Mesh(chunk.bake(),woody?bark:mat);
    part.name=(woody?'垂柳 · ':'树冠 · 湖湾')+kind;
    part.receiveShadow=true;
    if(!woody)part.customDepthMaterial=depth;
    part.userData.mirrorSkip=low;
    part.visible=false;scene.add(part);
    groups.push({part,limit,woody,low});
  }
  const woods=batch(),trees=batch(),willows=[];
  // Group stems around inlets. Leave a view to the library from the west.
  for(const [d,depth,h] of [[12,2.39,9.62],[49,1.94,8.08],[74,2.29,9.41],[101,2.07,10.26],
    [117,1.84,8.21],[136,2.11,11.19],[173,1.83,9.05],[186,2.01,8.23],[209,2.21,9.43],
    [261,2.06,8.58],[281,2.38,10.62],[321,1.71,9.54],[349,2.18,8.96]]){
    const q=shoreAt(d);
    let base;
    for(const offset of [0,-1.72,1.76,-3.15,3.05]){
      const p=V(q.x+q.nx*depth+q.nz*offset,.012,q.z+q.nz*depth-q.nx*offset);
      if(onTrail(p.x,p.z,2.08)||onCrossing(p.x,p.z)||water.contains(p.x,p.z))continue;
      if(planting.trunks.some(([x,y,z])=>(x-p.x)**2+(z-p.z)**2<6.81))continue;
      base=p;break;
    }
    if(!base)continue;
    willow(woods,trees,base,h,Math.atan2(-q.nz,-q.nx),random);
    planting.shade(base.x,base.z,h*.71);
    world.createCollider(R.ColliderDesc.cylinder(1.17,.233*h/9).setTranslation(base.x,1.18,base.z));
    willows.push(base.toArray());
  }
  report.willows=willows;
  install(woods,'枝干',304);install(trees,'柳梢',318);
  const choices=[0x5e7f32,0x648337,0x829d3e,0x526c2d,0x728c38,0x436a37,0x9aa856];
  const blades=[0xb1b566,0x728536,0x9cae4a,0x768736,0xa6a959];
  let shrubCount=0,grassCount=0;
  for(let start=0;start<coveLength;start+=59){
    const brush=batch(),grass=batch();
    for(let d=start+2;d<Math.min(coveLength-1,start+59);d+=.57+random()*.81){
      if(Math.abs(d-239)<2.7||Math.abs(d-294)<3.4||Math.abs(d-81)<1.87||d>18&&d<46)continue;
      const {x,z,nx,nz}=shoreAt(d);
      const lush=Math.sin(.24*d-.57)*.37+.54+.26*Math.cos(.407*d)+.21*random();
      if(lush>.62){
        const delta=1.26+3.17*random(),u=x+nx*delta,v=z+nz*delta;
        if(!onTrail(u,v,2.635)&&!onCrossing(u,v)&&!water.contains(u,v)){
          const size=.62+random()**1.52*1.717;
          const base=V(u,-.077,v),tone=new T.Color(choices[Math.floor(random()*choices.length)]);
          planting.shade(u,v,size*1.56);
          const number=(lightMode?7:12)+Math.floor(size*5);
          for(let i=0;i<number;i++){
            const a=i*2.39996+random()*.21,r=random();
            const pivot=base.clone().add(radial(a,r*size*.42,0));
            const h=(1.029-.58*r*r)*(.685+.38*random());
            spray(brush,i%3===1?1:2,pivot,a,size*(.62+random()*.83),size*h,size*r*.27,.41,.47,tone,.77+.47*random());
          }
          shrubCount++;
        }
      }
      if(lush<.06)continue;
      const count=lightMode?3:7;
      for(let i=0;i<count;i++){
        const delta=.477+random()**2*1.49;
        const pivot=V(x+nx*delta,-.06,z+nz*delta);
        pivot.x+=random()*.64-.32;pivot.z+=random()*.64-.32;
        if(onTrail(pivot.x,pivot.z)||onCrossing(pivot.x,pivot.z))continue;
        const height=(.323+.581*random())*(.64+.51*lush);
        const tone=new T.Color(blades[Math.floor(random()*blades.length)]);
        spray(grass,3,pivot,2.39996*i,.671+random()*.517,height,.151,.57,.72,tone,.94+.26*random());
        grassCount++;
      }
    }
    install(brush,'灌木',171);
    install(grass,'草丛',71);
  }
  report.shrubs=shrubCount;report.tufts=grassCount;
  return (position,quality,travel)=>{
    const scale=(lightMode?.56:[.649,.847,1][quality])*travel;
    let n=0;
    for(const {part,limit,woody,low} of groups){
      const d=part.geometry.boundingSphere.distanceToPoint(position);
      part.visible=d<limit*scale;
      part.castShadow=quality>0&&!low&&d<(woody?116:81);
      if(part.visible)n+=part.geometry.index.count/3;
    }
    report.canopy=n;
  };
}
