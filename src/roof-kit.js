import * as T from 'three';
import R from '@dimforge/rapier3d-compat';

// Instanced architectural finishes. Panel dimensions are in metres, so the
// mullions, cell grid and seams line up even on different roof slopes.
function photovoltaic(light){
  const m=new T.MeshStandardMaterial({roughness:.328,metalness:.245});
  m.onBeforeCompile=s=>{
    const v='varying vec4 cell;varying float panelSide;\n';
    s.uniforms.day=light.day;s.uniforms.solar=light.solar;
    s.vertexShader=v+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec2 span=vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[2].xyz));
      cell=vec4((position.xz+.5)*span,span);
      panelSide=normal.y;
    `);
    s.fragmentShader=v+'uniform float day;uniform vec3 solar;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 panelCount=max(vec2(1.),floor(cell.zw/vec2(1.11,1.82)+.5));
      vec2 at=cell.xy*panelCount/cell.zw;
      vec2 delta=fwidth(at);
      vec2 line=abs(fract(at+.5)-.5);
      float details=1.-smoothstep(.065,.42,max(delta.x,delta.y));
      float c1=1.-smoothstep(.005,.019+.46*delta.x,line.x);
      float c2=1.-smoothstep(.008,.023+.51*delta.y,line.y);
      vec2 printUV=fract(at*vec2(6.,11.));
      vec2 printD=abs(printUV-.5);
      float trace=smoothstep(.44,.495,max(printD.x,printD.y))*details;
      float edge=min(min(cell.x,cell.z-cell.x),min(cell.y,cell.w-cell.y));
      float rim=1.-smoothstep(.014,.04+.52*min(delta.x,delta.y),edge);
      vec3 navy=diffuseColor.rgb;
      float variation=.94+.067*sin(dot(floor(at),vec2(7.53,5.672)));
      vec3 grid=vec3(.383,.403,.432)*max(c1,c2)*(.48+.48*details);
      diffuseColor.rgb=navy*variation+grid+trace*vec3(.063,.092,.146);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.419,.462,.489),max(rim,1.-step(.99,panelSide)));
    `).replace('#include <opaque_fragment>',`
      float glancing=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
      outgoingLight+=vec3(.026,.06,.109)*day*glancing;
      #include <opaque_fragment>
    `);
  };
  m.customProgramCacheKey=()=>'library-pv';
  return m;
}

export function roofKit(scene,world,light,name,angle=.063,x0=0,z0=0){
  const group=new T.Group(),all=[[],[],[],[]];
  const c=Math.cos(angle),s=Math.sin(angle),up=new T.Vector3(0,1,0);
  const origin=(x,z)=>[x0+x*c+z*s,z0+z*c-x*s];
  const q=new T.Object3D();
  group.position.set(x0,0,z0);group.rotation.y=angle;group.name=name;scene.add(group);
  function add(layer,x,y,z,w,h,d,tone,turn=0,tilt=0){
    q.position.set(x,y,z);q.rotation.set(tilt,turn,0,'YXZ');
    q.scale.set(w,h,d);q.updateMatrix();all[layer].push([q.matrix.clone(),new T.Color(tone)]);
  }
  function solid(x,y,z,w,h,d,turn=0){
    const [u,v]=origin(x,z);
    world.createCollider(R.ColliderDesc.cuboid(w*.5,h*.5,d*.5).setTranslation(u,y,v).setRotation(
      new T.Quaternion().setFromAxisAngle(up,angle+turn)));
  }
  const box=(...args)=>add(0,...args),round=(...args)=>add(1,...args);
  const glass=(...args)=>add(3,...args);
  function panel(x,y,z,w,d,tone=0x29384f,tilt=.057,turn=0){
    add(2,x,y,z,w,.102,d,tone,turn,tilt);
  }
  function array(x0,x1,z0,z1,y,columns,rows,tilt=.057){
    const width=(x1-x0)/columns,depth=(z1-z0)/rows;
    for(let i=0;i<columns;i++)for(let j=0;j<rows;j++){
      const x=x0+(i+.5)*width,z=z0+(j+.5)*depth;
      panel(x,y,z,width-.202,depth-.132,[0x253047,0x2b3853,0x303d59,0x25364a][(i+3*j)%4],tilt);
      for(const k of [-1,1]){
        const rail=y-.098-k*tilt*(depth*.353);
        box(x,rail,z+k*depth*.353,width-.28,.077,.082,0xb4bbba);
        if((i+j)%2===0)for(const d of [-1,1])
          box(x+d*.41*width,rail-.135,z+k*depth*.353,.103,.295,.083,0x798086);
      }
    }
  }
  function finish(){
    const cases=[
      [new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.789}), '外构件'],
      [new T.CylinderGeometry(.5,.5,1,14),new T.MeshStandardMaterial({roughness:.565}), '风机与立柱'],
      [new T.BoxGeometry(),photovoltaic(light),'光伏方阵'],
      [new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.24,metalness:.175}), '采光带']
    ];
    for(const [i,items] of all.entries()){
      if(!items.length)continue;
      const [geo,mat,suffix]=cases[i];
      const m=new T.InstancedMesh(geo,mat,items.length);
      m.name=name+' · '+suffix;
      items.forEach(([transform,color],j)=>{m.setMatrixAt(j,transform);m.setColorAt(j,color)});
      m.receiveShadow=true;m.castShadow=true;
      group.add(m);
    }
    return all.map(items=>items.length);
  }
  return {group,origin,box,solid,round,glass,panel,array,finish};
}
