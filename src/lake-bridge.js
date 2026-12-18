// Photo 1978, checked against 1184 / 1286. The bearings of the roads at
// the two ends are held fixed. u,v are metres along the bridge's own axes.
import * as T from 'three';
import R from '@dimforge/rapier3d-compat';

const a=.0495,c=Math.cos(a),s=Math.sin(a);
const x0=-181.84,z0=-53.46,half=3.62,top=.34;
const centres=[[0,0],[0,21.55],[-18.85,21.55],[-18.85,41.19],[-37.70,41.19],[-37.70,60.83],[-56.55,60.83],[-56.55,91.58]];
const abs=([u,v])=>[x0+c*u+s*v,z0+c*v-s*u];
export const bridgeWalk=centres.map(abs);
export const bridgePin=['九曲桥',...abs([0,-9.4]),a+Math.PI];

function offset(d){
  return centres.map(([x,z],i)=>[x+d,z+(i&&i!==centres.length-1?d:0)]);
}
export const oldCrossing=(x,z)=>x>-242&&x< -174&&z> -57&&z<47;
export function keepOtherBridges(p,index){
  let n=0;
  for(let i=0;i<index.length;i+=3){
    const k=index[i]*3;
    if(oldCrossing(p[k],p[k+2])&&oldCrossing(p[3*index[i+1]],p[3*index[i+1]+2])&&
       oldCrossing(p[3*index[i+2]],p[3*index[i+2]+2]))continue;
    index[n++]=index[i];index[n++]=index[i+1];index[n++]=index[i+2];
  }
  return index.subarray(0,n);
}

// A signed transverse coordinate in metres, interpolated on the same
// mitres as the railings. On a north/south run it varies only in X, on an
// east/west run only in Z. Each isoline is one continuous right-angle path.
export const inlayWidth=1.19;

function paving(light){
  const mat=new T.MeshStandardMaterial({color:0xf2e8dd,roughness:.724,side:T.DoubleSide});
  mat.onBeforeCompile=shader=>{
    shader.uniforms.sand=light.libraryPaving;
    shader.uniforms.day=light.day;
    shader.uniforms.wet=light.wet;
    shader.vertexShader='attribute float acrossDeck;varying float inset;varying vec2 local;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nlocal=position.xz;inset=acrossDeck;');
    shader.fragmentShader=`
      varying vec2 local;
      varying float inset;
      uniform sampler2D sand;
      uniform float day,wet;
      float flake(vec2 p){
        vec3 h=fract(vec3(p.xyx)*vec3(.1131,.103,.137));
        h+=dot(h,h.yzx+21.31);return fract((h.x+h.y)*h.z);
      }
    `+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      // The red stone ends square on the landing. fwidth filters the two
      // edges at flying height without rounding or moving a corner.
      float band=max(abs(inset)-${(inlayWidth/2).toFixed(3)},max(-6.8-local.y,local.y-91.58));
      float aa=max(.001,fwidth(band)*.521);
      float stone=1.-smoothstep(-aa,aa,band);
      vec2 grid=local*vec2(1.625,2.461);
      vec2 tile=floor(grid);
      vec2 dist=abs(fract(grid+.5)-.5);
      float width=max(.0001,length(fwidth(grid)));
      float joint=min(dist.x,dist.y);
      float grout=(1.-smoothstep(.004,.009+.52*width,joint))*(1.-smoothstep(.0,.34,width));
      float dust=flake(floor(local*221.));
      float pores=(dust-.53)*(1.-smoothstep(.007,.052,width));
      vec3 hue=mix(vec3(.904,.859,.812),vec3(.443,.191,.178),stone);
      float variation=.909+.113*flake(tile)+.051*flake(floor(tile/5.))+.32*pores;
      float grit=dot(texture2D(sand,local*.317).rgb,vec3(.24,.63,.13));
      float darker=.71+.371*clamp(grit,.05,.89);
      float pigment=flake(floor(local*59.));
      float shale=flake(floor(local*13.));
      float dampEdge=smoothstep(2.56,3.56,abs(inset));
      float trim=(1.-smoothstep(.007,.018+min(aa,.051),abs(band)))*(1.-smoothstep(.008,.16,width));
      hue*=mix(vec3(1.),vec3(.902,.882,.823),dampEdge*(.34+.56*wet));
      hue*=1.+(.139*(pigment-.5)+.062*(shale-.5))*(1.-smoothstep(.013,.064,width));
      diffuseColor.rgb*=hue*variation*darker*(1.-.435*grout)*(.97-.18*wet)*(1.-.237*trim);
      totalEmissiveRadiance+=diffuseColor.rgb*vec3(.064,.044,.032)*(1.-day);
    `).replace('#include <opaque_fragment>',`
      #include <opaque_fragment>
      gl_FragColor.a=1.-.63*wet-.22*(1.-day);
    `);
  };
  return mat;
}

// The pale ellipse at the landing continues off the stone onto the lawn.
// Follow the shallow ramp across the central strip and sink the two ends.
function landingBand(group){
  const map=(u,v)=>new T.Vector3((1239-u)*(18.85/98),0,21.55+(768-v)*(19.64/100));
  const curve=new T.CubicBezierCurve3(map(1183,913),map(1258,881),map(1381,963),map(1168,1007));
  const positions=[],faces=[];
  for(let i=0;i<=160;i++){
    const t=i/160,q=curve.getPoint(t),d=curve.getTangent(t);
    for(const k of [-1,1]){
      const x=q.x+k*d.z*.187,z=q.z-k*d.x*.187;
      const deck=z> -6.8?.178+.162*(z+6.8)/6.8:.178+.015*(z+6.8)/27;
      const blend=T.MathUtils.smoothstep(Math.abs(x),half,half+.44);
      const y=T.MathUtils.lerp(deck+.009,.054,blend);
      positions.push(x,y,z);
    }
    if(i>0){const j=i*2;faces.push(j-2,j,j-1,j,j+1,j-1)}
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setIndex(faces);geo.computeVertexNormals();
  const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({color:0xf2ede1,side:T.DoubleSide,roughness:.737}));
  mesh.name='九曲桥 · 北岸弧形石带';mesh.receiveShadow=true;group.add(mesh);
}

// Keep the stone, the copper rails, the low lights and the Rapier solids
// on the very same offset lines, even at the twelve inner and outer mitres.
export function buildCrossing(scene,world,light,planting,fixtures){
  const group=new T.Group(),stone=[],postBases=[],posts=[],spans=[];
  const v=new T.Object3D(),up=new T.Vector3(0,1,0);
  group.name='九曲桥 · 七段折桥';
  group.position.set(x0,0,z0);group.rotation.y=a;scene.add(group);
  function piece(u,h,w,width,height,depth,color){
    v.position.set(u,h,w);v.scale.set(width,height,depth);v.updateMatrix();
    stone.push([v.matrix.clone(),new T.Color(color)]);
  }
  const rotation=new T.Quaternion().setFromAxisAngle(up,a);
  function solid(u,h,w,width,height,depth){
    const [x,z]=abs([u,w]);
    world.createCollider(R.ColliderDesc.cuboid(width/2,height/2,depth/2).setRotation(rotation).setTranslation(x,h,z));
  }
  const p=[],ids=[],across=[];
  function slice(x1,z1,x2,z2,y){
    const i=p.length/3;
    p.push(x1,y,z1,x2,y,z2);
    across.push((x1-x2)*.5,(x2-x1)*.5);
    if(i)ids.push(i-2,i,i-1,i-1,i,i+1);
  }
  // A shallow approach meets the pre-existing campus trail at both ends.
  slice(-3.28,-43.8,3.28,-43.8,.156);
  slice(-half,-33.8,half,-33.8,.163);
  slice(-half,-6.8,half,-6.8,.178);
  const left=offset(-half),right=offset(half);
  for(let i=0;i<centres.length;i++)slice(...left[i],...right[i],top);
  slice(-56.55-2.27,96.3,-56.55+2.27,96.3,.163);
  const deck=new T.BufferGeometry();
  deck.setAttribute('position',new T.Float32BufferAttribute(p,3));deck.setIndex(ids);deck.computeVertexNormals();
  deck.setAttribute('acrossDeck',new T.Float32BufferAttribute(across,1));
  const path=new T.Mesh(deck,paving(light));path.receiveShadow=true;
  path.name='九曲桥 · 石英与红色嵌带';group.add(path);
  landingBand(group);
  const verts=p.slice();
  for(let k=0;k<p.length;k+=3){
    [verts[k],verts[k+2]]=abs([p[k],p[k+2]]);
  }
  world.createCollider(R.ColliderDesc.trimesh(new Float32Array(verts),new Uint32Array(ids)));
  for(let i=1;i<centres.length;i++){
    const [u,z]=centres[i],[x,w]=centres[i-1],end=i===centres.length-1;
    const x1=Math.min(x,u)-half,x2=Math.max(x,u)+half;
    const z1=Math.min(z,w)-(i===1?0:half),z2=Math.max(z,w)+(end?0:half);
    // Split the beams just short of the surface for a continuous inset fascia.
    piece((x1+x2)/2,-.089,(z1+z2)/2,x2-x1,.752,z2-z1,0xb7aea1);
    piece((x1+x2)/2,.294,(z1+z2)/2,x2-x1-.006,.081,z2-z1-.006,0xe6dfd5);
    if(!end){
      piece(u,-1.56,z,1.39,2.57,1.41,0x888675);
      piece(u,-.51,z,2.13,.29,2.15,0xaaa594);
    }
  }
  for(const side of [-1,1]){
    const edges=offset(side*(half-.189));
    for(let j=1;j<edges.length;j++){
      const [u,z]=edges[j],[x,w]=edges[j-1];
      const du=u-x,dv=z-w,L=Math.hypot(du,dv);
      const n=Math.max(4,Math.round(L/2.66));
      const along=Math.abs(du)>Math.abs(dv);
      const rail=(y,h,depth,color)=>piece((u+x)/2,y,(z+w)/2,along?L+.02:depth,h,along?depth:L+.02,color);
      rail(.424,.169,.34,0xd2cabc);
      rail(.523,.041,.326,0xe3dac7);
      rail(1.415,.121,.22,0xe8e1d0);
      rail(1.483,.026,.209,0xb4966d);
      rail(-.164,.132,.47,0xa29887);
      rail(.209,.158,.486,0xdcd5c9);
      spans.push([abs([x,w]),abs([u,z])]);
      solid((x+u)/2,.934,(w+z)/2,along?L+.2:.269,1.19,along?.269:L+.2);
      for(let i=0;i<n+(j===7?1:0);i++){
        const t=i/n,X=x+t*du,Z=w+t*dv;
        const corner=!i||i===n,scale=corner?1.12:1;
        for(const [y,h,r,color] of [[.573,.218,.423,0xc7bcaa],[1.024,.834,.297,0xe3d9c6],
          [1.461,.124,.365,0xc9bfac],[1.546,.068,.402,0xe8e1d7],[1.59,.033,.333,0xd9cdb5]])
          piece(X,y,Z,r*scale,h,r*scale,color);
        const [wx,wz]=abs([X,Z]);
        postBases.push([wx,top,wz]);
        const lantern=corner||i%4===0&&i<n-1;
        posts.push({x:wx,z:wz,scale,lantern,angle:a});
        if(lantern)planting.lamp(wx,1.747,wz,true);
      }
    }
  }
  const blocks=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.877}),stone.length);
  blocks.material.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{day:light.day,wet:light.wet});
    s.vertexShader='varying vec3 railPos;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nrailPos=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader='varying vec3 railPos;uniform float day,wet;\n'+s.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        float h=railPos.y;
        vec3 point=railPos;
        float pore=fract(52.982*fract(dot(floor((point.xz+point.y*.648)*243.),vec2(.06711,.00584))));
        float near=1.-smoothstep(3.2,36.,distance(cameraPosition,point));
        float base=smoothstep(-.97,-.238,h+.036*sin(point.x*2.+point.z));
        float streak=.045*sin(9.*point.x+5.*point.z+.459*sin(14.*h));
        diffuseColor.rgb*=(.97+.26*near*(pore-.5)+streak)*(.544+.456*base)*(1.-.29*wet);
        float glow=(1.-day)*exp(-abs(h-1.324)*4.16);
        totalEmissiveRadiance+=diffuseColor.rgb*vec3(.48,.297,.12)*glow;
      `);
  };
  stone.forEach(([matrix,color],i)=>{blocks.setMatrixAt(i,matrix);blocks.setColorAt(i,color)});
  blocks.name='九曲桥 · 石栏与望柱';blocks.receiveShadow=blocks.castShadow=true;group.add(blocks);
  fixtures.bridge(spans);
  scene.userData.jiuqu={postBases,posts,walk:bridgeWalk,width:half*2,inlayWidth,approaches:[abs([0,-43.8]),abs([-56.55,96.3])]};
}

export function onCrossing(x,z){
  if(x< -241||x> -173||z< -103||z>48)return false;
  const u=(x-x0)*c-(z-z0)*s,v=(x-x0)*s+(z-z0)*c;
  if(v<=0)return Math.abs(u)<4.3;
  for(let i=1;i<centres.length;i++){
    const [x1,z1]=centres[i-1],[x2,z2]=centres[i];
    if(u>=x2-4.1&&u<=x1+4.1&&v>=z1-4.1&&v<=z2+4.1)return true;
  }
  return false;
}
