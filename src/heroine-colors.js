export const skin=`
  vec3 keyDir=normalize(vec3(.37,.72,.58));
  #if NUM_DIR_LIGHTS > 0
    keyDir=directionalLights[0].direction;
  #endif
  vec3 eyeLine=normalize(vViewPosition);
  float k=dot(keyDir,headRight),front=dot(keyDir,headFront);
  float x=localMM.x,y=localMM.y,z=localMM.z;
  float shade=x*.011*k+front*.57+.235+.055*cos(.078*y);
  vec3 tone=mix(vec3(.948,.759,.783),vec3(1.),smoothstep(-.185,.165,shade));
  float turn=1.-abs(dot(normal,eyeLine));
  float side=dot(headRight,eyeLine);
  float nosePlane=exp(-pow(abs(x+2.6*sign(side))*.132,2.)-pow(abs(y-21.)*.063,2.));
  tone*=mix(vec3(1.),vec3(.98,.738,.688),nosePlane*.74*abs(side));
  tone*=mix(vec3(1.),vec3(.89,.51,.49),smoothstep(93.,142.,y)*.56);
  tone*=mix(vec3(1.),vec3(.8,.52,.51),smoothstep(-66.,3.,z)*.43);
  tone*=mix(vec3(1.),vec3(.95,.816,.744),smoothstep(58.,81.,abs(x)));
  float rim=smoothstep(-24.,-8.,y)*smoothstep(.56,.94,turn)*(1.-smoothstep(19.,49.,y))*(.24+.76*smoothstep(-.16,.24,dot(normal,keyDir)));
  // A restrained warm penumbra on the cheek and under the lower lip
  // keeps the planes legible even with flat noon lighting.
  float wing=exp(-pow(abs(abs(x)-45.)/23.,2.)-pow(abs(y-30.)/14.,2.));
  float ns=exp(-pow(abs(x+3.6*k)/6.6,2.)-pow(abs(y-19.5)/12.,2.));
  float underside=(1.-smoothstep(-.61,-.06,dot(normal,keyDir)))*(1.-smoothstep(-33.,.5,y));
  vec3 bounce=vec3(.976,.85,.818);
  tone*=mix(vec3(1.),bounce,wing*.54+underside*.53+ns*.34);
  tone*=mix(vec3(.971,.903,.895),vec3(1.014,1.007,1.),smoothstep(-.18,.79,dot(normal,keyDir)));
  float litCheek=smoothstep(.018,.36,dot(normal,keyDir))*wing;
  outgoingLight=mix(diffuseColor.rgb,outgoingLight,.029)*tone+vec3(.078,.092,.099)*rim;
  outgoingLight+=litCheek*vec3(.021,.007,.002)+vec3(.026,.019,.013)*ns;
  float lipGlaze=exp(-pow(abs(y+12.4)/1.17,2.)-pow(abs(x-.7)/6.9,2.));
  outgoingLight+=lipGlaze*vec3(.06,.045,.037);
  // A fine, tapered accent along the tip only appears in a turned view.
  float nearSide=smoothstep(.18,.51,abs(side))*(1.-smoothstep(.78,.97,abs(side)));
  float crest=20.8;
  float ridgeX=x*sign(side)-.036*(y-crest)-.17*max(0.,crest-y);
  float aa=max(.12,fwidth(ridgeX)*.72);
  float along=smoothstep(11.,15.,y)*(1.-smoothstep(24.,36.4,y));
  float trace=1.-smoothstep(.192-aa,.192+aa,abs(ridgeX+.82));
  float gleam=1.-smoothstep(.65-aa,.65+aa,abs(ridgeX-.62));
  outgoingLight=mix(outgoingLight,vec3(1.,.919,.831),nearSide*.82*gleam*along*smoothstep(17.,22.,y));
  outgoingLight=mix(outgoingLight,vec3(.34,.068,.046),nearSide*.64*trace*along);
  float hairRim=smoothstep(-18.,-1.,y)*smoothstep(.76,.99,turn)*smoothstep(15.,57.,abs(x))*(1.-smoothstep(22.,52.,y));
  outgoingLight+=vec3(.09,.113,.114)*hairRim;
`;
export const eye=`
  vec2 uvEye=vMapUv;
  float d=sign(localMM.x);
  float side=dot(normalize(vViewPosition),headRight);
  vec2 p=(localMM.xy-vec2(d*(iris.x-.29),iris.y-.392)-look)/iris.z;
  p.x*=1.-.158*smoothstep(.16,.68,-side*d);
  p.x-=.098*side;
  float edge=length(p);
  float aa=max(.009,min(.73,fwidth(edge)*.66));
  float lid=smoothstep(.41,.96,uvEye.y);
  float corner=smoothstep(.227,.5,abs(uvEye.x-.5));
  vec3 white=mix(vec3(1.,.915,.88),vec3(.539,.289,.303),.75*lid+.19*corner);
  white*=vec3(.998,.959,.958)-vec3(.16,.14,.13)*smoothstep(.62,.693,uvEye.y);
  vec3 lake=texture2D(map,.5-p/2.32).rgb*(1.-.049*lid);
  float glint=length(p+vec2(-.39,-.156));
  float axis=length(p*vec2(1.03,1.08));
  float lightPool=smoothstep(.23,.77,-p.y)*(1.-smoothstep(.7,.94,axis));
  lake*=1.-.185*smoothstep(.21,.44,p.y);
  lake+=lightPool*vec3(.064,.119,.095);
  float secondary=length(p-vec2(-.427,-.364));
  lake=mix(lake,vec3(.95,.981,.83),.91*(1.-smoothstep(.039-aa*.45,.063+aa*.45,secondary)));
  vec2 bandPos=vec2((p.x+.34)*.69,(p.y+.59)*2.6);
  lake+=vec3(.13,.132,.096)*(1.-smoothstep(.023,.18,length(bandPos)));
  white*=mix(vec3(.894,.88,.921),vec3(1.),1.-smoothstep(.27,.58,uvEye.y));
  lake=mix(lake,vec3(1.,.986,.911),1.-smoothstep(.112-aa*.67,.122+aa*.67,glint));
  diffuseColor.rgb=mix(lake,white,smoothstep(.964-aa,.964+aa,edge));
`;
