// The two sporting props are local to this small first-person render pass.
// A fixed near lens keeps the hand at the grip while the world lens zooms.
import * as T from 'three';
import {batch,group,mesh,pi,up,vec} from './geometry.js';

const dark=0x101e27,black=0x11181d,grip=0x2c3941,stitch=0x7c9999,silver=0xb3c2c2;
const teal=0x137371,light=0x30aba0,amber=0xf3a838,red=0xde522d,white=0xf3e4bf;
const gold=0xd89536,brown=0x8d4525;
function sleeve(b,s,p,end){
  const elbow=vec(...p),delta=vec(...end).sub(elbow),point=t=>elbow.clone().addScaledVector(delta,t).toArray();
  b.rod(0x213a4b,p,point(.81),.076,.053,18);
  for(const [t,start,finish,color] of [
    [.56,.065,.062,0x263e4e],[.63,.062,.058,teal],[.72,.058,.056,white],
    [.77,.057,.053,0x203340],[.84,.054,.048,black],[.91,.047,.044,grip]
  ])b.rod(color,point(t-.035),point(t+.04),start,finish,20);
  b.rod(black,point(.85),end,.046,.043,18);
  b.rod(0x435965,point(.94),point(.965),.046,.046,18);
  b.ball(grip,...end,.047,.048,.045);
  const w=point(.884);
  b.box(0x405055,w[0]+s*.016,w[1]+.035,w[2]+.006,.047,.014,.032,.005,[.2,0,s*-.32]);
  b.box(amber,w[0]+s*.016,w[1]+.043,w[2]+.006,.022,.004,.01,.002,[.2,0,s*-.32]);
}
function hand(b,s,trigger=false){
  // Palm, padded metacarpals, curved knuckles and separate finger joints.
  b.ball(black,s*.024,-.007,.019,.04,.059,.04);
  b.ball(grip,s*.038,-.004,.016,.03,.048,.041);
  for(let j=0;j<4;j++){
    const y=.024-j*.022,r=.0112-.00053*j;
    const from=[s*.042,y-.009,.014],mid=[s*.038,y,-.025];
    b.rod(grip,from,mid,r+.003,r);
    b.ball(0x39484b,...mid,r*1.24,r,r*1.12);
    const next=trigger&&!j?[s*.014,y-.009,-.067]:[s*.003,y-.003,-.043+j*.003];
    const tip=trigger&&!j?[s*-.002,y-.012,-.058]:[s*-.021,y-.012,-.029+j*.002];
    b.rod(black,mid,next,r);b.ball(black,...next,r);
    b.rod(grip,next,tip,r,r*.91);b.ball(grip,...tip,r*.92);
    b.rod(stitch,[s*.046,y-.003,-.01],[s*.048,y-.003,.001],.00095);
  }
  b.bend(grip,[[s*.024,.01,.04],[s*-.008,.031,.039],[s*-.031,.032,.011],[s*-.025,.043,-.022]],.015);
  b.ball(black,s*-.025,.043,-.022,.014,.014,.015);
  b.bend(stitch,[[s*.039,.009,.05],[s*.018,.014,.057],[s*-.009,.018,.053]],.0014);
  for(const z of [-.007,.009,.024]){
    b.box(dark,s*.064,-.005,z,.007,.055,.011,.003,[0,0,s*-.11]);
  }
}
function bolt(b,x,y,z,r=.005){
  b.rod(black,[x,y,z],[x,y,z+.004],r,r,12);
  b.rod(silver,[x,y,z+.004],[x,y,z+.005],.63*r,.63*r,6);
}
function pistol(parent){
  const root=group(parent);
  const a=batch(),{box,rod}=a;
  sleeve(a,1,[.259,-.262,.279],[.038,-.036,.043]);hand(a,1,true);
  // Adjustable walnut palm support and the open trigger guard.
  box(brown,0,-.02,.007,.059,.158,.074,.018,[-.18,0,0]);
  box(0xc3814b,0,-.097,.018,.082,.018,.098,.008,[-.094,0,0]);
  box(black,0,-.104,.018,.074,.008,.088,.003);
  a.bend(dark,[[0,.044,-.092],[0,-.001,-.092],[0,-.012,-.071],[0,-.009,-.03]],.0056);
  a.bend(gold,[[0,.052,-.069],[0,.024,-.058],[0,.01,-.065]],.0047);
  box(teal,0,.057,-.081,.068,.037,.216,.008);
  box(black,0,.047,-.183,.054,.023,.133,.006);
  for(let i=0;i<9;i++)box(0x33464b,0,.045,-.127-i*.013,.06,.015,.007,.002);
  // Competition air cylinder, vented barrel weight and sight blades.
  const tube=(c,z,d,r)=>rod(c,[0,.032,z],[0,.032,z-d],r,r,22);
  tube(teal,-.105,.212,.022);tube(silver,-.31,.019,.021);tube(black,-.327,.013,.022);
  for(const z of [-.118,-.13,-.274,-.277,-.287])tube(gold,z,.005,.023);
  box(0x203239,0,.083,-.234,.047,.044,.214,.006);
  box(mintSteel,0,.105,-.236,.033,.003,.195);
  for(let i=0;i<6;i++){
    box(black,0,.107,-.186-i*.021,.029,.003,.012,.001);
    box(0x41525c,0,.087,-.184-i*.021,.05,.02,.011,.002);
  }
  box(black,0,.113,-.305,.014,.021,.019,.002);
  box(amber,0,.118,-.294,.007,.009,.004,.001);
  box(0x243238,0,.071,-.314,.059,.073,.044,.008);
  for(const s of [-1,1]){
    box(amber,s*.032,.061,-.111,.004,.006,.169,.001);
    box(black,s*.031,.092,-.085,.006,.02,.075,.003);
  }
  a.finish(root,.2,.48);
  const breech=group(root),b=batch();
  b.box(0x364754,0,.092,-.038,.063,.045,.176,.007);
  b.box(teal,0,.101,-.044,.065,.024,.181,.004);
  b.box(black,0,.109,-.045,.054,.017,.159,.003);
  b.box(0x4b5962,0,.118,-.078,.028,.003,.081,.002);
  b.box(gold,0,.119,-.049,.013,.002,.006);
  for(let i=0;i<6;i++)b.box(dark,0,.096,.018-i*.008,.067,.03,.003,.001,[.215,0,0]);
  b.box(black,0,.111,.028,.078,.019,.029,.004);
  for(const s of [-1,1]){
    b.box(dark,s*.025,.123,.033,.023,.017,.019,.002);
    b.box(0x9af3b1,s*.019,.127,.043,.006,.005,.001);
    bolt(b,s*.019,.096,.049,.0053);
  }
  b.box(grip,0,.088,.052,.054,.022,.011,.003);
  b.box(amber,0,.09,.058,.013,.003,.003);
  b.finish(breech,.42,.38);
  return (show,t,g,zoom,aspect)=>{
    root.visible=g.tool==='pistol';
    if(!root.visible)return;
    const scale=Math.min(1,aspect/.87),kick=Math.sin(g.kick*pi*.69)*g.kick;
    const blend=1-zoom;
    root.position.set(.136*scale*blend+(show?.045:0),-.149-(.027+.007/scale)*blend+.002*blend*Math.sin(t*2.7),-.455+.052*kick+.014*zoom);
    root.rotation.set(.027*blend+.155*kick,.255*scale*blend+(show?.27:0),-.065*blend+.023*kick);
    breech.position.z=.021*kick;
  };
}
const mintSteel=0x496c72;
function stringSegment(parent){
  const o=mesh(parent,new T.CylinderGeometry(.00115,.00115,1,6),new T.MeshBasicMaterial({color:0xe1c27e}));
  const d=vec();
  return (a,b)=>{
    d.copy(b).sub(a);o.position.copy(a).lerp(b,.5);
    o.scale.y=d.length();o.quaternion.setFromUnitVectors(up,d.normalize());
  };
}
function recurve(parent){
  const root=group(parent),b=batch();
  sleeve(b,-1,[-.291,-.226,.385],[-.038,-.031,.058]);hand(b,-1);
  b.box(brown,0,-.008,0,.048,.168,.059,.014,[-.064,0,0]);
  b.box(gold,0,.066,0,.052,.012,.062,.002);
  // Laminated riser. Rack, aperture, limb pockets and stabiliser are separate
  // solids so the view through the bow remains open.
  for(const s of [-1,1]){
    b.bend(teal,[[0,.066*s,0],[-.018,.11*s,-.029],[-.022,.164*s,-.055],[-.016,.236*s,-.015],[0,.30*s,.007]],.018);
    b.bend(dark,[[-.025,.102*s,.006],[-.035,.189*s,.022],[-.021,.248*s,.023],[0,.298*s,.006]],.009);
    for(const [y,z] of [[.124,-.025],[.187,-.045],[.243,-.015]]){
      b.rod(light,[-.027,y*s,.018],[-.017,(y-.028)*s,z],.006);
      bolt(b,-.027,y*s,.025,.004);
    }
    b.box(grip,0,.303*s,.013,.05,.071,.052,.009,[s*.155,0,0]);
    b.box(gold,0,.325*s,.012,.052,.009,.055,.003);
    bolt(b,0,.294*s,.038,.008);
    b.rod(amber,[0,.332*s,.019],[0,.351*s,.024],.005);
  }
  b.rod(dark,[-.025,.075,-.018],[.04,.075,-.018],.004);
  b.rod(silver,[-.024,.121,.001],[-.024,.121,-.195],.007);
  b.box(dark,-.024,.155,-.188,.016,.091,.018,.003);
  for(let i=0;i<9;i++)b.box(silver,-.019,.126+i*.007,-.178,.006,.001,.002);
  b.rod(black,[-.024,.148,-.188],[.031,.148,-.188],.0041);
  b.ring(amber,.055,.148,-.188,.023,.003);
  b.rod(grip,[0,-.136,-.03],[0,-.136,-.47],.008);
  b.rod(black,[0,-.136,-.46],[0,-.136,-.535],.017);
  b.finish(root,.2,.51);
  const limbs=[];
  for(const s of [-1,1]){
    const part=group(root,0,.326*s,.018),a=batch();
    const points=[[0,0],[.16,.031],[.293,.087],[.377,.106],[.438,.077]];
    for(let j=1;j<points.length;j++){
      const [u,v]=points[j-1],[u1,v1]=points[j],ang=Math.atan2(v1-v,u1-u)*s;
      const len=Math.hypot(u1-u,v1-v)+.006;
      a.box(black,0,(u+u1)*s/2,(v+v1)/2,.04-j*.004,len,.015,.003,[ang,0,0]);
      a.box(j===2?teal:white,0,(u+u1)*s/2,(v+v1)/2+.007,.029-j*.003,len,.002,0,[ang,0,0]);
    }
    for(const y of [.032,.046,.081])a.box(y===.081?dark:gold,0,y*s,y*.2,.039,.009,.021,.002,[s*.2,0,0]);
    a.finish(part,.12,.5);
    limbs.push({s,part,update:stringSegment(root),tip:vec()});
  }
  const fingers=group(root);
  const fingersBatch=batch();
  fingersBatch.ball(grip,.067,-.048,.044,.056,.051,.063,[.04,-.53,.21]);
  for(let i=0;i<3;i++){
    const y=[.014,-.014,-.035][i];
    fingersBatch.bend(i===0?0x40515a:dark,[[.079,y-.021,.03],[.04,y,-.017],[.006,y,-.009],[-.005,y,.008]],.0106);
    fingersBatch.ball(grip,-.005,y,.008,.011);
  }
  fingersBatch.bend(black,[[.039,-.071,.037],[.017,-.058,.021],[.019,-.032,.02]],.013);
  fingersBatch.rod(teal,[.082,-.044,.07],[.166,-.125,.204],.045,.056);
  fingersBatch.finish(fingers);
  const arrow=group(root),shaft=batch();
  shaft.rod(black,[0,0,0],[0,0,-.794],.0047,.0041);
  shaft.rod(silver,[0,0,-.794],[0,0,-.831],.006,.0004);
  for(const z of [-.627,-.14,-.12,-.025])shaft.rod(amber,[0,0,z],[0,0,z-.009],.0057);
  for(const s of [-1,1])shaft.box(s===1?red:white,.008*s,0,-.073,.019,.00175,.078,.0005,[0,0,s*.39]);
  shaft.box(amber,0,-.009,-.072,.0015,.019,.08,.0005,[.081,0,0]);
  shaft.finish(arrow,.21,.56);
  const nock=vec(),forward=vec(0,0,-1),rest=vec(.017,.082,0);
  return (show,t,g,zoom,aspect)=>{
    root.visible=g.tool==='bow';
    if(!root.visible)return;
    // The bow arm follows through after the fingers release the string.
    // Keep it raised briefly while the arrow leaves the riser.
    const a=Math.min(1,aspect/.94),k=g.kick,offset=show?.42:0;
    const draw=g.flight?g.flight.draw*T.MathUtils.smoothstep(k,.04,.8):g.draw;
    const lift=show?0:draw+.28*zoom*(1-draw);
    const reload=g.ready>0?.032*Math.sin(pi*Math.min(1,g.ready/.32)):0;
    root.position.set((-.161*a*(1-lift)-.061*lift)+offset,-.181+.026*lift+.002*(1-lift)*Math.cos(t*1.7)-reload,-.618-.076*draw);
    root.rotation.set(.016+.044*k,-.02-.086*lift,.164-.074*lift+.021*k);
    root.scale.set(show?-1:1,1,1);
    nock.set(show?.198:.24-.029*lift,show?.078:.054,.187+.259*draw);
    if(aspect<.94)nock.x-=((1-lift)*.221+lift*.078)*(1-a);
    if(g.flight){
      const tension=.017*k*Math.sin(147*g.flight.age);
      nock.set(.03,.075,.116+tension);
    }
    for(const limb of limbs){
      limb.part.rotation.x=limb.s*(.061+.267*g.draw-.09*k);
      limb.tip.set(0,.438*limb.s,.077).applyQuaternion(limb.part.quaternion).add(limb.part.position);
      limb.update(limb.tip,nock);
    }
    arrow.visible=fingers.visible=!g.flight&&g.ready<.22;
    if(arrow.visible&&g.ready>0){
      const t=T.MathUtils.smoothstep(g.ready,0,.22);
      nock.y-=.263*t;nock.x+=.112*t;
    }
    fingers.position.copy(nock);arrow.position.copy(nock);
    arrow.quaternion.setFromUnitVectors(forward,vec().copy(rest).sub(nock).normalize());
  };
}
export function equipmentView(){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(51,1,.018,4);
  const hemi=new T.HemisphereLight(0xe5f3ff,0x9b8670,1.56);
  const key=new T.DirectionalLight(0xfff1dc,2.47),rim=new T.DirectionalLight(0xb9f4ff,2.17);
  key.position.set(-2,4,3);rim.position.set(2.7,2,-3);
  scene.add(hemi,key,rim);
  const bow=recurve(scene),gun=pistol(scene);
  return (renderer,show,t,game,zoom,day,aspect,step,bob)=>{
    const clear=renderer.autoClear,shadows=renderer.shadowMap.enabled;
    camera.aspect=aspect;camera.updateProjectionMatrix();
    const weight=show?0:bob*(1-.83*zoom)*(1-.7*game.draw);
    camera.position.set(.008*weight*Math.cos(step),.004*weight*Math.sin(2*step),0);
    camera.rotation.z=.008*weight*Math.cos(step);
    key.intensity=.98+1.46*day;
    hemi.intensity=1.17+.39*day;
    bow(show,t,game,zoom,aspect);gun(show,t,game,zoom,aspect);
    renderer.autoClear=false;renderer.shadowMap.enabled=false;
    try{renderer.clearDepth();renderer.render(scene,camera)}
    finally{renderer.autoClear=clear;renderer.shadowMap.enabled=shadows}
  };
}
