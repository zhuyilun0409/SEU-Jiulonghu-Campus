import {blockView} from './block-view.js';
import {tagTerrain} from './step-ground.js';
import {diningLinkShell} from './taobei-link.js';
import {surveyCars} from './vehicle-lots.js';
import {phone,lightMode} from './web-bridge.js';
import {packScenery} from './static-normals.js';
import {travelDetail} from './travel-detail.js';
import {libraryOcclusion} from './library-occlusion.js';
import {staticRegion,districtView} from './static-region.js';
import {reshapeCourt} from './library-plan.js';
import {office,officeTrees} from './office-plan.js';
import {administration} from './administration.js';
import {galleryFootprint,adjustPond,pondTrees} from './east-bank.js';
import {restorePavilion,pavilionPaths} from './pavilion-lawn.js';
import {fountain} from './fountain.js';
import {librarySquare} from './library-square.js';
import {addDetails} from './detail-atlas.js';
import {swardGLSL,surveyedGrass} from './lawn-profile.js';
import {cutCove,bankFinish} from './cove-line.js';
import {libraryHall,entranceLight} from './library-foyer.js';
import {pavilionFinish,pavilionSurfaces} from './pavilion-finish.js';
import {libraryFinish} from './library-facade.js';
import {plazaRamps} from './plaza-ramps.js';
import {leavesGLSL,coatGLSL} from './season.js';
import {windowRecess} from './window-recess.js';
import {clearPaving} from './footway-plan.js';
import {westSlopes} from './peach-west.js';
import {libraryRoof,libraryStructure} from './library-roof.js';
import {outerCrowns} from './forest-canopy.js';
import {stoneCourt} from './stone-court.js';
import {buildTrails,keepPaths} from './lake-trails.js';
import {buildCrossing,keepOtherBridges} from './lake-bridge.js';
import {ginkgoGrove} from './ginkgo.js';
import {openArcade} from './taoyuan-plan.js';
import {taoyuan} from './taoyuan.js';
import {diningSurfaces} from './dining.js';
import {residence,gateTrees,gateSites} from './residences.js';
import * as T from 'three';
import {daylight,outdoorAir} from './atmosphere.js';
export {daylight};
import R from '@dimforge/rapier3d-compat';
import data from '../assets/campus.json';
import packed from '../assets/campus.bin.gz';
import visibility from '../assets/skylight.gz';
import {sportFinish,sportsGLSL,fieldIndex} from './athletics.js';
import {engineering,lab} from './engineering.js';
import survey from '../assets/aerial-forest.gz';
import {transplant} from './axis-garden.js';
import lawns from '../assets/lawns.gz';
import {meadow,windGLSL,windShader,canopyDepth} from './wind.js';
import {lake,noiseGLSL} from './lake.js';
import {garden,canopyGLSL} from './garden.js';
import {landscape,plazaIndices} from './planting.js';
import {fixtures} from "./night-architecture.js";
import {nightGLSL} from './night.js';
import {skyGLSL} from './horizon.js';
import {forecourts} from './forecourt.js';
import {inscription} from './inscription.js';
import {buildGates,onNortheastStreet} from './gates.js';
import {photoSites} from './photo-sites.js';
import {spring} from './blossoms.js';
import {streetscape} from './streetscape.js';
import {facades} from './facades.js';
import {glazing,glassGLSL} from './glazing.js';
import {loadSurfaces,surfacesGLSL,stoneworkGLSL,districtGLSL} from './surfaces.js';

export const v3 = (x,y,z)=>new T.Vector3(x,y,z);
export const clamp = T.MathUtils.clamp;
export function rng(seed) {
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
}

const light = {afterHours:{value:0},t:{value:0},day:{value:1},wet:{value:0},solar:{value:v3(0,1,0)}};
function sceneryMaterial() {
  const material=new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.88,side:T.DoubleSide});
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,light);
    windShader(shader,light,false);
    shader.vertexShader='attribute float skylight; varying float exposureSky,kind; varying vec3 wp,crownNormal; varying vec2 windowUV;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\n kind=surface; wp=position; exposureSky=skylight; crownNormal=transformedNormal; windowUV=uv;');
    shader.fragmentShader=`
      varying float exposureSky,kind; varying vec3 wp,crownNormal;
      varying vec2 windowUV;
      uniform float t,day,wet;
      uniform sampler2D lampMap,districtMap;
      uniform sampler2D campusLawn,peachLawn,libraryPaving;
      ${swardGLSL}
      ${noiseGLSL}
      ${leavesGLSL}
      ${coatGLSL}
      ${skyGLSL}
      ${windGLSL}
      ${canopyGLSL}
      ${surfacesGLSL}
      ${glassGLSL}
      ${nightGLSL}
      ${libraryHall}
    `+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec2 p=wp.xz;
        float eye=length(cameraPosition-wp);
        float nearAmount=1.-smoothstep(15.,85.,eye);
        float grain=(hash2(floor((p+wp.y*.35)*93.))-.5)*nearAmount;
        vec2 axis=mat2(.998,.063,-.063,.998)*p;
        vec3 face=normalize(cross(dFdx(wp),dFdy(wp)));
        float roofBlend=smoothstep(.57,.79,abs(face.y));
        vec2 wall=mix(vec2(abs(face.x)>abs(face.z)?axis.y:axis.x,wp.y),axis,roofBlend);
        vec2 finishSlope=vec2(0.);
        float finishRoughness=0.;
        if(kind==1.||kind==7.||kind==14.||kind==15.||kind==16.){
          ${stoneworkGLSL}
          if(kind==1.&&abs(axis.x)<95.&&axis.y>61.&&axis.y<134.&&roofBlend>.95){
            vec3 brick=texture2D(libraryPaving,axis/vec2(3.1,2.2)).rgb;
            float edging=smoothstep(.43,.48,abs(fract(axis.x/12.)-.5));
            float inset=1.-edging;
            vec3 slab=mix(vec3(dot(brick,vec3(.21,.72,.07))),brick,.84);
            diffuseColor.rgb=mix(diffuseColor.rgb,slab*.94,.52*inset);
            finishSlope*=1.-.61*inset;
          }
        }else if(kind==3.){
          float n=noise2(p*.17)*.34+noise2(p*2.2)*.12;
          float stripe=.032*sin(dot(p,vec2(1.2,.35)));
          float turf=noise2(p*.066)+.24*noise2(p*.74)+.11*noise2(p*5.);
          vec3 meadow=mix(vec3(.51,.66,.69),vec3(1.23,.91,.73),smoothstep(.44,1.11,turf));
          // Reduce the coarse gold/green mottling only on the fan-shaped lawn.
          float fan=step(157.,axis.y)*(1.-smoothstep(.963,1.013,length((axis-vec2(-2.5,153.))/vec2(254.,229.))));
          float sweep=length((axis-vec2(-2.42,141.))*vec2(.97,1.));
          float cut=.029*sin(sweep*1.47+.28*turf)+.018*sin(sweep*.245+.47*turf);
          meadow=mix(meadow,vec3(.884,.863,.762)+.29*(meadow-vec3(.87,.83,.73))+cut,fan);
          stripe*=1.-.59*fan;
          // One continuous lawn across the clipped walk and the old pavilion base.
          if(axis.y< -247.46&&axis.y> -349.5&&abs(axis.x+1.6)<33.02){
            diffuseColor.rgb=vec3(.249,.381,.106);
            meadow=mix(vec3(.941,.918,.834),meadow,.32);
            stripe*=.42;
          }
          float field=gust(p,t);
          diffuseColor.rgb*=meadow*(.65+n+.34*grain+stripe+.065*field)*(1.-.23*wet);
          vec2 turfUV=p/vec2(6.8,4.3);
          vec3 fresh=texture2D(peachLawn,turfUV).rgb;
          vec3 dry=texture2D(campusLawn,turfUV.yx*1.21).rgb;
          float central=1.-smoothstep(76.,136.,abs(axis.x));
          vec3 campusGrass=mix(fresh,dry,clamp(.09+central*.26+.37*turf,0.,1.));
          diffuseColor.rgb*=clamp(.64+.36*campusGrass/vec3(.27,.34,.106),.72,1.52);
          ${surveyedGrass}
          diffuseColor.rgb=seasonalGrass(diffuseColor.rgb);
        }${sportsGLSL}else if(kind==4.){
          vec3 view=normalize(cameraPosition-wp);
          vec3 ray=reflect(-view,face);
          float roof=roofBlend;
          bool measured=windowUV.y>.5&&roof<.1;
          vec2 uv=measured?windowUV:wall/mix(vec2(2.4,3.75),vec2(3.1,6.2),roof);
          float pane=hash2(floor(uv));
          vec2 border=.5-abs(fract(uv)-.5);
          vec2 gasket=1.-smoothstep(vec2(.004),vec2(.026,.014)+min(fwidth(uv),vec2(.04)),border);
          float frame=measured?max(gasket.x,gasket.y)*(1.-smoothstep(55.,175.,eye)):0.;
          float glancing=pow(max(0.,1.-abs(dot(view,face))),3.);
          ray.y+=(pane-.5)*.012;
          vec3 reflected=skyColor(ray);
          vec2 uvCloud=ray.xz/(.16+max(.0,ray.y))*vec2(1.65,2.35)+vec2(t*.007,0.);
          float cloud=noise2(uvCloud)*.62+noise2(uvCloud*2.04)*.38;
          reflected=mix(reflected,vec3(.91,.88,.83),smoothstep(.49,.81,cloud)*day*.59);
          float treeLine=.085+.086*noise2(ray.xz*21.)-.0045*wp.y;
          vec3 landscape=mix(vec3(.003,.009,.023),vec3(.009,.048,.056),day);
          reflected=mix(landscape,reflected,smoothstep(treeLine-.072,treeLine+.08,ray.y));
          reflected=nearbyReflection(reflected,wp,face,pane);
          float shade=hash2(floor(uv*vec2(.5,1.))+7.9);
          float blindEdge=.91-.61*smoothstep(.57,.97,shade);
          float shadeBand=measured&&uv.y<1024.?smoothstep(blindEdge,blindEdge+.018,fract(uv.y))*smoothstep(.34,.66,shade):0.;
          float louver=.72+.28*cos(uv.y*146.)*(1.-smoothstep(.01,.04,fwidth(uv.y)));
          diffuseColor.rgb*=.11+.109*pane;
          diffuseColor.rgb+=vec3(.094,.096,.094)*shadeBand*louver*day;
          ${windowRecess}
          totalEmissiveRadiance+=reflected*vec3(.62,.85,1.)*(.28+.12*pane+.36*glancing)*(1.-.83*frame)*reveal;
          if(day<.999&&roof<1.){
            totalEmissiveRadiance+=roomLight(uv,view,face,wp,pane,shadeBand,louver,eye)*
              (1.-day)*(1.-frame)*(1.-roof);
          }
          totalEmissiveRadiance+=vec3(.056,.115,.24)*(1.-day)*roof;
        }else if(kind==22.){
          float front=abs(dot(face,normalize(cameraPosition-wp)));
          totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.84,.68)*(.08+(.57+.51*front)*(1.-day));
        }else if(kind==5.){
          totalEmissiveRadiance+=vec3(1.,.66,.22)*(1.-day)*2.8;
        }else if(kind==6.){
          float canopy=noise2(p*1.42)*.38+noise2(vec2(p.x+p.y,wp.y)*2.2)*.36+noise2(vec2(p.x-p.y,wp.y)*5.3)*.26;
          diffuseColor.rgb*=mix(vec3(.37,.49,.6),vec3(1.11,1.14,.94),smoothstep(.19,.8,canopy))*(.64+.31*smoothstep(2.,9.,wp.y));
          vec3 core=leafLayer(wp);
          if(core.g<.842*(1.-smoothstep(11.,44.,eye)))discard;
          diffuseColor.rgb*=core;
          if(season!=0.)diffuseColor.rgb=seasonalLeaf(diffuseColor.rgb,groves(p));
          if(season==4.){
            float mantle=smoothstep(.28,.79,canopy+.31*face.y-.07)*snowPack;
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.54,.601,.685)*(.38+.62*core.g),mantle*.724);
          }
          // Thin leaves transmit yellow-green light at grazing angles.
          float towards=pow(max(0.,dot(normalize(wp-cameraPosition),solar)),4.);
          float tip=smoothstep(1.9,8.9,wp.y);
          totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.64,1.18,.36)*(.2+.8*tip)*towards*
            smoothstep(.012,.14,solar.y)*(1.-overcast)*(.77+.64*golden);
        }else if(kind==8.||kind==9.||kind==17.||kind==18.){
          ${districtGLSL}
        }else if(kind==10.||kind==11.){
          vec3 ray=reflect(normalize(wp-cameraPosition),face);
          vec3 skyLight=skyColor(ray)*smoothstep(-.36,.16,ray.y);
          float brushed=noise2(wall*vec2(.6,104.));
          vec2 sheet=wall/vec2(1.24,3.2);
          vec2 cut=.5-abs(fract(sheet)-.5);
          vec2 rim=1.-smoothstep(vec2(.002),.006+min(fwidth(sheet),vec2(.06)),cut);
          diffuseColor.rgb*=(.86+.08*brushed+.055*hash2(floor(sheet)))*(1.-.28*max(rim.x,rim.y)*nearAmount);
          if(kind==11.){
            vec2 cell=fract(wall/vec2(.93,1.61));
            float bar=max(step(.964,cell.x),step(.974,cell.y));
            diffuseColor.rgb=mix(vec3(.025,.05,.105),vec3(.29,.35,.42),bar*.84);
          }
          float sheen=pow(max(0.,dot(ray,solar)),26.)*day*(1.-overcast);
          totalEmissiveRadiance+=skyLight*(kind==11.?.27:.21)+vec3(.45,.34,.23)*sheen;
        }else if(kind==12.){
          float seam=abs(fract(axis.x*1.66)-.5);
          diffuseColor.rgb*=.93+.082*noise2(axis*vec2(1.2,.4))-.23*smoothstep(.462,.495,seam);
        }else if(kind>=24.&&kind<=27.){
          ${pavilionFinish}
        }else if(kind==23.){
          ${bankFinish}
        }else if(kind==13.){
          float bark=noise2(vec2(p.x+p.y,wp.y*.092)*9.)+noise2(vec2(p.x-p.y,wp.y*.15)*24.)*.53;
          diffuseColor.rgb*=.48+.54*bark;
        }else{
          diffuseColor.rgb*=.96+.14*grain;
        }
        ${libraryFinish}
        if(snowPack>0.&&kind!=4.&&kind!=5.&&kind!=6.&&kind!=11.)
          diffuseColor.rgb=powder(diffuseColor.rgb,wp,face.y,kind,exposureSky);
        if(day<.999){
          if(wp.y<37.)totalEmissiveRadiance+=(1.-day)*masonry(axis,wp,face,kind,diffuseColor.rgb);
          if(wp.y<11.&&eye<217.)totalEmissiveRadiance+=pools(wp,face,diffuseColor.rgb,kind,eye)*
             (1.-day)*(1.-smoothstep(155.,217.,eye));
        }
        if(wp.y<4.&&kind!=6.){
          vec2 districtUv=(p+vec2(870.,880.))/2048.;
          vec3 atlas=texture2D(districtMap,vec2(districtUv.x,1.-districtUv.y)).rgb;
          float fade=1.-smoothstep(.36,4.,wp.y);
          diffuseColor.rgb*=(1.-.67*atlas.b*fade)*(1.-.74*atlas.g*fade);
          totalEmissiveRadiance+=vec3(.40,.243,.119)*atlas.r*fade*(1.-day)*(kind==8.?.56:1.)*(kind==3.?.25:kind==4.?.33:1.);
        }
        if(wp.y<1.6&&kind!=3.&&kind!=6.){
          vec2 uv=(p+vec2(820.,540.))*.98/1024.;
          float shine=texture2D(lampMap,vec2(uv.x,1.-uv.y)).r;
          totalEmissiveRadiance+=vec3(.22,.104,.036)*shine*(1.-day)*(kind==8.?.51:1.);
          if(wet>.5){
            float puddle=smoothstep(.32,.69,noise2(p*.27)+.21*(noise2(p*2.96)-.5));
            diffuseColor.rgb*=.77-.28*puddle;
            totalEmissiveRadiance+=mix(vec3(.013,.02,.04),vec3(.079,.117,.159),day)*puddle;
          }
        }
        ${entranceLight}
    `).replace('#include <normal_fragment_begin>',`
       #include <normal_fragment_begin>
       if(finishRoughness>0.)normal=claddingNormal(face,finishSlope,roofBlend);
       if(kind==6.&&dot(crownNormal,crownNormal)>.0001){
         normal=normalize(mix(normal,normalize(crownNormal)*faceDirection,.91));
       }
    `).replace('#include <roughnessmap_fragment>',`
       #include <roughnessmap_fragment>
       if(kind==23.)roughnessFactor=mix(.39,.912,smoothstep(-.99,-.627,wp.y))-.11*wet;
       if(kind==24.)roughnessFactor=.648-.29*wet;
       if(kind==25.)roughnessFactor=.354-.127*wet;
       if(kind==26.)roughnessFactor=.62;
       if(kind==4.)roughnessFactor=.19;
       if(kind==10.)roughnessFactor=.35;
       if(kind==11.)roughnessFactor=.255;
       if(kind==12.)roughnessFactor=.56;
       if(kind==8.)roughnessFactor=mix(.87,.29,wet);
       if(finishRoughness>0.)roughnessFactor=finishRoughness;
    `).replace('#include <metalnessmap_fragment>',`
       #include <metalnessmap_fragment>
       if(kind==25.)metalnessFactor=.49;
       if(kind==10.)metalnessFactor=.46;
       if(kind==11.)metalnessFactor=.27;
    `).replace('#include <aomap_fragment>',`
       #include <aomap_fragment>
       float access=smoothstep(.01,.74,exposureSky);
       float footAO=1.-smoothstep(.04,1.36,wp.y);
       if(kind!=4.&&kind!=6.&&face.y<.57){
         vec3 bounced=vec3(.115,.081,.046)*(.3+.7*golden);
         reflectedLight.indirectDiffuse+=diffuseColor.rgb*bounced*day*(.38+.62*footAO)*access;
       }
       reflectedLight.indirectDiffuse*=.27+.73*access;
       reflectedLight.indirectSpecular*=.48+.52*access;
       reflectedLight.directDiffuse*=.78+.22*access;
    `).replace('#include <opaque_fragment>',`
       #include <opaque_fragment>
       if((day<.998||wet>.5)&&face.y>.95&&wp.y<1.6&&eye<65.&&(kind==8.||kind==1.)){
         float patchiness=noise2(p*.46)+.25*noise2(p*3.6);
         float dry=(kind==8.?.081:.34)*(1.-day)*(.61+.52*patchiness);
         float puddle=(.29+.68*smoothstep(.39,.81,patchiness))*(kind==8.?1.:.82);
         gl_FragColor.a=1.-mix(dry,puddle,wet);
       }
    `);
  };
  return material;
}
function style([name,r,g,b]){
  const greens={Fir:[.036,.098,.051],Leaf:[.055,.152,.034],Lime:[.19,.274,.052],Mint:[.041,.144,.061],
    Moss:[.107,.207,.044],Sage:[.091,.174,.055],Amber:[.257,.224,.05]};
  if(Object.hasOwn(greens,name))[r,g,b]=greens[name];
  const k=/瓦面|青灰瓦|石板灰坡顶|蓝绿屋面|青灰屋面|蓝灰色屋面/.test(name)?17:
    /桃北陶板|兰园赭黄|梅园砂色|橘园浅暖灰|桃园浅米白|焦廷标馆红/.test(name)?18:
    /底层深石|墙脚|近地石材|嵌石/.test(name)?16:/水泥|冷灰石材|灰色窗间墙/.test(name)?14:
    /淡砂岩柱|能环楼浅绿|^Beige$/.test(name)?15:
    /泳馆赤陶/.test(name)?12:/光伏|Solar/.test(name)?11:/银铝|铝板|体育馆银灰|体育馆暗肋|铝边|雪铝|蓝钢|金属|铜带|竖梃|黑钛|^Zinc$/.test(name)?10:
    /树干|^Wood$/.test(name)?13:/Road|Street/.test(name)?8:/亭木/.test(name)?9:
    /广场|地砖|Pave|Path|Stone|花岗岩/.test(name)?1:/草坪|草甸|Grass|中轴新草/.test(name)?3:/Glass|玻璃|幕墙|门窗|透光|暖窗|背光窗|高窗/.test(name)?4:
    /青叶|嫩叶|黄杨|深叶|^(Fir|Sage|Leaf|Mint|Lime|Moss|Amber|Grove|Hedge)$/.test(name)?6:
    /石材|外墙|暖白石|陶板|浅米白|砂色|亭石|象牙|石影|暖灰|青灰|浅暖灰|浅灰/.test(name)?7:0;
  return {col:[r,g,b].map(v=>Math.round(clamp(v,0,1)*255)),k:/灯/.test(name)?5:k,skip:/树干|青叶|嫩叶|黄杨|深叶|红花|Grove|Fir|Leaf|水面/.test(name)};
}

export async function loadCampus(scene,world,camera,renderer,stage) {
  const unzip=source=>new Response(new Blob([source]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  // The hosted desktop shares the phone mesh and decodes it before importing the engine.
  const terrain=packed instanceof ArrayBuffer?packed:phone?phone.terrain(packed,data.groups):unzip(packed);
  const surfaces=loadSurfaces(renderer);
  const [bytes,skyBytes,grassBytes,treeBytes]=await Promise.all([terrain,unzip(visibility),unzip(lawns),lightMode?null:unzip(survey),phone?surfaces.ready:null]);
  Object.assign(light,surfaces.uniforms);
  if(skyBytes.byteLength!==data.groups.reduce((n,g)=>n+g[2],0))throw Error('请重新烘焙校园光照');
  await stage('铺开校园地图',.828);
  let vertex=0;
  clearPaving(new Uint8Array(grassBytes));
  const depth=canopyDepth(light,false);
  const styles=data.materials.map(style), mat=sceneryMaterial(),chunks=[];
  const dorms=[];
  let courtyards;
  // Keep the local pack reader and baked models out of the mobile download.
  const desktop=typeof __LOCAL_MENU__!=='undefined'&&__LOCAL_MENU__?await import('./desktop-surfaces.js'):null;
  const hd=desktop?.stream(renderer);
  await hd?.prepare();
  const pbr=desktop?.physical(light,hd),shells=desktop?.faces(scene,hd,pbr);
  const trimLights=fixtures(scene,light);
  const planting=garden(scene,light,rng(981));
  const glass=glazing(scene,camera,light);
  const grass=lightMode?()=>{}:meadow(scene,light,new Uint8Array(grassBytes),rng(3015));
  const cladding=facades(scene,glass,light,mat,planting.shine);
  let water,lastYield=performance.now(),group=0;
  for(const [name,category,count,n,offset,lo,scale] of data.groups){
    // Let the WebView paint between batches instead of making it allocate
    // every collision mesh, facade and tree crown in a single JS task.
    if(performance.now()-lastYield>(phone?23:45)){
      await stage('铺开校园地图',.828+.025*group/data.groups.length);
      lastYield=performance.now();
    }
    group++;
    let sky=new Uint8Array(skyBytes,vertex,count);
    vertex+=count;
    if(name.endsWith(' | 金属字')||name===galleryFootprint||name===office||name==='环岛花坛'||diningLinkShell(name,lo))continue;
    if(name===lab){
      const {geo,collider}=engineering();
      cladding.add(name,category,geo);
      const mesh=new T.Mesh(geo,mat);mesh.name=name;mesh.receiveShadow=mesh.castShadow=true;
      scene.add(mesh);chunks.push({mesh,category,sphere:geo.boundingSphere});
      world.createCollider(R.ColliderDesc.trimesh(geo.attributes.position.array,collider));
      continue;
    }
    const raw=new Uint16Array(bytes,offset,count*3);
    let ids=new Uint8Array(bytes,(offset+6*count+3)&~3,count);
    const Index=count<65536?Uint16Array:Uint32Array;
    let original=new Index(bytes,(ids.byteOffset+count+3)&~3,n);
    let p=new Float32Array(count*3),color=new Uint8Array(count*3),surface=new Uint8Array(count);
    for(let i=0;i<count;i++){
      const s=styles[ids[i]];
      for(let a=0;a<3;a++) {
        p[i*3+a]=lo[a]+raw[i*3+a]*scale[a];
        color[i*3+a]=s.col[a];
      }
      surface[i]=s.k;
      if(category>=3&&category<=8){
        const label=data.materials[ids[i]][0];
        if(/^(Cream|Ivory|Pale)$/.test(label))surface[i]=category===6?18:7;
        if(label==='Base')surface[i]=16;
        if(label==='Blue'&&category===8)surface[i]=4;
        if(label==='Slate'&&category===6)surface[i]=17;
      }
      if(category===12&&/锈铜|铜脊|古铜|赤陶|格栅/.test(data.materials[ids[i]][0]))surface[i]=10;
      if(category===1&&data.materials[ids[i]][0]==='Grove')surface[i]=3;
      if(name==='桥面'&&p[3*i]>176&&p[3*i]<201&&p[3*i+2]>8&&p[3*i+2]<23&&p[3*i+1]>.29)
        color.set([138,56,39],i*3);
      if(name==='校园绿地 | 岸线'&&p[3*i]>147&&p[3*i]<212&&p[3*i+2]>8&&p[3*i+2]<112&&data.materials[ids[i]][0]==='Bank')
        color.set([67,84,26],i*3);
      if(name.startsWith('南大门')&&data.materials[ids[i]][0]==='Stone'){
        surface[i]=7;color.set([172,173,171],i*3);
      }
      if(data.materials[ids[i]][0]==='精修 · 红花'){
        surface[i]=6;color.set([18,43,9],i*3);
      }
    }
    if(name==='停车场 | 车辆点景'){
      surveyCars(scene,p,ids,data.materials);
      continue;
    }
    if(category===5||category===6)original=residence(dorms,name,p,ids,data.materials,color,surface,original);
    if(category===6)original=diningSurfaces(name,p,ids,data.materials,surface,original,color);
    if(category===5||category===6)original=westSlopes(name,p,ids,data.materials,color,surface,original);
    pavilionSurfaces(name,ids,data.materials,surface);
    if(category===7)sportFinish(name,ids,data.materials,p,color,surface);
    if(name.includes('正门金匾')){
      let j=0;
      for(let i=0;i<original.length;i+=3){
        if(data.materials[ids[original[i]]][0]==='精修 · 铜字')continue;
        original[j++]=original[i];original[j++]=original[i+1];original[j++]=original[i+2];
      }
      original=original.subarray(0,j);
    }
    let indices=openArcade(name,p,plazaIndices(name,fieldIndex(name,original,ids,data.materials,p),surface));
    indices=reshapeCourt(name,p,indices);
    indices=adjustPond(name,p,indices);
    if(name==='校园绿地 | 岸线'||name==='九龙湖 · 月牙湾 | 水面'){
      ({indices,p,ids,sky,color,surface}=cutCove(name.includes('水面'),indices,p,ids,sky,color,surface));
    }
    if(category===9)pondTrees(p,ids,data.materials);
    if(name==='林带 04 · 02')officeTrees(p,ids,data.materials);
    if(category===9){
      transplant(p,ids,data.materials);
      gateTrees(courtyards??=gateSites(dorms),p,ids,data.materials);
    }
    if(name==="游泳馆")trimLights.pool(p,ids,data.materials);
    if(name==="图书馆 · 双庭屋面及金属阵列")indices=libraryStructure(indices,p,ids);
    if(name==="步道与自行车道")indices=pavilionPaths(p,keepPaths(p,indices));
    if(category===12)indices=restorePavilion(name,p,ids,data.materials,indices);
    if(name==="桥面"||name.includes("跨水桥梁"))indices=keepOtherBridges(p,indices);
    indices=planting.sample(name,category,p,ids,styles,data.materials,indices,cladding.fronts)??indices;
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.BufferAttribute(p,3));
    geo.setAttribute('color',new T.BufferAttribute(color,3,true));
    geo.setAttribute('surface',new T.BufferAttribute(surface,1));
    geo.setAttribute('skylight',new T.BufferAttribute(sky,1,true));
    // Do not keep the full decompressed interleaved buffer alive for a
    // handful of small index ranges. The decoder can retire it after import.
    geo.setIndex(new T.BufferAttribute(indices.buffer===bytes?indices.slice():indices,1));
    if(name.includes('水面')){
      water=lake(scene,geo,light,await desktop?.waterSurface(hd));
      continue;
    }
    // The flat surface shader still needs vertex normals for the shadow bias.
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
    const block=dorms.at(-1)?.name===name?dorms.at(-1):null;
    cladding.add(name,category,geo,block);
    shells?.take(name,geo,ids,block);
    const mesh=new T.Mesh(geo,mat);
    if(category===9||category===12)mesh.customDepthMaterial=depth;
    mesh.name=name;
    mesh.castShadow=category>=3 || /栏杆|花坛|车辆/.test(name);
    mesh.receiveShadow=true;
    scene.add(mesh);
    chunks.push({mesh,category,sphere:geo.boundingSphere});
    if(category===9 || /道路标线/.test(name))continue;
    // Keep floor materials aligned with the collision triangles on both builds.
    let floor=[1,2,12].includes(category)?surface:null;
    if(category===7){
      // The survey puts lane stripes at 27–28 cm, pitch lines at 31–33 cm.
      const track=name.endsWith('田径场');
      floor=surface.map((kind,i)=>{
        if(data.materials[ids[i]][0]!=='Stripe')return kind;
        return track&&p[3*i+1]>.30?20:19;
      });
    }
    if(lightMode){
      const part=phone.collision(p,indices,ids,styles,category,floor);
      if(part){
        const collider=world.createCollider(R.ColliderDesc.trimesh(part.positions,part.indices));
        tagTerrain(collider,part.indices,part.floor);
      }
      continue;
    }
    const faces=[];
    for(let i=0;i<indices.length;i+=3){
      const a=indices[i],b=indices[i+1],c=indices[i+2];
      if(styles[ids[a]].skip)continue;
      if(Math.max(p[a*3+1],p[b*3+1],p[c*3+1])<-.3)continue;
      faces.push(a,b,c);
    }
    if(faces.length){
      const collider=world.createCollider(R.ColliderDesc.trimesh(p,new Uint32Array(faces)));
      tagTerrain(collider,faces,floor);
    }
  }
  shells?.finish();
  await stage('连接九曲桥和湖岸',.855);
  libraryRoof(scene,world,light,planting);
  const updateOffice=administration(scene,world,light,planting,new Uint8Array(grassBytes));
  buildCrossing(scene,world,light,planting,trimLights);
  buildTrails(scene,world,light);
  await stage('布置图书馆广场',.864);
  const updateTrees=landscape(scene,world,light,planting,rng(165),data.trees);
  forecourts(scene,world);plazaRamps(scene,world);
  cladding.finish();
  const seats=[];
  await stage('布置图书馆和湖岸',.873);
  const updateSites=await photoSites(scene,world,light,seats,renderer);
  const updateFountain=fountain(scene,world,light,hd,rng(1902));
  const updateCourt=librarySquare(scene,world,light,planting,seats);
  await stage('挂起校名和馆名',.884);
  const updateSpring=spring(scene,world,light,rng(3207));
  inscription(scene,light);
  buildGates(scene,world);
  world.step();
  await stage('铺设校园道路',.889);
  const streets=await streetscape(scene,world,light,planting,rng(1902),cladding.fronts,seats,new Uint8Array(grassBytes),new Uint16Array(treeBytes),dorms);
  world.step();
  await stage('布置桃园和健雄书院',.904);
  const updatePeach=taoyuan(scene,world,light,seats,planting,rng(708));
  world.step();
  await stage('种下银杏和樱花',.908);
  const artifacts=await desktop?.atelier(scene,world,light,hd,pbr,dorms,rng,seats,streets);
  if(artifacts)world.step();
  const updateDetails=await addDetails(scene,world,light,planting,water,rng(19781253),!!artifacts);
  const updateAutumn=ginkgoGrove(scene,world,light,planting,water,streets.level,rng(1107));
  await stage('整理湖边树木',.916);
  const updateStoneCourt=stoneCourt(scene,world,light,seats);
  const updateForest=lightMode?()=>{}:await outerCrowns(scene,light,planting);
  await stage('点亮校园路灯',.922);
  const updateGarden=planting.finish(world,streets.road);
  await stage('准备画面',.929);
  scene.userData.normalSavings=packScenery(scene,!!phone);
  for(const {mesh} of chunks)staticRegion(scene,mesh);
  const districts=districtView(scene);
  libraryOcclusion(scene,chunks,districts.mask,phone?null:blockView(scene,chunks));
  const travel=travelDetail(scene,mat,renderer);
  await surfaces.ready;
  function update(position,time,hour,range,quality=1,air=null,nextEye=null,motion=null){
    const factor=travel(position,time,quality,range,motion);
    hd?.update(position,quality,air,nextEye,camera.userData.signView);
    shells?.update(position,range*factor);
    artifacts?.(position,time,quality,factor);
    light.t.value=time;
    light.day.value=daylight(hour);
    light.afterHours.value=T.MathUtils.smoothstep(hour<8?hour+24:hour,21.4,25.1);
    water.update(position,time,quality);trimLights.update(position,quality);
    updateForest(position,quality,factor);
    updateGarden(position,quality,factor);
    updateAutumn(position,quality,factor);
    updateDetails(position,quality,factor);
    updatePeach(position,quality);
    updateTrees(position,quality);
    streets.update(position,quality,factor);
    grass(position,quality);
    cladding.update(position,quality,factor);
    updateSites(position,quality);
    updateCourt(position,quality);updateStoneCourt(position);
    updateOffice(position,quality,range);
    updateFountain(position,quality);
    updateSpring(position,quality);
    glass.update(quality);
    for(const {mesh,category,sphere} of chunks){
      const d=position.distanceTo(sphere.center)-sphere.radius;
      mesh.visible=d<(category===9?range*.7*factor:category===12?range*(.38+.62*factor):range);
      if(category>=3)mesh.castShadow=d<95;
    }
    districts.select();
  }
  const overWater=(x,z)=>!onNortheastStreet(x,z)&&!desktop?.onLanding(x,z)&&water.contains(x,z);
  return {update,hd,waterMotion:water.motion,overWater,seats,footpaths:streets.paths};
}

export const atmosphere=scene=>outdoorAir(scene,light,rng);
