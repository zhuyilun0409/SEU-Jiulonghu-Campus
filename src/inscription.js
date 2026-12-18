import * as T from 'three';
import {marks,ink,inscriptionSquares} from './calligraphy.js';
import {axis,campus} from './taoyuan-plan.js';

// A single extrusion per landmark. The front, bevel and dark return use one
// draw call. Keep counters and individual baselines even at glancing angles.
export function relief(group,key,label,x,y,z,h,depth,bevel,material){
  const data=marks[key],scale=h/data.h,shapes=[];
  function points(ring){
    const p=[];
    for(let i=0;i<ring.length;i+=2)p.push(new T.Vector2((ring[i]-data.w*.5)*scale,(data.h*.5-ring[i+1])*scale));
    return p;
  }
  for(const glyph of data.marks)for(const [outline,...holes] of glyph){
    const s=new T.Shape(points(outline));s.holes=holes.map(r=>new T.Path(points(r)));shapes.push(s);
  }
  const g=new T.ExtrudeGeometry(shapes,{depth,curveSegments:1,bevelSegments:2,bevelSize:bevel,bevelThickness:bevel*1.35});
  g.clearGroups();
  const cast=new T.Mesh(g,material);
  cast.name=label;cast.position.set(x,y,z);cast.castShadow=true;group.add(cast);return cast;
}
function metal(light,silver=false){
  const m=new T.MeshStandardMaterial({color:silver?0x8b9094:0xf7b95c,roughness:silver?.368:.34,metalness:silver?.47:.45});
  m.customProgramCacheKey=()=>silver?'satin':'gilt';
  m.onBeforeCompile=s=>{
    s.uniforms.signDay=light.day;
    const vars='varying vec3 signPoint; varying vec2 signTrim;\n';
    s.vertexShader=vars+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      signPoint=(modelMatrix*vec4(position,1.)).xyz;
      signTrim=vec2(normal.z,position.z);`);
    s.fragmentShader=vars+'uniform float signDay;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 eye=normalize(cameraPosition-signPoint);
      float facing=smoothstep(.01,.94,signTrim.x);
      float rim=1.-min(1.,abs(signTrim.x-.63)*2.75);
      bool high=signPoint.y>8.;
      float h=high?(signPoint.y-11.96)*1.52+eye.y*.61:signPoint.y-1.88+eye.y*.82+.03*mod(signPoint.x-33.5,16.)-.24;
      float band=exp(-pow(abs(h-.18)*4.9,2.));
      float brush=.985+.015*sin(1543.*signPoint.y+signPoint.x*13.)*(1.-smoothstep(.002,.009,fwidth(signPoint.y)));
      float mount=smoothstep(-.002,${silver?'.019':'.061'},signTrim.y);
      diffuseColor.rgb*=mix(vec3(.15,.109,.073)+mount*.17,vec3(.71+.31*smoothstep(-.46,.51,h)),facing)*brush;
      ${silver?`
        // Cool reflected sky and a narrow line from the overhang. The
        // warm pool from the soffit reaches the face but leaves dark edges.
        float arc=dot(signPoint-vec3(673.24,1.65,-419.38),vec3(.316,1.,-.067))+.27*eye.x+.38*eye.y;
        float sheen=pow(.5+.5*cos(11.19*arc),8.);
        float glint=pow(.5+.5*cos(11.19*arc+.65),39.);
        diffuseColor.rgb*=mix(.47,.87,facing);
        vec3 sky=vec3(.72,.86,1.)*(.017+sheen*.073+glint*.104);
        vec3 lamp=vec3(1.,.83,.624)*(.268+.052*clamp(arc,-1.,1.));
        totalEmissiveRadiance+=facing*(sky+lamp*(1.-signDay))+rim*vec3(.12,.117,.108);
      `:`
        vec3 gild=vec3(.99,.547,.156)*((1.-signDay)*(high?.254:.318)+(high?.248:.095));
        gild+=vec3(.41,.238,.107)*band+vec3(.193,.096,.025)*smoothstep(.28,.67,h);
        totalEmissiveRadiance+=gild*(facing+.13*mount)+vec3(.385,.242,.113)*rim;
      `}`);
  };
  return m;
}

function seal(group){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
  const g=canvas.getContext('2d');g.fillStyle='#a2212d';g.fillRect(0,0,512,512);
  g.fillStyle='#ffeadc';ink(g,'吴健雄学院院徽',256,256,494,494);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const disk=new T.Mesh(new T.CircleGeometry(.183,64),new T.MeshBasicMaterial({map,alphaTest:.47}));
  disk.position.set(18.466,2.27,-7.455);group.add(disk);
}
function wallNames(scene){
  const plate=new T.BoxGeometry(1,1,.074),finish=new T.MeshStandardMaterial({color:0x492820,roughness:.53});
  for(const [name,x,z,y,size,spacing] of [['纪忠楼',-364.05,116.213,14.96,1.69,2.91],['焦廷标馆',682.57,-43.93,14.04,1.42,2.15]]){
    const group=new T.Group();group.name=name+' · 实拍竖题';group.position.set(x,y,z);group.rotation.y=.063;scene.add(group);
    if(name==='焦廷标馆'){
      const brick=new T.Mesh(new T.BoxGeometry(4.42,9.47,2.436),new T.MeshStandardMaterial({color:0x982d28,roughness:.79}));
      brick.position.set(-.79,-3.66,-1.284);brick.receiveShadow=true;group.add(brick);
    }
    inscriptionSquares(name,'#ffdb91').forEach((mask,i)=>{
      const base=new T.Mesh(plate,finish);base.scale.set(size,size,1);base.position.y=-i*spacing;group.add(base);
      const map=new T.CanvasTexture(mask);map.colorSpace=T.SRGBColorSpace;
      const face=new T.Mesh(new T.PlaneGeometry(size*.94,size*.94),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
      face.position.set(0,base.position.y,.042);group.add(face);
    });
  }
}
function college(scene,light){
  const gate=new T.Group(),[x,z]=campus(0,0);
  gate.name='健雄书院 · 门牌';gate.position.set(x,0,z);gate.rotation.y=axis;scene.add(gate);
  // Perforations resolve into a smooth powder coat at distance, without moiré.
  const skin=new T.MeshStandardMaterial({color:0xf6f3ed,roughness:.71,emissive:0x312e2a});
  skin.onBeforeCompile=s=>{
    s.vertexShader='varying vec2 sheetUV;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nsheetUV=uv;');
    s.fragmentShader='varying vec2 sheetUV;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 q=sheetUV*vec2(2.,5.);
      vec2 p=q*vec2(27.,22.);
      p.x+=.5*mod(floor(p.y),2.);
      float d=length(fract(p)-.5);
      float footprint=max(fwidth(q.x)*27.,fwidth(q.y)*22.);
      float hole=mix(1.-smoothstep(.22-.45*footprint,.235+.45*footprint,d),.137,smoothstep(.29,.89,footprint));
      vec2 edge=abs(fract(q+.5)-.5)*vec2(1.2,1.);
      float gap=min(edge.x,edge.y);
      float grout=smoothstep(.002,.005+footprint*.022,gap);
      diffuseColor.rgb*=mix(1.08,1.-.79*hole,smoothstep(.012,.024,gap))*mix(.78,1.,grout);
      totalEmissiveRadiance*=1.-.64*hole;
    `);
  };
  const panel=new T.Mesh(new T.PlaneGeometry(1.317,2.707),skin);
  panel.position.set(19.696,1.647,-7.499);panel.receiveShadow=true;gate.add(panel);
  relief(gate,'jx','健雄書院',19.696,1.65,-7.482,2.267,.023,.00228,metal(light,true));
  seal(gate);
  // Give the lintel enough texels to hold the thinner parts of 書 and 院.
  const canvas=document.createElement('canvas');canvas.width=1536;canvas.height=256;
  const g=canvas.getContext('2d');
  g.fillStyle='#fff1cf';ink(g,'健雄书院',768,92,1010,161);
  g.font='500 37px Georgia,serif';g.textAlign='center';g.letterSpacing='5px';g.fillText('CHIEN-SHIUNG COLLEGE',768,230);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const lintel=new T.Mesh(new T.PlaneGeometry(2.862,.477),new T.MeshBasicMaterial({map,alphaTest:.29}));
  lintel.position.set(16,2.846,-9.944);gate.add(lintel);
}
export function inscription(scene,light){
  const wall=new T.Group(),header=new T.Group(),gold=metal(light);
  wall.name='南门 · 题字';wall.rotation.y=.063;wall.position.set(41.5,0,735.3);scene.add(wall);
  relief(wall,'seu','東南大學',0,1.878,.618,1.543,.061,.0053,gold);
  relief(wall,'en','Southeast University',0,.774,.616,.276,.033,.0018,gold);
  header.rotation.y=.063;header.name='李文正图书馆 · 铜字';scene.add(header);
  relief(header,'lib','李文正圖書館',0,11.969,51.792,1.107,.078,.0039,gold);
  college(scene,light);wallNames(scene);
}
