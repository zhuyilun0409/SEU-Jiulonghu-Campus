import * as T from 'three';

// Hook before campus lamps and the teleport pass, preserving the original
// painted shader, expression weights, hair guides and per-actor gaze uniforms.
function patch(material,tag,edit){
  const previous=material.onBeforeCompile,key=material.customProgramCacheKey();
  material.customProgramCacheKey=()=>key+'-fitting-'+tag;
  material.onBeforeCompile=function(s,r){previous.call(this,s,r);edit(s)};
}
export function own(source){
  const m=source.clone();
  m.onBeforeCompile=source.onBeforeCompile;m.customProgramCacheKey=source.customProgramCacheKey;
  return m;
}
const opaque='#include <opaque_fragment>';
function tint(s,uniforms,body){
  const declarations=[];
  for(const [name,entry] of Object.entries(uniforms)){
    s.uniforms[name]=entry;
    declarations.push('uniform '+(entry.value.isVector4?'vec4':'vec3')+' '+name+';');
  }
  s.fragmentShader=declarations.join('\n')+'\n'+s.fragmentShader.replace(opaque,body+'\n'+opaque);
}

// Deform every facial layer, including the inverted contour, in the same space
// after blinking and smiling. Portrait UVs and iris masks stay in rest space.
function sculpt(s,values,female){
  Object.assign(s.uniforms,{shapeFace:values.face,shapeEyes:values.eye,shapeOther:values.other});
  const anchor=female?'vec2(37.36,55.8)':'vec2(36.26,60.5)';
  s.vertexShader='uniform vec4 shapeFace,shapeEyes; uniform vec3 shapeOther;\n'+s.vertexShader
    .replace('#include <project_vertex>',`
    {
      vec3 mm=transformed*1000.;
      float side=sign(mm.x),x=abs(mm.x),y=mm.y,z=mm.z;
      float face=1.-smoothstep(-65.,-9.,z);
      float mid=smoothstep(15.,56.,x)*(1.-smoothstep(63.,82.,x));
      float low=1.-smoothstep(-10.,38.,y);
      float arch=smoothstep(-39.,-15.,y)*(1.-smoothstep(-11.,24.,y));
      mm.x+=side*mid*face*(shapeFace.x*6.6*smoothstep(-16.,20.,y)*(1.-smoothstep(29.,66.,y))
        +shapeFace.y*7.8*arch);
      mm.y-=shapeFace.z*6.*(1.-smoothstep(-38.,-4.,y))*face;
      mm.z+=shapeFace.z*1.7*low*face;
      vec2 d=vec2(x,y)-${anchor};
      float eye=smoothstep(3.,16.,x)*(1.-smoothstep(58.,74.,x))*smoothstep(23.,44.,y)
        *(1.-smoothstep(77.,100.,y))*(1.-smoothstep(-64.,-39.,z));
      float lid=eye*(1.-smoothstep(11.,22.,abs(d.y)));
      mm.x+=side*(d.x*.14*shapeEyes.x*lid+shapeEyes.y*3.8*eye);
      mm.y+=d.y*.23*shapeEyes.x*lid+d.x*.163*shapeEyes.z*eye;
      mm.y+=shapeEyes.w*4.1*eye*smoothstep(10.,20.,d.y);
      float nose=(1.-smoothstep(3.,15.,x))*(1.-smoothstep(3.,22.,abs(y-21.)))*face;
      mm.z-=shapeOther.x*4.5*nose;
      float lip=(1.-smoothstep(22.,39.,x))*(1.-smoothstep(5.,16.,abs(y+${female?'7.':'3.'})))*face;
      mm.x+=mm.x*shapeOther.y*.185*lip;
      transformed=mm*.001;
    }
    #include <project_vertex>`);
}

const recolor=`
  if(rootDye.w+endDye.w>.0){
    // Work on the final linear strand value. Retain highlights without
    // amplifying white fibres to solid colour on light dyes.
    float L=dot(max(outgoingLight,vec3(0.)),vec3(.22,.68,.1));
    float raised=sqrt(max(0.,L/dyeRef));
    float shine=smoothstep(1.06,2.4,raised);
    float tailMix=smoothstep(.45,.96,t)*smoothstep(.001,.03,abs(strandId));
    vec3 col=mix(rootDye.rgb,endDye.rgb,tailMix*endDye.w);
    float value=dot(col,vec3(.22,.68,.1));
    float lift=mix(raised*raised,raised,.44+.5*smoothstep(.05,.42,value));
    vec3 locks=col*min(1.63,lift)*(.85+.13*light);
    locks+=shine*(vec3(.103,.119,.146)+.06*col)+min(.22,L)*.066;
    outgoingLight=mix(outgoingLight,locks,max(rootDye.w,tailMix*endDye.w));
  }
`;
function dye(out,color){
  const c=new T.Color(color||'#000000');
  out.value.set(c.r,c.g,c.b,color?1:0);
}
export function palette(female){
  const shape=()=>({value:new T.Vector4(0,0,0,0)});
  const values={face:shape(),eye:shape(),other:{value:new T.Vector3()}};
  const rootDye=shape(),endDye=shape(),irisDye=shape(),jacketDye=shape();
  const track={value:0};
  const complexion={value:new T.Color(1,1,1)};
  function skin(shader){
    tint(shader,{complexion},'outgoingLight*=complexion;\ndiffuseColor.rgb*=complexion;');
  }
  return {
    complexion,
    portrait(parent){
      parent.traverse(mesh=>{
        if(!mesh.isMesh)return;
        if(mesh.geometry.attributes.lockPhase){
          patch(mesh.material,'dye',s=>tint(s,{rootDye,endDye},`
            float strandId=${female?'ribbon.z':'fiber.z'};
            float dyeRef=${female?'.038':'.024'};
          `+recolor));
          return;
        }
        if(!mesh.morphTargetDictionary)return;
        if(mesh.name==='Contour')mesh.material=own(mesh.material);
        const name=mesh.material.name;
        patch(mesh.material,'portrait'+Number(female),s=>{
          sculpt(s,values,female);
          if(name==='face')skin(s);
          if(name==='ink')tint(s,{complexion},`
            float ear=smoothstep(57.,72.,abs(localMM.x))*(1.-smoothstep(50.,66.,localMM.y));
            outgoingLight*=mix(vec3(1.),complexion,ear);`);
          if(name==='eyes')tint(s,{irisDye},`
            if(irisDye.w>.5){
              float lum=dot(lake,vec3(.215,.69,.095));
              vec3 ink=irisDye.rgb*clamp(.05+lum*4.45,.06,1.52);
              ink+=vec3(.064,.091,.113)*smoothstep(.026,.45,lum);
              ink=mix(ink,lake,smoothstep(.35,.69,lum));
              outgoingLight=mix(ink,white,smoothstep(.964-aa,.964+aa,edge));
            }`);
        });
      });
    },
    body(mesh){patch(mesh.material,'complexion',skin)},
    // Reuse the full-length skinned trousers, including their ankle and
    // knee weights. Paint side tape in bind space so it flexes with the leg.
    trousers(mesh,coat){
      mesh.material=own(mesh.material);
      patch(mesh.material,'track',s=>{
        Object.assign(s.uniforms,{track,accent:coat});
        const common='varying vec3 legPoint;\n';
        s.vertexShader=common+s.vertexShader.replace('#include <begin_vertex>',
          '#include <begin_vertex>\nlegPoint=position;');
        s.fragmentShader=common+'uniform float track;uniform vec3 accent;\n'+s.fragmentShader.replace(opaque,`
          if(track>.5){
            float t=legPoint.y;
            float side=abs(legPoint.x);
            float seam=legPoint.z-.035+.039*smoothstep(.37,.69,t)+.025;
            float width=max(.0012,fwidth(seam)*.7);
            float outer=smoothstep(.058,.079,side-.044*smoothstep(.50,.91,t));
            float tape=abs(abs(seam)-.0075);
            float trim=outer*(1.-smoothstep(.0025-width,.0025+width,tape));
            float panel=outer*(1.-smoothstep(.015,.019,tape));
            vec3 base=vec3(.015,.023,.044)+accent*.021;
            float folds=clamp(dot(outgoingLight,vec3(.21,.72,.07))*9.+.69,.69,1.48);
            vec3 cloth=mix(base,base+accent*.23,panel);
            cloth=mix(cloth,vec3(.76,.77,.72),trim*.82);
            outgoingLight=cloth*folds;
          }
          #include <opaque_fragment>`);
      });
    },
    campus(mesh){
      mesh.material=own(mesh.material);
      patch(mesh.material,'campus'+Number(female),s=>{
        s.uniforms.jacketDye=jacketDye;
        s.fragmentShader='uniform vec4 jacketDye;\n'+s.fragmentShader.replace('#include <color_fragment>',`
          #include <color_fragment>
          if(jacketDye.w>.0){
            vec3 cloth=diffuseColor.rgb;
            float panel=${female?`smoothstep(.030,.080,cloth.g)*(1.-smoothstep(.21,.385,cloth.g))
              *smoothstep(.019,.054,cloth.b-cloth.r)`:'smoothstep(.42,.68,min(cloth.g,cloth.r))'};
            float folds=clamp(cloth.g/${female?'.111':'.90'},.43,1.42);
            diffuseColor.rgb=mix(cloth,jacketDye.rgb*folds,panel);
          }`);
      });
    },
    update(v){
      track.value=v.outfit==='sport'?1:0;
      values.face.value.set(v.cheeks/100,v.jaw/100,v.chin/100,0);
      values.eye.value.set(v.eyeSize/100,v.spacing/100,v.tilt/100,v.brow/100);
      values.other.value.set(v.nose/100,v.mouth/100,0);
      dye(rootDye,v.hair);dye(endDye,v.tips);dye(irisDye,v.eyes);
      dye(jacketDye,v.coat);
      complexion.value.set(0xffffff);
      if(v.skin){
        const c=complexion.value.set(v.skin);
        c.g*=1.41;c.b*=1.73;
      }
    }
  };
}
