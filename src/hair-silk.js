import * as T from 'three';

export const hairPalette={
  female:[0x231b2c,0x302438,0x352b43,0x41314c,0x4c3655,0x5b3f5d,0x745574],
  male:[0x111222,0x171b30,0x1c2236,0x242b42,0x2e354e,0x364563,0x2e4964,0x3b607d],
  mentor:[0x201821,0x2d1e29,0x362431,0x3f2a36,0x47303c,0x5b3846,0x704354]
};
// The highlight travels across the crown while the fine fibres follow each
// curved lock. Fade subpixel detail at normal third-person camera distances.
export function silk(role,pigment){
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
