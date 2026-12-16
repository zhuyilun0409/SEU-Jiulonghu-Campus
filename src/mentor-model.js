import * as T from 'three';
import {comb} from './loose-hair.js';
import {mentorWaves} from './portrait-hair.js';
import {loadPortrait} from './portrait.js';
import portrait from '../assets/portrait-female.glb.gz';
import {pivot,part,V,loft} from './student-geometry.js';

const ink=0x272631, midnight=0x1c1a24, sleeve=0xcee4d7, shade=0xc4b7a6,
      skin=0xffd5bc, gold=0xd5ab67, dark=0x18161d;
const pi=Math.PI, tau=2*pi;

// Keep the same palette in the sun, in the shade and under the evening lights.
function cloth(){
  const m=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.88});
  m.customProgramCacheKey=()=>'mentor-cloth';
  m.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
      float rim=smoothstep(.49,1.,1.-abs(dot(normal,normalize(vViewPosition))));
      float plane=dot(normal,normalize(vec3(.4,.61,.71)));
      vec3 pigment=diffuseColor.rgb*(.64+.39*smoothstep(-.29,.42,plane));
      outgoingLight=mix(pigment, outgoingLight, .39);
      float fold=.882+.14*smoothstep(-.08,.35,normal.y+.33*normal.z);
      outgoingLight*=vec3(fold*.988,fold*.99,fold);
      outgoingLight+=vec3(.024,.018,.014)*pow(max(0.,dot(normal,normalize(vec3(.35,.66,.84)))),5.);
      outgoingLight+=vec3(.022,.023,.031)*rim;
      #include <opaque_fragment>`);
  };
  return m;
}
const fabric=cloth();
function batch(parent,id,draw){
  const m=part(parent,'mentor-'+id,draw);
  m.material=fabric;
  return m;
}

// Load once at startup alongside the player so the face is present on
// the first frame, including when a save opens directly in the hall.
let portraitRoot;
export async function loadMentor(){
  portraitRoot=await loadPortrait(portrait,false,true);
}
function face(head){
  const model=portraitRoot.scene.clone(true),features=[];
  model.name='书院导师 · 肖像';
  model.rotation.y=Math.PI;
  model.position.set(0,-.067,.008);
  model.scale.set(1.048,1.076,1.03);
  head.add(model);
  comb(model,mentorWaves,'mentor');
  model.traverse(m=>{if(m.morphTargetDictionary)features.push(m)});
  return (open,t,talking,inConversation=false)=>{
    portraitRoot.look.set(open*((inConversation?.71:0)+.39*Math.sin(t*.81)),.12*Math.cos(t*.68));
    for(const f of features){
      const keys=f.morphTargetDictionary,w=f.morphTargetInfluences;
      w[keys.EYE_Close]=1-open;
      w[keys.MTH_Up]=.842+.085*Math.sin(t*1.12);
      w[keys.EYE_Joy]=open*(.061+.021*Math.sin(t*1.23));
      w[keys.BRW_Fun]=.18+.066*Math.cos(t*1.78);
      w[keys.BRW_Sorrow]=.11;
      w[keys.MTH_A]=talking*.39*(.5+.5*Math.sin(t*19+.42*Math.sin(7*t)));
      w[keys.MTH_I]=talking*.21*(.5+.5*Math.sin(t*13));
    }
  };
}

function dress(root){
  return batch(root,'lower',({section,ball,box,tube})=>{
    for(const d of [-1,1]){
      const x=d*.083;
      section(0xf3c9ae,[[.063,.029,.034,-.009,x],[.141,.028,.035,-.01,x],[.29,.049,.057,-.022,x],
        [.376,.052,.059,-.018,x],[.457,.043,.05,0,x],[.544,.057,.061,.006,x]],24,1,3);
      section(0x2a2630,[[.021,.042,.095,.049,x],[.044,.049,.116,.061,x],[.069,.047,.109,.06,x],
        [.083,.034,.057,.005,x],[.105,.035,.024,-.022,x]],24,.79,3);
      box(dark,x,.022,-.02,.061,.043,.065,.01);
      section(dark,[[.002,.046,.108,.065,x],[.01,.047,.112,.065,x],
        [.019,.047,.112,.065,x],[.031,.044,.107,.063,x]],32,.79,2);
      box(gold,x,.083,.103,.046,.005,.013,.002);
    }
    section(ink,[[.435,.314,.246,.001],[.45,.312,.244,.001],[.64,.264,.204],[.823,.213,.154],[.946,.161,.111],[.978,.148,.10]],64,1,5,
      (p,a,t)=>{
        const s=1+(.035*Math.sin(12*a)+.017*Math.sin(19*a+.4))*(1-t*t);
        p[0]*=s;p[2]*=s;p[1]+=.004*Math.sin(5*a)*(1-t);
      });
    for(let i=0;i<15;i++){
      const a=tau*i/15;
      tube(midnight,.0012,...[[.445,.315,.247],[.612,.276,.211],[.838,.211,.152],[.97,.161,.112]].map(([y,w,r])=>[w*Math.sin(a),y,r*Math.cos(a)]));
    }
  });
}
function blouse(body){
  batch(body,'top',({section,box,arrow,ball,tube,append})=>{
    const neck=loft([[1.279,.083,.067],[1.372,.051,.05],[1.429,.043,.046,-.007],
      [1.477,.045,.052,-.003],[1.504,.05,.054,-.005]],36,1,9);
    const p=neck.attributes.position,colors=[],dark=new T.Color(0xcd8777),tone=new T.Color();
    for(let i=0;i<p.count;i++){
      const h=p.getY(i)-.558*Math.abs(p.getX(i));
      colors.push(...tone.set(0xffdeca).lerp(dark,T.MathUtils.smoothstep(h,1.408,1.435)).toArray());
    }
    neck.setAttribute('color',new T.Float32BufferAttribute(colors,3));append(neck,null);
    section(ink,[[.938,.17,.121],[1.006,.155,.117],[1.092,.159,.12],[1.192,.181,.137,.015],
      [1.241,.186,.133,.012],[1.309,.192,.108],[1.344,.157,.082],[1.386,.074,.064]],44,1,3);
    section(midnight,[[.941,.175,.129],[.951,.175,.128],[1.001,.161,.119],[1.006,.16,.1175]],48);
    box(gold,0,.978,.125,.056,.042,.007,.005);
    box(midnight,0,.979,.13,.046,.032,.005,.005);
    section(sleeve,[[1.287,.018,.024,.101],[1.33,.086,.072,.038],[1.377,.097,.081],[1.396,.061,.063]],36,.87,3);
    for(const d of [-1,1]){
      arrow(0xddd5c5,[[.046*d,1.392,.049],[.077*d,1.367,.065],[.05*d,1.343,.106],[.005*d,1.307,.127]],
         [.011,.019,.014,.004],[d*.23,.54,.92],.34,15);
      arrow(0xfff9ec,[[.05*d,1.396,.032],[.08*d,1.376,.06],[.062*d,1.353,.103],[.01*d,1.321,.124]],
         [.013,.022,.017,.006],[d*.23,.54,.92],.31,15);
      tube(0x484147,.0013,[d*.117,1.355,.064],[d*.135,1.294,.09],[d*.123,1.207,.119],[d*.103,1.079,.092],[d*.103,1,.092]);
    }
    for(const d of [-1,1]){
      ball(gold,.093*d,.993,.105,.006,.006,.004);
      tube(shade,.002,[0,1.328,.127],[.04*d,1.356,.106],[.087*d,1.38,.054],[.069*d,1.397,.006]);
      // Folded silk bow with pinched loops, narrow piping and bias-cut tails.
      arrow(0xcbbeaf,[[.011*d,1.325,.137],[.051*d,1.336,.141],[.093*d,1.32,.134],[.08*d,1.293,.14],[.022*d,1.312,.14]],
        [.009,.021,.027,.026,.005],[0,.24,1],.46,19);
      arrow(0xf8f2e7,[[.006*d,1.322,.142],[.036*d,1.328,.153],[.077*d,1.326,.16],[.088*d,1.317,.153],[.079*d,1.299,.14]],
        [.012,.021,.033,.026,.006],[0,.18,1],.29,22);
      arrow(0xece3d4,[[.01*d,1.315,.143],[.043*d,1.311,.152],[.083*d,1.308,.16],[.09*d,1.31,.158]],
        [.008,.011,.019,.001],[0,.21,1],.31,15);
      tube(shade,.0014,[.012*d,1.322,.155],[.039*d,1.327,.162],[.079*d,1.341,.169]);
      const v=.012*d;
      const tail=[[.005*d,1.309,.138],[.016*d,1.264,.165],[.029*d,1.196,.166],[.044*d,1.124,.147],[.05*d,1.066+v,.14]];
      arrow(d===1?0xf4eee1:0xf0e7d8,tail,[.011,.021,.034,.035,.033],[0,0,1],.22,28);
      arrow(0xfff8eb,tail.map(([x,y,z],i)=>[x+d*.007,y+.002,z+.003]),
        [.004,.008,.012,.017,.015],[0,0,1],.34,22);
      tube(0xdbcdbd,.0011,...tail.map(([x,y,z],i)=>[x-d*[.01,.019,.031,.032,.031][i],y,z+.002]));
    }
    box(0xf6ead8,0,1.321,.151,.035,.038,.031,.009,[.03,.12,-.11]);
  });
}

// Continuous eased sleeve from the shoulder cap to the turned cuff. Transport
// the frame along the elbow bend instead of joining two rigid cylinders.
function arms(body){
  batch(body,'sleeves',({append,arrow,ball,tube})=>{
    for(const d of [-1,1]){
      const h=.966+d*.009;
      const path=new T.CatmullRomCurve3([
        [d*.147,1.323,0],[d*.178,1.314,0],[d*.204,1.275,.004],[d*.214,1.198,.004],
        [d*.228,1.083,.01],[d*.226,1.047,.037],[d*.215,1.018,.078],[d*.179,h+.027,.139],
        [d*.159,h+.02,.153],[d*.151,h+.016,.158],[d*.149,h+.015,.16],[d*.098,h,.191]
      ].map(p=>V(...p)));
      const radii=[.012,.042,.059,.058,.062,.062,.06,.057,.054,.043,.047,.042];
      const coords=[],faces=[],colors=[],N=40,steps=84;
      const linen=new T.Color(sleeve),stitch=new T.Color(0xd3c5b6);
      let axis=V(0,0,1);
      for(let j=0;j<=steps;j++){
        const u=j/steps,c=path.getPoint(u),t=path.getTangent(u);
        const b=V().crossVectors(t,axis).normalize();axis=V().crossVectors(b,t).normalize();
        const a=u*(radii.length-1),base=Math.min(radii.length-2,Math.floor(a));
        const rad=T.MathUtils.lerp(radii[base],radii[base+1],a-base);
        const folds=Math.exp(-(((u-.433)/.17)**2))+.63*Math.exp(-(((u-.704)/.092)**2));
        for(let i=0;i<N;i++){
          const theta=i/N*tau;
          const q=Math.sin(80*u+1.91*Math.sin(theta*2)+Math.cos(theta*3-5*u));
          const wrinkle=(.035*Math.cos(6*theta+u*7)+.023*Math.sin(9*theta+u*8))+folds*(.047*q-.014*Math.cos(166*u-3*theta));
          const point=axis.clone().multiplyScalar(Math.cos(theta)).addScaledVector(b,Math.sin(theta));
          const radius=rad*(1+wrinkle*(u>.838?.12:1));
          coords.push(...point.multiplyScalar(radius).add(c).toArray());
          colors.push(...linen.clone().lerp(stitch,(j===71||j===83)?.66:Math.max(0,-q*folds*.69)).toArray());
          if(j){
            const m=(j-1)*N+i,k=(j-1)*N+(i+1)%N;
            faces.push(m,k,m+N,k,k+N,m+N);
          }
        }
      }
      // Fine temple pieces break up the silhouette without covering the cheek.
  const g=new T.BufferGeometry();g.setIndex(faces);
      g.setAttribute('position',new T.Float32BufferAttribute(coords,3));
      g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
      g.computeVertexNormals();append(g,null);
      ball(gold,.13*d,h+.016,.215,.005,.005,.004);
      ball(skin,.074*d,h-.006,.191,.054,.037,.029,[.17,d*.12,d*.19]);
      for(let j=0;j<4;j++){
        const y=h+.011-j*.013,z=.213-j*.003+.009*d;
        const end=[-d*(.023-j*.005),y-.011,z+.005];
        arrow(skin,[[d*.078,y+.005,.199],[d*.043,y,z],[d*.011,y-.009,z+.011],end],
          [.0097,.0089,.0074,.0054],[0,0,1],.96,14);
        ball(0xf8c9b3,...end,.0061,.0057,.0059);
      }
      const tip=[.003*d,h+.025,.209];
      arrow(skin,[[d*.093,h+.005,.193],[d*.066,h+.023,.201],[d*.026,h+.031,.209],tip],
        [.015,.014,.011,.008],[0,0,1],.97,16);
      ball(skin,...tip,.008,.008,.008);
      ball(0xf8c1b2,.013*d,h+.029,.217,.007,.005,.002);
    }
  });
}
export function makeMentor(scene,x,z){
  const root=pivot(scene,x,.007,z);
  root.name='林老师';
  dress(root).scale.x=.895;
  const breathing=pivot(root,0,.977),body=pivot(breathing,0,-.977);
  breathing.scale.x=.895;
  blouse(body);arms(body);
  const head=pivot(body,0,1.541,0);head.scale.set(1.13,1.037,1.036);
  const eyes=face(head);eyes(1,0,0);

  batch(head,'pearl',({tube,ball})=>{
    for(const d of [-1,1]){
      ball(0xae6e3e,.081*d,-.047,.029,.0056,.0059,.0043);
      ball(0xffd98b,.081*d,-.046,.032,.0046,.0048,.0033);
      tube(gold,.00107,[.081*d,-.048,.031],[.082*d,-.058,.032],[.082*d,-.063,.032]);
      ball(0xd5924d,.082*d,-.063,.032,.0023,.0024,.0023);
      ball(0xffefe0,.082*d,-.072,.032,.0058,.0078,.0058);
      ball(0xfffff8,.084*d,-.069,.036,.0018,.0022,.0016);
    }
  });
  root.rotation.y=-1.815;
  let t=0,blink=2.3,turn=0,speech=0;
  function update(dt,foot,speaking,animateMouth=speaking){
    t+=dt;
    const dx=foot.x-x,dz=foot.z-z,dist=Math.hypot(dx,dz);
    const facing=speaking?-1.536:dist<4.6?Math.atan2(dx,dz):-1.815;
    const a=facing-root.rotation.y;
    root.rotation.y=speaking?facing:root.rotation.y+Math.atan2(Math.sin(a),Math.cos(a))*(1-Math.exp(-dt*5));
    turn=T.MathUtils.damp(turn,dist<4?1:0,5,dt);
    breathing.scale.y=1+.0038*Math.sin(t*2.2);
    head.rotation.set(.016*Math.sin(2.08*t)-turn*.006+(speech>0?.022*Math.sin(speech*5.24):0),
      .028*Math.cos(t*1.15)+(speaking?-.058:0),-.022+.018*Math.cos(1.3*t));
    if(t>blink+.21)blink=t+2.61+.57*Math.sin(4*t);
    speech=Math.max(0,speech-dt);
    eyes(T.MathUtils.smoothstep(Math.abs(t-blink),.012,t<blink?.095:.159),t,animateMouth?Math.min(1,speech*4):0,speaking);
  }
  return {root,update,speak(){speech=2.4}};
}
