// First-person rig. +Z points back at the eye. The shelf, arrow and the two
// halves of the string all meet in the bow's local YZ plane. Only the grip
// follows the riser. The archer's elbow and drawing hand move independently.
import * as T from 'three';
import {batch,group,mesh,vec,up,pi} from './geometry.js';
import {nockTime,stringTime,roundSize,arrowLength} from './match.js';

const gold=0xe4a442,brass=0xc9802c,cream=0xf5e9c8,teal=0x117071,edge=0x2baa9d;
const carbon=0x17232b,black=0x0e171e,pad=0x33434b,leather=0x714020,steel=0x9aafab;
const axis=vec(0,0,1),ease=T.MathUtils.smoothstep,lerp=T.MathUtils.lerp;
const shelf=.081,maxDraw=.71,segments=24,length=.505/segments;
const baseAngles=Array.from({length:segments},(_,i)=>{
  const t=(i+.5)/segments;
  return [.15+.54*Math.sin(pi*t)-.7*t**5,.21+t*.93];
});

// Integrate equal-length segments. Increasing the load bends the outer
// section more than the pocket. Each limb keeps its forward-curled tip.
function bend(pressure,s=1,write){
  let y=.309,z=.014;
  for(let i=0;i<segments;i++){
    const [base,flex]=baseAngles[i],a=base+pressure*flex;
    if(write)write(i,s*y,z,a);
    y+=Math.cos(a)*length;z+=Math.sin(a)*length;
  }
  if(write)write(segments,s*y,z,baseAngles.at(-1)[0]+pressure*baseAngles.at(-1)[1]);
  return {y,z};
}
const free=bend(0);
const loadTable=[-1,1].map(side=>{
  const fixed=free.y-side*shelf;
  return Array.from({length:65},(_,i)=>{
    const draw=lerp(free.z,maxDraw,i/64);
    let a=0,b=1.22;
    for(let j=0;j<15;j++){
      const pressure=(a+b)/2,{y,z}=bend(pressure);
      if(Math.hypot(y-side*shelf,z-draw)>fixed)a=pressure;else b=pressure;
    }
    return a;
  });
});
function limb(parent,s){
  const strip=new T.BufferGeometry();
  const data=new T.BufferAttribute(new Float32Array((segments+1)*4*3),3).setUsage(T.DynamicDrawUsage);
  strip.setAttribute('position',data);
  const colors=[],indices=[];
  for(let i=0;i<=segments;i++){
    const accent=i===2||i===4||i===18||i===20||i===23;
    const c=new T.Color(accent?gold:i<6||i>20?carbon:i>=14?teal:cream);
    for(let j=0;j<4;j++){
      colors.push(c.r,c.g,c.b);
      if(i===segments)continue;
      const a=i*4+j,b=i*4+(j+1)%4;
      if(s>0)indices.push(a,b,b+4,a,b+4,a+4);
      else indices.push(a,b+4,b,a,a+4,b+4);
    }
  }
  strip.setIndex(indices);strip.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const panel=mesh(parent,strip,new T.MeshStandardMaterial({vertexColors:true,metalness:.18,roughness:.46,side:T.DoubleSide}));
  panel.frustumCulled=false;
  const tip=mesh(parent,new T.SphereGeometry(.012,10,8),new T.MeshStandardMaterial({color:carbon}));
  const string=mesh(parent,new T.CylinderGeometry(.0008,.0008,1,7),new T.MeshBasicMaterial({color:0xc7ab79}));
  string.name=s>0?'upper-string':'lower-string';
  const delta=vec(),table=loadTable[s>0?1:0];
  let previous=-1;
  function write(i,y,z,angle){
    const w=.0205-.0124*i/segments,d=.0064-.0032*i/segments;
    for(let j=0;j<4;j++){
      const h=j<2?d:-d;
      data.setXYZ(4*i+j,j===0||j===3?-w:w,y-s*h*Math.sin(angle),z+h*Math.cos(angle));
    }
  }
  return nock=>{
    const key=T.MathUtils.clamp((nock.z-free.z)/(maxDraw-free.z)*64,0,64);
    if(key!==previous){
      const i=Math.min(63,Math.floor(key));
      const p=bend(lerp(table[i],table[i+1],key-i),s,write);
      data.needsUpdate=true;strip.computeVertexNormals();tip.position.set(0,s*p.y,p.z);
      previous=key;
    }
    delta.copy(tip.position).sub(nock);string.position.copy(tip.position).lerp(nock,.5);
    string.scale.y=delta.length();string.quaternion.setFromUnitVectors(up,delta.normalize());
  };
}

function forearm(parent){
  const arm=group(parent),upper=group(parent),b=batch(),L=.337;
  arm.name='bow-forearm';
  // Protective bracer, ribbed cuff and the jacket sleeve. The wrist is
  // the origin and the elbow is at +Z, even while the bow is canted.
  const tube=(c,z,end,r,r2=r)=>b.rod(c,[0,0,z],[0,0,end],r,r2,24);
  b.ball(black,0,0,0,.044,.04,.043);
  tube(carbon,-.009,.346,.042,.074);
  tube(pad,.014,.047,.045,.048);
  tube(black,.023,.031,.046);
  tube(0x203643,.047,.23,.049,.067);
  tube(teal,.214,.33,.068,.078);
  for(const z of [.069,.178]){
    const r=.047+z*.112;
    tube(black,z,z+.026,r,r+.0025);
    tube(steel,z+.004,z+.007,r+.002);
    b.box(brass,.021,r-.002,z+.014,.027,.008,.022,.003,[0,0,-.33]);
    b.box(carbon,.021,r+.002,z+.014,.017,.005,.013,.002,[0,0,-.33]);
  }
  for(const [z,c] of [[.228,cream],[.254,black],[.277,gold]])tube(c,z,z+.012,.051+.089*z);
  b.box(0x204d52,0,.052,.125,.061,.013,.158,.006,[-.095,0,0]);
  for(let i=0;i<4;i++)b.box(edge,-.008,.057+i*.0022,.108+i*.013,.023,.002,.004,.001,[0,.29,0]);
  b.finish(arm,.12,.62);
  // The elbow comes into the bottom corner at full extension on wide
  // screens. Continue the sleeve to the shoulder instead of capping it.
  b.ball(teal,0,0,0,.077,.078,.077);
  b.rod(teal,[0,0,0],[0,0,.13],.077,.084,24);
  b.rod(carbon,[0,0,.13],[0,0,.369],.084,.094,24);
  b.finish(upper,.12,.62);
  const elbow=vec(),toward=vec(),out=vec(),shoulder=vec(-.227,-.187,.012);
  return wrist=>{
    toward.copy(wrist).sub(shoulder);
    const d=toward.length();toward.normalize();
    const along=(d*d+.368**2-L*L)/(2*d);
    out.set(-1,-.37,.06);out.addScaledVector(toward,-out.dot(toward)).normalize();
    elbow.copy(shoulder).addScaledVector(toward,along).addScaledVector(out,Math.sqrt(Math.max(0,.368**2-along*along)));
    upper.position.copy(elbow);upper.quaternion.setFromUnitVectors(axis,toward.copy(shoulder).sub(elbow).normalize());
    arm.position.copy(wrist);arm.quaternion.setFromUnitVectors(axis,elbow.sub(wrist).normalize());
  };
}
const forward=vec(),cant=new T.Quaternion();
function bowRotation(q,roll,x,y){
  q.setFromUnitVectors(axis,forward.set(x,y,1).normalize());
  q.multiply(cant.setFromAxisAngle(axis,roll));
}
const anchorX=.019,anchorY=-.057,anchorZ=-.685;
const sightQ=new T.Quaternion();
bowRotation(sightQ,-.325,.024,-.023);
const pin=vec(-anchorX,-anchorY,-.842-anchorZ).applyQuaternion(sightQ.invert());
pin.y+=shelf;

function riser(root,grip){
  const b=batch();
  grip(b,-1);
  b.box(leather,0,-.004,.002,.045,.133,.056,.013,[-.12,0,0]);
  b.box(brass,0,.059,0,.047,.009,.056,.003);
  b.box(teal,.016,.072,-.008,.024,.026,.035,.006);
  for(const s of [-1,1]){
    const m=s>0?1:.51;
    b.bend(teal,[[0,s*.063,0],[.033*m,s*.092,-.013],[.054*m,s*.146,-.032],[.048*m,s*.217,-.01],[0,s*.301,.014]],.016);
    b.bend(carbon,[[.023*m,s*.085,.011],[.068*m,s*.143,.009],[.072*m,s*.205,.02],[0,s*.303,.033]],.009);
    for(const [w,y,z] of [[.046,.119,-.02],[.051,.166,-.03],[.043,.226,-.008]]){
      b.rod(edge,[.064*m,s*y,.014],[w*m,s*(y-.023),z],.005);
      b.rod(steel,[.065*m,s*y,.016],[.065*m,s*y,.024],.0035,.0035,8);
    }
    b.box(pad,0,.292*s,.01,.046,.061,.052,.008,[s*.17,0,0]);
    b.box(gold,0,.312*s,.016,.047,.009,.054,.003,[s*.17,0,0]);
    b.rod(black,[0,s*.292,.033],[0,s*.292,.041],.008,.008,12);
    b.rod(steel,[0,s*.292,.041],[0,s*.292,.043],.004,.004,6);
  }
  b.rod(black,[.031,shelf-.008,.006],[-.012,shelf-.008,.006],.003);
  b.rod(steel,[.052,.137,-.028],[.052,.137,pin.z],.006);
  b.box(carbon,.052,.146,pin.z,.014,.084,.017,.003);
  for(let i=0;i<7;i++)b.box(steel,.048,.12+i*.008,pin.z+.009,.006,.001,.001);
  b.rod(carbon,[.052,pin.y,pin.z],[pin.x+.021,pin.y,pin.z],.0027);
  b.ring(black,pin.x,pin.y,pin.z,.021,.003);
  b.ring(gold,pin.x,pin.y,pin.z+.002,.02,.0014);
  root.userData.sight=pin;
  b.rod(carbon,[0,-.135,-.01],[0,-.135,-.49],.007);
  b.rod(teal,[0,-.135,-.379],[0,-.135,-.444],.009);
  b.rod(black,[0,-.135,-.45],[0,-.135,-.51],.013);
  b.finish(root,.21,.52);
}

function shaft(parent){
  const arrow=group(parent),b=batch();
  arrow.name='nocked-arrow';
  b.rod(carbon,[0,0,0],[0,0,-.786],.0043,.0039,14);
  b.rod(steel,[0,0,-.785],[0,0,-.8],.0047,.0047,14);
  b.rod(steel,[0,0,-.8],[0,0,-arrowLength],.0047,.0005,14);
  for(const z of [-.768,-.74,-.682,-.655,-.136,-.12,-.019]){
    b.rod(gold,[0,0,z],[0,0,z-.007],.00455,.00455,14);
  }
  b.rod(teal,[0,0,-.664],[0,0,-.683],.0045,.0045,14);
  b.rod(edge,[0,0,-.002],[0,0,-.016],.0049,.005,14);
  for(const s of [-1,1])b.box(edge,s*.00295,0,0,.0034,.007,.008,.0014);
  // Low-profile vanes taper into the shaft. Keep a bare section for the tab.
  for(let i=0;i<3;i++){
    const rot=new T.Quaternion().setFromAxisAngle(axis,2*pi*i/3+.22);
    const shape=new T.Shape();
    shape.moveTo(.003,-.031);shape.lineTo(.013,-.036);
    shape.quadraticCurveTo(.014,-.056,.003,-.112);shape.closePath();
    const geo=new T.ExtrudeGeometry(shape,{depth:.0008,bevelEnabled:false,curveSegments:8});
    geo.rotateX(pi*.5);b.add(geo,i===1?cream:0xe77732,null,rot);
  }
  b.finish(arrow,.24,.48);
  return arrow;
}

function drawingHand(parent){
  const palm=group(parent),b=batch(),hook=group(palm);
  palm.name='drawing-hand';
  // The wrist trails the curved fingers. Only the fingertips hook the
  // serving, leaving a small gap for the arrow between index and middle.
  b.ball(black,.064,-.018,.033,.034,.049,.052,[.3,.49,.03]);
  b.ball(pad,.079,-.02,.033,.026,.044,.045,[.27,.46,.01]);
  b.bend(carbon,[[.079,-.05,.075],[.048,-.034,.054],[.035,-.011,.032],[.028,.009,.02]],.014);
  b.ball(pad,.029,.009,.019,.013,.013,.015);
  b.bend(leather,[[.079,.012,.033],[.066,.008,.016],[.054,.006,.006]],.002);
  b.rod(black,[.077,-.036,.063],[.118,-.074,.139],.038,.045,22);
  b.rod(carbon,[.103,-.06,.11],[.25,-.174,.32],.045,.07,20);
  for(const [i,c] of [pad,teal,gold,black].entries()){
    const x=.089+.006*i,y=-.048-.005*i,z=.086+.01*i;
    b.rod(c,[x,y,z],[x+.006,y-.005,z+.01],.043+.001*i,.044+.001*i,22);
  }
  b.finish(palm,.1,.66);
  hook.position.set(.052,-.012,0);
  for(const [i,y] of [.016,-.016,-.036,-.054].entries()){
    const r=.0097-i*.00054,x=i===3?.017:0,h=i===3?.008:0;
    const p=[.014,y-.002,.023],k=[-.004,y+.008,-.009];
    const m=[x-.027,y+.012,-.019+h],n=[x-.047,y+.012,-.012+h],tip=[x-.058,y+.012,.004+h];
    b.rod(pad,p,k,r+.003,r+.001);b.ball(pad,...k,r+.001,r+.001,r+.001);
    b.rod(carbon,k,m,r+.001,r);b.ball(carbon,...m,r);
    b.rod(black,m,n,r);b.ball(black,...n,r);
    b.rod(0x39484c,n,tip,r,r-.0004);b.ball(0x39484c,...tip,r-.0004,r-.0004,r-.0004);
    b.rod(leather,[m[0]+.003,m[1],m[2]],[m[0]+.006,m[1],m[2]],r+.00065);
  }
  b.finish(hook,.1,.65);
  return [palm,hook];
}

export function recurve(parent,grip){
  const rig=group(parent),root=group(rig);
  root.name='bow-riser';
  riser(root,grip);
  const arm=forearm(rig),upper=limb(root,1),lower=limb(root,-1);
  const arrow=shaft(rig),[palm,hook]=drawingHand(rig);
  const wrist=vec(),nock=vec(),rest=vec(),temp=vec(),q=new T.Quaternion();
  return (show,t,g,zoom,aspect)=>{
    rig.visible=g.tool==='bow';
    if(!rig.visible)return;
    // Start low and canted. Push the grip out before the last part of
    // the draw so the sight settles when the hand reaches the cheek.
    const firing=g.ready>0,age=nockTime-g.ready;
    const draw=Math.max(g.draw,g.lowering);
    const raised=firing?g.releaseDraw*(1-ease(age,.128,.492)):draw;
    const lift=ease(raised,0,.8),reach=ease(raised,.01,.94);
    const pull=ease(firing?g.releaseDraw:draw,.04,.985);
    const tension=firing?pull*(1-ease(age,0,stringTime)):pull;
    const tremor=firing&&age>stringTime?Math.sin((age-stringTime)*145)*Math.exp(-(age-stringTime)*28)*pull:0;
    const follow=firing?ease(age,0,.061)*(1-ease(age,.061,.245))*g.releaseDraw:0;
    const dip=firing?ease(age,.21,.388)*(1-ease(age,.388,.645)):0;
    const width=Math.min(1,aspect/.93);
    const sway=(1-lift)*(1-.74*zoom);
    const roll=lerp(show?-.68:-.69-.21*width,-.325,lift)-.105*dip+.027*follow;
    bowRotation(root.quaternion,roll,lerp(.034,.024,lift),lerp(-.067,-.023,lift)+.012*follow);
    rest.set(lerp(.071*width,anchorX,lift)+(show?.064:0)+sway*.0018*Math.sin(t*1.58),
      lerp(-.105,anchorY,lift)+(show?.016:0)+sway*.002*Math.cos(t*2.43)-.026*dip+.007*follow,
      lerp(-.544,anchorZ,reach)-.014*follow);
    root.position.copy(rest).sub(temp.set(0,shelf,0).applyQuaternion(root.quaternion));
    arm(wrist.set(-.044,-.028,.052).applyQuaternion(root.quaternion).add(root.position));

    // One local depth drives both limbs and the shaft. After the loose
    // the string snaps back, but the drawing hand continues rearwards.
    nock.set(0,shelf,lerp(free.z,maxDraw,tension)+.012*tremor);
    upper(nock);lower(nock);
    const loading=firing&&age>=.236;
    const last=g.done||g.flight&&g.shots.length===roundSize-1;
    arrow.visible=!g.done&&(firing&&age<stringTime||!last&&(!firing||loading));
    arrow.position.copy(nock).applyQuaternion(root.quaternion).add(root.position);
    arrow.quaternion.copy(root.quaternion);
    if(loading){
      // Bring the point in from below, slide over the open side of the
      // arrow rest, then turn the nock into the serving. The shaft pivots
      // at the shelf instead of cutting across the grip as it comes up.
      const below=1-ease(age,.239,.389),slide=1-ease(age,.367,.607);
      const align=1-ease(age,.46,.634);
      bowRotation(arrow.quaternion,roll,.034+.236*align,-.067-.268*align);
      arrow.position.copy(rest).add(temp.set(-.034*align,0,0).applyQuaternion(root.quaternion));
      arrow.position.y-=.39*below;
      arrow.position.addScaledVector(temp.copy(axis).applyQuaternion(arrow.quaternion),lerp(free.z,.89,slide));
    }
    palm.visible=!g.done&&(!last||firing&&!loading);
    palm.quaternion.copy(arrow.quaternion);
    palm.quaternion.multiply(q.setFromAxisAngle(axis,-roll*.09));
    if(firing&&!loading){
      const trail=ease(age,0,.185);
      palm.position.set(0,shelf,lerp(free.z,maxDraw,pull)).applyQuaternion(root.quaternion).add(root.position);
      palm.position.x+=.106*trail;palm.position.y-=.081*trail;palm.position.z+=.302*trail;
      hook.rotation.y=-.93*ease(age,0,.063);
    }else{
      palm.position.copy(arrow.position);hook.rotation.y=0;
    }
  };
}
