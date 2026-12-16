// Two wind speeds separate the thin high layer from the rolled cumulus
// further down. The water fallback uses the same azimuth and sky clock.
// Project the sky onto a 1.45 km deck. Ground shade uses the same coordinates,
// drift and cloud texture as the sky, so shade stays put when you turn.
export const deckGLSL=`
 vec2 deckUV(vec3 r,vec3 eye,float seconds){
   float v=max(.0,r.y);
   vec3 hit=r*max(880.,1450.-eye.y);
   hit.xz+=(eye.xz+vec2(1.94,-.93)*seconds)*v;
   vec3 dir=normalize(hit);
   float lat=asin(clamp(dir.y,0.,1.))*.6366198;
   return vec2(atan(dir.x,-dir.z)*.159154943+.217,lat);
 }
`;
export const cloudGLSL=deckGLSL+`
 uniform sampler2D autumnClouds;
 vec3 cloudField(vec3 r,float seconds){
   float h=max(r.y,0.);
   vec2 uv=deckUV(r,cameraPosition,seconds);
   vec2 dx=dFdx(uv),dy=dFdy(uv);
   dx.x-=round(dx.x);dy.x-=round(dy.x);
   vec3 baked=textureGrad(autumnClouds,uv,dx,dy).rgb;
   float opacity=smoothstep(.014,.993,baked.r)*smoothstep(.025,.119,h);
   float lightness=clamp((baked.g+.01)/(baked.r+.015),0.,1.);
   float rim=clamp((baked.r-baked.b)*2.3,0.,1.);
   return vec3(opacity,lightness,rim);
 }
 vec3 fineWeather(vec3 dir,float day,float warm,float cloudiness,vec3 solar,float seconds,vec3 haze){
   vec3 p=cloudField(dir,seconds);
   float sun=max(0.,dot(dir,solar));
   vec3 tint=mix(vec3(.044,.264,.564),vec3(.224,.318,.423),cloudiness);
   vec3 c=mix(haze,tint,day*(1.-exp(-max(.0,dir.y)*3.74)));
   vec3 cloud=mix(vec3(.31,.455,.6),vec3(.946,.967,.986),p.y+.14*p.z);
   c=mix(c,cloud,p.x*day*(1.-cloudiness)*.86);
   return c+vec3(1.,.63,.26)*pow(sun,9.)*day*warm*.35;
 }
`;
