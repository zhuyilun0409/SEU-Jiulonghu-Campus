import * as T from 'three';
import R from '@dimforge/rapier3d-compat';
import {stoneCourtMesh,stoneSeats,courtCenter,courtAngle,aisle,fan,rim,crest,depth,rows,stoneY,rise} from './stone-court-plan.js';

// Close-up stone aggregate, expansion joints and a subdued wet finish. The
// UV coordinate across a tread is continuous even when the fan widens.
function finish(light){
  const m=new T.MeshStandardMaterial({color:0xffffff,roughness:.852,side:T.DoubleSide});
  const ax=Math.cos(courtAngle),az=Math.sin(courtAngle);
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{day:light.day,wet:light.wet,snowPack:light.snowPack});
    const vary='varying vec3 stoneCoord;varying vec2 strip;varying float part;\n';
    s.vertexShader=vary+'attribute float surfaceId;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec2 d=position.xz-vec2(${courtCenter.join(',')});
      stoneCoord=vec3(dot(d,vec2(${ax},${az})),dot(d,vec2(${-az},${ax})),position.y);
      strip=uv;
      part=surfaceId;
    `);
    s.fragmentShader=vary+`
      uniform float day,wet,snowPack;
      float cutGranite(vec2 p){
        vec3 v=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));v+=dot(v,v.yzx+33.33);
        return fract((v.x+v.y)*v.z);
      }
      float groove(float d,float halfWidth,float width){
        return 1.-smoothstep(halfWidth-width*.55,halfWidth+width*.55,abs(d));
      }
    `+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 q=stoneCoord.xy;
      float r=length(q),theta=atan(q.y,q.x+.00001);
      float dist=length(vViewPosition);
      float closeRange=1.-smoothstep(10.,49.,dist);
      float width=clamp(length(fwidth(q))*.59,.0027,.167);
      float broad=0.,brass=0.,shade=1.;
      vec3 silver=vec3(.592,.577,.527);
      vec2 slab;
      float arc=(abs(theta)-${aisle})/${fan-aisle};
      if(part<.5){
        // Staggered rectangular slabs and a thin radial border, oriented to
        // the access walk. Keep the center unobstructed and unlettered.
        float row=floor(q.y/.834);
        slab=q/vec2(1.613,.834)+vec2(mod(row,2.)*.5,0);
        broad=.53*groove(r-14.8,.084,width)+.32*groove(r-15.14,.026,width);
        if(r>15.59){
          slab=vec2(theta*15.2788745,(r-15.59)/1.29);
          silver=mix(vec3(.35,.35,.33),vec3(.558,.534,.478),smoothstep(15.71,15.76,r));
        }
        float rimShadow=1.-smoothstep(0.,.79,${rim}-r);
        if(abs(theta)<${fan})shade-=rimShadow*.24;
      }else if(part<1.5){
        slab=vec2(arc*11.,strip.y);
        shade=1.-.24*smoothstep(.76,1.,strip.y);
        broad=.27*groove(strip.y-.083,.009,width);
        silver=vec3(.519,.495,.459);
      }else if(part<2.5){
        slab=vec2(theta*12.,strip.y);
        silver=vec3(.314,.315,.3);
        shade=.74+.24*smoothstep(.02,.6,strip.y)-.11*smoothstep(.66,.98,strip.y);
      }else if(part<3.5){
        slab=vec2(q.y/.891,strip.y);
        silver=vec3(.584,.564,.52);
        broad=(groove(strip.y-.141,.019,width)+groove(strip.y-.21,.019,width))*.42;
        brass=groove(abs(theta)-${aisle-.009},.00093,width*.048)*step(r,${crest.toFixed(4)});
      }else if(part<4.5){
        slab=q/vec2(.729,1.17);
        silver=mix(vec3(.513,.437,.36),vec3(.293,.28,.261),step(.439,abs(strip.x-.5)));
      }else if(part<5.5){
        slab=vec2(r+theta*22.,stoneCoord.z/.402);
        silver=vec3(.304,.297,.274);
        shade=.76+strip.y*.21;
      }else if(part<6.5){
        slab=vec2(theta*18.,strip.y);
        silver=vec3(.46,.432,.39);
      }else{
        slab=q*4.2;
        silver=mix(vec3(.083,.141,.046),vec3(.238,.321,.105),
          .51+.2*sin(q.x*2.3)+.12*sin(q.y*.95)+.157*sin(q.y*4.7-q.x*1.3));
        shade=.62+.31*smoothstep(.0,.3,strip.y);
      }
      vec2 distLine=abs(fract(slab+.5)-.5);
      float joint=part>6.5?0.:groove(min(distLine.x,distLine.y),.008,width);
      vec2 tex=part==2.||part==5.?vec2(q.x+q.y,stoneCoord.z):q;
      float grain=mix(cutGranite(floor(tex*67.)),cutGranite(floor(tex*169.)),.73);
      float fleck=1.+(grain-.5)*.39*closeRange;
      float wear=cutGranite(floor(slab))-.5;
      float stain=.966+.037*sin(q.x*1.88+sin(q.y*4.1))+.017*sin(q.y*.44+q.x*.73);
      float band=abs(abs(theta)-${aisle});
      float ledge=1.-smoothstep(.042,.243,band);
      float warm=(1.-day)*ledge*smoothstep(14.5,17.9,r)*(1.-smoothstep(25.6,29.,r));
      vec3 rock=mix(silver,vec3(.588,.326,.11),min(brass,.93));
      diffuseColor.rgb=rock*shade*fleck*stain*(1.+wear*.198)*(1.-.54*joint*closeRange)*(1.-broad)*(1.-wet*.17);
      if(part!=2.&&part!=5.)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.842,.875,.88),.68*snowPack);
      totalEmissiveRadiance+=warm*vec3(.114,.069,.027)*(.66+.34*stain)+.019*rock*(1.-day);
    `).replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor=mix(.84,.41,wet);
    `);
  };
  return m;
}

function guideLights(scene,light){
  const casework=new T.MeshStandardMaterial({color:0x735c41,metalness:.57,roughness:.41});
  const lens=new T.MeshStandardMaterial({color:0xfbe8bb,emissive:0xffd693});
  const model=new T.Object3D(),lights=[];
  for(const [material,radius,h] of [[casework,.088,.018],[lens,.059,.027]]){
    const inst=new T.InstancedMesh(new T.CylinderGeometry(radius,radius,h,12),material,rows*2);
    inst.name='湖畔石坪 · 引导灯';let i=0;
    for(const side of [-1,1])for(let j=0;j<rows;j++){
      const t=courtAngle+side*(aisle+.012);
      const r=rim+(j+.12)*depth;
      model.position.set(courtCenter[0]+r*Math.cos(t),stoneY+(j+1)*rise,courtCenter[1]+r*Math.sin(t));
      model.updateMatrix();inst.setMatrixAt(i++,model.matrix);
    }
    inst.computeBoundingSphere();scene.add(inst);lights.push(inst);
  }
  return (eye)=>{
    const visible=eye.distanceToSquared(lights[0].boundingSphere.center)<122*122;
    lens.emissiveIntensity=(1.-light.day.value)*2.7+.022;
    for(const item of lights)item.visible=visible;
  };
}

export function stoneCourt(scene,world,light,seats){
  const {p,indices,kind,uv}=stoneCourtMesh();
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.BufferAttribute(p,3));
  g.setAttribute('uv',new T.BufferAttribute(uv,2));
  g.setAttribute('surfaceId',new T.BufferAttribute(kind,1));
  g.setIndex(new T.BufferAttribute(indices,1));g.computeVertexNormals();g.computeBoundingSphere();
  const floor=new T.Mesh(g,finish(light));
  floor.name='湖畔石坪 · 扇形看台';floor.receiveShadow=true;scene.add(floor);
  world.createCollider(R.ColliderDesc.trimesh(p,new Uint32Array(indices)));
  for(const slot of stoneSeats()){
    const {x,y,z,yaw,facing}=slot;
    seats.push({point:new T.Vector3(x,y,z),yaw,facing,lakeCourt:true});
  }
  const lights=guideLights(scene,light);
  return eye=>{
    const d=eye.distanceToSquared(g.boundingSphere.center);
    floor.castShadow=d<105*105;
    lights(eye);
  };
}
