import * as T from 'three';
import {part} from './student-geometry.js';

function crystal(){
  const n=8,points=[],colors=[];
  const section=(i,r,y,b=0)=>{
    const a=i*Math.PI/4+b;
    return [r*Math.sin(a),y,r*Math.cos(a)];
  };
  function tri(a,b,c,tone){
    points.push(...a,...b,...c);
    const rgb=new T.Color(tone).toArray();
    colors.push(...rgb,...rgb,...rgb);
  }
  for(let i=0;i<n;i++){
    const a=section(i,.00674,-.0205),b=section(i+1,.00674,-.0205);
    const u=section(i,.00456,-.0228,.17),v=section(i+1,.00456,-.0228,.17);
    tri([0,-.0058,0],a,b,[0x215565,0x4ba3a5,0x448f96,0x76ccd1,0x318388,0x185a6b,0x2d6b78,0x133547][i]);
    tri(a,u,v,i===3?0xe4fffa:0x41888a);
    tri(a,v,b,i===3?0x6cceca:0x307373);
    tri(a,b,[0,-.035,0],[0x0f465b,0x144e56,0x1f666d,0x338489,0x1b6571,0x124857,0x408995,0x327582][i]);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.computeVertexNormals();
  return g;
}
export function stud(jewel){
  const m=part(jewel,'lake-emerald',({ball,tube,append})=>{
    ball(0x744432,0,0,0,.00435,.00435,.00382);
    ball(0xe09b36,0,.00018,-.00055,.00398,.00391,.00391);
    ball(0xffde71,.0005,.00066,-.00138,.00314,.00311,.00348);
    ball(0xfff7d1,.00089,.00149,-.00442,.001,.00097,.00054);
    tube(0xac7338,.00074,[0,-.003,0],[.0006,-.0042,0],[0,-.0077,0]);
    ball(0xf6bf56,0,-.0053,0,.00127,.00127,.00127);
    append(crystal(),null,0,0,0);
    tube(0xb1e8e0,.00023,[.0003,-.006,-.00012],[.0047,-.0205,-.0047],[.0004,-.034,-.00049]);
    ball(0x7b5125,0,-.0364,0,.00188,.00188,.00188);
    ball(0xffcb52,0,-.0362,-.00051,.00155,.00155,.00155);
    ball(0xfffde3,.00045,-.03554,-.00191,.00041,.00042,.00041);
  });
  m.material=new T.MeshToonMaterial({vertexColors:true,side:T.DoubleSide});
  m.material.customProgramCacheKey=()=>'enamel';
  m.material.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',
      'outgoingLight=mix(diffuseColor.rgb,outgoingLight,.11);\n#include <opaque_fragment>');
  };
}
