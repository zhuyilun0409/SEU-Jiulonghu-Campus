import * as T from 'three';
import R from '@dimforge/rapier3d-compat';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {windGLSL} from './wind.js';
import {at} from './academics.js';

function blossomMap(random){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
  const c=canvas.getContext('2d');c.translate(256,256);
  for(let i=0;i<450;i++){
    const a=random()*Math.PI*2,r=Math.sqrt(random())*(190+35*Math.sin(a*5));
    const x=Math.sin(a)*r,y=Math.cos(a)*r;
    const s=5+random()*7;
    c.save();c.translate(x,y);c.rotate(a);
    c.fillStyle=['#ffe8e6','#ee9faa','#ffdde7','#ffeef1','#ecacbb','#e59299'][i%6];
    for(let j=0;j<5;j++){
      c.beginPath();c.ellipse(s*.67,0,s*.78,s*.55,0,0,Math.PI*2);c.fill();c.rotate(1.25664);
    }
    c.fillStyle='#d97675';c.beginPath();c.arc(0,0,s*.35,0,Math.PI*2);c.fill();c.restore();
  }
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;return tex;
}

export function spring(scene,world,light,random){
  const root=new T.Group();root.name='教学区 · 春樱';scene.add(root);
  const branches=[],sprays=[],trees=[],tau=Math.PI*2,up=new T.Vector3(0,1,0);
  const pt=(x,y,z)=>new T.Vector3(x,y,z);
  function branch(p,q,width,tip){
    const dir=q.clone().sub(p);
    const g=new T.CylinderGeometry(tip,width,dir.length()+width*.47,7);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,dir.normalize()));
    g.translate(...p.clone().lerp(q,.5).toArray());branches.push(g);
  }
  function tree(u,v,height){
    const [x,z]=at(u,v),base=pt(x,.01,z);
    trees.push({x,z,height});
    world.createCollider(R.ColliderDesc.cylinder(1.47,.17).setTranslation(x,1.47,z));
    const fork=base.clone().add(pt(random()*.23-.115,height*.39,random()*.18-.09));
    branch(base,fork,.235,.136);
    const hue=random();
    for(let i=0;i<9;i++){
      const a=i*2.4+hue*10,reach=i<6?1.86+random()*.83:1.21;
      const spread=pt(Math.sin(a),0,Math.cos(a));
      const mid=fork.clone().addScaledVector(spread,reach*.45);mid.y+=.74+random()*.45;
      branch(fork,mid,.109,.059);
      for(let j=0;j<4;j++){
        const b=a+(j-1.5)*.48;
        const q=mid.clone().add(pt(Math.sin(b)*reach*.74,height*(i<6?.093:.251)+random()*.87,Math.cos(b)*reach*.74));
        branch(mid,q,.054,.016);
        for(let k=0;k<10;k++){
          const p=q.clone().add(pt(random()*1.67-.835,random()*1.1-.49,random()*1.58-.79));
          sprays.push([p,1.1+random()*1.26,random()*tau,.67+random()*.27+hue*.17]);
        }
      }
    }
  }
  for(const [u,v,h] of [[322,49.5,6.9],[329,57.9,5.7],[332,49,6.2],[340,58.3,7.6],
    [350,48.48,6.8],[352,58.5,5.8],[363,48.4,6.2],[364,58.4,7.3],
    [328.6,103.7,5.4],[349.4,105.4,6.35],[361,103.6,6.8]])tree(u,v,h);
  const trunk=new T.Mesh(mergeGeometries(branches),new T.MeshStandardMaterial({color:0x49372f,roughness:.95}));
  branches.forEach(g=>g.dispose());trunk.castShadow=trunk.receiveShadow=true;root.add(trunk);
  const flowers=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshLambertMaterial(),trees.length*290);
  flowers.receiveShadow=true;flowers.name='樱庭 · 花下地被';root.add(flowers);
  const bloom=new T.Object3D(),tint=new T.Color();
  let index=0;
  for(const {x,z} of trees){
    for(let i=0;i<290;i++){
      const a=random()*tau,r=.22+Math.sqrt(random())*.99;
      const flower=i%5===0;
      bloom.position.set(x+r*Math.cos(a),flower?.23+random()*.095:.09,z+r*Math.sin(a));
      if(flower)bloom.scale.set(.042,.038,.042);
      else bloom.scale.set(.089,.11+.18*random(),.071);
      bloom.rotation.set(random()*.78,a,random()*.69);bloom.updateMatrix();
      flowers.setMatrixAt(index,bloom.matrix);
      flowers.setColorAt(index++,tint.set(flower?(i%3?0xffe9ca:0xda7f92):(i%2?0x46733c:0x66863d)).multiplyScalar(.68+.59*random()));
    }
  }

  // Intersecting planes keep their depth in glass reflections and shadow maps.
  const leaves=new T.MeshLambertMaterial({map:blossomMap(random),side:T.DoubleSide,alphaTest:.41});
  const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:leaves.map,alphaTest:.41,side:T.DoubleSide});
  for(const material of [leaves,depth]){
    material.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,{t:light.t,wet:light.wet});
      shader.vertexShader='uniform float t,wet;\n'+windGLSL+shader.vertexShader.replace('#include <project_vertex>',`
        vec3 base=instanceMatrix[3].xyz;
        float wave=gust(base.xz,t)+.15*sin(base.x+base.y*2.6+t*4.);
        transformed+=inverse(mat3(instanceMatrix))*vec3(.115,.025,.071)*wave*(1.+wet*.53);
        #include <project_vertex>`);
    };
  }
  const clusters=new T.InstancedMesh(new T.PlaneGeometry(),leaves,sprays.length);
  const o=new T.Object3D(),color=new T.Color();
  sprays.forEach(([p,r,a,tone],i)=>{
    o.position.copy(p);o.scale.set(r,r*.76,1);o.rotation.set(random()*Math.PI,a,a*.37);o.updateMatrix();
    clusters.setMatrixAt(i,o.matrix);clusters.setColorAt(i,color.setRGB(tone,tone*.93,tone*.96));
  });
  clusters.customDepthMaterial=depth;clusters.castShadow=true;clusters.receiveShadow=true;root.add(clusters);

  const count=1320,g=new T.InstancedBufferGeometry(),quad=new T.PlaneGeometry(.068,.047);
  g.index=quad.index;g.attributes={...quad.attributes};g.instanceCount=count;
  const values=new Float32Array(4*count);
  for(let i=0;i<count;i++){
    const {x,z,height}=trees[i%trees.length];
    values.set([x+random()*5.6-2.8,height*(.64+.31*random()),z+random()*5-2.5,random()],i*4);
  }
  g.setAttribute('seed',new T.InstancedBufferAttribute(values,4));
  const drift=new T.Mesh(g,new T.ShaderMaterial({
    uniforms:light,side:T.DoubleSide,vertexShader:`
      attribute vec4 seed;
      uniform float t,wet;
      varying vec2 st;
      varying float tone;
      void main(){
        float phase=seed.w*119.;
        float f=fract(t*(.073+.078*seed.w)+phase);
        vec3 p=seed.xyz;
        p.y=mix(p.y,.134,min(1.,f*1.37));
        p.xz+=vec2(2.4,1.1)*f+vec2(sin(t*1.56+phase),cos(t*1.1+phase))*.57*(1.-smoothstep(.54,.74,f));
        vec4 mv=viewMatrix*vec4(p,1.);
        float a=phase+t*2.4;
        float size=smoothstep(0.,.05,f)*(1.-smoothstep(.70,.78,f))*smoothstep(.67,2.45,-mv.z);
        mv.xy+=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy*vec2(1.,.35+.65*abs(sin(a*1.65)))*size;
        gl_Position=projectionMatrix*mv;st=2.*uv-1.;tone=.76+.24*seed.w;
      }`,fragmentShader:`
      varying vec2 st;varying float tone;uniform float day;
      void main(){
        if(dot(st,st)>1.)discard;
        gl_FragColor=vec4(vec3(1.,.635,.696)*tone*(.26+.94*day),1.);
        #include <colorspace_fragment>
      }`
  }));
  drift.name='樱庭 · 落瓣';drift.frustumCulled=false;root.add(drift);
  return (pos,quality)=>{
    const d=Math.hypot(pos.x-346,pos.z-49);
    root.visible=d<[115,203,300][quality];
    const season=light.season.value;
    flowers.visible=season<=1&&d<96;
    clusters.visible=season!==4;
    leaves.color.set([0xffffff,0xffefef,0x55985b,0xef9339,0xb8c8ce][season]);
    leaves.emissive.setRGB(.094,.027,.032).multiplyScalar(1-light.day.value);
    drift.visible=d<85&&season<=1;g.instanceCount=[242,792,count][quality];
    clusters.castShadow=d<96;
  };
}
