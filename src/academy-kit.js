import {roomPanel} from './lettering.js';
import * as T from 'three';
import R from '@dimforge/rapier3d-compat';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

// The interior uses the same Rapier character. Its collision island is outside
// the campus extent, while the artwork and the saved coordinates are local.
export const origin=2400;
export const Y=new T.Vector3(0,1,0);
export const V=(...a)=>new T.Vector3(...a);
export const pi=Math.PI,tau=pi*2;
function canvas(w,h){
  const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d');
}
function texture(ctx){
  const tex=new T.CanvasTexture(ctx.canvas);
  tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;
  return tex;
}

export function kit(world,seats,rand,offset=origin,transient=false){
  const colliders=[],localSeats=new Set();
  const scene=new T.Scene(),group=new T.Group();
  scene.name='健雄书院 · 内景';group.position.x=offset;scene.add(group);
  const pieces={box:new T.BoxGeometry(),soft:new RoundedBoxGeometry(1,1,1,1,.095),
    globe:new T.SphereGeometry(.5,18,12),leaf:new T.SphereGeometry(.5,7,5),
    hex:new T.CylinderGeometry(.5,.5,1,6),disk:new T.CylinderGeometry(.5,.5,1,48),stem:new T.CylinderGeometry(.5,.5,1,8),
    hoop:new T.TorusGeometry(1,.017,8,64)};
  const day={value:1},shade=canvas(1920,800);
  shade.fillStyle='#000';shade.fillRect(0,0,1536,800);shade.translate(960,400);shade.scale(40,40);
  shade.globalCompositeOperation='lighter';
  function pool(x,z,w,d,light=false){
    shade.save();shade.translate(x,z);shade.scale(w,d);
    const g=shade.createRadialGradient(0,0,0,0,0,1),color=light?'#ff0000':'#00d800';
    g.addColorStop(0,color);g.addColorStop(.51,color+'9c');g.addColorStop(1,color+'00');
    shade.fillStyle=g;shade.fillRect(-1,-1,2,2);shade.restore();
  }
  const atlas=new T.CanvasTexture(shade.canvas);
  function surface(kind){
    const metal=kind==='metal';
    const m=new T.MeshStandardMaterial({roughness:metal?.34:kind==='wood'?.54:.76,metalness:metal?.45:0});
    m.customProgramCacheKey=()=>'jx-'+kind;
    m.onBeforeCompile=s=>{
      Object.assign(s.uniforms,{jxDay:day,jxAtlas:{value:atlas}});
      s.vertexShader='varying vec3 office;\n'+s.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n office=(instanceMatrix*vec4(position,1.)).xyz;');
      s.fragmentShader='uniform float jxDay; uniform sampler2D jxAtlas; varying vec3 office;\n'+s.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 p=office;
        vec2 uv=p.xz+vec2(0.,p.y);
        vec2 localLight=texture2D(jxAtlas,vec2(.5)+p.xz/vec2(48.,-20.)).rg;
        float grain=fract(52.982*fract(dot(floor((uv+vec2(p.y,0.))*273.),vec2(.06711056,.00583715))));
        ${kind==='wood'?`
          float u=p.x+p.z;
          float rib=u*230.+sin(u*22.+p.y*.64)*2.1+6.*sin(u*7.+p.y*.68)+sin(u*11.+p.y*2.);
          diffuseColor.rgb*=.97+.076*sin(rib*.181)+.076*sin(rib*.059)+.065*cos(rib*.33);
          float timber=.07*sin(rib)+.046*sin(rib*2.1)+.05*sin(rib*.36);
          diffuseColor.rgb*=.971+timber*(1.-smoothstep(.57,4.,fwidth(rib)))+.06*(grain-.5);
        `:kind==='floor'?`
          vec2 tile=uv/vec2(.88,.88);
          vec2 edges=.5-abs(fract(tile)-.5);
          float joint=1.-smoothstep(.0009,.004+max(fwidth(tile.x),fwidth(tile.y)),min(edges.x,edges.y));
          diffuseColor.rgb*=.99-.094*joint+.021*sin(dot(floor(tile),vec2(81.923,48.12)))+.045*grain;
          // Reflections of the glazed south elevation and downlights on honed tile.
          vec3 r=reflect(normalize(-vViewPosition),normalize(vNormal));
          vec3 v=inverseTransformDirection(r,viewMatrix);
          vec2 hit=p.xz+v.xz*3.1/max(.08,v.y);
          float scatter=1.-smoothstep(.08,.48,length(vec2(fract(.5+hit.x/2.)-.5,abs(hit.y)-1.64)));
          float south=smoothstep(4.8,10.6,hit.y)*(1.-smoothstep(21.,24.,abs(hit.x)));
          totalEmissiveRadiance+=vec3(.93,.97,1.)*(.29*south*jxDay+.063*scatter);
       \x20
        `:''}
        float contact=1.-localLight.g*(1.-smoothstep(.025,.65,p.y))*.65;
        float halo=localLight.r*(.94+.06*cos(p.x*1.2));
        diffuseColor.rgb*=contact;
        totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.933,.82)*
          (.101+.264*halo+(.067+halo*.139)*(1.-jxDay));
      `);
    };
    return m;
  }
  const mats={paint:surface('paint'),wood:surface('wood'),metal:surface('metal'),floor:surface('floor'),
    outside:new T.MeshLambertMaterial(),light:new T.MeshBasicMaterial({color:new T.Color(2.05,2.03,1.96)}),
    glass:new T.MeshPhongMaterial({color:0xe4f6f6,transparent:true,opacity:.07,depthWrite:false,shininess:85,side:T.DoubleSide,forceSinglePass:true}),
    ice:new T.MeshPhongMaterial({color:0xe1f2ed,emissive:0x546461,transparent:true,opacity:.71,depthWrite:false,shininess:95,specular:0xe1fffc})};
  const parts=new Map(),o=new T.Object3D(),rgb=new T.Color();
  function solid(x,y,z,w,h,d,angle=0){
    // A photo-only interior needs the same contact shading but must never
    // insert temporary desks and walls into the player's collision world.
    if(world){
      const q=new T.Quaternion().setFromAxisAngle(Y,angle);
      const body=world.createCollider(R.ColliderDesc.cuboid(w/2,h/2,d/2).setTranslation(offset+x,y,z).setRotation(q));
      if(transient)colliders.push(body);
    }
    if(y-h/2<.19&&h>.25&&w<13&&d<13)pool(x,z,w*.71+.28,d*.71+.28);
  }
  function part(geo,kind,color,x,y,z,w,h,d,rot=0,shadow=true){
    const key=geo+':'+kind+':'+Number(shadow&&!['light','outside','glass','ice','floor'].includes(kind));
    if(!parts.has(key))parts.set(key,[]);
    o.position.set(x,y,z);o.scale.set(w,h,d);
    if(typeof rot==='number')o.rotation.set(0,rot,0);else o.quaternion.copy(rot);
    o.updateMatrix();parts.get(key).push(...o.matrix.elements,...rgb.set(color).toArray());
  }
  function box(col,x,y,z,w,h,d,kind='paint',hit=false,a=0,cast=true){
    part('box',kind,col,x,y,z,w,h,d,a,cast);if(hit)solid(x,y,z,w,h,d,a);
  }
  function pipe(col,a,b,r,kind='metal'){
    const p=V(...a),dir=V(...b).sub(p),len=dir.length();
    p.addScaledVector(dir,.5);part('stem',kind,col,p.x,p.y,p.z,r*2,len,r*2,new T.Quaternion().setFromUnitVectors(Y,dir.normalize()));
  }
  function cylinder(col,x,y,z,d,h,kind='paint'){
    part('disk',kind,col,x,y,z,d,h,d);
  }
  function sit(x,z,yaw=0,approach=yaw,activity,y=0){
    const seat={point:V(offset+x,y,z),yaw:approach,facing:yaw,activity};
    seats.push(seat);if(transient)localSeats.add(seat);
  }
  const signs=new Map();
  function sign(title,subtitle,x,y,z,w,h,a=0,theme='letter',color='#ffe7b6'){
    const id=[title,subtitle,theme,color,w/h].join('|');
    if(!signs.has(id)){
      const ctx=canvas(1024,256);
      roomPanel(ctx,title,subtitle,w/h,theme,color);
      signs.set(id,new T.MeshBasicMaterial({map:texture(ctx),alphaTest:.38}));
    }
    const m=new T.Mesh(new T.PlaneGeometry(w,h),signs.get(id));m.position.set(x,y,z);m.rotation.y=a;group.add(m);
  }
  function finish(){
    for(const [id,list] of parts){
      const [geo,kind,cast]=id.split(':'),m=new T.InstancedMesh(pieces[geo],mats[kind],list.length/19);
      m.name=scene.name+' · '+id;
      for(let i=0;i<m.count;i++){
        m.setMatrixAt(i,o.matrix.fromArray(list,19*i));m.setColorAt(i,rgb.fromArray(list,19*i+16));
      }
      m.castShadow=cast==='1';m.receiveShadow=kind!=='light';group.add(m);
    }
    parts.clear();world?.step();
  }
  function release(){
    for(const collider of colliders)world.removeCollider(collider,false);
    for(let i=seats.length-1;i>=0;i--)if(localSeats.has(seats[i]))seats.splice(i,1);
    atlas.dispose();
  }
  return {scene,group,part,box,solid,cylinder,sit,pipe,pool,sign,day,rand,finish,release};
}
