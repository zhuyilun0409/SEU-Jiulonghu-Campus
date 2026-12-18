precision highp float;
varying vec3 wp;
varying vec3 base;
varying float kind;
uniform vec3 eye;
uniform sampler2D lightmap;
uniform float clock;
uniform float range;
float speckle(vec2 p){
 vec3 u=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
 u+=dot(u,u.yzx+33.33);
 return fract((u.x+u.y)*u.z);
}
void main(){
 vec3 delta=eye-wp;
 float d=length(delta);
 vec3 ray=delta/max(d,.001);
#ifdef NORMALS
 vec3 N=normalize(cross(dFdx(wp),dFdy(wp)));
#else
 vec3 N=vec3(0.,1.,0.);
#endif
 vec3 sun=normalize(vec3(.84,1.,.56));
 float facing=max(0.,dot(N,sun));
 vec2 st=(wp.xz-wp.y*vec2(.84,.56)+vec2(880.5,937.5))/2048.;
 float h=texture2D(lightmap,st).r*127.5;
 float shade=smoothstep(wp.y+1.5,wp.y+4.4,h);
 vec3 warm=vec3(1.04,.988,.895);
 vec3 light=vec3(.729,.801,.896)+warm*(.09+.41*facing);
 light*=mix(vec3(1.),vec3(.71,.787,.868),shade);
 vec3 color=base*light;
 if(kind>5.5){
   float fleck=sin(26.*wp.y+wp.z*4.-clock*8.+base.r*13.);
   color=mix(vec3(.53,.745,.819),vec3(.968,.995,1.),.58+.42*fleck);
 }else if(kind>4.5){
   color=base*1.03;
 }else if(kind>3.5){
   vec3 r=reflect(-ray,N);
   float sky=smoothstep(-.02,.34,r.y);
   color=mix(color*vec3(.64,.86,1.),vec3(.607,.779,.888),.17+.26*sky);
   color+=vec3(1.,.765,.531)*.72*pow(max(0.,dot(r,sun)),49.);
 }else if(kind>2.5){
   color=base*(vec3(.87,.922,.846)+.27*warm*facing)*mix(1.,.78,shade);
 }else if(kind>1.5){
   float clump=.6*sin(wp.x*.271+wp.z*.156)+.4*sin(wp.z*.587-wp.x*.23);
   color=mix(vec3(.498,.636,.299),vec3(.678,.735,.394),clump*.34+.45)*light;
   color*=.933+.105*base.g;
 }else if(kind>.5){
   vec2 q=wp.xz;
   q+=1.7*vec2(sin(q.y*.175+q.x*.22),sin(q.x*.202-q.y*.116));
   float w=sin(2.01*q.x+q.y*.73+clock*1.2)+.48*sin(q.x*3.2-q.y*2.4+clock);
   float w2=sin(q.y*3.9-.72*q.x+clock*.8+w*.35);
   vec3 wave=normalize(vec3(.037*w,1.,w2*.05));
   vec3 r=reflect(-ray,wave);
   float gloss=pow(max(0.,dot(r,sun)),74.);
   float fres=pow(1.-max(0.,dot(ray,wave)),2.6);
   color=mix(vec3(.115,.414,.437),vec3(.344,.633,.664),.53+.36*sin(q.x*.08+q.y*.046+w*.07));
   color=mix(color,vec3(.76,.839,.872),fres*.87)+.025*(.61*w+w2)+vec3(1.,.845,.63)*gloss*.86;
   color*=1.-.34*shade;
 }
 color+=(speckle(gl_FragCoord.xy)-.5)*.009;
 float fog=smoothstep(42.,range,d);
 color=mix(color,vec3(.86,.886,.854),.98*pow(fog,1.75));
 gl_FragColor=vec4(color,1.);
}
