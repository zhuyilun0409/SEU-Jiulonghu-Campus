import * as T from 'three';
import R from '@dimforge/rapier3d-compat';
import {axis,cos,sin,inlay,bridgeU,terraces,landingV,promenade,aisleTrees} from './library-plan.js';

// Tile edges and inlay lines are in real metres. Filtering the grout by its
// projected width keeps the fine pattern stable on the way up to a drone view.
function stoneMaterial(light){
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.82});
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{pavers:light.libraryPaving,squares:light.districtMap,
      postGlow:light.lampMap,nightfall:light.day,rain:light.wet,frost:light.snowPack});
    s.vertexShader='attribute float bond;varying vec4 yard;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      yard=vec4(position,bond);
    `);
    s.fragmentShader=`
      varying vec4 yard;
      uniform sampler2D pavers,squares,postGlow;
      uniform float nightfall,rain,frost;
      float rule(float dis,float width,float pixel){
        float softness=max(pixel*.58,.003);
        return (1.-smoothstep(-softness,softness,abs(dis)-width*.5))*min(1.,width/(softness*1.3));
      }
      float randTile(vec2 point){
        vec3 a=fract(point.xyx*vec3(.1031,.11369,.13787));
        a+=dot(a,a.yzx+19.19);
        return fract((a.x+a.y)*a.z);
      }
      vec3 compass(vec2 xy,float pixel){
        vec2 a=abs(xy);
        float r=length(a),m=max(a.x,a.y),nearer=min(a.x,a.y);
        vec3 pale=vec3(.64,.618,.57),slate=vec3(.132,.14,.146);
        vec3 stone=mix(vec3(.512,.533,.563),pale,1.-smoothstep(7.4,7.66,r));
        float trim=max(rule(r-20.13,.17,pixel),rule(r-19.79,.072,pixel));
        trim=max(trim,rule(m-10.9,.152,pixel));
        trim=max(trim,rule(m-10.27,.074,pixel));
        trim=max(trim,rule(r-7.8,.143,pixel));
        trim=max(trim,rule(r-7.19,.103,pixel));
        trim=max(trim,rule(m-2.84,.162,pixel));
        trim=max(trim,rule(m-2.31,.067,pixel));
        trim=max(trim,rule(r-1.15,.217,pixel));
        if(m>2.81&&m<10.81){
          trim=max(trim,rule(nearer-.288,.097,pixel));
          trim=max(trim,rule(nearer,.068,pixel));
          if(nearer<.304&&m>9.88)trim=1.;
        }
        if(m<3.26&&nearer>2.49)trim=1.;
        if(m<11.1&&nearer>10.35)trim=1.;
        if(r>19.98)stone*=.84;
        return mix(stone,slate,trim);
      }
    `+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 p=yard.xz;
      float pixel=max(length(dFdx(p)),length(dFdy(p)));
      vec2 worldXZ=mat2(`+cos+','+(-sin)+','+sin+','+cos+`)*p;
      vec2 dim=vec2(1.26,.67);
      if(yard.w<.5){
        diffuseColor.rgb=compass(p-vec2(0.,`+inlay.v+`),pixel);
        dim=vec2(1.03,1.03);
      }else if(yard.w>1.5&&yard.w<2.5)dim=vec2(.4,.245);
      else if(yard.w>2.5&&yard.w<3.5)dim=vec2(.585);
      vec2 q=p/dim;
      if(yard.w>.5)q.x+=.5*mod(floor(q.y),2.);
      vec2 edge=abs(fract(q+.5)-.5)*dim;
      float joint=rule(min(edge.x,edge.y),.012,pixel);
      float tile=randTile(floor(q));
      float detail=1.-smoothstep(.19,1.4,pixel);
      vec3 patina=texture2D(pavers,p/vec2(3.17,2.34)).rgb;
      float grain=dot(patina,vec3(.22,.67,.11))-.457;
      if(yard.w>2.5&&yard.w<3.5){
        float chip=step(.48,tile);
        diffuseColor.rgb*=mix(1.,.66+.68*chip,detail);
      }
      if(yard.w==5.){
        dim=vec2(.61,.32);
        vec2 brick=p/dim;
        brick.x+=floor(brick.y)*.5;
        float cell=randTile(floor(brick));
        vec2 dist=abs(fract(brick+.5)-.5)*dim;
        float grout=rule(min(dist.x,dist.y),.011,pixel);
        float wear=texture2D(pavers,p.yx/vec2(12.52,10.46)).r;
        vec2 area=abs(p-vec2(-175.77,130.84));
        float runoff=smoothstep(.2,2.88,5.86-area.y);
        diffuseColor.rgb*=.69+grain*.714+wear*.43+.21*runoff+detail*(.43*(cell-.53)-.46*grout);
      }
      if(yard.w<3.5){
        diffuseColor.rgb*=1.+(.153*(tile-.5)-.39*joint)*detail+grain*.41;
      }
      vec2 mUv=(worldXZ+vec2(870.,880.))/2048.;
      vec3 mask=texture2D(squares,vec2(mUv.x,1.-mUv.y)).rgb;
      vec2 lUv=(worldXZ+vec2(820.,540.))*.98/1024.;
      float lightPool=texture2D(postGlow,vec2(lUv.x,1.-lUv.y)).r;
      diffuseColor.rgb*=1.-.59*mask.g;
      diffuseColor.rgb*=1.-.29*rain;
      // Rain leaves a thin reflective film on the large library forecourt.
      // Break it with the same tile seed used by the joints so the sheen
      // follows the paving scale instead of reading as a flat overlay.
      float wetFilm=rain*(.42+.58*detail)*(1.-.22*max(mask.g,lightPool));
      float wetStreak=pow(max(0.,sin(p.x*.61+p.y*.17+tile*4.7)),18.)*.5+.5;
      diffuseColor.rgb*=1.+wetFilm*.055;
      totalEmissiveRadiance+=mix(vec3(.015,.029,.041),vec3(.082,.126,.142),wetStreak)*wetFilm*.23;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.87,.90,.92),frost*clamp(.67-grain,0.,1.));
      totalEmissiveRadiance+=(vec3(.48,.281,.119)*mask.r+vec3(.22,.104,.036)*lightPool)*(1.-nightfall);
    `).replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor=clamp(.77+grain*.21-.37*rain,.21,.99);
    `);
  };
  return mat;
}

export function courtStone(group,world,light){
  const positions=[],colors=[],bonds=[],indices=[],tone=new T.Color();
  function vertex(x,h,z,kind=1){
    positions.push(x,h,z);colors.push(tone.r,tone.g,tone.b);bonds.push(kind);
  }
  function panel(x,z,w,d,y,color,kind){
    const i=bonds.length;
    tone.setHex(color);
    vertex(x-w/2,y,z-d/2,kind);vertex(x-w/2,y,z+d/2,kind);
    vertex(x+w/2,y,z+d/2,kind);vertex(x+w/2,y,z-d/2,kind);
    indices.push(i,i+1,i+2,i,i+2,i+3);
  }
  const rotation=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),axis);
  // The paving is clipped to a chord at the foot of the stair. Its collider
  // uses precisely the same fan and chord; the surrounding terraces remain walkable.
  const {r,v,edge,y}=inlay;
  const half=Math.acos((edge-v)/r),steps=136;
  tone.setHex(0xffffff);vertex(0,y,v,0);
  for(let j=0;j<=steps;j++){
    const a=(2*j/steps-1)*half;
    vertex(r*Math.sin(a),y,v+r*Math.cos(a),0);
    if(j)indices.push(0,j,j+1);
  }
  indices.push(0,steps+1,1);
  world.createCollider(R.ColliderDesc.trimesh(new Float32Array(positions),new Uint32Array(indices)).setRotation(rotation));
  // Chamfer on the southern edge, visible at the water steps.
  for(let k=1;k<=steps;k++){
    const i=bonds.length;
    for(const j of [k,k+1]){
      const x=positions[j*3],z=positions[j*3+2];
      tone.setHex(0xa3a297);vertex(x,y,z,1);
      tone.setHex(0x777465);vertex(x,.368,z,1);
    }
    indices.push(i,i+1,i+2,i+1,i+3,i+2);
  }

  const sandstone=0xd1cdc2,slate=0x747576,grit=0xa69d90;
  for(const side of [-1,1]){
    for(const [u,w] of terraces(side)){
      // Alternating darker brick mats and pale granite stripes, leaving
      // the middle aisle and the two through aisles clear of furniture.
      for(let j=0;j<7;j++){
        panel(side*u,60.23+5.64*j,w,3.64,1.382,j%2?0x968e83:0x9d9588,2);
      }
      for(const z of [107.73,114.09,117.72]){
        panel(side*u,z,w,z===117.72?2.36:2.24,.854,grit,2);
      }
      for(const k of [-1,1]){
        panel(side*(u+k*(w/2+.09)),84.3,.21,35.2,1.388,slate);
        panel(side*(u+k*(w/2+.09)),112.47,.21,13.32,.866,slate);
      }
    }
    // Dark rectangular sunken panels with a fine double stone reveal.
    for(const [u,w] of terraces(side,true)){
      panel(side*u,133.32,w+2.6,10.48,.402,0xc5baa6);
      panel(side*u,133.32,w-1.34,10.28,.412,0xe3ddc9);
      panel(side*u,133.32,w-1.66,9.97,.422,0x857e76,2);
      panel(side*u,133.32,w-2.16,9.41,.432,0x807977,2);
    }
    const cross=bridgeU(side);
    panel(cross,85.12,5.88,33.6,1.383,sandstone,3);
    panel(cross,112.48,5.88,13.25,.849,sandstone,3);
    panel(cross,134.87,6.18,20.36,.414,sandstone,3);
    for(const [z,d,h] of [[90.57,22.74,1.382],[112.58,13.45,.856]]){
      for(const u of [10.32,18.54])panel(side*u,z,.245,d,h,slate);
      for(const v1 of [-1,1])panel(side*14.42,z+v1*(d/2-.28),8.1,.123,h,slate);
    }
    panel(side*46.72,142.77,53.42,3.46,.409,0xb5b2ab,3);
    // Turquoise cross-campus strip at the step-free link, with pale borders.
    panel(side*45.3,landingV,55.4,2.28,.873,0xe8e4da);
    panel(side*45.3,landingV,55.4,1.957,.88,0x528989,4);
    panel(side*18.15,landingV,.19,1.94,.889,0xf6ede0,4);
  }
  // The dark bays under the two rows are perpendicular to the walk, with
  // the transverse walkway left intact. A single floor supports all insets.
  const {u:cx,v:cz,w:width,d:depth,h:floor}=promenade;
  world.createCollider(R.ColliderDesc.cuboid(width*.5,.083,depth*.5)
    .setTranslation(cx*cos+cz*sin,floor-.083,cz*cos-cx*sin).setRotation(rotation));
  panel(cx,cz,width,depth,floor,0xbab4aa);
  for(const [x,w] of [[-104.11,21.93],[-122.22,10.24]]){
    panel(x,131.46,w,11.04,floor+.008,0xe5daca);
    panel(x,131.46,w-.57,10.64,floor+.015,0x807772,5);
  }
  for(let i=0;i<9;i++){
    const u=-135.13-i*10.27;
    panel(u,130.98,9.81,10.85,floor+.009,0x9f9386);
    panel(u,130.98,9.34,10.61,floor+.014,i%3===0?0x756866:0x786f68,5);
  }
  for(const v of [125.48,136.51])panel(-175.84,v,92.52,.126,floor+.019,0xd9d2cb);
  for(const [x,v] of aisleTrees){
    panel(x,v,1.912,1.912,floor+.021,0xb8ac9d);
    panel(x,v,1.749,1.749,floor+.028,0x453f34);
  }
  // West promenade connects to the path beneath the tree rows.
  panel(-148.06,120.79,130.92,4.05,.152,0xb3a99b,2);
  panel(-148.06,120.79,130.92,2.85,.159,0xb9aea0,2);
  for(const v of [118.85,122.73])panel(-148.06,v,130.92,.115,.163,0xe0dacb);
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setAttribute('bond',new T.Float32BufferAttribute(bonds,1));
  geo.setIndex(indices);geo.computeVertexNormals();
  const mesh=new T.Mesh(geo,stoneMaterial(light));
  mesh.name='月牙湾 · 方圆拼花与花岗岩铺地';
  mesh.receiveShadow=true;
  group.add(mesh);
  return mesh;
}
