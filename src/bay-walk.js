import * as T from 'three';
import R from '@dimforge/rapier3d-compat';
import {axis} from './library-plan.js';

// Sample the surveyed edge and the middle of the six-spoke lawn path in
// library coordinates. Preserve both ends at the original bridge junctions.
const waterline=[
  [-48.10,153.53],[-41.64,164.21],[-33.34,171.43],[-23.69,177.72],[-12.73,181.18],
  [-.31,181.73],[11.73,180.22],[21.03,175.86],[30.21,169.61],[37.58,161.35],[43.09,153.08]
];
const innerArc=[
  [-113,157.4],[-109.04,172.95],[-103.77,186],[-96.91,197.9],[-88.78,209.39],
  [-78.25,219.9],[-66.71,229.05],[-50.65,238.4],[-34.02,245.15],[-17.35,248.6],
  [-1.55,249.7],[14.8,248.02],[30.48,244.88],[46.85,238.5],[59.85,231.1],
  [73.65,220.25],[85.11,209.06],[93.8,197.15],[100.7,185.55],[106.75,171.17],[110.43,157.25]
];

function granite(light){
  const mat=new T.MeshStandardMaterial({map:light.libraryPaving.value,vertexColors:true,side:T.DoubleSide,roughness:.74});
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{timeWalk:light.t,walkDay:light.day,rainfall:light.wet,walkSnow:light.snowPack,lightsWalk:light.districtMap});
    const vary='varying vec3 walkP;varying vec2 courses;\n';
    s.vertexShader=vary+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      walkP=(modelMatrix*vec4(position,1.)).xyz;
      courses=uv;
      vMapUv=uv/vec2(3.3,2.5);
    `);
    s.fragmentShader=vary+'uniform float timeWalk,walkDay,rainfall,walkSnow;uniform sampler2D lightsWalk;\n'+s.fragmentShader
      .replace('#include <map_fragment>',`
        #include <map_fragment>
        vec3 stoneSample=diffuseColor.rgb;
        diffuseColor=vec4(diffuse*(.79+.46*dot(stoneSample,vec3(.22,.68,.10))),opacity);
      `).replace('#include <color_fragment>',`
        #include <color_fragment>
        float wall=1.-step(.099,walkP.y);
        vec2 q=courses/mix(vec2(1.24,.69),vec2(.88,.39),wall);
        q.x+=.5*mod(floor(q.y),2.);
        vec2 tile=abs(fract(q+.5)-.5);
        vec2 fw=fwidth(q)+.0001;
        vec2 grout=(1.-smoothstep(vec2(.001),vec2(.011)+.35*fw,tile))*min(vec2(1.),.026/fw);
        float grain=fract(sin(dot(floor(q),vec2(73.31,371.27)))*2571.248);
        float splash=1.-smoothstep(-.99,-.49,walkP.y+.042*sin(q.x*5.3)+.026*sin(q.x*9.2+timeWalk*.58));
        float near=1.-smoothstep(44.,110.,distance(cameraPosition,walkP));
        diffuseColor.rgb*=(.957+.095*grain-.52*max(grout.x,grout.y)*near)*(1.-.45*wall);
        diffuseColor.rgb*=1.-.19*rainfall;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.053,.102,.078),splash*.79);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.85,.916,.973),walkSnow*.73*(1.-wall));
        vec2 uvLight=(walkP.xz+vec2(870.,880.))/2048.;
        vec3 occ=texture2D(lightsWalk,vec2(uvLight.x,1.-uvLight.y)).rgb;
        diffuseColor.rgb*=1.-.68*occ.g;
        totalEmissiveRadiance+=vec3(.49,.29,.155)*occ.r*(1.-walkDay);
        float fleck=.46+.38*sin(11.*q.x+.84*timeWalk+2.4*sin(q.x*.86+timeWalk));
        totalEmissiveRadiance+=splash*walkDay*vec3(.024,.05,.043)*fleck;
      `).replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        roughnessFactor=.79-.28*splash-.23*rainfall;
      `);
  };
  return mat;
}

export function bayWalk(group,world,light){
  const xyz=[],colors=[],uv=[],faces=[],support=[],tone=new T.Color();
  // Each adjacent pair of stations forms an extruded cross section. A separate
  // index list sends only supporting surfaces and the wet wall to physics.
  function run(points,count,profile){
    const line=new T.CatmullRomCurve3(points.map(([u,v])=>new T.Vector3(u,0,v)));
    const track=line.getSpacedPoints(count);
    let length=0;
    const stride=2*(profile.length-1);
    for(let i=0;i<=count;i++){
      const p=track[i],tangent=track[Math.min(i+1,count)].clone().sub(track[Math.max(0,i-1)]).normalize();
      if(i)length+=p.distanceTo(track[i-1]);
      for(let k=1;k<profile.length;k++){
        const [,,hex,solid]=profile[k],j=xyz.length/3;
        tone.setHex(hex);
        for(const [offset,h] of [profile[k-1],profile[k]]){
          xyz.push(p.x-tangent.z*offset,h,p.z+tangent.x*offset);
          colors.push(tone.r,tone.g,tone.b);uv.push(length,h>.095?offset:h);
        }
        if(!i)continue;
        const quad=[j-stride,j-stride+1,j,j-stride+1,j+1,j];
        faces.push(...quad);
        if(solid)support.push(...quad);
      }
    }
  }
  const coping=0xc1bfb4,edge=0x858781,graniteFloor=0xd4d4ce;
  run(waterline,123,[
    [-.647,-1.34],[-.647,.131,0x9b988d,true],[-.673,.17,edge,true],
    [-.673,.203,coping,true],[-.115,.203,0xe0ddd4,true],[-.065,.182,edge,true],
    [.436,.182,0xb8bab5,true],[.552,.182,0x959c98,true],[2.355,.182,graniteFloor,true],
    [2.52,.182,0xf8f6ed,true],[4.324,.182,graniteFloor,true],[4.45,.182,0x999d99,true],
    [4.882,.182,0xbdbdb7,true],[5.007,.151,edge,true],[5.007,.025,edge]
  ]);
  const collisionPositions=new Float32Array(xyz);
  run(innerArc,210,[
    [-2.946,.058],[-2.946,.142,edge],[-2.788,.165,0xb1b1aa],[-2.632,.165,0xdedcd5],
    [-.081,.165,graniteFloor],[.081,.165,0xf6f3e7],[2.632,.165,graniteFloor],
    [2.788,.165,0xdedcd5],[2.946,.142,0xb1b1aa],[2.946,.052,edge]
  ]);
  // North and south faces of both narrow water channels. Keep the original
  // bridge deck and lantern clearances, including the slightly skewed east bank.
  for(const ends of [
    [[-30.38,146.67],[-196.91,146.31]],[[192.61,147.02],[25.17,146.64]],
    [[-197.31,153.08],[-48.1,153.53]],[[43.09,153.08],[192,153.88]]
  ]){
    run(ends,3,[[-.125,-1.35],[-.125,.136,0x9e9c95],[-.155,.18,edge],[.214,.18,coping],[.29,.145,edge]]);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setIndex(faces);geo.computeVertexNormals();
  const path=new T.Mesh(geo,granite(light));
  path.name='月牙湾 · 石驳岸与半环步道';path.receiveShadow=true;
  group.add(path);
  world.createCollider(R.ColliderDesc.trimesh(collisionPositions,new Uint32Array(support))
    .setRotation(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),axis)));
  return path;
}
