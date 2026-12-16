import * as T from 'three';
import portrait from '../assets/portrait-male.glb.gz';
import {shortCut} from './short-hair.js';
import {comb} from './loose-hair.js';
import {loadPortrait} from './portrait.js';
import {pivot,part,V} from './student-geometry.js';

let source;
export async function loadLecturer(){
  source=(await loadPortrait(portrait,false,true)).scene;
  source.traverse(o=>{
    const m=o.morphTargetDictionary;
    if(!m)return;
    for(const [k,v] of [['EYE_Close',.195],['BRW_Fun',.25],['MTH_Up',.58]])if(m[k]!=null)o.morphTargetInfluences[m[k]]=v;
    if(o.name!=='Contour'){
      const geo=o.geometry=o.geometry.clone(),p=geo.attributes.position;
      for(let i=0;i<p.count;i++){
        const a=p.getY(i),b=p.getX(i),chin=Math.max(0,1-Math.abs(a-.006)*16);
        p.setXYZ(i,b*(1+.18*chin),a*1.035,p.getZ(i));
      }
      geo.computeVertexNormals();
    }
  });
  source.remove(source.getObjectByName('Contour'));
  comb(source,shortCut,'male');
  source.scale.set(.88,.91,.89);
  source.position.y=-.004;
}
const pi=Math.PI,skin=0xe6ae8d,shadow=0xb77c66,jacket=0x1b2536,black=0x141c2b,thread=0x405069,lapel=0x2a384e;
function fabric(parent,key,fn){
  const mesh=part(parent,'lecturer.'+key,fn);
  const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:key==='spectacles'?.44:.82});
  mat.customProgramCacheKey=()=>'lecturer-ink-3-'+key;
  mat.onBeforeCompile=s=>{
    if(key==='spectacles'){
      s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
        float edge=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);
        outgoingLight=mix(outgoingLight,diffuseColor.rgb,.76)+.016*vec3(.8,.71,.55)*edge;
        #include <opaque_fragment>`);
      return;
    }
    s.vertexShader='varying vec3 garment;\n'+s.vertexShader.replace('#include <project_vertex>',`
      garment=position;
      #include <project_vertex>`);
    s.fragmentShader='varying vec3 garment;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      float x=abs(garment.x),y=garment.y,z=garment.z;
      float edge=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);
      vec3 key=normalize(vec3(-.67,.65,.47));
      float fold=smoothstep(-.33,.82,dot(normal,key));
      float hand=smoothstep(.15,.42,diffuseColor.r);
      vec3 tone=vec3(.547,.493,.426)+vec3(.533,.579,.616)*fold;
      if(hand>.6){
        // Short neck cast shadow under the jaw. Fingers get a warmer fill.
        float neck=smoothstep(1.44,1.5,y);
        float underside=smoothstep(1.484,1.523,y+.23*(z-.035)-x*.27);
        float tendon=.13*exp(-pow(abs(x-.02-(y-1.47)*.45)*114.,2.));
        vec3 collar=vec3(1.,.998,.956)-vec3(.384,.456,.425)*underside+vec3(tendon);
        vec3 reflected=mix(vec3(.88,.81,.75),vec3(1.06,1.,.965),fold);
        outgoingLight=diffuseColor.rgb*tone*mix(reflected,collar,neck)+.022*edge;
      }else{
        vec3 fabric=mix(outgoingLight,diffuseColor.rgb*(.4+.77*fold),.86);
        float facing=.59+.41*max(0.,normal.z);
        float chest=(1.-smoothstep(.148,.215,x))*smoothstep(.07,.112,z);
        float seam=x-(y-1.052)*.179;
        float roll=exp(-pow(abs(seam-.026)*33.,2.))-.8*exp(-pow(abs(seam+.005)*85.,2.));
        fabric*=1.+.22*roll*chest;
        float edging=smoothstep(1.382,1.465,y)*(1.-smoothstep(.048,.091,x));
        fabric*=1.-.21*edging;
        float weave=sin(1781.*y+770.*x)*cos(1342.*x-1300.*y+z*241.);
        fabric*=1.+.051*weave*(1.-smoothstep(.0006,.0028,fwidth(y)));
        vec3 sky=vec3(.013,.023,.036)*(.48+.52*smoothstep(-.6,.34,normal.x));
        outgoingLight=fabric*facing+sky*edge;
      }
      #include <opaque_fragment>`);
  };
  mesh.material=mat;
  return mesh;
}
function glasses(head){
  const rim=0x292425,metal=0x605250;
  const span=(d,x,y)=>[x*d*.001,y*.001,-.1067+(x-10)*.000238-(y-58)*.000044];
  const path=[[9.1,68],[10.2,71],[15.9,72.1],[27,72.5],[42,72.3],[56,71.49],[62.6,70.7],[64.3,69.3],[64.6,66.35],
    [63.8,60],[62.1,51.1],[60.03,47.81],[56.49,46.32],[45.24,45.4],[32.92,45.46],[22.62,46.03],
    [16.04,47.17],[13.42,49.75],[11,55.1],[9.3,62.48],[9.1,68]];
  const mount=fabric(head,'spectacles',({tube,box,ball})=>{
    for(const d of [-1,1]){
      const point=([x,y])=>span(d,x,y);
      tube(metal,.00069,...path.map(point));
      tube(rim,.00132,...path.slice(0,10).map(point));
      tube(rim,.00117,...path.slice(16).map(point));
      tube(0x847368,.00024,...path.slice(1,7).map(([x,y])=>span(d,x,y+1.2)));
      tube(rim,.00171,span(d,64,68),[d*.068,.0685,-.092],[d*.073,.0687,-.075],
        [d*.0787,.068,-.042],[d*.079,.0647,-.016],[d*.078,.059,.002],[d*.077,.047,.009]);
      box(rim,d*.0661,.068,-.0937,.0069,.0042,.003,.00097);
      ball(0xcdc5aa,d*.0662,.0685,-.0952,.0009,.00072,.00044);
      tube(metal,.00066,[d*.011,.056,-.1065],[d*.0123,.054,-.1031],[d*.01,.053,-.0993]);
      ball(0xd5a587,d*.0098,.0528,-.0977,.00183,.00418,.00334,[.4,0,d*.24]);
    }
    tube(rim,.00114,[-.009,.065,-.1067],[-.006,.066,-.1078],[0,.06665,-.1087],[.006,.066,-.1078],[.009,.065,-.1067]);
    tube(0x856f60,.00033,[-.009,.066,-.1068],[0,.06764,-.1089],[.009,.066,-.1068]);
  });
  mount.name='细边方镜 · 镜架';
  const glass=new T.MeshBasicMaterial({color:0xd8edf2,transparent:true,opacity:.029,side:T.DoubleSide,depthWrite:false});
  for(const d of [-1,1]){
    const s=new T.Shape(path.map(([x,y])=>new T.Vector2(x*.001*d,y*.001)));
    const geo=new T.ShapeGeometry(s),p=geo.attributes.position;
    for(let i=0;i<p.count;i++)p.setZ(i,span(d,Math.abs(p.getX(i))*1000,p.getY(i)*1000)[2]);
    geo.computeVertexNormals();
    head.add(new T.Mesh(geo,glass));
  }
}
function sleeve(coords,radii){
  const path=new T.CatmullRomCurve3(coords.map(p=>V(...p))),geo=new T.BufferGeometry(),tri=[],pts=[],colors=[];
  const N=28,K=52;let axis=V(0,0,1);
  for(let j=0;j<=K;j++){
    const u=j/K,v=u*(radii.length-1),i=Math.min(Math.floor(v),radii.length-2);
    const centre=path.getPoint(u),t=path.getTangent(u);
    const side=V().crossVectors(t,axis).normalize();axis=V().crossVectors(side,t).normalize();
    const r=T.MathUtils.lerp(radii[i],radii[i+1],v-i);
    const bend=Math.exp(-Math.pow((u-.59)/.146,2));
    for(let k=0;k<N;k++){
      const a=k/N*pi*2,fold=Math.sin(u*74+3*Math.cos(2*a)-Math.sin(a)+Math.sin(31*u));
      const w=r*(1+.057*fold*bend+.013*Math.cos(4*a+u*2));
      pts.push(...centre.clone().addScaledVector(axis,Math.cos(a)*w).addScaledVector(side,Math.sin(a)*w).toArray());
      const c=new T.Color(jacket).lerp(new T.Color(black),.09+Math.max(0,-fold)*.61*bend);
      if(j===K-2)c.lerp(new T.Color(thread),.32);
      colors.push(...c.toArray());
      if(j){const a=(j-1)*N+k,b=(j-1)*N+(k+1)%N;tri.push(a,b,a+N,b,b+N,a+N)}
    }
  }
  geo.setIndex(tri);geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.computeVertexNormals();return geo;
}
// Follow the chest cross-section so that the revers and pocket welts
// stay attached even when the camera is almost in profile.
const torso=[[.788,.199,.141,-.002],[.811,.201,.141,-.001],[.966,.188,.131,-.003],
  [1.132,.174,.133,-.004],[1.243,.192,.139,-.004],[1.321,.208,.133,-.003],
  [1.388,.224,.115,-.007],[1.423,.196,.097,-.009],[1.461,.089,.073,-.01]];
function level(x,y){
  const k=Math.min(torso.length-2,Math.max(0,torso.findIndex(h=>h[0]>y)-1));
  const [a,w,d,z]=torso[k],[b,W,D,Z]=torso[k+1],t=Math.max(0,Math.min(1,(y-a)/(b-a)));
  const r=Math.abs(x)/(w*(1-t)+W*t);
  return z*(1-t)+Z*t+(d*(1-t)+D*t)*Math.pow(Math.max(0,1-Math.pow(r,2/.861)),.861/2);
}
function panel(rows,base,h=0){
  const tri=[],pts=[],n=14;
  let row=0;
  for(let j=0;j<rows.length-1;j++){
    const [y0,l,r]=rows[j],[y1,L,R]=rows[j+1];
    for(let v=0;v<(j===rows.length-2?5:4);v++,row++){
      const t=v/4,y=y0*(1-t)+y1*t;
      for(let k=0;k<=n;k++){
        const u=k/n,x=(l*(1-t)+L*t)*(1-u)+(r*(1-t)+R*t)*u;
        pts.push(x,y,level(x,y)+base+Math.sin(Math.PI*u)*h);
        if(k&&row){const b=row*(n+1)+k,a=b-n-1;tri.push(a-1,b-1,b,b,a,a-1)}
      }
    }
  }
  // Turn the seams inward instead of leaving a zero-thickness edge.
  function hem(i,j){
    const a=pts.length/3,p=i*3,q=j*3,drop=base+.005;
    for(const k of [p,q])pts.push(pts[k],pts[k+1],pts[k+2]);
    for(const k of [p,q])pts.push(pts[k],pts[k+1],pts[k+2]-drop);
    tri.push(a,a+1,a+2,a+1,a+3,a+2);
  }
  for(let j=1;j<row;j++){
    const a=j*(n+1),b=a-n-1;hem(a,b);hem(b+n,a+n);
  }
  const last=(row-1)*(n+1);
  for(let i=0;i<n;i++){hem(i,i+1);hem(last+i+1,last+i)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setIndex(tri);g.computeVertexNormals();return g;
}
function suit(root){
  fabric(root,'tailoring',({section,box,tube,ball,arrow,append})=>{
    for(const d of [-1,1]){
      const x=d*.104;
      section(0x282f40,[[.055,.058,.065,-.022,x],[.092,.067,.072,-.022,x],[.12,.064,.074,-.019,x],
        [.249,.069,.071,-.012,x],[.425,.078,.078,.006,x],[.479,.081,.088,.011,x],
        [.536,.083,.082,.007,x],[.711,.094,.098,-.007,x],[.859,.106,.12,-.011,x],[.986,.086,.11,-.018,x]],26,.85,3);
      section(0x1b1b24,[[.009,.053,.13,.039,x],[.031,.057,.135,.039,x],[.057,.054,.127,.037,x],
        [.085,.053,.093,.009,x],[.103,.05,.072,-.006,x]],24,.86,3);
      box(0x161720,x,.015,.038,.111,.028,.265,.011);
    }
    section(0xe2a889,[[1.352,.088,.067,-.002],[1.452,.061,.054,-.008],
      [1.483,.054,.054,-.001],[1.505,.053,.057,.002],[1.525,.056,.063,.006],[1.554,.063,.066,.008],[1.605,.066,.067,.012]],36,1,5);
    section(jacket,torso,48,.861,4);
    const knit=0x3f4c61;
    append(panel([[1.456,-.081,.081],[1.418,-.092,.092],[1.349,-.081,.081],[1.276,-.061,.061],
      [1.181,-.029,.029],[1.087,0,0]],.005,.004),knit);
    section(knit,[[1.387,.063,.052,.045],[1.421,.079,.076,.018],[1.458,.073,.069,0],
      [1.471,.067,.067,-.002],[1.483,.067,.066,-.002]],44,.913,4);
    section(0x3b4c64,[[1.462,.069,.069,-.001],[1.469,.07,.07,-.001],[1.484,.068,.068,-.002]],40,1,3);
    for(let k=-10;k<=10;k++){
      const a=k*.14,x=.0689*Math.sin(a),z=.069*Math.cos(a)-.001;
      tube(0x54637e,.00066,[x,1.465,z],[x*1.013,1.477,z+.001],[x*.988,1.483,z]);
    }
    for(const d of [-1,1]){
      const shape=(col,q,h,v=.0018)=>append(panel(q.map(([y,l,r])=>[y,l*d,r*d]),h,v),col);
      shape(0x192438,[[1.433,.066,.085],[1.364,.06,.139],[1.324,.055,.153],[1.184,.019,.077],[1.072,0,.021],[1.037,0,0]],.009);
      shape(0x293850,[[1.42,.062,.087],[1.363,.058,.134],[1.329,.052,.147],[1.257,.033,.104],[1.187,.017,.073],[1.07,.001,.012]],.013,.004);
      shape(0x304159,[[1.459,.065,.069],[1.431,.065,.099],[1.392,.062,.131],[1.363,.058,.094],[1.351,.053,.067]],.017,.003);
      shape(0x162035,[[1.023,.094,.176],[1.008,.092,.175]],.004);
      shape(0x2c3b51,[[1.017,.094,.174],[.989,.093,.172]],.007);
      tube(thread,.00086,...[[.068,1.451],[.098,1.42],[.131,1.392],[.094,1.363]].map(([u,y])=>[u*d,y,level(u,y)+.0176]));
    }
    append(panel([[1.069,-.014,.006],[.977,-.012,.006],[.863,-.006,.017],[.79,.033,.046]],.004),0x172537);
    append(panel([[1.286,.094,.164],[1.275,.093,.164]],.004),0x35455b);
    for(const y of [.932,1.071])ball(0x64707f,-.011,y,level(0,y)+.008,.008,.008,.005);
    // One hand on the reading desk, the other marking a thought.
    append(sleeve([[-.153,1.385,0],[-.199,1.362,.002],[-.239,1.274,.008],[-.263,1.153,.028],[-.278,1.095,.071],[-.287,1.081,.124],[-.315,1.109,.191],[-.352,1.122,.281],[-.36,1.12,.301]],
      [.041,.075,.073,.066,.066,.066,.059,.054,.049]),null);
    append(sleeve([[.15,1.391,0],[.202,1.358,.002],[.238,1.285,.015],[.251,1.155,.048],[.238,1.082,.092],[.199,1.106,.144],[.174,1.172,.185],[.156,1.243,.211],[.15,1.263,.218]],
      [.035,.077,.07,.067,.066,.064,.06,.055,.049]),null);
    ball(0x2a3242,-.36,1.12,.3,.049,.048,.022);
    ball(0x232d40,.15,1.261,.216,.05,.026,.047,[.3,0,.21]);
    for(let i=0;i<3;i++)ball(0x6b7383,.185+i*.012,1.223-i*.023,.243-i*.009,.005,.005,.003);
    ball(skin,-.364,1.115,.318,.031,.023,.049,[-.09,-.27,0]);
    ball(skin,-.388,1.106,.361,.04,.019,.054,[-.14,-.53,.02]);
    for(let j=0;j<4;j++){
      const x=-.42+j*.016,z=.372+j*.009;
      arrow(skin,[[x,1.106,z],[x-.017,1.104,z+.031],[x-.021,1.101,z+.055],[x-.027,1.097,z+.07-j*.002]],
        [.011,.01,.0087,.005],[0,1,0],.82,14);
    }
    ball(skin,-.355,1.103,.407,.012,.012,.045,[0,.24,0]);
    ball(skin,.145,1.281,.232,.031,.047,.027,[.31,0,.23]);
    ball(skin,.14,1.327,.245,.036,.057,.023,[.23,-.24,.089]);
    const finger=(points,r)=>arrow(skin,points,[r,r*.98,r*.89,r*.78,.0021],[0,0,1],.96,20);
    finger([[.123,1.349,.248],[.12,1.378,.251],[.116,1.405,.25],[.112,1.423,.245],[.111,1.432,.242]],.011);
    ball(skin,.1113,1.428,.2434,.0057,.0056,.0057);
    ball(0xeab798,.1124,1.4187,.2523,.0052,.0062,.00107,[-.36,0,.15]);
    for(let j=0;j<3;j++){
      const x=.14+.014*j,y=1.368-.012*j;
      finger([[x,y-.02,.248],[x+.003,y,.257],[x-.003,y+.002,.275],[x-.016,y-.01,.277],[x-.021,y-.014,.27]],.0105-j*.0005);
    }
    finger([[.116,1.311,.242],[.109,1.33,.259],[.112,1.348,.273],[.123,1.356,.275],[.132,1.356,.27]],.0128);
    tube(shadow,.00054,[.124,1.348,.282],[.117,1.34,.278],[.11,1.329,.271]);
  });
}
export function lecturer(parent){
  const root=pivot(parent);root.name='江老师 · 大学十问 · 讲台立像';
  suit(root);
  root.children[0].scale.x=.915;
  const head=pivot(root,0,1.553,.021);
  head.rotation.set(.024,pi+.128,-.016,'YXZ');head.scale.set(1.056,1.085,1.055);
  head.add(source.clone(true));const frames=pivot(head,0,-.003,-.009);frames.scale.set(.991,.956,1.04);glasses(frames);
  return root;
}
