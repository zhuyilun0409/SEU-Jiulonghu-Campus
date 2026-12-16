import * as T from 'three';
// View-space horizon search. Resolve depth discontinuities on the final
// pixel grid instead of letting a bright silhouette leak onto the wall.
export function contact(renderer,uniforms,pass){
 const target=new T.WebGLRenderTarget(1,1,{
  type:T.HalfFloatType,format:T.RGFormat,depthBuffer:false,
  minFilter:T.NearestFilter,magFilter:T.NearestFilter
 });
 const field=new T.WebGLRenderTarget(1,1,{
  type:T.HalfFloatType,format:T.RGFormat,depthBuffer:false,
  minFilter:T.NearestFilter,magFilter:T.NearestFilter
 });
 Object.assign(uniforms,{occlusion:{value:target.texture},horizons:{value:field.texture},aoDetails:{value:false},aoStep:{value:new T.Vector2()}});
 const capture=pass(`
   uniform sampler2D zMap;
   uniform vec2 lens,clip;
   float dist(vec2 p){
    float z=texture2D(zMap,p).r;
    return clip.x*clip.y/(clip.y-z*(clip.y-clip.x));
   }
   vec3 pos(vec2 p){return vec3((p*2.-1.)/lens,-1.)*dist(p);}
   vec3 grad(vec2 uv,vec2 dir,vec3 o){
    vec3 a=o-pos(uv-dir),b=pos(uv+dir)-o;
    return abs(a.z)<abs(b.z)?a:b;
   }
   float angle(vec3 delta,vec3 norm,float inv){
    float l=dot(delta,delta);
    float dp=dot(norm,delta)*inversesqrt(l+.000021);
    return max(0.,dp-.089)*(1.-smoothstep(.026,1.,l*inv));
   }
   void main(){
    vec2 uv=(floor(st/pixel)+.5)*pixel;
    vec3 o=pos(uv);
    float z=-o.z;
    if(z>122.||z<.36){
      gl_FragColor=vec4(0.,z,0.,1.);return;
    }
    vec3 a=grad(uv,vec2(pixel.x,0.),o),b=grad(uv,vec2(0.,pixel.y),o);
    vec3 n=normalize(cross(a,b));
    float radius=clamp(.46+z*.027,.43,2.03);
    float inv=1./(radius*radius);
    float spread=clamp(.47*radius*lens.y/z/pixel.y,5.,69.);
    float seed=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
    float theta=seed*1.571;
    vec2 dir=vec2(cos(theta),sin(theta));
    mat2 rot=mat2(.70710678,.70710678,-.70710678,.70710678);
    float occ=0.;
    for(int i=0;i<4;i++){
      vec2 d1=round(dir*max(2.,spread*(.094+.092*seed)))*pixel;
      vec2 d2=round(dir*spread*(.44+.36*seed))*pixel;
      float ap=angle(pos(uv+d1)-o,n,inv);
      float am=angle(pos(uv-d1)-o,n,inv);
      float bp=angle(pos(uv+d2)-o,n,inv);
      float bm=angle(pos(uv-d2)-o,n,inv);
      occ+=max(ap,bp*.914)+max(am,bm*.914);
      dir=rot*dir;
    }
    gl_FragColor=vec4(min(.68,occ*.207)*(1.-smoothstep(62.,122.,z)),z,0.,1.);
   }
 `);
 const filter=pass(`
    uniform sampler2D horizons;
    uniform vec2 aoStep;
    void main(){
     vec2 middle=texture2D(horizons,st).rg;
     float sum=middle.x*2.,weight=2.;
     for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
       if(i==0&&j==0)continue;
       vec2 p=texture2D(horizons,st+vec2(float(i),float(j))*aoStep).rg;
       float d=abs(p.y-middle.y);
       float w=(1.-smoothstep(.011,.034+.017*middle.y,d))*(i*j==0?1.:.7);
       sum+=w*p.x;weight+=w;
     }
     gl_FragColor=vec4(sum/weight,middle.y,0.,1.);
    }
 `);
 return (size,active)=>{
  uniforms.aoDetails.value=active;
  if(!active)return;
  const w=Math.ceil(size.x/2),h=Math.ceil(size.y/2);
  field.setSize(w,h);target.setSize(w,h);uniforms.aoStep.value.set(1/w,1/h);
  renderer.setRenderTarget(field);capture.render(renderer);
  renderer.setRenderTarget(target);filter.render(renderer);
 };
}
export const contactGrade=`
 uniform sampler2D occlusion;
 uniform bool aoDetails;
 uniform vec2 aoStep;
 float access(float z){
  vec2 u=st/aoStep-.5,ratio=fract(u),lo=(floor(u)+.5)*aoStep;
  float ao=0.,total=.025;
  for(int i=0;i<4;i++){
    vec2 of=vec2(float(i%2),float(i/2));
    vec2 v=texture2D(occlusion,lo+of*aoStep).rg;
    vec2 w=mix(1.-ratio,ratio,of);
    float k=w.x*w.y*(1.-smoothstep(.01+.006*z,.089+.033*z,abs(z-v.y)));
    ao+=v.x*k;total+=k;
  }
  return ao/total;
 }
`;
