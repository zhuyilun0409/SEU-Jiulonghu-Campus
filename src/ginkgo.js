import {lightMode} from './web-bridge.js';
import * as T from 'three';
import R from '@dimforge/rapier3d-compat';
import {windGLSL} from './wind.js';
import {instanceWindow} from './instance-window.js';
import {driftingLeaves} from './ginkgo-leaves.js';

const tau=2*Math.PI;
const V=(...p)=>new T.Vector3(...p);
const polar=(a,r,y)=>V(r*Math.cos(a),y,r*Math.sin(a));

// Each part of the atlas is a spray of individual, bilobed fans. The notch
// and radiating veins also read in the silhouette against the sun.
function sprays(rand){
  const c=document.createElement('canvas');c.width=c.height=lightMode?512:1024;
  const pen=c.getContext('2d');
  if(lightMode)pen.scale(.5,.5);
  function fan(x,y,r,angle,luma){
    pen.save();pen.translate(x,y);pen.rotate(angle);
    pen.scale(r*(.68+.41*rand()),r);
    pen.strokeStyle='#978266';pen.lineWidth=.044;
    pen.beginPath();pen.moveTo(0,.55);pen.quadraticCurveTo(.03,.3,0,.01);pen.stroke();
    const fold=.15+.38*rand();
    const shade=pen.createLinearGradient(0,0,0,-1);
    shade.addColorStop(0,'rgb('+luma*.76+','+luma*.61+','+luma*.39+')');
    shade.addColorStop(.81,'rgb('+luma+','+luma+','+luma*.94+')');
    shade.addColorStop(1,'rgb(255,252,221)');
    pen.fillStyle=shade;pen.beginPath();pen.moveTo(0,.02);
    pen.quadraticCurveTo(-.51,-.14,-.88,-.52);
    for(let j=-9;j<=9;j++){
      const a=j*.111,radius=j===0?1.-fold:.96+.105*rand();
      pen.lineTo(radius*Math.sin(a),-radius*Math.cos(a));
    }
    pen.quadraticCurveTo(.44,-.19,0,.02);pen.fill();
    pen.lineWidth=.018;pen.strokeStyle='rgba(255,248,195,.52)';
    for(const a of [-.77,-.48,-.23,.23,.48,.77]){
      pen.beginPath();pen.moveTo(0,0);pen.lineTo(.94*Math.sin(a),-.94*Math.cos(a));pen.stroke();
    }
    pen.restore();
  }
  for(let section=0;section<4;section++){
    pen.save();pen.translate(section%2*512,Math.floor(section/2)*512);
    const tips=[];
    for(let b=0;b<10;b++){
      const theta=(b-4.5)*.29+.15*rand(),r=128+rand()*76;
      const x=256+r*Math.sin(theta),y=245-r*Math.cos(theta)*.8;
      const middle=326+rand()*37;
      pen.strokeStyle='#815f40';pen.lineWidth=3.2;pen.beginPath();
      pen.moveTo(252,443);pen.quadraticCurveTo(271,middle,x,y);pen.stroke();
      for(let j=0;j<10;j++){
        const t=.1+rand()*.92,u=1-t;
        const cx=u*u*252+2*t*u*271+t*t*x,cy=u*u*443+2*t*u*middle+t*t*y;
        const a=theta+(j%2?1:-1)*(.37+rand()*1.64);
        tips.push([cx+23*Math.sin(a),cy-23*Math.cos(a),26+rand()*21,a,152+rand()*99]);
      }
    }
    for(const [x,y,r,a,k] of tips)if(x>r+6&&x<505-r&&y>r+7&&y<505-r)fan(x,y,r,a,k);
    pen.restore();
  }
  const texture=new T.CanvasTexture(c);
  texture.name='银杏 · 扇叶与小枝';texture.anisotropy=2;
  return texture;
}
function bundle(){
  const p=[],uv=[],rgb=[],n=[],indices=[];
  return {
    vertex(point,normal,u,v,light){
      p.push(point.x,point.y,point.z);n.push(normal.x,normal.y,normal.z);
      uv.push(u,v);rgb.push(light,light,light);return p.length/3-1;
    },indices,
    geometry(){
      const g=new T.BufferGeometry();
      for(const [attr,data,count] of [['position',p,3],['color',rgb,3],['normal',n,3],['uv',uv,2]])
        g.setAttribute(attr,new T.Float32BufferAttribute(data,count));
      g.setIndex(indices);g.computeBoundingSphere();return g;
    }
  };
}

// A tapered leader and long ascending side shoots distinguish mature
// ginkgos from round maples. Only one set of twig clusters per growth habit.
function habit(rand,form){
  const bark=bundle(),leaves=bundle(),detail=bundle(),twigs=bundle();
  // Use a separate stream for winter detail to keep the older tree positions.
  let seed=98251+form;
  const branchRng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  function limb(a,b,ra,rb,sides=5,out=bark){
    const axis=b.clone().sub(a).normalize(),u=axis.clone().cross(V(1,0,0)).normalize(),v=axis.clone().cross(u);
    for(let i=0;i<=sides;i++){
      const phi=tau*i/sides;
      const normal=u.clone().multiplyScalar(Math.cos(phi)).addScaledVector(v,Math.sin(phi));
      const value=.73+(out===bark?rand:branchRng)()*.36;
      const j=out.vertex(a.clone().addScaledVector(normal,ra),normal,i/sides,0,value);
      out.vertex(b.clone().addScaledVector(normal,rb),normal,i/sides,1,value);
      if(i)out.indices.push(j-2,j,j+1,j-2,j+1,j-1);
    }
  }
  function fanOut(joint,tip,angle){
    const r=branchRng;
    // Two generations of tapering, rising shoots with short spurs on the
    // older wood. Avoid drawing these under the opaque summer canopy.
    for(let n=0;n<4;n++){
      const start=joint.clone().lerp(tip,.29+n*.22+.047*r());
      const a=angle+(n%2?-1:1)*(.12+.91*r()),scale=.66+.45*r();
      const knee=start.clone().add(polar(a,.39*scale,(.08+.33*r())*scale));
      const bud=knee.clone().add(polar(a-.68+.98*r(),(.09+.22*r())*scale,.21+.47*r()));
      limb(start,knee,.023-.002*n,.013,4,twigs);
      limb(knee,bud,.014,.0033,3,twigs);
      const fork=knee.clone().lerp(bud,.47);
      const twig=fork.clone().add(polar(a+.76+r()*.83,.19+.25*r(),.16+.36*r()));
      limb(fork,twig,.0095,.0022,3,twigs);
      const spur=knee.clone().add(polar(a-1.06,.23+.21*r(),.073+.31*r()));
      limb(knee,spur,.0083,.0022,3,twigs);
    }
    limb(tip,tip.clone().add(polar(angle,.18+r()*.31,.28+r()*.47)),.016,.0036,3,twigs);
  }
  function spray(b,p,angle,w,tilt,brightness){
    const right=polar(angle+Math.PI/2,w,0);
    const up=polar(angle,w*Math.cos(tilt),w*Math.sin(tilt));
    const normal=V(p.x,(p.y-5.45)*.61+1.65,p.z).normalize();
    const i=Math.floor(rand()*4),value=(.63+.41*rand())*brightness;
    let j=0;
    for(const [x,y] of [[0,0],[1,0],[1,1],[0,1]]){
      const q=p.clone().addScaledVector(right,x-.5).addScaledVector(up,y-.52);
      j=b.vertex(q,normal,(i%2+x)*.5,(Math.floor(i/2)+y)*.5,value*(.68+y*.53));
    }
    b.indices.push(j-3,j-2,j-1,j-3,j-1,j);
  }
  const bent=(y)=>V(.132*Math.sin(y*.57+form)*y/8,y,.019*y*Math.sin(y*.65));
  limb(V(0,-.09,0),bent(.48),.354,.239,12);
  const spine=[.48,2.23,3.17,4.74,6.13,7.98,9.54,10.68];
  for(let i=1;i<spine.length;i++){
    const radius=y=>.247-.021*y;
    limb(bent(spine[i-1]),bent(spine[i]),radius(spine[i-1]),radius(spine[i]),10);
  }
  for(let i=0;i<26;i++){
    const t=i/26,theta=i*2.397+rand()*.52;
    const height=2.4+6.96*t+.146*rand();
    const radial=(form?3.1:3.39)*(.8+.34*rand())*(.64+.36*Math.sin(Math.PI*(.29+t*.93))-.29*t*t);
    const rise=(form?.78:1.04)+.69*rand()+.67*t;
    const trunk=bent(height),elbow=trunk.clone().add(polar(theta,.46*radial,.57*rise));
    const tip=trunk.clone().add(polar(theta,radial,rise));
    limb(trunk,elbow,.107-.064*t,.057-.026*t,6);
    limb(elbow,tip,.061-.029*t,.013);
    for(let j=-1;j<=1;j++){
      const a=theta+j*(.74+.28*rand());
      const end=j?elbow.clone().add(polar(a,radial*(.37+.27*rand()),rise*(.17+.56*rand()))):tip;
      if(j)limb(elbow,end,.043-.021*t,.009);
      fanOut(elbow,end,a);
      for(let k=0;k<5;k++){
        const ang=a+k*2.395;
        const pos=end.clone().add(polar(ang,.12+.34*rand(),rand()*.76-.27));
        const span=(1.58+.58*rand())*(1.-t*.29);
        const light=.56+.29*t+.28*(pos.length()/10);
        spray(k<2?leaves:detail,pos,ang,span*(k===0?1.21:1),k%2?.33+.45*rand():.95+.79*rand(),light);
      }
    }
  }
  return [bark.geometry(),leaves.geometry(),detail.geometry(),twigs.geometry()];
}
function canopy(light,atlas){
  const mat=new T.MeshLambertMaterial({vertexColors:true,map:atlas,side:T.DoubleSide,alphaTest:.33,alphaToCoverage:true});
  const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:atlas,alphaTest:.47,side:T.DoubleSide});
  for(const m of [mat,depth]){
    m.onBeforeCompile=s=>{
      Object.assign(s.uniforms,light);
      s.vertexShader='uniform float t,wet;varying vec3 leafPoint;\n'+windGLSL+s.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vec3 branch=(instanceMatrix*vec4(position,1.)).xyz;
        leafPoint=branch;
        vec3 motion=bendTree(branch,t,wet)*.68;
        motion.y+=.026*sin(6.7*t+branch.z*4.+branch.x*2.4+3.4*branch.y)*fract(uv.y*2.);
        transformed+=inverse(mat3(instanceMatrix))*motion;
      `);
      if(m===depth)return;
      s.fragmentShader='varying vec3 leafPoint;uniform vec3 solar;uniform float day,overcast,wet;\n'+s.fragmentShader
        .replace('#include <normal_fragment_begin>',`
          #include <normal_fragment_begin>
          normal=normalize(normal*faceDirection*.8+mat3(viewMatrix)*vec3(0.,.43,0.));
        `)
        .replace('#include <emissivemap_fragment>',`
          #include <emissivemap_fragment>
          float forward=max(0.,dot(solar,normalize(leafPoint-cameraPosition)));
          float openness=.46+.54*smoothstep(2.2,7.8,leafPoint.y);
          float filament=smoothstep(.48,.9,vMapUv.y*2.-floor(vMapUv.y*2.));
          float sheen=.072+(.88+.47*filament)*pow(forward,4.)*(1.-overcast)*openness;
          totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.08,1.,.48)*(.028+day*sheen);
          diffuseColor.rgb*=1.-.21*wet;
        `);
    };
    m.customProgramCacheKey=()=>m===mat?'golden-fan':'golden-shadows';
  }
  return {mat,depth};
}

export function ginkgoGrove(scene,world,light,planting,water,level,rand){
  const positions=planting.ginkgo;
  const byLake=positions.length;
  // The aisle between the colonnade and the lawn is open on the drone strip.
  // Set the eight specimen trees on the outer edges of the planted terraces.
  for(const side of [-1,1])for(const [d,v,y] of [[59.71,99.31,1.56],[68.45,99.31,1.56],[63.4,110.68,1.03],[70.06,110.68,1.03]]){
    const u=d*side;
    positions.push([Math.cos(.063)*u+Math.sin(.063)*v,y,Math.cos(.063)*v-Math.sin(.063)*u,8.9+1.5*rand(),3.71]);
  }
  const palette=[0xffce34,0xf9ae20,0xf9df48,0xe0c026,0xe0ce48,0xe9951b,0xffdb41];
  const branch=new T.MeshLambertMaterial({vertexColors:true});
  branch.onBeforeCompile=s=>{
    s.uniforms.snowPack=light.snowPack;
    s.vertexShader='varying vec3 localBark;varying float skyUp;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nlocalBark=position;skyUp=normal.y;');
    s.fragmentShader='varying vec3 localBark;varying float skyUp;uniform float snowPack;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float u=atan(localBark.x,localBark.z)*31.+.51*sin(localBark.y*7.+localBark.x*28.);
      float grain=sin(u)+.67*sin(2.81*u+localBark.y*2.6);
      diffuseColor.rgb*=.942+.135*grain*(1.-smoothstep(.6,2.9,fwidth(u)));
      float cap=smoothstep(.094,.75,skyUp+.13*grain)*snowPack;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.74,.789,.884),.89*cap);
    `);
  };
  const leaf=canopy(light,sprays(rand));
  const groups=[[],[]],obj=new T.Object3D();
  const stats=scene.userData.ginkgo={lakeside:byLake,library:positions.length-byLake,trees:[],active:0};
  positions.forEach(([x,y,z,h,r],i)=>{
    const height=T.MathUtils.clamp(h,7.4,15.25);
    const scale=T.MathUtils.clamp(r/3.86,.81,1.39);
    const color=new T.Color(palette[Math.floor(palette.length*rand())]);
    obj.position.set(x,y,z);obj.rotation.y=tau*rand();
    obj.scale.set(scale,height/11.16,scale*(.84+.27*rand()));obj.updateMatrix();
    const tree={x,y,z,h:height,color,m:obj.matrix.clone()};
    groups[i%2].push(tree);
    stats.trees.push([x,y,z,height]);
    if(i<byLake){
      world.createCollider(R.ColliderDesc.cylinder(1.245,.213*scale).setTranslation(x,y+1.245,z));
    }else planting.shade(x,z,4.65);
  });
  const batches=[];
  for(const [form,trees] of groups.entries()){
    const parts=habit(rand,form).map((geo,k)=>{
      const mesh=new T.InstancedMesh(geo,k===1||k===2?leaf.mat:branch,trees.length);
      mesh.name='银杏 · '+['枝干','树冠','新梢','冬枝'][k]+(form+1);
      mesh.frustumCulled=false;mesh.receiveShadow=true;mesh.visible=false;
      if(k===1||k===2)mesh.customDepthMaterial=leaf.depth;
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      mesh.setColorAt(0,new T.Color());mesh.instanceColor.setUsage(T.DynamicDrawUsage);
      instanceWindow(scene,mesh,.75);
      scene.add(mesh);return mesh;
    });
    batches.push({trees,parts});
  }
  const leaves=driftingLeaves(scene,positions,byLake,light,level,water,rand);
  const bark=new T.Color(0x6a5038),last=V(Infinity,0,0);
  let lastQuality=-1,lastSeason=-1,lastScale=-1;
  const summer=new T.Color(),spring=new T.Color();
  return (pos,quality,scale=1)=>{
    if(lastQuality===quality&&lastScale===scale&&lastSeason===light.season.value&&last.distanceToSquared(pos)<1.4)return;
    lastSeason=light.season.value;
    last.copy(pos);lastQuality=quality;lastScale=scale;
    let active=0;
    const range=[136,245,342][quality]*scale,detail=[15,42,68][quality]*scale;
    for(const {trees,parts} of batches){
      for(const part of parts)part.count=0;
      let nearest=Infinity;
      for(const tree of trees){
        const d=Math.hypot(pos.x-tree.x,pos.z-tree.z,pos.y-tree.y-5);
        if(d>range)continue;
        nearest=Math.min(nearest,d);active++;
        const green=tree.color.g;
        summer.setRGB(.044+.06*green,.18+.137*green,.031);
        spring.setRGB(.139+.132*green,.301+.189*green,.039);
        const tint=lastSeason===2?summer:lastSeason===1?spring:tree.color;
        if(lastSeason===4&&d<detail*1.37){
          const fine=parts[3],idx=fine.count++;
          fine.setMatrixAt(idx,tree.m);fine.setColorAt(idx,bark);
        }
        for(let k=0;k<(lastSeason===4?1:d>detail?2:3);k++){
          const mesh=parts[k],i=mesh.count++;
          mesh.setMatrixAt(i,tree.m);mesh.setColorAt(i,k?tint:bark);
        }
      }
      for(let j=0;j<parts.length;j++){
        const mesh=parts[j];
        mesh.visible=mesh.count>0;
        mesh.castShadow=mesh.visible&&quality>0&&nearest<78&&j<2;
        if(mesh.visible)mesh.instanceColor.needsUpdate=mesh.instanceMatrix.needsUpdate=true;
      }
    }
    stats.active=active;
    leaves(pos,quality);
  };
}
