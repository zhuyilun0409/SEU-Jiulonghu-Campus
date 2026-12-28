import {compact,lightMode,phone} from './web-bridge.js';
import * as T from 'three';
import maps from '../assets/surfaces.json';
import layers from '../assets/district.json';
import {bakeDistrict} from './district-baker.js';

// Pack four finishes in one array sampler. Each texel holds relative luminance,
// normal XY and roughness, avoiding eight more samplers on mobile devices.
async function readLayers(names,size){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
  const c=canvas.getContext('2d',{willReadFrequently:true});
  c.translate(0,size);c.scale(1,-1);
  const image=new Image();
  const buffer=new Uint8Array(names.length*size*size*4);
  async function read(name){
    image.src=layers[name];
    if(phone){
      try{
        await phone.limit(image.decode(),2400,'材质解码超时');
        c.drawImage(image,0,0,size,size);
      }catch{
        c.fillStyle=name.endsWith('Detail')?'#8080bf':'#828282';
        c.fillRect(0,0,size,size);
      }
    }else{await image.decode();c.drawImage(image,0,0,size,size)}
    return c.getImageData(0,0,size,size).data;
  }
  for(const [index,name] of names.entries()){
    const base=await read(name+'Color'),detail=await read(name+'Detail');
    let offset=index*base.length;
    for(let i=0;i<base.length;i+=4){
      buffer[offset++]=base[i+1];buffer[offset++]=detail[i];
      buffer[offset++]=detail[i+1];buffer[offset++]=detail[i+2];
    }
  }
  canvas.width=canvas.height=1;
  return buffer;
}

async function districtSurfaces(){
  const names=['roof','tile','wood','road'],size=lightMode?256:compact?512:2048;
  const job=phone?null:await bakeDistrict(layers,names,size);
  const buffer=job??await readLayers(names,size);
  const t=new T.DataArrayTexture(buffer,size,size,names.length);
  t.userData.background=!!job;
  t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;
  t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;
  t.name='建筑 · 青瓦 / 陶砖 / 木饰 / 沥青';t.needsUpdate=true;
  return t;
}

export function loadSurfaces(renderer){
  // Uniform objects are shared by every outdoor material. Keep their identity
  // while the geometry, collision mesh and desktop layers load in parallel.
  const uniforms={districtLayers:{value:null}};
  const loader=new T.TextureLoader();
  const entries=Promise.all(Object.entries(maps).map(async ([name,url])=>{
    const slot=uniforms[name]={value:null};
    const tex=await (phone?phone.texture(loader,url,name.endsWith('Detail')?[128,128,191]:[130,130,130]):loader.loadAsync(url));
    if(!phone&&tex.image.decode)await tex.image.decode().catch(()=>{});
    tex.name=name;
    tex.wrapS=tex.wrapT=T.RepeatWrapping;
    tex.anisotropy=4;
    // Both maps contain numeric data: relative albedo and packed XY/roughness.
    tex.colorSpace=T.NoColorSpace;
    // Upload the decoded bitmap once, before it can be evicted and decoded
    // a second time in the middle of the first outdoor frame.
    if(!phone)renderer.initTexture(tex);
    slot.value=tex;
  }));
  const district=phone?entries.then(districtSurfaces):districtSurfaces();
  const ready=Promise.all([entries,district]).then(([,t])=>{uniforms.districtLayers.value=t});
  ready.catch(()=>{}); // Observed by loadCampus before the first draw.
  return {uniforms,ready};
}

export const surfacesGLSL=`
  uniform highp sampler2DArray districtLayers;
  uniform sampler2D stoneColor,stoneDetail,cementColor,cementDetail,plasterColor,plasterDetail;
  struct FinishSample { vec3 albedo; vec2 slope; float roughness; };
  FinishSample claddingSample(sampler2D base,sampler2D detail,vec2 st,float relief){
    vec3 grain=texture2D(base,st).rgb;
    vec3 n=texture2D(detail,st).rgb;
    return FinishSample(clamp(grain/.608,.34,1.58), (n.rg*2.-1.)*relief, n.b);
  }
  // Project physical courses in metres, then transform the slopes back to
  // view space. A vertical return and a horizontal sill use different bases.
  vec3 claddingNormal(vec3 face,vec2 slope,float top){
    vec3 u=abs(face.x)>abs(face.z)?vec3(.063,0.,.998):vec3(.998,0.,-.063);
    u=mix(u,vec3(.998,0.,-.063),top);
    vec3 v=mix(vec3(0.,1.,0.),vec3(.063,0.,.998),top);
    vec3 offset=u*slope.x+v*slope.y;
    return normalize(mat3(viewMatrix)*(face+offset-face*dot(offset,face)));
  }
`;

export const districtGLSL=`
  bool tile=kind==18.;
  bool wood=kind==9.;
  bool road=kind==8.;
  vec2 st=wall/vec2(3.8,3.25);
  float layer=1.;
  float detail=1.-smoothstep(55.,200.,eye);
  if(road){
    layer=3.;st=p/4.6;
  }else if(wood){
    layer=2.;st=wall/vec2(1.7,3.1);
  }else if(!tile){
    layer=0.;
    // Overlapping courses run across each roof slope, from eave to ridge.
    vec2 dir=mat2(.998,.063,-.063,.998)*face.xz;
    vec2 pitched=abs(dir.y)>abs(dir.x)?axis*vec2(1.,-sign(dir.y)):axis.yx*vec2(1.,-sign(dir.x));
    st=pitched/vec2(3.2,3.7);
  }
  vec4 m=texture(districtLayers,vec3(st,layer));
  float lum=clamp(m.r/.608,.31,1.53);
  if(road){
    float second=texture(districtLayers,vec3(st.yx*.67+vec2(.32,.76),3.)).r;
    lum=mix(lum,second/.608,smoothstep(.28,.74,noise2(p*.21)));
    diffuseColor.rgb*=.685+.12*noise2(p*.35);
    totalEmissiveRadiance+=vec3(.019,.033,.065)*(1.-day);
  }else if(wood){
    float center=exp(-.178*dot(p-vec2(-20.,-308.),p-vec2(-20.,-308.)));
    totalEmissiveRadiance+=vec3(1.12,.37,.055)*(.10+.39*center)*(.81+.19*day)*lum;
  }else if(tile){
    float base=1.-smoothstep(.12,2.9,wp.y);
    diffuseColor.rgb*=1.-.17*base-.07*noise2(wall*vec2(3.8,.2));
  }else{
    diffuseColor.rgb*=.81+.22*noise2(p*.25);
    totalEmissiveRadiance+=skyColor(reflect(normalize(wp-cameraPosition),face))*(.022+.06*wet);
  }
  diffuseColor.rgb*=mix(1.,lum,road?.61:tile?.59:.94);
  finishSlope=(m.gb*2.-1.)*(road?.27:tile?.54:.73)*detail;
  finishRoughness=mix(.42+m.a*.49,.31,wet);
`;

export const stoneworkGLSL=`
  bool floorTile=kind==1.;
  bool base=kind==16.;
  bool plaster=kind==15.;
  bool formed=kind==14.;
  vec2 span=floorTile?vec2(1.1,.62):base?vec2(.92,.39):vec2(1.32,.64);
  vec2 block=(floorTile?axis:wall)/span;
  FinishSample coat;
  if(formed)coat=claddingSample(cementColor,cementDetail,wall/vec2(3.8,2.64),.64);
  else if(plaster)coat=claddingSample(plasterColor,plasterDetail,wall/2.9,1.55);
  else coat=claddingSample(stoneColor,stoneDetail,block*.2,base?.42:.67);
  vec2 edge=.5-abs(fract(block)-.5);
  vec2 width=max(fwidth(block),vec2(.0001));
  vec2 groove=1.-smoothstep(vec2(.002),.006+.68*width,edge);
  // Ease out sub-pixel seams. The forecourt photograph already contains
  // a pattern of pavers at a different scale.
  if(floorTile)groove*=.49*(1.-smoothstep(vec2(.009),vec2(.062),width));
  float joint=(formed||plaster)?0.:max(groove.x,groove.y);
  float tint=hash2(floor(block))-.5;
  float local=1.-smoothstep(26.,146.,eye);
  float staining=noise2(wall*vec2(4.,.37))-.5;
  vec3 pigment=mix(vec3(1.),coat.albedo,(floorTile?.48:base?.93:.75)*(.55+.45*local));
  diffuseColor.rgb*=pigment*(1.-.23*joint*local+(formed||plaster?0.:(floorTile?.055:.105)*tint));
  if(!floorTile){
    float foot=exp(-max(wp.y,0.)*.94);
    diffuseColor.rgb*=1.-(.06+.11*foot)*staining-.235*foot;
    diffuseColor.rgb*=mix(vec3(1.),vec3(.93,.947,.97),wet*(.45+.55*foot));
  }else diffuseColor.rgb*=.92;
  finishSlope=coat.slope*local*(floorTile?.51:1.);
  finishRoughness=mix(clamp(.39+coat.roughness*.49,.42,.93),floorTile?.31:.54,wet);
`;
