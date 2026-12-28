import {staticRegion} from './static-region.js';
import {landscapeGLSL,accent} from './landscape-light.js';
import {openGround} from './shore-planting.js';
import {parterre,libraryUplight} from './library-facade.js';
import {treeWells,oval} from './office-plan.js';
import {promenadeRows,shoreTrees} from './east-bank.js';
import {plantCourt} from './library-square.js';
import {landingV} from './library-plan.js';
import {trailTreeOffset} from './lake-trails.js';
import * as T from 'three';
import R from '@dimforge/rapier3d-compat';
import {windShader} from './wind.js';
import {southPlaza} from './map.js';
import {entrances} from './gates.js';

const tau=2*Math.PI,angle=.063,cs=Math.cos(angle),sn=Math.sin(angle);
const local=(u,y,v)=>new T.Vector3(cs*u+sn*v,y,cs*v-sn*u);
const up=new T.Vector3(0,1,0);
const plaza='图书馆 · 南广场与横向绿篱';
const stairs='图书馆 · 双段台阶与石砌花台';

// Remove only the old planted material in this batch, leaving stonework, steps and lights intact.
export function plazaIndices(name,indices,surface){
  if(name!==plaza&&name!==stairs)return indices;
  let end=0;
  for(let i=0;i<indices.length;i+=3){
    const kind=surface[indices[i]];
    if(kind===6||(name===plaza&&kind===13))continue;
    indices[end++]=indices[i];indices[end++]=indices[i+1];indices[end++]=indices[i+2];
  }
  return indices.subarray(0,end);
}

// Sprays have stems, paired leaves, light tips and gaps, shared by all instances.
export function sprayTexture(random,flowers=false){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
  const c=canvas.getContext('2d');
  c.translate(256,256);
  for(let i=0;i<32;i++){
    c.save();c.rotate(i*2.4+random()*.42);
    const reach=95+random()*129;
    const bend=random()*58-29;
    c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(reach*.42,-bend,reach,bend);
    c.lineWidth=1.9;c.strokeStyle='#665236';c.stroke();
    for(let j=0;j<18;j++){
      const t=.22+.78*j/17,x=reach*(.84*t+.16*t*t),y=bend*t*(3*t-2);
      const l=13+random()*22,shade=25+random()*41+26*t;
      c.save();c.translate(x,y);c.rotate((j%2?1:-1)*(.41+random()*.91)+bend*.012);
      c.fillStyle='hsl(70 16% '+shade+'%)';
      c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(l*.53,-l*.41,l,0);
      c.quadraticCurveTo(l*.5,l*.56,0,0);c.fill();
      c.fillStyle='rgba(255,255,209,.22)';c.fillRect(0,0,l*.96,.95);
      c.restore();
    }
    if(flowers&&i%3===0){
      c.translate(reach,bend);
      for(let j=0;j<5;j++){
        c.rotate(tau/5);c.fillStyle=j%2?'#fbddd2':'#ffada4';
        c.beginPath();c.ellipse(9,0,10,7,0,0,tau);c.fill();
      }
      c.fillStyle='#ffd64d';c.beginPath();c.arc(0,0,5,0,tau);c.fill();
    }
    c.restore();
  }
  const tex=new T.CanvasTexture(canvas);tex.anisotropy=2;
  return tex;
}

function instancer(scene,light,geometry,material,name){
  const matrices=[],colors=[],obj=new T.Object3D();
  const map=material.map,alphaTest=material.alphaTest;
  const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map,alphaTest,side:material.side});
  for(const m of [material,depth]){
    m.onBeforeCompile=s=>{
      windShader(s,light,true);
      if(m===material)libraryUplight(s,light);
      if(m===material){
        Object.assign(s.uniforms,{lampGrid:light.lampGrid,day:light.day});
        s.vertexShader='varying vec3 accentPos;\n'+s.vertexShader.replace('#include <project_vertex>',`
          accentPos=anchor;
          #include <project_vertex>
        `);
        s.fragmentShader='uniform float day;varying vec3 accentPos;\n'+landscapeGLSL+s.fragmentShader.replace('#include <emissivemap_fragment>',`
          #include <emissivemap_fragment>
          totalEmissiveRadiance+=accentLight(accentPos,diffuseColor.rgb,day);
        `);
      }
      if(map&&m===material)s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',
        '#include <normal_fragment_begin>\nnormal=normalize(normal*.36+mat3(viewMatrix)*vec3(0.,.72,0.));');
    };
    m.customProgramCacheKey=()=>map?'garden-leaves':'garden-wood';
  }
  return {put(p,w,h,d,col,rot){
    obj.position.copy(p);obj.scale.set(w,h,d);obj.quaternion.copy(rot);obj.updateMatrix();
    matrices.push(obj.matrix.clone());colors.push(col);
  },finish(){
    const mesh=new T.InstancedMesh(geometry,material,matrices.length);
    matrices.forEach((m,i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,colors[i])});
    mesh.name=name;mesh.customDepthMaterial=depth;mesh.castShadow=mesh.receiveShadow=true;
    scene.add(mesh);staticRegion(scene,mesh);return mesh;
  }};
}

export function landscape(scene,world,light,planting,random,trees){
  const bark=new T.MeshLambertMaterial({color:0xffffff});
  const stem=new T.CylinderGeometry(.55,1,1,7,1,true);
  const leafMap=sprayTexture(random),petals=sprayTexture(random,true);
  const leaf=new T.PlaneGeometry();
  const leafMat=map=>new T.MeshLambertMaterial({map,alphaTest:.36,side:T.DoubleSide});
  const hedge=new T.MeshLambertMaterial({map:light.crownMap.value});
  const trim=instancer(scene,light,new T.BoxGeometry(),hedge,'图书馆 · 修剪绿篱');
  const wind=hedge.onBeforeCompile;
  hedge.onBeforeCompile=s=>{
    wind(s);
    s.vertexShader=s.vertexShader.replace('#include <uv_vertex>',
      '#include <uv_vertex>\nvMapUv*=vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz))*.83;');
  };
  hedge.customProgramCacheKey=()=>'trimmed-hedges';
  const buds=instancer(scene,light,leaf,leafMat(petals),'图书馆 · 花带');
  const rot=new T.Quaternion().setFromAxisAngle(up,angle);
  const blocks=new Map();
  const leafMaterial=leafMat(leafMap);
  function block(key){
    if(!blocks.has(key))blocks.set(key,{
      wood:instancer(scene,light,stem,bark,'枝干 · '+key),
      leaves:instancer(scene,light,leaf,leafMaterial,'树冠 · '+key)
    });
    return blocks.get(key);
  }
  const front=block('图书馆');
  function branch(group,a,b,r){
    const dir=b.clone().sub(a),len=dir.length();
    group.wood.put(a.clone().lerp(b,.5),r,len+.015,r,new T.Color(0x655145).multiplyScalar(.7+.57*random()),new T.Quaternion().setFromUnitVectors(up,dir.normalize()));
  }
  function spray(group,p,size,col,flat=false){
    const q=new T.Quaternion().setFromEuler(new T.Euler((flat?1.2:.04)+random()*.91,random()*tau,random()*tau,'YXZ'));
    group.put(p,size,size*(.83+.27*random()),1,col,q);
  }
  function tuft(group,mid,rx,ry,rz,n,base){
    for(let i=0;i<n;i++){
      const a=i*2.4,r=Math.sqrt(random()),h=2*random()-1;
      const radial=r*Math.sqrt(1-h*h),size=rx*(.79+random()*.48);
      const pos=mid.clone().add(new T.Vector3(rx*radial*Math.cos(a),ry*h,rz*radial*Math.sin(a)));
      const color=new T.Color(base).multiplyScalar((1+.46*h)*(.63+.59*random()));
      spray(group.leaves,pos,size,color,i%4===0);
    }
  }
  function tree(group,p,height,width,library=false,backdrop=false){
    const scale=height/7,radius=(library?.116:.147)*scale;
    const fork=p.clone().add(new T.Vector3(random()*.19-.095,height*.34,random()*.16-.08));
    branch(group,p,fork,radius);
    const heading=random()*tau;
    const base=new T.Color().setHSL(.217+random()*.057,.34+random()*.17,.169+random()*.058);
    for(let i=0;i<7;i++){
      const a=heading+i*2.4,r=i===6?.055:width*(.208+.132*random());
      const top=p.clone().add(new T.Vector3(r*Math.cos(a),height*(i===6?.837:.595+.18*random()),r*Math.sin(a)));
      const mid=fork.clone().lerp(top,.52);mid.y+=scale*.29;mid.x+=.16*Math.sin(a);
      branch(group,fork,mid,radius*.55);branch(group,mid,top,radius*.31);
      if(library){
        const twig=top.clone();twig.x+=Math.sin(a)*.86;twig.z-=Math.cos(a)*.89;twig.y-=.41;
        branch(group,mid,twig,radius*.23);
        tuft(group,twig,.73,.49,.69,13,base);
      }
      const span=width*(.161+random()*.062);
      tuft(group,top,span,height*(library?.133:.169),span,library?52:21,base);
    }
    if(backdrop)return;
    planting.shade(p.x,p.z,width*.77);
    world.createCollider(R.ColliderDesc.cylinder(1.4,radius).setTranslation(p.x,p.y+1.4,p.z));
  }

  // Local metres on the library axis. The two rear beds are separated by a walkway;
  // only the outer bed carries standard trees. The terrace beds are added below.
  function bed(u,v,y,w,d,h,base,flower=false){
    const center=local(u,y+h*.5,v);
    trim.put(center,w,h,d,new T.Color(base),rot);
    world.createCollider(R.ColliderDesc.cuboid(w/2,h/2,d/2).setTranslation(...center.toArray()).setRotation(rot));
    for(let i=0;i<w*d*6;i++){
      const du=random()-.5,dv=random()-.5;
      const p=local(u+du*w,y+h+.035+random()*.084,v+dv*d);
      const col=new T.Color(base).multiplyScalar(.97+random()*.62);
      spray(front.leaves,p,.48+.27*random(),col,i%3===0);
      if(flower&&random()<.32){
        p.y+=.129;
        spray(buds,p,.37+random()*.15,new T.Color(random()<.67?0x994b33:0x753b25),i%4===0);
      }
    }
    for(const side of [-1,1])for(let i=0;i<w*6;i++){
      const p=local(u+(random()-.5)*w,y+h*(.2+random()*.8),v+side*d*.5);
      spray(front.leaves,p,.56,new T.Color(base).multiplyScalar(.66+random()*.51));
    }
  }
  for(const side of [-1,1]){
    for(const [v,y] of [[59.7,5.38],[64.7,4.44],[70.1,3.28]]){
      for(const u of [14.94,16.93])for(const offset of [-1,1]){
        tuft(front,local(side*u,y,v+offset),1.04,.64,1.07,94,0x476b30);
      }
    }
    for(const x of parterre){
      bed(x*side,57,1.56,5.36,6.15,.43,0x44682f);
      bed(x*side,67,1.56,5.36,6.15,.37,0x547b30);
      for(const du of [-1.12,1.12]){
        const mid=local(x*side+du,3.24+random()*.52,57+random()*.6);
        tuft(front,mid,1.34,1.45,1.4,116,0x35582b);
      }
      accent(light,local(x*side,1.96,67),x===28||x===59?2:3);
      accent(light,local(x*side,1.82,58),1);
      tree(front,local(x*side,1.85,67),4.65+random()*1.39,5.41+random()*1.36,true);
    }
    for(const u of [21,41,52,69])for(const v of [99.34,126.68])accent(light,local(u*side,v<110?1.78:1.17,v+.87),u>50?3:1);
  }
  // Advance the same seeded branch sequence for trees omitted in the glades.
  const discard={wood:{put(){}},leaves:{put(){}}};
  for(const [x,z,h,w] of trees){
    const u=Math.abs(x*cs-z*sn),v=x*sn+z*cs;
    if(u<74&&v>51&&v<134)continue;
    if(openGround(x,z)){tree(discard,new T.Vector3(x,0,z),h,w,false,true);continue}
    // Move the whole plant, its shade and collision together. The library
    // ramps continue beyond the plaza mask and join the cross-campus ride.
    const p=new T.Vector3(x,0,z),offset=trailTreeOffset(x,z);
    if(u>=74&&u<=85&&Math.abs(v-landingV)<1.35){
      p.x+=sn*(landingV+2.85-v);p.z+=cs*(landingV+2.85-v);
    }else if(offset){p.x+=offset.x;p.z+=offset.z}
    tree(block(Math.floor(p.x/145)+':'+Math.floor(p.z/145)),p,h,w);
  }
  const gate=block('南门');
  for(const side of [-1,1])for(const v of [-18,-2,14]){
    const p=local(side*43,1,v).add(new T.Vector3(southPlaza.x,0,southPlaza.z));
    tree(gate,p,7+random()*1.2,7.1,true);
    for(let i=0;i<90;i++){
      const q=local(random()*8.9-4.45,.04,random()*14.6-7.3).add(p);
      tuft(gate,q,.68,.26,.72,12,0x517032);
    }
  }
  for(const [label,x,z,yaw] of entrances){
    const row=block(label+'外');
    const origin=new T.Vector3(x,-.18,z);
    for(let j=-10;j<=10;j++){
      const p=new T.Vector3(j*5.4+random(),0,-35-random()*5).applyAxisAngle(up,yaw).add(origin);
      tree(row,p,7+random()*6,8+random()*3,false,true);
    }
  }
  const walk=block('月牙湾西 · 林下步道');
  plantCourt(bed,(x,v,h,w)=>tree(walk,local(x,.104,v),h,w));
  const eastWalk=block('月牙湾东 · 林下步道');
  for(const [i,x] of promenadeRows.entries()){
    for(const v of [124.88,138.46]){
      const h=(x>218?4.95:6.82)+.78*Math.sin(i*4.12+v);
      tree(eastWalk,local(x,.15,v),h,h*.947);
    }
  }
  const garden=block('图书馆东 · 临水树荫');
  for(const [u,v,h,w] of shoreTrees)tree(garden,local(u,0,v),h,w);
  const south=block('行政办公楼 · 门廊广场');
  for(const [i,[u,v]] of treeWells.entries())tree(south,local(u,oval.y,v),4.58+.39*Math.cos(i*7.77),4.02);
  const beds=trim.finish(),flowers=buds.finish();
  const zones=Array.from(blocks.values(),group=>{
    const trunk=group.wood.finish(),crown=group.leaves.finish();
    crown.computeBoundingSphere();
    return {trunk,crown,bounds:crown.boundingSphere};
  });
  return (pos,quality)=>{
    const range=[172,320,530][quality];
    for(const {trunk,crown,bounds} of zones){
      const distance=bounds.distanceToPoint(pos);
      trunk.visible=crown.visible=distance<range;
      trunk.castShadow=crown.castShadow=distance<93;
    }
    beds.visible=flowers.visible=zones[0].bounds.distanceToPoint(pos)<range;
  };
}
