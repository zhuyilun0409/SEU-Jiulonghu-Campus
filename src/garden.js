import {addPitchLights} from './lawn/light.js';
import {compact,lightMode} from './web-bridge.js';
import {leavesGLSL} from './season.js';
import {footwayOffset} from './footway-plan.js';
import {sportTrees} from './peach-sport.js';
import {fitTrailTrees} from './lake-trails.js';
import {oldCrossing} from './lake-bridge.js';
import {replacementMask,keepOtherTrees,clearedTrunk} from './shore-planting.js';
import {landscapeGLSL} from './landscape-light.js';
import * as T from 'three';
import {lampGrid} from './night.js';
import {storeLawn} from './lawn-profile.js';
import {district} from './district.js';
import {windGLSL} from './wind.js';
import {sprayTexture} from './planting.js';
import {clearGateTrees} from './gates.js';

function canvas(size){
  const el=document.createElement('canvas');
  el.width=el.height=size;
  return el.getContext('2d');
}

// The solid part of a crown is still visible behind the animated sprays.
// Wrap strokes at tile edges so the underlayer has no vertical/horizontal seams.
function canopyTexture(random){
  const s=512,c=canvas(s);
  c.fillStyle='#404136';c.fillRect(0,0,s,s);
  for(let i=0;i<5600;i++){
    const x=random()*s,y=random()*s,a=random()*Math.PI;
    const w=5+random()*8;
    c.fillStyle='hsl(74 10% '+(31+random()*65)+'%)';
    c.beginPath();
    for(let u=x>s-13?x-s:x;u<s+13;u+=s){
      for(let v=y>s-13?y-s:y;v<s+13;v+=s){
        c.moveTo(u+w*Math.cos(a),v+w*Math.sin(a));
        c.ellipse(u,v,w,w*.39,a,0,Math.PI*2);
      }
    }
    c.fill();
  }
  const texture=new T.CanvasTexture(c.canvas);
  texture.wrapS=texture.wrapT=T.RepeatWrapping;
  return texture;
}

export const canopyGLSL=`
  uniform sampler2D crownMap;
  vec3 leafLayer(vec3 p){
    vec3 a=texture2D(crownMap,vec2(p.x+.48*p.z,p.y-.37*p.z)*.23).rgb;
    vec3 b=texture2D(crownMap,vec2(p.z-.56*p.y,p.x+.24*p.y)*.29).rgb;
    return .27+.68*a+.48*b;
  }
`;

// Each forest tree in this export has two pentagonal trunk rings and 29 crown
// vertices. Scatter before shrinking the core so the outer silhouette stays porous.
function shapeGrove(p,ids,materials,trunks,styles,reserved){
  const stride=39;
  if(ids.length%stride)return;
  for(let start=0;start<ids.length;start+=stride){
    if(materials[ids[start]][0]!=='Wood'||materials[ids[start+9]][0]!=='Wood')continue;
    let x=0,z=0;
    for(let i=start;i<start+5;i++){x+=p[i*3]/5;z+=p[i*3+2]/5}
    const h=p[start*3+16],base=p[start*3+1];
    let r=0,top=h;
    for(let j=start+10;j<start+39;j++){
      top=Math.max(top,p[j*3+1]);
      r=Math.max(r,Math.hypot(p[j*3]-x,p[j*3+2]-z));
    }
    const tint=new T.Color().fromArray(styles[ids[start+10]].col.map(c=>c/255));
    if(reserved?.[start]!==clearedTrunk&&top>base+2&&r>.8)trunks.push([x,base,z,top-base,r,tint,.67*Math.hypot(p[start*3]-x,p[start*3+2]-z)]);
    for(let j=0;j<stride;j++){
      const k=(start+j)*3,phase=x*.74+z*1.33+j*2.4;
      const shrink=j<10?.67:.604+.136*Math.cos(phase);
      p[k]=x+(p[k]-x)*shrink;
      p[k+2]=z+(p[k+2]-z)*shrink;
      if(j>=10)p[k+1]=h+(p[k+1]-h)*.722+.24*Math.sin(phase);
    }
  }
}

export function garden(scene,light,random){
  const streets=district(light);
  const cells=new Map(),lamps=[],posts=[],trunks=[];
  const lit=canvas(1024);
  storeLawn(lit);
  const glow=new T.CanvasTexture(lit.canvas);
  light.lampMap={value:glow};
  light.crownMap={value:canopyTexture(random)};
  // Keep the RNG in sync across editions. Thinning just the close-up
  // leaf sprites avoids allocating off-screen detail for every tree.
  let sprigIndex=0;
  function sprig(x,y,z,size,r,g,b){
    if(lightMode)return;
    if(compact&&sprigIndex++%3){random();return}
    const key=Math.floor(x/48)+':'+Math.floor(z/48);
    if(!cells.has(key))cells.set(key,[]);
    cells.get(key).push(x,y,z,compact?size*1.12:size,r,g,b,random()*6.28);
  }
  function lamp(x,y,z,bridge){
    if(bridge)posts.push([x,y,z]);
    lamps.push(x,y,z,bridge?.62:1);
    const radius=bridge?4:12;
    const grad=lit.createRadialGradient(0,0,0,0,0,radius);
    grad.addColorStop(0,'red');grad.addColorStop(.44,'#600');grad.addColorStop(1,'black');
    lit.save();
    lit.translate((x+820)*.98,(z+540)*.98);
    lit.globalCompositeOperation='lighter';
    lit.fillStyle=grad;
    lit.fillRect(-radius,-radius,radius*2,radius*2);
    lit.restore();
  }
  // Scatter on each crown face, rather than connecting consecutive export
  // vertices (which can belong to different branches or different trees).
  function crown(p,ids,styles,materials,index,mask){
    const a=new T.Vector3(),ab=a.clone(),ac=a.clone(),cross=a.clone(),q=a.clone();
    for(let i=0;i<index.length;i+=3){
      const id=ids[index[i]];
      if(styles[id].k!==6)continue;
      a.fromArray(p,index[i]*3);
      ab.fromArray(p,index[i+1]*3).sub(a);
      ac.fromArray(p,index[i+2]*3).sub(a);
      const area=cross.crossVectors(ab,ac).length()*.5;
      const n=Math.min(5,Math.floor(.34*area+random()));
      const [r,g,b]=styles[id].col.map(c=>c/255);
      for(let j=0;j<n;j++){
        const u=Math.sqrt(random()),v=random()*u;
        q.copy(a).addScaledVector(ab,u-v).addScaledVector(ac,v);
        const tint=.6+random()*.58;
        if(mask?.[index[i]]){random();continue}
        sprig(q.x,q.y,q.z,1.86+random()*1.22,r*tint,g*tint,b*tint);
      }
    }
  }
  function sample(name,category,p,ids,styles,materials,index,fronts){
    // Align the entire existing tree, including all leaf anchors, rather than
    // letting a trunk grow through the paved approach or a new planter.
    if(category===9&&ids.length%39===0){
      for(let i=0;i<ids.length;i+=39){
        if(materials[ids[i]][0]!=='Wood')continue;
        let x=0,z=0;
        for(let j=0;j<5;j++){x+=p[(i+j)*3]/5;z+=p[(i+j)*3+2]/5}
        const shift=footwayOffset(x,z);
        if(shift){
          for(let j=i;j<i+39;j++)p[j*3]+=shift;
          x+=shift;
        }
        for(const {frame:f,name,kind} of fronts){
          const dx=x-f.center.x,dz=z-f.center.z;
          if(Math.abs(dx)>31||Math.abs(dz)>31)continue;
          const u=dx*f.axis.x+dz*f.axis.z,v=dx*f.normal.x+dz*f.normal.z;
          const big=name==='纪忠楼',plum=name==='梅园食堂';
          if(name==='橘园食堂'&&v>.02&&v<18&&Math.abs(u)<14){
            const move=(u<0?-1:1)*(14.2+.32*v)-u;
            for(let j=i;j<i+39;j++){p[j*3]+=move*f.axis.x;p[j*3+2]+=move*f.axis.z}
            break;
          }
          if(v<.1||v>(big?26:plum?17:12))continue;
          if(/^教学楼/.test(name)){
            // Keep the porch and its approach clear. Blossom trees and
            // the court planting are separate geometry and stay in place.
            if(Math.abs(u)<4.1&&v<11.5){
              const shift=(u<0?-1:1)*8.83-u;
              for(let j=i;j<i+39;j++){p[j*3]+=shift*f.axis.x;p[j*3+2]+=shift*f.axis.z}
            }
            continue;
          }
          if(kind==='public'&&!plum)continue;
          const alley=Math.abs(u)<(big?5:3.74);
          const bed=big&&Math.abs(u)<11&&v>20||plum&&Math.abs(u)<20&&v<12;
          if(!alley&&!bed)continue;
          const target=(u<0?-1:1)*(big?(v>20?11.52:10.81):plum?21.4:9.55);
          for(let j=i;j<i+39;j++){
            p[j*3]+=(target-u)*f.axis.x;
            p[j*3+2]+=(target-u)*f.axis.z;
          }
          break;
        }
      }
    }
    if(name==='图书馆 · 双段台阶与石砌花台'||category!==9&&category!==12&&!name.includes('跨水桥梁'))return;
    let reserved;
    if(category===9){
      clearGateTrees(p,ids,materials);
      fitTrailTrees(p,ids,materials);
      sportTrees(p,ids,materials);
      reserved=replacementMask(p,ids,materials);
      if(!lightMode)crown(p,ids,styles,materials,index,reserved);
    }
    const bridge=name.includes('跨水桥梁'),plaza=name.includes('南广场');
    let n=0,cx=0,cy=0,cz=0,trunk=0;
    for(let i=0;i<ids.length;i++){
      const [label]=materials[ids[i]],x=p[3*i],y=p[3*i+1],z=p[3*i+2];
      if(!plaza&&(category===9&&label==='Wood'||label==='精修 · 树干')&&trunk++%(category===9?10:16)===0&&reserved?.[i]!==clearedTrunk)streets.shade(x,z,6);
      if(!plaza&&styles[ids[i]].k===6&&y>.4){
        const col=styles[ids[i]].col;
        if(reserved?.[i]){random();random()}
        else if(category===9||random()<.26)sprig(x,y,z,(category===9?2.52:.78)*(.68+random()*.5),col[0]/255,col[1]/255,col[2]/255);
      }
      // Group the exported vertices of a stone post or the lantern on a lamp pole.
      if(!(bridge&&label==='Stone'||plaza&&label==='精修 · 门灯'))continue;
      cx+=x;cy+=y;cz+=z;n++;
      const stride=bridge?8:20;
      if(n%stride===0){
        if(!bridge||n%32===8&&!oldCrossing(cx/stride,cz/stride))lamp(cx/stride,bridge?y+.245:cy/stride,cz/stride,bridge);
        cx=cy=cz=0;
      }
    }
    if(category===9)shapeGrove(p,ids,materials,trunks,styles,reserved);
    return keepOtherTrees(index,reserved);
  }
  function finish(world,roadTest){
    const roadLights=streets.finish(scene,world,lamps,roadTest);
    addPitchLights(lamps);
    lampGrid(light,lamps,scene);
    const leaves=new T.ShaderMaterial({
      uniforms:{...light,atlas:{value:sprayTexture(random)},limit:{value:65}},
      vertexShader:`
        attribute vec4 anchor;
        attribute vec4 tint;
        varying vec3 vColor;
        varying vec2 vUv;
        ${leavesGLSL}
        uniform float t,limit,day,wet,overcast,golden;uniform vec3 solar;
        ${windGLSL}
        ${landscapeGLSL}
        void main(){
          vec3 p=anchor.xyz;
          float wind=gust(p.xz,t)+sin(p.x*.53+p.y+p.z*.38+t*3.1)*.57;
          p+=bendTree(p,t,wet);
          float a=tint.w+wind*.08;
          mat2 spin=mat2(cos(a),sin(a),-sin(a),cos(a));
          float fade=1.-smoothstep(limit*.65,limit,distance(p,cameraPosition));
          vec4 mv=viewMatrix*vec4(p,1.);
          mv.xy+=(spin*position.xy+vec2(wind*(.044+.036*wet),0.))*anchor.w*fade;
          gl_Position=projectionMatrix*mv;
          vec3 leafColor=seasonalLeaf(tint.rgb,groves(p.xz));
          if(season==4.)leafColor=mix(leafColor,vec3(.502,.569,.632),smoothstep(3.,12.,p.y)*snowPack*.53);
          vColor=leafColor*(.48+smoothstep(2.,10.,p.y)*.64)*mix(vec3(.082,.128,.21),vec3(.98,1.04,1.09),day)*(1.-wet*.28);
          if(day<.999&&fade>.01)vColor+=gardenLux(p)*(tint.rgb+.027)*(.91*(1.-day));
          float intoLight=max(0.,dot(normalize(p-cameraPosition),solar));
          float height=smoothstep(1.1,8.4,p.y);
          float rim=pow(intoLight,5.)*smoothstep(.0,.13,solar.y)*(1.-overcast);
          vColor+=leafColor*vec3(1.71,1.14,.27)*rim*(.27+.73*height)*(.79+.76*golden)*(.87+.29*wind);
          vUv=uv;
        }`,
      fragmentShader:`
        uniform sampler2D atlas;
        varying vec3 vColor;
        varying vec2 vUv;
        void main(){
          vec4 leaf=texture2D(atlas,vUv);
          if(leaf.a<.36)discard;
          gl_FragColor=vec4(vColor*leaf.rgb,1.);
          #include <colorspace_fragment>
        }`
    });
    const batches=[];
    const plane=new T.PlaneGeometry();
    const point=new T.Vector3();
    for(const list of cells.values()){
      const geom=new T.InstancedBufferGeometry();
      geom.index=plane.index;
      geom.attributes={...plane.attributes};
      const buf=new T.InstancedInterleavedBuffer(new Float32Array(list),8);
      geom.setAttribute('anchor',new T.InterleavedBufferAttribute(buf,4,0));
      geom.setAttribute('tint',new T.InterleavedBufferAttribute(buf,4,4));
      geom.instanceCount=list.length/8;
      geom.boundingSphere=new T.Sphere().setFromPoints([new T.Vector3().fromArray(list)]);
      for(let i=8;i<list.length;i+=8)geom.boundingSphere.expandByPoint(point.fromArray(list,i));
      geom.boundingSphere.radius+=2;
      const mesh=new T.Mesh(geom,leaves);
      mesh.name='近景 · 枝叶';
      scene.add(mesh);batches.push(mesh);
    }
    cells.clear();

    const bronze=new T.MeshStandardMaterial({color:0x61422c});
    const glass=new T.MeshStandardMaterial({color:0xffdf94,emissive:0xffb952});
    for(const [geo,mat,dy] of [
      [new T.CylinderGeometry(.17,.19,.08,8),bronze,-.1],
      [new T.CylinderGeometry(.13,.13,.22,8),glass,.04],
      [new T.CylinderGeometry(.044,.20,.105,8),bronze,.2],
      [new T.CylinderGeometry(.042,.058,.068,8),bronze,.268],
      [new T.CylinderGeometry(.147,.153,.028,8),bronze,.136],
      [new T.CylinderGeometry(.151,.164,.026,8),bronze,-.045]
    ]){
      const mesh=new T.InstancedMesh(geo,mat,posts.length);
      posts.forEach(([x,y,z],i)=>mesh.setMatrixAt(i,new T.Matrix4().makeTranslation(x,y+dy,z)));
      scene.add(mesh);
    }
    const geom=new T.InstancedBufferGeometry();
    geom.index=plane.index;geom.attributes={...plane.attributes};
    geom.setAttribute('lamp',new T.InstancedBufferAttribute(new Float32Array(lamps),4));
    geom.instanceCount=lamps.length/4;
    const halos=new T.Mesh(geom,new T.ShaderMaterial({
      transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:light,
      vertexShader:`
        attribute vec4 lamp;
        varying vec2 offset;
        varying float strength;
        uniform float day,wet;
        void main(){
          vec4 p=viewMatrix*vec4(lamp.xyz,1.);
          offset=position.xy*2.;
          p.xy+=offset*lamp.w*(2.15+wet*.78);p.z+=.17;
          strength=(1.-day)*(1.-smoothstep(92.,241.,-p.z))*smoothstep(.29,2.55,-p.z);
          gl_Position=projectionMatrix*p;
        }`,
      fragmentShader:`
        varying vec2 offset;
        varying float strength;
        void main(){
          float r=length(offset);
          float falloff=pow(max(0.,1.-r),3.);
          float spark=.12*exp(-abs(offset.y)*83.-abs(offset.x)*7.);
          gl_FragColor=vec4(1.,.659,.31,strength*(.20*falloff+.42*exp(-r*13.)+spark));
        }`
    }));
    halos.frustumCulled=false;scene.add(halos);
    return (pos,quality,scale=1)=>{
      const limit=[0,88,120][quality]*scale;
      leaves.uniforms.limit.value=limit;
      for(const batch of batches)batch.visible=quality>0&&batch.geometry.boundingSphere.distanceToPoint(pos)<limit;
      roadLights(pos,quality);
      glass.emissiveIntensity=(1-light.day.value)*2.25;
      halos.visible=light.day.value<1;
    };
  }
  return {sample,sprig,finish,lamp,trunks,ginkgo:[],shade:streets.shade,shine:streets.shine};
}
