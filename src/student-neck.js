import * as T from 'three';
import {loft} from './student-geometry.js';

// The jaw moves with Head, the base with UpperChest. The throat interpolates
// through Neck, so a turn never slides a separate collar across the skin.
export function throat(body,female,skin){
  const f=female?.757:.91;
  const rows=[
    [1.394,.076*f,.062,-.011],[1.41,.081*f,.062,-.006],
    [1.422,.073*f,.054,-.007],[1.433,.062*f,.047,-.004],
    [1.448,.054*f,.042,.003],[1.464,.049*f,.041,.003],
    [1.486,.047*f,.042,.002],[1.51,.048*f,.046,.001],
    [1.532,.049*f,.053,-.001],[1.559,.052*f,.058,-.009],[1.58,.05*f,.049,-.013]
  ];
  const geo=loft(rows,44,1,3),p=geo.attributes.position;
  const {skeleton,bindMatrix}=body;
  const ix=['UpperChest','Neck','Head'].map(n=>skeleton.bones.findIndex(b=>b.name==='J_Bip_C_'+n));
  if(ix.includes(-1))throw Error('Unexpected neck joints');
  const joints=[],weights=[];
  for(let i=0;i<p.count;i++){
    const y=p.getY(i),x=p.getX(i),z=p.getZ(i);
    const m=T.MathUtils.smoothstep(y,1.418,1.525);
    const h=m*T.MathUtils.smoothstep(y,1.461,1.529);
    joints.push(...ix,0);weights.push(1-m,m-h,h,0);
    const tendon=Math.exp(-(((Math.abs(x)-.30*(y-1.403))/.006)**2));
    p.setZ(i,z-.0013*tendon*(1-T.MathUtils.smoothstep(z,-.025,.001)));
  }
  geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4));
  geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
  geo.computeVertexNormals();
  const m=new T.MeshToonMaterial(),neck=new T.SkinnedMesh(geo,m);
  neck.name=female?'松风 · 女生颈肩':'松风 · 男生颈肩';
  neck.bind(skeleton,bindMatrix);neck.frustumCulled=false;neck.castShadow=true;
  body.parent.add(neck);
  for(const [mat,extension] of [[skin,false],[m,true]]){
    const base=mat.onBeforeCompile;
    mat.customProgramCacheKey=()=>['neck',female,extension].join('-');
    mat.onBeforeCompile=function(s,r){
      base.call(this,s,r);
      s.vertexShader='varying vec3 throatPos;\n'+s.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nthroatPos=position;');
      s.fragmentShader='varying vec3 throatPos;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
        float height=throatPos.y;
        float px=abs(throatPos.x)/${f.toFixed(3)};
        float faceShadow=height-${female?'1.486':'1.491'}-.57*(sqrt(px*px+.000069)-.008);
        float jaw=.73*smoothstep(-.002,.001,faceShadow)+.27*smoothstep(-.026,.013,faceShadow);
        float tendon=px-.409*(height-1.405);
        float sculpt=exp(-pow(abs(tendon)/.006,2.))*smoothstep(1.429,1.46,height);
        vec3 colour=mix(vec3(.948,.659,.547),vec3(.642,.296,.248),jaw);
        colour*=mix(vec3(1.),vec3(.916,.762,.734),smoothstep(.042,.073,px));
        colour+=vec3(.083,.082,.061)*sculpt;
        colour*=mix(vec3(1.),vec3(.975,.92,.88),smoothstep(.018,.041,px)*(1.-jaw));
        colour-=vec3(.076,.111,.107)*exp(-pow(abs(tendon+.006)/.0057,2.))*(1.-jaw);
        colour*=mix(vec3(1.),vec3(.82,.63,.6),smoothstep(-.015,.046,throatPos.z));
        float painted=${extension?'1.':'smoothstep(1.368,1.409,height)*(1.-smoothstep(.13,.19,px))'};
        outgoingLight=mix(outgoingLight,colour,painted);
        #include <opaque_fragment>`);
    };
  }
  return neck;
}
