import * as T from 'three';
import {scholarPortrait} from './student-look.js';
import {part,pivot} from './student-geometry.js';

// An original academic adviser for the small group meetings. Her face uses
// the same portrait topology as the students, with a separate expression.
const ink=0x29222b,umber=0x382631,lustre=0x573c42,brass=0xc2995a;
const jade=0x285557,thread=0x518587,ivory=0xf5ebd6,skin=0xf5c6a9;
const silk=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.91});
silk.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
    float light=.64+.40*smoothstep(-.4,.65,dot(normal,normalize(vec3(-.4,.65,.5))));
    float rim=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);
    outgoingLight=mix(outgoingLight,diffuseColor.rgb*light,.84)+vec3(.026,.019,.018)*rim;
    #include <opaque_fragment>`);
};
function bun({ball,tube,arrow,append}){
  const {PI,sin,cos}=Math;
  // Waved hairline, a twisted low bun and a tortoiseshell comb.
  const p=(a,v,n=0)=>{
    const edge=1.2+.57*T.MathUtils.smoothstep(1-cos(a),.01,.85)+.77*T.MathUtils.smoothstep(1-cos(a),.75,1.65);
    const t=v*edge;
    return [(.100+n)*sin(a)*sin(t),.089+(.134+n)*cos(t),.003-(.12+n)*cos(a)*sin(t)];
  };
  const grid=[],idx=[],count=60;
  for(let i=0;i<=count;i++)for(let j=0;j<=24;j++){
    grid.push(...p(i/count*2*PI,j/24));
    if(i&&j){const d=i*25+j;idx.push(d-26,d-1,d,d-26,d,d-25)}
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(grid,3));g.setIndex(idx);g.computeVertexNormals();append(g,umber);
  for(let k=0;k<55;k++){
    const a=(k/55-.5)*PI*2;
    const path=[0,.17,.37,.54,.72,.87,1].map(t=>p(a+.17*(1-t),t,.00162+sin(PI*t)*.004));
    arrow([umber,ink,0x443039][k%3],path,[.001,.004,.006,.006,.006,.004,.0001],[0,.85,-.4],.41,19);
  }
  ball(ink,.002,.051,.115,.076,.066,.052,[-.07,0,.09]);
  for(let i=-4;i<5;i++){
    const d=i*.009;
    arrow(i%3?umber:lustre,[[-.068,.05+d,.127],[-.033,.06+d,.154],[.022,.051+d,.16],[.058,.042+d,.138]],
      [.003,.015,.015,.003],[0,0,1],.37,17);
  }
  tube(brass,.0027,[-.062,.003,.143],[.03,.079,.145],[.103,.127,.15]);
  ball(0xe6ca86,.102,.126,.15,.008,.009,.008);
  for(const d of [-1,1]){
    for(let k=0;k<7;k++){
      const b=k*.006,relief=.004*Math.sin(k*1.2);
      const path=[[-.028,.169+b,-.086],[-.027+d*.029,.156+b,-.105+relief],[d*.049,.134+b,-.11],
        [d*.081,.095+b,-.071+relief],[d*.094,.059+b,-.027],[d*.095,.062+b,.03],[d*.066,.066+b,.089]];
      arrow([umber,0x432c34,0x36202d,0x48303a][k%4],path,[.004,.015,.018,.017,.016,.013,.001],[0,1,-.42],.53,30);
    }
    arrow(ink,[[d*.069,.122,-.082],[d*.085,.08,-.049],[d*.083,.03,-.03],[d*.08,-.02,-.013],[d*.084,-.041,.001]],
      [.009,.01,.006,.003,.0004],[d,0,-1],.45,21);
    const ring=new T.TorusGeometry(.026,.00128,6,44);
    append(ring,0x815839,d*.038,.051,-.115,[0,-d*.16,0]);
    tube(0x754d32,.00153,[.063*d,.056,-.111],[.078*d,.06,-.087],[.091*d,.061,-.047],[.092*d,.052,.004]);
    ball(brass,.085*d,.006,.004,.0046,.0053,.0046);
    ball(ivory,.086*d,-.006,.004,.0056,.007,.0056);
  }
  tube(0x754d32,.00131,[-.012,.056,-.12],[0,.06,-.123],[.012,.056,-.12]);
}
function knit({ball,box,section,arrow,tube}){
  // A chair-height seated pose. The forearms meet the writing table at 79 cm.
  for(const d of [-1,1]){
    const x=d*.086;
    section(0x222c40,[[.055,.046,.061,.34,x],[.141,.044,.059,.346,x],[.305,.058,.069,.35,x],[.484,.068,.076,.37,x],[.549,.061,.077,.365,x]],16,.94,3);
    ball(0x202b41,x,.499,.16,.085,.077,.28);
    ball(0x262532,x,.054,.389,.057,.047,.13);
    box(0x1a1c23,x,.016,.397,.105,.032,.23,.015);
  }
  section(skin,[[.825,.071,.065,.019],[.919,.046,.051,.025],[1.064,.043,.052,.038],[1.127,.052,.055,.04]],28,1,4);
  section(jade,[[.465,.17,.137],[.66,.151,.12],[.841,.167,.138,.016],[.93,.178,.113,.021],
    [.984,.153,.087,.025],[1.013,.061,.053,.029]],38,.897,5);
  section(ivory,[[.772,.017,.017,.134],[.865,.047,.045,.126],[.925,.073,.048,.109],[.985,.072,.069,.047],
    [1.01,.056,.056,.034],[1.026,.056,.056,.033]],36,.9,4);
  for(const d of [-1,1]){
    const v=(x,y,z)=>[x*d,y,z];
    arrow(thread,[v(.067,1.003,.082),v(.081,.968,.111),v(.044,.843,.154),v(0,.737,.141),v(.003,.592,.116)],
      [.024,.018,.015,.014,.014],[0,0,1],.42,27);
    arrow(0xfdf4de,[v(.047,1.035,.059),v(.044,1.007,.096),v(.052,.985,.131),v(.051,.942,.154)],
      [.013,.032,.032,.001],[0,0,1],.4,16);
    const up=d<0?.039:-.047;
    arrow(jade,[v(.095,.964,.018),v(.162,.929,.017),v(.202,.853,.035),v(.223,.751,.085+up),
      v(.222,.751,.166+up),v(.202,.8+up*.75,.235),v(.159,.821+up,.334)],
      [.044,.064,.059,.054,.053,.051,.042],[0,0,1],.98,35);
    ball(thread,d*.161,.822+up,.334,.041,.041,.023,[.09,-d*.28,0]);
    if(d===1)ball(brass,d*.148,.817+up,.355,.036,.036,.008,[.12,-d*.27,0]);
    ball(skin,d*.13,.827+up,.384,.036,.021,.066,[up*2,-d*.47,0]);
    for(let k=0;k<4;k++){
      const pos=.416+k*.008;
      arrow(skin,[v(.115+k*.013,.831+up,pos-.02),v(.102+k*.012,.827+up,pos+.009),v(.083+k*.011,.816+up,pos+.037)],
        [.009,.008,.005],[0,1,0],.92,11);
    }
    ball(skin,.099*d,.835+up,.38,.013,.013,.037,[up,-d*.85,0]);
  }
  for(let i=0;i<3;i++)ball(brass,.001,.756-.062*i,.151-.009*i,.007,.007,.005);
  tube(brass,.0012,[-.076,.95,.108],[-.097,.921,.145],[-.116,.941,.141]);
  ball(0xe3cc78,-.097,.921,.147,.014,.015,.005);
}
export function scholar(parent){
  const root=pivot(parent,-.53,0,-5.972);root.name='书院午谈 · 导师';
  root.rotation.y=.106;root.scale.set(1.022,1.047,1.022);
  const face=pivot(root,0,1.093,.058);
  face.rotation.set(.07,Math.PI+.013,-.052,'YXZ');face.scale.set(1.032,.99,1.016);
  face.add(scholarPortrait());
  part(face,'faculty.bun',bun).material=silk;
  part(root,'faculty.cardigan',knit).material=silk;
  return root;
}
