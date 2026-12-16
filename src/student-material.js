import * as T from 'three';

export const outline=new T.MeshBasicMaterial({color:0x251f31,side:T.BackSide});
outline.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','vec3 transformed = position + normal * .00094;');
};
export const jawline=outline.clone();
jawline.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`
    float edge=max(smoothstep(.023,.063,abs(position.x)),1.-smoothstep(1.507,1.527,position.y));
    vec3 transformed=position+normal*.00085*edge;`);
};
export function paint(m){
  const {map,name,side}=m;
  const skin=['skin','face'].includes(name),hair=name==='hair';
  const details=['brow','liner','iris','sclera','mouth'].includes(name);
  const color=details&&m.color.r<1?0x302130:0xffffff;
  const props={name,map,side,color,vertexColors:m.vertexColors,alphaTest:m.transparent?.26:m.alphaTest};
  if(details)return new T.MeshBasicMaterial(props);
  const mat=new T.MeshToonMaterial(props);
  mat.customProgramCacheKey=()=>name;
  mat.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
      float edge=1.-abs(dot(normal,normalize(vViewPosition)));
      float light=dot(normal,normalize(vec3(-.53,.62,.66)));
      float band=smoothstep(-.08,.02,light);
      vec3 shadow=${skin?'vec3(.99,.78,.71)':hair?'vec3(.67,.68,.89)':'vec3(.69,.80,.96)'};
      outgoingLight=mix(outgoingLight,diffuseColor.rgb,${skin?'.89':hair?'.68':'.47'})*mix(shadow,vec3(1.04,1.01,1.),band);
      outgoingLight+=vec3(.045,.068,.089)*smoothstep(.71,.97,edge);
      #include <opaque_fragment>`);
  };
  return mat;
}
