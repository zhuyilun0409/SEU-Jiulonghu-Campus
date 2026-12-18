import * as T from 'three';

export const hairPalette={
  female:[0x21182c,0x2b2037,0x362744,0x402f4c,0x4a3453,0x573e60,0x6c4b69],
  male:[0x111222,0x171b30,0x1c2236,0x242b42,0x2e354e,0x364563,0x2e4964,0x3b607d],
  mentor:[0x201821,0x2d1e29,0x362431,0x3f2a36,0x47303c,0x5b3846,0x704354]
};
// The highlight travels across the crown while the fine fibres follow each
// curved lock. Fade subpixel detail at normal third-person camera distances.
export function silk(role,pigment){
  if(role==='female'&&pigment)return longSilk(pigment);
  const male=role==='male',teacher=role==='mentor';
  const m=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.9,vertexColors:true});
  m.customProgramCacheKey=()=>'silk-'+role+(pigment?'-pigment':'');
  m.onBeforeCompile=s=>{
    s.vertexShader='attribute float lockPhase; varying vec3 fiber,localP;\n'+s.vertexShader
      .replace('#include <begin_vertex>',`#include <begin_vertex>
         fiber=vec3(uv,lockPhase);localP=position;`);
    s.fragmentShader='varying vec3 fiber,localP;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      float u=fiber.x,t=fiber.y,seed=fiber.z;
      vec3 eye=normalize(vViewPosition);
      float y=localP.y;
      vec3 n=normalize(vNormal);
      float slope=dot(n,normalize(vec3(-.34,.74,.53)));
      float light=.32+.68*smoothstep(-.28,.76,slope);
      float strand=u+.017*sin(t*4.3+seed);
      float resolved=1.-smoothstep(.035,.24,fwidth(strand));
      float striation=(.038*cos(strand*18.+seed)+.025*cos(strand*39.-seed)+.021*cos(84.*strand+seed*4.))*resolved;
      float streak=pow(max(0.,cos(strand*9.3-seed)),8.);
      float vein=smoothstep(.88,.976,abs(u))*resolved;
      float body=(.61+.55*light)*(.91+.12*cos(3.15*u+seed*.29)+striation);
      float elevation=y-.137+.011*sin(28.*localP.x)+.015*cos(localP.z*28.)-.009*cos(seed+1.3*u);
      float h=elevation+.009*sin(5.*u+seed)*.33;
      float band=smoothstep(.0,.037,.037-abs(h));
      float broad=1.-smoothstep(.001,.053,abs(h));
      float flicker=(1.-smoothstep(.0009,.009+.007*streak,abs(h+.003*striation)))*resolved;
      vec3 gloss=${male?'vec3(.101,.124,.193)':teacher?'vec3(.189,.093,.113)':'vec3(.145,.082,.134)'};
      float glintZone=pow(.5+.5*cos(2.66*u-seed),1.7);
      float rim=pow(clamp(1.-abs(dot(n,eye)),0.,1.),3.4);
      float edge=.26*vein+.09*smoothstep(.74,.98,abs(u));
      float thread=.87+.39*streak+striation*1.5;
      float curve=light*(.16+glintZone*.9)*thread*(.20*broad+.53*band+.31*flicker);
      float tail=.21*smoothstep(.42,.98,t);
      float line=smoothstep(.91,.997,abs(u))*resolved;
      vec3 dye=mix(diffuseColor.rgb,outgoingLight,.064);
      outgoingLight=(dye*(body+tail)+gloss*curve+gloss*rim*(.12+.3*light))*(1.-edge);
      outgoingLight+=gloss*.094*light*streak*resolved*(1.-abs(u));
      outgoingLight*=1.-.21*line;
      #include <opaque_fragment>`);
    if(pigment){
      s.uniforms.pigment={value:pigment};
      s.vertexShader='attribute vec3 pigmentUV; varying vec3 pigmentCoord;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npigmentCoord=pigmentUV;');
      s.fragmentShader='varying vec3 pigmentCoord; uniform sampler2D pigment;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 hand=texture2D(pigment,pigmentCoord.xy).rgb;
        float inkWidth=smoothstep(.77,.995,abs(u))*resolved;
        vec3 painted=hand*(.985+.07*striation+.025*slope-.17*inkWidth);
        painted+=gloss*(curve*.049+.031*rim);
        float cutTip=smoothstep(.59,.99,t);
        float falloff=mix(.75,1.,smoothstep(.008,.091,y));
        painted*=mix(.98,1.04,light);
        outgoingLight=mix(outgoingLight,dye*body,.18*cutTip)*falloff;
        outgoingLight=mix(outgoingLight*(.943-.23*inkWidth),painted,.968*pigmentCoord.z);
        #include <opaque_fragment>`);
    }
  };
  return m;
}

// Keep painted mid-tones on the fringe. Let the broad reflection continue
// around the part and down the back. Suppress subpixel fibres at distance.
function longSilk(pigment){
  const m=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.9,vertexColors:true});
  const breeze=new T.Vector4(0,0,0,0);
  m.userData.breeze=breeze;
  m.customProgramCacheKey=()=>'afterclass-silk-3-female';
  m.onBeforeCompile=s=>{
    s.uniforms.sway={value:breeze};s.uniforms.pigment={value:pigment};
    const common='varying vec3 ribbon,localP,pigmentCoord;\n';
    s.vertexShader=common+'attribute float lockPhase; attribute vec3 pigmentUV; uniform vec4 sway;\n'+
      s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      ribbon=vec3(uv,lockPhase);pigmentCoord=pigmentUV;
      float freeEnd=smoothstep(.61,1.,uv.y)*smoothstep(.0002,.01,lockPhase);
      float wind=sin(sway.x*1.58+lockPhase*1.15);
      float swayPhase=sway.z-lockPhase*.29;
      float lower=smoothstep(.008,.048,position.y)*(1.-smoothstep(.094,.172,position.y));
      float follow=freeEnd*lower;
      transformed.x+=follow*(.00054*wind+.0016*sway.y*sin(swayPhase)+.00038*sway.w);
      transformed.y+=follow*sway.y*.00088*cos(swayPhase*2.);
      transformed.z+=follow*(.00037*wind+sway.y*(.0012+.00044*cos(swayPhase)));
      localP=transformed;`);
    s.fragmentShader=common+'uniform sampler2D pigment;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      float u=ribbon.x,t=ribbon.y,a=ribbon.z;
      vec3 eye=normalize(vViewPosition),n=normalize(vNormal);
      vec3 key=normalize(vec3(-.38,.74,.61));
      #if NUM_DIR_LIGHTS > 0
        key=normalize(.58*key+.42*directionalLights[0].direction);
      #endif
      float ndl=dot(n,key);
      float facing=abs(dot(n,eye));
      float light=smoothstep(-.47,.73,ndl);
      float close=1.-smoothstep(.042,.31,fwidth(u));
      float u0=u+.014*sin(6.*t+a);
      float fine=.034*cos(25.*u0+a)+.018*sin(57.*u0-3.*a)+.012*cos(96.*u0+a);
      float flute=.093*cos(4.27*u0+.8*sin(a))+.053*cos(10.63*u0-1.8*a)+1.26*fine*close;
      float crease=smoothstep(.67,1.,abs(u)),line=smoothstep(.895,1.,abs(u))*close;
      float strand=(1.-smoothstep(.034,.104,abs(u0-.43*sin(a))))*(.33+.67*close);
      float tip=smoothstep(.52,1.,t),y=localP.y;
      float body=.80+.32*light+.10*tip+.05*strand+flute-.145*crease-.15*line;
      float occlusion=mix(.73,1.,smoothstep(-.051,.086,y))+.22*smoothstep(.094,.26,-y);
      float rim=pow(clamp(1.-facing,0.,1.),3.)*(.31+.69*light);
      vec3 gloss=vec3(.191,.101,.158);
      vec3 tint=vec3(.179,.101,.184);
      float bend=.011*sin(23.*localP.x+.3)+.009*cos(localP.z*28.)-.006*cos(a+u*1.15);
      float d=y-.138+bend+.012*(ndl-.32)+.003*cos(4.3*u+a);
      float valley=abs(d),bloom=1.-smoothstep(.003,.067,valley);
      float cut=1.-smoothstep(.003+.0017*strand,.019+.009*strand,valley);
      float gleam=1.-smoothstep(.001,.007+strand*.004,abs(d-.007));
      float sheen=(.19+.81*light)*(.35+.55*pow(max(0.,cos(2.8*u-.42*a)),2.)+.21*strand);
      float crown=sheen*(.21*bloom+.44*cut+.35*gleam*close);
      float curl=1.-smoothstep(.01,.068,abs(y+.13-.027*sin(34.*localP.x+.76*a)+.013*ndl));
      vec3 dye=mix(diffuseColor.rgb,outgoingLight,.043),base=dye*body*occlusion;
      vec3 hand=texture2D(pigment,pigmentCoord.xy).rgb;
      float mixPaint=pigmentCoord.z*.69;
      vec3 pigmentBase=mix(base,hand*(.961+.077*light+flute*.55-.17*crease-.053*line),mixPaint);
      outgoingLight=pigmentBase+gloss*crown*(1.-mixPaint*.84)+tint*.27*curl*sheen;
      outgoingLight+=tint*(rim*(.24-.13*mixPaint)+.021*close*strand)*(.54+.46*occlusion);
      // Narrow glints follow the spline axes rather than screen-space noise.
      float silk=pow(max(0.,cos(u0*13.25+a*3.13)),15.)*close;
      float release=smoothstep(.03,.3,t)*(1.-smoothstep(.61,.97,t));
      float sparkle=silk*release*light*(.034+.106*bloom+.038*curl);
      outgoingLight+=tint*sparkle*(.54+.46*light);
      #include <opaque_fragment>`);
  };
  return m;
}
