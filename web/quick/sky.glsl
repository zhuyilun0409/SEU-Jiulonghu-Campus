precision highp float;
varying vec2 uv;
uniform mat3 basis;
uniform vec2 perspective;
float hash(vec2 p){
 vec3 p3=fract(vec3(p.xyx)*.1031);
 p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 p){
 vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
 return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
}
void main(){
 vec3 ray=normalize(basis*vec3(uv*perspective,-1.));
 float h=max(0.,ray.y),sun=max(0.,dot(ray,normalize(vec3(.84,1.,.56))));
 vec3 horizon=vec3(.878,.896,.861),high=vec3(.238,.492,.731);
 vec3 tint=mix(horizon,high,1.-exp(-h*3.35));
 vec2 p=ray.xz/(.06+h)*1.7+vec2(711.1,22.);
 float cloud=.56*noise(p)+.26*noise(p*2.22)+.12*noise(p*5.)+.06*noise(p*11.);
 tint=mix(tint,vec3(1.,.969,.907),smoothstep(.49,.71,cloud)*.87*smoothstep(.015,.16,h));
 tint+=vec3(.205,.168,.094)*pow(sun,9.)+vec3(1.,.948,.82)*pow(sun,770.);
 gl_FragColor=vec4(mix(tint,vec3(.68,.787,.745),smoothstep(.05,.65,-ray.y)),1.);
}
