import * as T from 'three';
import R from '@dimforge/rapier3d-compat';
import {axis,cos,sin,campusPoint} from './library-plan.js';
import {galleryWalk,gardenPath,promenadeRows} from './east-bank.js';

// The footpath meets the existing bridge at its north landing. Offsetting
// stations along a continuous normal avoids overlapping wedges on the bends.
function redPath({scene,world,light},grass,paths){
  const material=new T.MeshStandardMaterial({roughness:.83,vertexColors:true});
  material.onBeforeCompile=s=>{
    s.uniforms.clockWet=light.wet;
    s.uniforms.pathLight=light.districtMap;
    s.uniforms.pathDay=light.day;
    s.vertexShader='varying vec2 gravel,positionOnMap;\n'+s.vertexShader
      .replace('#include <begin_vertex>',`
        #include <begin_vertex>
        gravel=uv;
        positionOnMap=(modelMatrix*vec4(position,1.)).xz;
      `);
    s.fragmentShader='varying vec2 gravel,positionOnMap;uniform float clockWet,pathDay;uniform sampler2D pathLight;\n'+s.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        vec2 unit=gravel/vec2(.308,.158);
        unit.x+=.5*mod(floor(unit.y),2.);
        vec2 differential=max(fwidth(unit),vec2(.00001));
        vec2 seam=(1.-smoothstep(vec2(.005),differential*.67+.013,abs(fract(unit+.5)-.5)))
          *(1.-smoothstep(vec2(.042),vec2(.57),differential));
        vec3 cell=fract(floor(unit).xyx*vec3(.1031,.103,.0973));
        cell+=dot(cell,cell.yzx+33.33);
        float chip=fract((cell.x+cell.y)*cell.z);
        vec2 tap=(positionOnMap+vec2(870.,880.))/2048.;
        vec3 atlas=texture2D(pathLight,vec2(tap.x,1.-tap.y)).rgb;
        diffuseColor.rgb*=(.915+.17*chip-.28*max(seam.x,seam.y))*(1.-.32*clockWet)*(1.-.52*atlas.g);
        totalEmissiveRadiance+=(1.-pathDay)*vec3(.34,.209,.091)*atlas.r;
      `);
  };
  const curve=new T.CatmullRomCurve3(gardenPath.map(([x,z])=>new T.Vector3(x,0,z)));
  const track=curve.getSpacedPoints(108),xyz=[],color=[],uv=[],index=[];
  const offsets=[-1.52,-1.41,-1.345,1.345,1.41,1.52],stride=(offsets.length-1)*2;
  const tints=[0xada698,0xf2dbc0,0xb46554,0xf2dbc0,0xada698].map(h=>new T.Color(h));
  let length=0;
  for(let i=0;i<track.length;i++){
    const p=track[i],a=track[Math.max(0,i-1)],b=track[Math.min(track.length-1,i+1)];
    const dir=b.clone().sub(a).normalize();
    if(i)length+=p.distanceTo(a);
    const h=.162+.19*T.MathUtils.smoothstep(i,track.length-6,track.length-1);
    for(let j=1;j<offsets.length;j++){
      const k=xyz.length/3;
      for(const dx of [offsets[j-1],offsets[j]]){
        xyz.push(p.x+dx*dir.z,h,p.z-dx*dir.x);
        color.push(...tints[j-1].toArray());uv.push(dx,length);
      }
      if(i)index.push(k-stride,k,k-stride+1,k-stride+1,k,k+1);
    }
    const [x,,z]=campusPoint(p.x,0,p.z);
    if(i){
      const [u,,v]=campusPoint(a.x,0,a.z);
      paths.push([[u,v],[x,z]]);
    }
    const x0=Math.floor((x+900)*2),z0=Math.floor((z+800)*2);
    for(let j=-4;j<=4;j++)for(let k=-4;k<=4;k++)if(j*j+k*k<17)grass[(z0+j)*4096+x0+k]=0;
  }
  const geom=new T.BufferGeometry();
  geom.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  geom.setAttribute('color',new T.Float32BufferAttribute(color,3));
  geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geom.setIndex(index);geom.computeVertexNormals();geom.rotateY(axis);
  const trail=new T.Mesh(geom,material);trail.receiveShadow=true;
  trail.name='图书馆东 · 临水红砖步道';scene.add(trail);
  world.createCollider(R.ColliderDesc.trimesh(geom.attributes.position.array,new Uint32Array(index)));
}

export function eastGarden(ctx,grass,paths){
  const {frame,put,type,solidBox,seats,planting}=ctx;
  const f=frame(0,0,axis),pt=f.point;
  const box=(kind,x,y,z,w,h,d,tone,yaw=0)=>put(kind,pt(x,y,z),axis+yaw,w,h,d,tone);
  const curb=(...a)=>box('花园路缘',...a),trim=(...a)=>box('构件',...a);
  const tile=(x,y,v,w,d,tone)=>box('中轴石径',x,y-.034,v,w,.068,d,tone);
  const cream=0xe9e5d8,ink=0x4a4943,ash=0x8b8478,wood=0x815437;
  redPath(ctx,grass,paths);
  // The landing and bridge share a narrow brick band. Span the joint
  // across both old abutment polygons, at the deck's actual elevation.
  const theta=Math.atan2(13.77,6.37);
  box('中轴石径',185.56,.335,28.36,3.957,.054,15.47,0xb26452,theta);
  for(const k of [-1,1]){
    box('花园路缘',185.56+k*1.49*Math.cos(theta),.367,28.36-k*1.49*Math.sin(theta),.079,.028,15.47,0xe2c9a9,theta);
  }
  for(let j=0;j<47;j++){
    const d=(j-23)*.326;
    trim(185.56+d*Math.sin(theta),.367,28.36+d*Math.cos(theta),2.916,.017,.016,0x914a37,theta);
  }
  // The two rows of plane trees frame long, dark inset mats. The step-free
  // cycle line skirts the north edge, clear of tree wells and the end bridges.
  tile(183.3,.173,132,124,21.72,0xc2bfb4);
  solidBox(f,183.3,.084,132,124,.17,21.72);
  for(const u of promenadeRows){
    const periphery=u>218;
    tile(u,.188,131.53,6.25,9.47,periphery?0xaba9a1:0x786f68);
    for(const k of [-1,1])tile(u+k*3.06,.192,131.53,.108,9.47,0xcac5b1);
    for(const v of [124.88,138.46]){
      curb(u,.208,v,2.97,.088,2.89,0xe1dcca);
      box('花境',u,.315,v,2.79,.277,2.71,0x5c7c30);
      for(const sign of [-1,1])trim(u+sign*.27,.42,v,.05,.21,.56,0x4f4e41);
    }
  }
  for(const v of [121.6,141.58])tile(183.3,.184,v,123.8,.246,0xeae6d5);
  tile(152.64,.185,119.21,64.37,1.68,0x5b8988);
  for(const u of [130.71,145.69,160.26,175.84,187.77,201.85]){
    curb(u,.402,144.23,1.73,.56,1.74,0x989789);
    curb(u,.681,144.23,1.79,.086,1.78,cream);
    box('花境',u,1.077,144.23,1.6,.789,1.61,0x547338);
    solidBox(f,u,.819,144.23,1.75,1.32,1.75);
  }

  // Low white returns, a dark roof membrane and a shaded, open-sided walk.
  // The covered areas use the photographed footprint. The vertical detail
  // under the canopy is an interpretation, with an unobstructed through aisle.
  function roof(x,v,w,d){
    curb(x,3.56,v,w,.207,d,cream);
    curb(x,3.73,v,w-.14,.142,d-.14,ink);
    for(const k of [-1,1]){
      curb(x+k*(w/2-.056),3.817,v,.129,.32,d,cream);
      curb(x,3.817,v+k*(d/2-.06),w,.32,.137,cream);
      trim(x+k*(w/2-.25),3.413,v,.167,.148,d,ash);
    }
    solidBox(f,x,3.687,v,w,.51,d);
  }
  const post=(x,z)=>{
    curb(x,1.904,z,.259,3.12,.258,cream);
    trim(x,.491,z,.421,.377,.417,ash);
    trim(x,3.372,z,.373,.146,.366,ink);
    solidBox(f,x,1.878,z,.32,3.2,.319);
  };
  function light(x,z,y=3.409){
    trim(x,y,z,.342,.092,.34,0x605640);
    box('灯',x,y-.06,z,.264,.039,.264,0xffe8bb);
    const p=pt(x,0,z);planting.shine(p.x,p.z,4.27);
  }
  function floor(x,z,w,d,h){
    tile(x,h,z,w,d,0xd6d3c7);
    curb(x,h*.45-.022,z,w,h-.023,d,0x999384);
    solidBox(f,x,h*.5,z,w,h,d);
  }
  floor(195.3,70.96,4.32,37.3,.332);
  floor(198.21,53.28,15.86,5.06,.341);
  floor(203.66,60.24,4.11,12.9,.335);
  floor(211.04,53.8,10.74,5.26,.174);
  for(let j=0;j<3;j++){
    const p=galleryWalk[j],q=galleryWalk[j+1];
    paths.push([p,q].map(([u,v])=>{const a=pt(u,0,v);return [a.x,a.z]}));
  }
  paths.push([[195.3,53],[195.3,88.34]].map(([u,v])=>{const a=pt(u,0,v);return [a.x,a.z]}));
  roof(198.21,53.28,16.21,4.97);
  roof(203.66,61.078,4.08,10.62);
  roof(195.3,60.911,4.046,10.284);
  for(const x of [190.67,193.61,196.99,202.02,205.31]){
    post(x,51.17);
    if(x===190.67||x===205.31)post(x,55.37);
  }
  for(const x of [193.61,196.99,202.02,205.31])for(const z of [60.46,65.72])post(x,z);
  for(const [x,z] of [[192.7,53.2],[198.3,53.2],[203.7,53.2],[203.7,63.03],[195.32,62.43]])light(x,z);
  for(const x of [193.61,196.99])for(let j=0;j<5;j++){
    const z=68.26+j*4.73;
    post(x,z);trim(x,3.46,z,.203,.252,4.77,wood);
    if(j%2===0)light(x,66.2+j*4.73,3.28);
  }
  for(let j=0;j<45;j++){
    const z=66.312+.52*j;
    trim(195.3,3.644,z,4.276,.171,.133,j%3===0?0x82573d:0x665042);
    if(j%4===1){
      box('花境',194.21+.744*Math.sin(j),3.782,z,2.137,.272,1.26,0x567326);
    }
  }
  for(const z of [62.97,70.62,80.05]){
    const x=196.417;
    for(const k of [-.943,.943])trim(x,.528,z+k,.583,.427,.152,0x595952);
    for(let j=0;j<5;j++)trim(x+j*.096-.19,.81,z,.082,.11,2.67,j%2?wood:0x986844);
    solidBox(f,x,.569,z,.518,.49,2.68);
    for(const k of [-.657,.657])seats.push({point:pt(x,.335,z+k),yaw:axis-Math.PI/2,facing:axis+Math.PI/2});
  }
  // Broken bands of groundcover along the path and around the rear
  // columns. Leave space between the planted clusters to reach the water.
  for(const [x,z,count,length,theta] of [
    [211.4,90.72,19,15,.25],[206,72.94,12,7.9,.04],[228.31,53.62,23,22,.544],
    [191.02,78.06,15,11.2,.07],[190.81,60.12,13,8,.17],[202.12,91.5,11,7.72,1.446],
    [139,108.47,24,23,1.58],[164,39.52,11,8,.677],[156.7,76.66,8,6,.43]
  ]){
    for(let j=0;j<count;j++){
      const d=(j/(count-1)-.5)*length,offset=Math.sin(j*.39)*.66;
      const u=x+d*Math.sin(theta)+offset*Math.cos(theta),v=z+d*Math.cos(theta)-offset*Math.sin(theta);
      const h=.564+.164*Math.sin(j*3.82+z);
      box('花境',u,h*.49,v,1.09,h,1.19,j%3?0x466a31:0x577c38,theta);
      for(let k=0;k<3;k++)box('叶',u+.52*Math.cos(k*2.11+j),h-.163,v+.49*Math.sin(k*2.3+j),.89,.43,.88,0xc5d8a5,j+k*2.06);
    }
  }
  for(const [x,z] of [[190.91,62.41],[191.33,81.76],[200.73,83.63],[161.26,89.28],[211,45.3],[220.88,81.37],[201.77,41.82]]){
    const p=pt(x,0,z);planting.shine(p.x,p.z,4.68);
    trim(x,.149,z,.271,.274,.28,0x2e3a39);
    box('灯',x,.285,z,.198,.031,.19,0xffe3a5);
  }
  // Lily patches follow the wider shoreline and stay out of the swim logic.
  const leaf=new T.CircleGeometry(.5,12,.17,Math.PI*2-.31).rotateX(-Math.PI/2);
  type('东岸浮叶',leaf,new T.MeshLambertMaterial({side:T.DoubleSide}),216,0,false);
  for(const [u,v,r] of [[179,92,2.18],[175.6,88.77,1.68],[170.4,83.4,1.05],[182.86,80.3,1.94],[174.1,55.84,2.55],[178.42,53.66,1.27],[167,72.3,.89]]){
    for(let k=0;k<r*r*12;k++){
      const a=k*2.39996,w=.425+.26*Math.cos(a*3.52),d=Math.sqrt(k/12);
      box('东岸浮叶',u+d*Math.cos(a),-.949+.013*Math.sin(a),v+d*Math.sin(a),w,1,w*.93,
        [0x637c32,0x799147,0x8ba350,0x587942][k%4],a);
    }
  }
  for(let j=1600;j<2079;j++)for(let i=2022;i<2316;i++){
    const x=i*.5-899.75,z=j*.5-799.75,u=x*cos-z*sin,v=x*sin+z*cos;
    if((u>120.96&&u<245.55&&v>118.42&&v<143.36)||
      (u>154&&u<191&&v>32.1&&v<112.39)||(u>189.34&&u<206.72&&v>50.14&&v<89.96)||
      (u>205.2&&u<217.29&&v>50.65&&v<56.89))grass[j*4096+i]=0;
  }
}
