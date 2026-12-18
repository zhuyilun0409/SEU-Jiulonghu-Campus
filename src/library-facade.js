// The south elevation has inset panes, a double row of fins and a portico.
// Share their measure and exposure across the desktop and mobile renderers.
export const parterre=[20.5,28,38,49,59,68];
export function libraryDetails(box){
  const dark=0x394449,brass=0x958674,drip=0xb9b9ad;
  for(let i=-7;i<=7;i++){
    const center=7.28*i,half=i===0?2.17:1.19;
    const base=Math.abs(i)<2?14.17:5.08,h=23.4-base;
    // Recessed flashings return to the glass behind the projecting panels.
    for(const side of [-1,1]){
      const x=center+side*(half+.03);
      box(dark,x,base+h/2,47.38,.052,h,.68,'metal',true);
      box(drip,x,base+h/2,47.742,.071,h,.068,'metal',true);
    }
    box(brass,center,23.413,47.49,2*half+.16,.071,.76,'metal',true);
    box(dark,center,base-.01,47.465,2*half+.14,.098,.84,'metal',true);
    // A shallow sill below each of the small punched windows.
    const span=i===0?.94:.706;
    box(drip,center,21.28-span/2-.046,48.015,span+.214,.079,.238,'metal',true);
    box(dark,center,21.28+span/2+.018,47.943,span+.147,.053,.129,'metal',true);
  }
  for(const x of [-7.25,0,7.25]){
    for(const sign of [-1,1]){
      box(0xc9af84,x+sign*.16,7.925,48.083,.047,1.06,.056,'metal',true);
      box(0xaebdc0,x+sign*.676,7.594,48.012,1.17,.061,.036,'metal',true);
    }
    box(dark,x,9.426,48.091,2.91,.1,.271,'metal',true);
    box(0xe3ddc5,x,9.367,48.16,2.658,.019,.042,'lamp',true);
  }
  for(const sign of [-1,1]){
    // Recessed uplights at the edges of the planted beds, clear of the steps.
    for(const u of parterre)for(const v of [57,67]){
      box(0x3e3e37,u*sign,2.037,v+2.76,.359,.196,.3,'metal');
      box(0xffd49a,u*sign,2.147,v+2.767,.288,.047,.198,'lamp');
    }
  }
}

// Keep the small high windows legible at dusk without flooding the recess
// between the paired fins. The arcade stays under the shadow of the canopy.
export const libraryFinish=`
  if(axis.y>46.12&&axis.y<56.25&&abs(axis.x)<66.44&&wp.y>1.28&&wp.y<30.8){
    float u=abs(axis.x),z=axis.y,h=wp.y;
    bool portal=u<13.64&&h<14.18;
    bool slot=z>47.88&&z<48.04&&h>20.64&&h<21.95&&u<52.;
    float fade=1.-day;
    if(kind==4.){
      if(slot){
        float glow=.34+.56*hash2(vec2(floor((axis.x+3.64)/7.28),16.));
        totalEmissiveRadiance+=fade*glow*vec3(1.,.8,.54);
      }else if(portal){
        float strip=smoothstep(9.09,9.55,h)+.45*smoothstep(6.56,8.29,h);
        totalEmissiveRadiance+=vec3(1.,.831,.615)*fade*(.092+.134*strip);
      }else if(u<54.){
        totalEmissiveRadiance*=mix(.89,.55,day);
      }
    }else if(kind==7.||kind==15.||kind==14.||kind==16.){
      float front=smoothstep(.24,.94,abs(dot(face,vec3(.063,0.,.998))));
      float lip=1.-smoothstep(0.,1.81,abs(24.9-h));
      float pocket=mix(.57,1.,smoothstep(46.59,47.78,z));
      float chalk=mix(.87,1.31,front);
      float pilaster=smoothstep(48.26,49.035,z);
      float wash=chalk*pocket*(1.-lip*.31)+.13*pilaster;
      if(portal)wash=mix(wash,1.14,.76);
      diffuseColor.rgb*=mix(vec3(1.),wash*vec3(1.,1.019,1.045),day);
      vec3 ivory=vec3(1.,.899,.742);
      if(portal){
        float lightBand=exp(-abs(12.87-h)*.54);
        totalEmissiveRadiance+=fade*ivory*(.119+.297*lightBand)*(.63+.37*front);
      }else{
        float rim=exp(-abs(24.96-h)*1.33);
        totalEmissiveRadiance+=fade*ivory*(.128*rim+.048*front*pilaster);
      }
    }
  }
  // Pale sawn blocks on the descending fan of steps, including the wet lip.
  if(wp.y<.46&&wp.y>-.45&&axis.y>144.9&&axis.y<166.22&&abs(axis.x)<21.2){
    vec2 offset=axis-vec2(0.,145.);
    float r=length(offset);
    if(r<20.99&&kind!=3.){
      float curb=smoothstep(18.34,18.46,r);
      float grout=abs(fract(atan(offset.x,offset.y+.001)*31.194+.5)-.5);
      float mark=(1.-smoothstep(.005,.028,grout))*(1.-smoothstep(19.,92.,eye));
      vec3 neutral=vec3(.538,.542,.553)*(.92+.08*abs(face.y));
      diffuseColor.rgb=mix(diffuseColor.rgb,neutral,.59)*(1.-curb*.082-.19*mark);
      diffuseColor.rgb*=.64+.36*smoothstep(-.05,.353,wp.y);
    }
  }
  if(kind==1.&&wp.y<.195&&wp.y>.06&&axis.y>154.6&&axis.y<379.6){
    float fan=length((axis-vec2(-2.5,153.))/vec2(253.,228.));
    if(fan<1.)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.632,.637),.67);
  }
`;

// The nearest planted rows are shaded by the raised landing. Light them
// from the underside, sharing the existing vegetation draws and day clock.
export function libraryUplight(shader,light){
  shader.uniforms.gardenDay=light.day;
  shader.vertexShader='varying vec3 gardenPosition;\n'+shader.vertexShader
    .replace('#include <project_vertex>','gardenPosition=anchor;\n#include <project_vertex>');
  shader.fragmentShader='varying vec3 gardenPosition;\nuniform float gardenDay;\n'+shader.fragmentShader
    .replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      if(gardenDay<.99){
        vec2 a=abs(mat2(.998016,.062958,-.062958,.998016)*gardenPosition.xz);
        if(gardenPosition.z>0.&&a.x>16.&&a.x<72.&&a.y>53.&&a.y<71.){
          float drop=abs(a.y-64.76);
          float h=max(gardenPosition.y-2.11,0.);
          float radial=abs(drop-5.);
          float pool=exp(-1.65*radial/(1.+.29*h)-.24*h);
          totalEmissiveRadiance+=(1.-gardenDay)*vec3(.78,.452,.117)*pool*(diffuseColor.rgb+.168);
        }
      }
    `);
}
