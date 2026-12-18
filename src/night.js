import {foodOrigin,foodSpace} from './food-space.js';
import {landscapeGLSL,landscapeGrid} from './landscape-light.js';
import * as T from 'three';

// Baked positions, live photometry. Each 8 m cell holds up to four nearby
// fixtures, with no per-frame light list rebuild when walking or flying.
export function lampGrid(light,lamps,scene){
  outdoorLight.set(scene,light);
  const n=256,size=8,count=4;
  const cells=new Map(),pixels=new Float32Array(n*n*4*count*3);
  for(let i=0;i<lamps.length;i+=4){
    const x=lamps[i],y=lamps[i+1],z=lamps[i+2],w=lamps[i+3];
    const u=Math.floor((x+872)/size),v=Math.floor((z+880)/size);
    const reach=w<.8?5:16;
    for(let a=u-2;a<=u+2;a++)for(let b=v-2;b<=v+2;b++){
      if(a<0||b<0||a>=n||b>=n)continue;
      const d=Math.hypot(a*size+4-872-x,b*size+4-880-z);
      if(d>reach+5.67)continue;
      const key=a+n*b;
      if(!cells.has(key))cells.set(key,[]);
      cells.get(key).push([d/reach,x,y,z,w]);
    }
  }
  for(const [key,entries] of cells){
    entries.sort((a,b)=>a[0]-b[0]);
    entries.slice(0,count).forEach((row,i)=>pixels.set(row.slice(1),4*(key*count+i)));
  }
  const accents=landscapeGrid(light,pixels);
  scene.userData.accents=accents;
  const grid=new T.DataTexture(pixels,n*count,n*3,T.RGBAFormat,T.FloatType);
  grid.needsUpdate=true;
  Object.defineProperty(light,'emitters',{value:new Float32Array(lamps),configurable:true});
  light.lampGrid={value:grid};
}

// The high-frequency break-up on the pavement is fixed to the receiving
// surface. A separate, view-dependent lobe traces the bulb on damp stone.
export const nightGLSL=`
  ${landscapeGLSL}
  uniform float afterHours;
  vec3 pools(vec3 p,vec3 face,vec3 base,float kind,float eye){
    vec3 result=gardenLux(p)*(base+.031);
    ivec2 cell=ivec2(floor((p.xz+vec2(872.,880.))*.125));
    vec3 v=normalize(cameraPosition-p);
    for(int i=0;i<4;i++){
      vec4 lamp=texelFetch(lampGrid,ivec2(cell.x*4+i,cell.y),0);
      if(lamp.w==0.)break;
      vec3 offset=lamp.xyz-p;
      float radius=lamp.w<.8?5.:16.;
      float range=length(offset);
      if(range>=radius)continue;
      vec3 l=offset/max(range,.01);
      float theta=smoothstep(.18,.92,l.y);
      float focus=.23+.85*theta;
      float cut=1.-smoothstep(.57,1.,range/radius);
      float wrap=clamp(dot(l,face)*.74+.26,.04,1.);
      float energy=cut*focus*(lamp.w<.8?.72:1.95)/(1.+12.6*pow(range/radius,2.));
      float amber=lamp.w<1.02?.98:.25+.16*sin(lamp.x*.8);
      vec3 tint=mix(vec3(1.,.826,.593),vec3(1.,.513,.187),amber);
      vec3 material=base*.98+vec3(.047,.044,.041);
      if(kind==4.)material*=.19;
      if(kind==6.)material*=.52;
      float gravel=mix(.5,hash2(floor(p.xz*78.)),1.-smoothstep(8.,25.,eye));
      float mask=(.61+.42*noise2(p.xz*.88+.5*noise2(p.xz*3.))+.22*gravel);
      result+=tint*material*energy*wrap*mask;
      if(face.y>.88&&(kind==1.||kind==8.||kind==0.)){
        vec3 h=normalize(l+v);
        float alignment=max(0.,dot(h,face));
        float mirror=pow(alignment,36.)*.15+pow(alignment,211.)*(.13+wet*1.48);
        float variance=.21+gravel*.51+noise2(p.xz*vec2(7.2,11.))*.59;
        result+=tint*cut*mirror*variance*(.39+wet*.78);
      }
    }
    return result;
  }

  // Recessed bays share a palette and a switch, while shades, curtains and
  // furniture vary per window. The back layer shifts with the viewing ray.
  vec3 roomLight(vec2 uv,vec3 v,vec3 face,vec3 p,float pane,float blind,float slats,float eye){
    vec2 group=floor(uv/vec2(2.,1.));
    float seed=hash2(group+31.7);
    float row=hash2(vec2(group.y,91.));
    float late=smoothstep(.12,.91,afterHours);
    bool stacks=abs(p.x)<104.&&abs(p.z)<58.;
    bool entry=uv.y>1023.&&p.y<14.;
    // Stable occupancy in adjacent bays; avoid changing the pattern when the
    // camera turns. Deeper rows of lamps follow the measured reading floors.
    if(stacks&&abs(p.z)>.45&&p.y<23.87&&abs(face.y)<.5){
      vec2 grid=mat2(.998016,.062958,-.062958,.998016)*p.xz;
      if(abs(grid.y)>44.2&&abs(grid.x)<57.3&&p.y>4.69&&abs(grid.y)<47.43){
        vec2 floorId=vec2(floor(grid.x/7.28),floor((p.y-4.78)/3.978));
        float y=fract((p.y-4.78)/3.978);
        float u=fract((grid.x+.09)/7.28);
        float occ=hash2(floorId+24.8);
        float nightUse=smoothstep(.12+.654*late,.25+.654*late,occ);
        float hue=hash2(floorId+16.5);
        vec3 lightCol=mix(vec3(1.,.763,.493),vec3(.672,.858,1.),hue);
        float litCeiling=1.-smoothstep(.026,.054,abs(y-.805-v.y*.091));
        float trace=1.-smoothstep(.016,.031,abs(y-.73-v.y*.33));
        float frame=1.-smoothstep(.006,.013,abs(fract(u*4.3)-.48));
        float ledge=1.-smoothstep(.02,.046,min(y,1.-y));
        float desk=1.-smoothstep(.168,.224,y+.062*hash2(floor(vec2(grid.x*5.,p.y*.08))));
        float intensity=.161+.101*y+.086*occ+.61*litCeiling+.19*trace;
        intensity*=1.-.76*max(max(frame,ledge),desk);
        vec3 base=vec3(.011,.022,.046)*(.86+.26*y);
        return base+lightCol*(.083+.917*nightUse)*intensity*(.862+.22*hue);
      }
    }
    float busy=entry?1.:stacks?.87:.59;
    float lightOn=smoothstep(.978-busy+late*.42,1.09-busy+late*.42,seed);
    if(entry)lightOn=.85;
    vec3 warm=vec3(1.,.53,.214),ivory=vec3(1.,.806,.541),cool=vec3(.546,.782,1.);
    float temp=hash2(group+82.);
    vec3 bulb=mix(warm,ivory,smoothstep(.08,.73,temp));
    bulb=mix(bulb,cool,smoothstep(.77,.987,temp)*(entry?.34:.84));
    vec2 st=fract(uv);
    vec2 slope=vec2(dot(v,vec3(-face.z,0.,face.x)),-v.y)/max(.42,dot(face,v));
    vec2 back=st+slope*.33;
    float centre=1.-abs(st.x*2.-1.);
    float fade=1.-smoothstep(60.,190.,eye);
    float ceiling=smoothstep(.74,.94,back.y);
    float edge=smoothstep(.045,.32,centre);
    float wash=(.24+.32*back.y+.3*ceiling)*(.62+.38*edge);
    float ceilingLamp=(1.-smoothstep(.008,.044,abs(back.y-.846)))*smoothstep(.07,.21,centre);
    float line=1.-smoothstep(.008,.036,abs(st.y-.716));
    vec2 fx=vec2(st.x+slope.x*.14,st.y+slope.y*.115);
    float drape=1.-smoothstep(.04,.145+.17*pane,min(fx.x,1.-fx.x));
    float curtain=(.48+.28*sin(62.*fx.x+pane))*drape*smoothstep(.42,.83,pane);
    bool swimHall=p.x>741.&&p.x<867.&&p.z< -28.&&p.z> -85.;
    if(swimHall){
      float band=exp(-abs(p.y-6.)*.47);
      float glassShade=.83+.17*noise2(p.xz*.085+vec2(p.y*.34));
      vec3 frost=mix(vec3(.214,.53,.728),vec3(.965,.813,.614),smoothstep(3.74,11.4,p.y));
      vec3 lightColor=mix(frost,bulb,.18);
      return glassShade*lightColor*(.085+band*.57+.24*smoothstep(9.,14.,p.y))*(.87-.39*late);
    }
    float books=hash2(vec2(floor(back.x*21.),pane));
    float sill=.16+.19*hash2(group+37.);
    float silhouette=1.-smoothstep(sill,sill+.02,back.y);
    silhouette=max(silhouette,step(.37,books)*(1.-smoothstep(sill+books*.19,sill+books*.19+.015,back.y))*.79);
    if(entry)silhouette=0.;
    float dividerMask=(1.-smoothstep(.012,.023,abs(fx.x-.42)))*step(.74,pane);
    float shade=mix(1.,.42+.31*slats,blind);
    float glow=clamp(wash,.1,.86)+ceilingLamp*(.37+.67*fade);
    glow*=1.-fade*clamp(curtain+.69*silhouette+.67*dividerMask,0.,.85);
    glow*=shade*(1.-.36*line*fade);
    vec3 result=bulb*(.36+.44*row+.25*pane)*glow*lightOn;
    if(!entry&&p.y>2.5){
      vec3 washPanel=mix(vec3(1.,.91,.765),vec3(.68,.854,1.),temp);
      float second=1.-smoothstep(.015,.038,abs(back.y-.748-slope.y*.11));
      result+=washPanel*(.12*ceiling+.178*second+.043)*lightOn*shade*edge;
    }
    return result+mix(vec3(.006,.013,.031),bulb*.058,.42*temp);
  }

  // Wall washers are tied to the 7.28 m bays and the two stone pylons.
  vec3 masonry(vec2 axis,vec3 wp,vec3 face,float kind,vec3 base){
    float y=wp.y,x=abs(axis.x),z=abs(axis.y);
    vec3 gold=vec3(1.,.586,.246),pearl=vec3(1.,.798,.548);
    vec3 lit=vec3(0.);
    float stone=clamp(.32+dot(base,vec3(.23,.56,.21)),.35,1.);
    if(wp.x>592.&&wp.x<650.&&wp.z< -224.&&wp.z> -318.){
      vec2 q=${foodSpace}*(wp.xz-${foodOrigin});
      float u=q.x,v=q.y;
      float sill=exp(-.54*abs(y-4.83));
      float stairX=abs(v-2.43);
      float stairY=.168+2.3735*(clamp((9.24-u)/4.438,0.,1.)+clamp((3.122-u)/4.438,0.,1.));
      if(u> -9.8&&u<12.&&stairX<4.&&abs(y-stairY)<2.42){
       float stepWash=exp(-abs(stairX-1.93)*1.48)*(.7+.3*cos((u-1.12)*2.024));
       float falloff=(1.-smoothstep(1.95,4.,stairX))*smoothstep(-9.8,-7.,u)*(1.-smoothstep(9.2,12.,u));
       lit+=gold*(.046+.39*stepWash)*exp(-abs(y-stairY)*1.27)*falloff;
      }
      if(v<4.8&&v> -5.1&&abs(u)<24.){
       float entrance=(1.-smoothstep(13.8,16.7,abs(u)))*(1.-smoothstep(1.65,4.8,v));
       float flood=exp(-.29*abs(v+1.9))*exp(-.09*abs(y-2.3));
       lit+=pearl*entrance*(flood*(y<4.84?.29:.032)+sill*.27);
       if(v>-.38&&v<.61&&y>4.9)lit+=pearl*entrance*(.057+.17*exp(-abs(y-6.13)*.62))*(.69+.31*cos(u*3.35));
       if(abs(u+27.)<5.)lit+=gold*.24*exp(-abs(y-3.33)*.28);
      }
      if(y<1.&&v>2.&&v<19.)lit+=pearl*(.025+.08*exp(-.14*abs(v-5.)))*(.62+.38*cos(u*.73))*smoothstep(2.,4.6,v)*(1.-smoothstep(14.,19.,v))*(1.-smoothstep(19.,25.,abs(u)));
    }
    if(x<69.&&z>45.&&z<80.5){
      float h=max(0.,y-.9);
      float col=abs(mod(x,7.28)-3.64);
      float d=abs(x-60.4);
      float y0=abs(24.9-y);
      float up=exp(-h*.097)*exp(-pow(col/(.61+h*.104),2.));
      float down=exp(-y0*.38)*exp(-pow(col/(.83+y0*.15),2.));
      if(z<51.&&z>46.8&&kind!=4.&&kind!=5.){
        if(x<55.6){
          float ribs=1.-smoothstep(1.18,1.65,col);
          float profile=.74+.26*smoothstep(.3,1.2,col);
          lit+=gold*(.053+.62*up+.27*down)*(.27+.73*ribs)*profile;
          lit+=pearl*.19*exp(-abs(y-24.88)*1.37);
          lit+=gold*.093*exp(-abs(y-5.05)*.52);
        }else{
          float rib=abs(d-2.57);
          lit+=gold*(.036+.45*exp(-h*.086)*exp(-pow(rib/(.84+h*.134),2.)));
          lit+=pearl*.23*exp(-abs(y-29.57)*.31);
        }
      }
      if(axis.y>0.&&x<18.&&z>47.&&y<14.25){
        if(z<56.28&&kind!=4.)lit+=pearl*(.105+.23*exp(-abs(y-13.)*1.12))*(1.-smoothstep(12.,14.2,x));
        if(z>=55.&&y<7.5){
          lit+=gold*(.042+.154*exp(-abs(x-10.84)*.62)+.24*exp(-abs(x-12.5)*.82-abs(y-5.)*.42));
          lit*=1.-smoothstep(78.8,80.5,z);
        }
      }
    }
    if(axis.y>137.&&axis.y<169.&&x<24.&&y<1.){
      float radius=length(vec2(x,axis.y-145.));
      float band=exp(-pow((radius-19.94)*.44,2.));
      lit+=gold*(.041+.104*band)*smoothstep(137.,140.,axis.y)*(1.-smoothstep(21.,23.,radius));
    }
    if(x<34.&&axis.y>80.&&axis.y<137.&&y<1.7){
      lit+=pearl*.032*(1.-smoothstep(6.,30.,x))*exp(-(axis.y-80.)*.049);
    }
    vec2 q=abs(mat2(.998,.063,-.063,.998)*(wp.xz+vec2(20.,308.)));
    if(max(q.x,q.y)<16.&&y<13.){
      float r=length(q);
      float a=length((q-vec2(3.64)));
      float h=max(0.,y-.86);
      float lantern=exp(-max(0.,r-2.8)*.41);
      float uplight=exp(-pow(max(0.,a-1.3)/(.28+.07*h),2.));
      lit+=gold*(.71*uplight*exp(-.21*h)+.29*lantern*(.48+.52*smoothstep(3.,9.,h)));
      if(y>8.)lit+=pearl*.105*exp(-.87*abs(y-9.44))*lantern;
      if(y<1.7)lit+=gold*.17*exp(-r*.18);
    }
    float arena=length(wp.xz-vec2(708.,89.));
    if(y>11.6&&y<36.42&&arena<54.&&arena>34.){
      float a=atan(wp.z-89.,wp.x-708.)+.063;
      float rib=pow(.5+.5*cos(a*28.),6.);
      lit+=vec3(.137,.504,.85)*(.019+rib*.156)*exp(-abs(y-25.)*.081);
      lit+=pearl*.085*exp(-abs(y-28.)*.72);
    }
    return lit*stone;
  }
`;

// Characters share the nearest fixtures with the paving. Keep the illustrated
// shading of the player, but adapt white fabric to the local light level.
const outdoorLight=new WeakMap(),litMaterials=new WeakSet();
export function lightPeople(root,scene){
  const light=outdoorLight.get(scene);
  if(!light)return;
  root.traverse(({material:m})=>{
    if(!m||litMaterials.has(m)||!(m.isMeshStandardMaterial||m.isMeshToonMaterial))return;
    litMaterials.add(m);
    const previous=m.onBeforeCompile,key=m.customProgramCacheKey();
    const amount={value:0};
    m.onBeforeRender=(_,world)=>{amount.value=world===scene?1-light.day.value:0};
    m.customProgramCacheKey=()=>key+'-street-light';
    m.onBeforeCompile=(s,renderer)=>{
      previous.call(m,s,renderer);
      s.uniforms.outsideNight=amount;s.uniforms.nearLamps=light.lampGrid;
      s.vertexShader='varying vec3 peoplePos;\n'+s.vertexShader.replace('#include <project_vertex>',`
        #ifdef USE_INSTANCING
          peoplePos=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
        #else
          peoplePos=(modelMatrix*vec4(transformed,1.)).xyz;
        #endif
        #include <project_vertex>
      `);
      s.fragmentShader='varying vec3 peoplePos;uniform sampler2D nearLamps;uniform float outsideNight;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
        if(outsideNight>.001){
          vec3 p=peoplePos;
          ivec2 tile=ivec2(floor((p.xz+vec2(872.,880.))*.125));
          vec3 n=transpose(mat3(viewMatrix))*normal;
          vec3 local=vec3(0.);
          for(int i=0;i<4;i++){
            vec4 lamp=texelFetch(nearLamps,ivec2(tile.x*4+i,tile.y),0);
            if(lamp.w==0.)break;
            vec3 d=lamp.xyz-p;
            float dist=length(d),reach=lamp.w<.8?5.:15.;
            vec3 l=d/max(.001,dist);
            float wrap=clamp(.35+.68*dot(n,l),.054,1.);
            float cone=lamp.w<.8?.51:smoothstep(.22,.91,l.y);
            local+=vec3(1.,.716,.406)*wrap*cone*(1.-smoothstep(.23,1.,dist/reach))*.94;
          }
          float foyer=1.-smoothstep(13.,43.,distance(p.xz,vec2(4.,69.)));
          local+=vec3(.28,.156,.079)*foyer*(.58+.42*n.y);
          #ifdef TOON
            outgoingLight*=mix(vec3(1.),vec3(.26,.346,.48),outsideNight);
          #else
            local+=vec3(.068,.087,.119)*(.81+.19*n.y);
          #endif
          outgoingLight+=diffuseColor.rgb*local*outsideNight;
        }
        #include <opaque_fragment>
      `);
    };
  });
}
