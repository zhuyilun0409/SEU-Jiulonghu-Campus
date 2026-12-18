// Taoyuan North, east frontage. Left is the low connector to Taoyuan Dining,
// right is the glazed corner towards the residences. See aerials 1727/1730.
const ice=0xe7e8e4,edge=0xadb2b3,frame=0x354550,bar=0x66777c;
const terracotta=0xb2634a,opal=0xffe2b1;
export function trackArcade({box,collide}){
  const panel=(x,y,z,w,h,d,c,m='paint')=>box(c,x,y,z,w,h,d,m);
  const lamp=(x,y,z,w)=>panel(x,y,z,w,.038,.083,opal,'lamp');
  const joint=(x,y,z,w,h)=>box(edge,x,y,z,w,h,.014,'metal',true);
  // Continuous ground and soffit close the recess in the original shell.
  panel(-3.47,.046,.271,78.94,.23,10.68,0xb7b4ad,'slab');
  collide(-3.47,.046,.271,78.94,.23,10.68);
  // The first-floor lobby has a glazed canopy between concrete beams.
  // Stop the opaque soffit at the curtain wall so the sky is visible below.
  for(const [l,r,edgeZ] of [[-42.94,-24.37,1.57],[-24.37,-10.33,-.212],[-10.33,36,3.997]]){
    const x=(l+r)*.5,z=(edgeZ-5.054)*.5;
    panel(x,9.992,z,r-l,.501,edgeZ+5.054,ice);
    collide(x,9.992,z,r-l,.501,edgeZ+5.054);
  }
  panel(-17.35,10.454,.912,14.13,.043,2.368,0xabccd9,'taobeiGlass');
  collide(-17.35,10.454,.912,14.13,.043,2.368);
  for(const z of [-.167,.907,1.966])panel(-17.35,10.403,z,14.13,.103,.093,bar,'metal');
  for(let i=0;i<6;i++){
    const x=-24.14+i*2.451;
    panel(x,10.119,.89,.284,.28,2.288,ice);
    if(i<5)panel(x+1.2255,10.407,.91,.074,.089,2.19,bar,'metal');
  }
  // Upper podium windows have small operable lights above the rail.
  for(let i=0;i<10;i++){
    const x=-24.62+(i+.5)*1.43;
    if(i===2||i===6||i===7){
      panel(x,7.134,-.072,1.318,.735,.058,0x415e70,'taobeiWindow');
      panel(x,6.762,.018,1.352,.049,.225,frame,'metal');
      for(const d of [-1,1])panel(x+d*.666,7.132,-.029,.037,.754,.101,frame,'metal');
    }
  }
  for(let i=-19;i<=16;i++){
    box(0xa59e92,i*2.15,.163,-1.04,.014,.004,7.862,'slab',true);
  }
  function glass(l,r,y,h,z,n){
    const w=(r-l)/n,center=(l+r)*.5;
    panel(center,y,z-.102,r-l,h,.157,frame,'metal');
    for(let i=0;i<n;i++){
      const x=l+w*(i+.5);
      panel(x,y,z,w-.042,h-.066,.094,[0x385765,0x3e5b69,0x334e60,0x445f6d][i%4],'taobeiWindow');
      panel(x,y+h*.354,z+.056,w-.052,h*.26,.042,i%3===1?0x547689:0x4e6d80,'taobeiWindow');
      panel(x-w*.5,y,z+.083,.062,h,.098,bar,'metal');
      box(0x889ea4,x,y-.911,z+.053,w-.093,.028,.012,'metal',true);
    }
    for(const k of [-.49,.217,.49])panel(center,y+h*k,z+.101,r-l,.067,.114,frame,'metal');
  }
  glass(-24.62,-10.32,7.32,4.83,-.282,10);
  glass(-10.36,14.98,2.255,3.976,-4.288,18);
  panel(2.26,4.495,-2.074,25.327,.385,4.518,0xd2d3cf);
  for(const x of [-8.6,-5.1,-1.6,1.9,5.4,8.9,12.4])lamp(x,4.286,-1.3,1.7);
  panel(2.266,7.296,-.238,25.232,4.944,.249,0x465b62,'metal');
  collide(2.266,7.296,-.238,25.232,4.944,.249);
  for(const [l,r] of [[-42.83,-31.36],[15.18,36.01]]){
    const w=r-l,center=.5*(l+r),south=r<0;
    const upper=south?1.21:3.76;
    // A continuous two-storey shopfront. Keep the walking line clear of piers.
    panel(center,5.025,-2.88,w,9.712,4.41,0x6d5951);
    collide(center,5.025,-2.88,w,9.712,4.41);
    panel(center,7.14,(upper-.8)*.5,w,5.191,upper+.8,ice);
    collide(center,7.14,(upper-.8)*.5,w,5.191,upper+.8);
    glass(l+.21,r-.21,2.141,3.744,-.608,south?7:13);
    const end=south?1.56:3.99;
    panel(center,4.512,end*.5-.36,w,.332,end+.85,ice);
    panel(center,4.296,end+.013,w,.114,.164,bar,'metal');
    panel(center,3.929,-.321,w,.927,.392,frame,'metal');
    panel(center,4.348,-.128,w,.056,.068,0xc69c67,'metal');
    lamp(center,3.405,-.187,w-.23);
    glass(l+.389,r-.389,7.504,3.82,upper+.037,south?7:14);
    for(const t of [4.95,5.476,9.526])joint(center,t,upper+.015,w,.019);
    for(let i=0,n=south?3:5;i<=n;i++){
      const x=l+.182+(w-.364)*i/n;
      panel(x,2.301,end-.468,.331,4.35,.628,i%2?0xb9bfbd:ice);
      collide(x,2.301,end-.468,.331,4.35,.628);
      panel(x,2.21,-.304,.314,4.223,.421,terracotta,'clay');
      if(i<n)lamp(x+w/(2*n),4.299,end-1.28,1.56);
    }
    panel(center,9.871,upper+.022,w,.415,.248,ice);
    panel(center,10.15,upper+.032,w+.16,.129,.382,edge,'metal');
    for(let j=0;j<(south?4:8);j++)joint(l+.3+j*2.635,5.065,upper+.012,.018,.758);
  }
}

// Shallow reflections on the long banks of east-facing glass. The daylight
// uniform is shared with the rest of campus. No second camera or render pass.
export function diningGlass(m,light){
  m.metalness=.23;m.roughness=.23;
  m.onBeforeCompile=shader=>{
    shader.uniforms.taoSun=light.day;
    shader.vertexShader='varying vec3 taoLocal;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntaoLocal=position;');
    shader.fragmentShader='varying vec3 taoLocal;uniform float taoSun;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 eye=normalize(vViewPosition);
      vec3 dir=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
      float facing=1.-max(0.,dot(eye,normal));
      float sky=smoothstep(-.025,.29,dir.y+.041*sin(dir.z*23.)+.013*sin(dir.z*83.));
      float glassLight=.8+.18*sin(floor(taoLocal.x*.692)*13.37);
      vec3 blue=mix(vec3(.066,.098,.092),vec3(.315,.498,.67),sky);
      vec3 dusk=vec3(1.,.558,.208)*(.062+.251*glassLight)*(.565+.435*smoothstep(.18,.48,fract(taoLocal.y*.204)));
      outgoingLight+=mix(dusk,blue*(.349+.44*facing)*glassLight,taoSun);
      #include <opaque_fragment>
    `);
  };
}
