// Read the actual dimensions of the instanced units. No extra bitmaps and
// no offscreen window cameras. The night light follows the same day clock
// as the court and falls off above the window sills.
export function envelope(material,light,glass=false){
  material.onBeforeCompile=shader=>{
    shader.uniforms.officeDay=light.day;
    shader.uniforms.officeWet=light.wet;
    shader.vertexShader='varying vec3 blockPoint;varying vec3 localFace;varying vec3 panelSize;\n'+
      shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        blockPoint=(instanceMatrix*vec4(position,1.)).xyz;
        panelSize=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
        localFace=position;
      `);
    shader.fragmentShader=`
      varying vec3 blockPoint;varying vec3 localFace;varying vec3 panelSize;
      uniform float officeDay,officeWet;
    `+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      float night=1.-officeDay;
      vec3 p=blockPoint;
    `+(glass?`
      if(panelSize.y>1.0){
        float at=panelSize.x>panelSize.z?localFace.x:localFace.z;
        float facing=localFace.y+.5;
        float uvY=clamp(facing,.0,1.);
        float depth=smoothstep(0.,.16,.5-abs(at))*smoothstep(.0,.11,.5-abs(localFace.y));
        float reflected=1.-smoothstep(.18,.45,abs(uvY-.56));
        float fine=1.-smoothstep(.012,.075,fwidth(at)+fwidth(uvY));
        float blinds=mix(.996,.72+.28*smoothstep(.11,.24,fract(uvY*17.)),fine);
        float fold=.87+.13*sin(at*46.+p.y*.7);
        float windowNo=floor(p.y/4.09)+floor((p.x+p.z)*.238)*.39;
        vec3 tint=mix(vec3(.767,.827,.917),vec3(1.,.959,.927),.5+.5*sin(windowNo*2.762));
        diffuseColor.rgb*=mix(.37,1.05,depth)*(.78+.43*uvY);
        totalEmissiveRadiance*=tint*mix(.14,.92,depth)*mix(.52,1.,uvY)*blinds*fold;
        totalEmissiveRadiance+=vec3(.168,.245,.334)*(.063+.119*uvY+.102*reflected)*(.25+officeDay);
      }
    `:`
      vec2 onWall=vec2(panelSize.x>panelSize.z?p.x:p.z,p.y);
      if(panelSize.y>2.&&abs(localFace.y)<.497){
        vec2 uv0=onWall/vec2(1.22,.59);
        float e=max(.006,max(fwidth(uv0.x),fwidth(uv0.y)));
        vec2 joints=abs(fract(uv0+.5)-.5);
        float grout=(1.-smoothstep(.006,.011+e,min(joints.x,joints.y)))*min(1.,.016/e);
        float speckle=fract(sin(dot(floor(uv0),vec2(83.425,63.712)))*32.385);
        diffuseColor.rgb*=1.+(.079*speckle-.048-.41*grout)*(1.-smoothstep(.32,1.3,e));
        diffuseColor.rgb*=.76+.24*smoothstep(0.,1.74,p.y);
        diffuseColor.rgb*=1.-.12*officeWet;
      }
      float longitudinal=abs(p.x+139.);
      if(p.z>645.7&&p.z<685.&&longitudinal<9.16){
        float topWash=smoothstep(3.29,5.38,p.y)*(1.-smoothstep(5.61,6.49,p.y));
        float middle=1.-smoothstep(2.61,7.76,longitudinal);
        float warm=(.055+.21*topWash)*(.53+.47*middle);
        totalEmissiveRadiance+=night*vec3(1.,.69,.392)*warm*diffuseColor.rgb;
      }
      if(p.z>612.&&p.z<654.&&p.y>12.8){
        float eave=1.-smoothstep(.0,1.84,abs(p.y-17.35));
        totalEmissiveRadiance+=night*vec3(.139,.091,.047)*eave*diffuseColor.rgb;
      }
    `));
  };
  material.customProgramCacheKey=()=>glass?'office-window':'office-stone';
}

export function roofMetal(mat,light){
  mat.onBeforeCompile=s=>{
    s.uniforms.roofSnow=light.snowPack;
    s.vertexShader='varying vec2 rib;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      rib=vec2(abs(normal.x)>abs(normal.z)?position.z:position.x,abs(normal.y));
    `);
    s.fragmentShader='varying vec2 rib;uniform float roofSnow;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float width=max(.004,fwidth(rib.x));
      float s0=fract(rib.x*1.84);
      float seam=(1.-smoothstep(.016,.04+.76*width,min(s0,1.-s0)))*min(1.,.058/width);
      diffuseColor.rgb*=.956+.049*fract(floor(rib.x*1.84)*.317)-seam*.27;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.824,.868,.917),roofSnow*.94*smoothstep(.4,.927,rib.y));
    `);
  };
  mat.customProgramCacheKey=()=>'office-seams';
}
