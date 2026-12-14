import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {V as v3} from './student-geometry.js';
import {student} from './student.js';

const mats=new Map(),shapeCache=new Map();
function shape(parent,geo,key,color,x,y,z){
  if(!mats.has(color))mats.set(color,new T.MeshStandardMaterial({color,roughness:.8}));
  if(!shapeCache.has(key))shapeCache.set(key,geo());
  const m=new T.Mesh(shapeCache.get(key),mats.get(color));
  m.castShadow=true;m.position.set(x,y,z);parent.add(m);
  return m;
}
function box(p,c,x,y,z,w,h,d,r=.02) {
  return shape(p,()=>new RoundedBoxGeometry(w,h,d,1,r),[w,h,d,r].join(),c,x,y,z);
}
function ball(p,c,x,y,z,w,h,d){
  const m=shape(p,()=>new T.SphereGeometry(1,14,9),'ball',c,x,y,z);
  m.scale.set(w,h,d);return m;
}
function group(p,x=0,y=0,z=0){
  const g=new T.Group();p.add(g);g.position.set(x,y,z);return g;
}
function rod(p,c,a,b,r){
  const diff=v3(...b).sub(v3(...a)),mid=v3(...a).addScaledVector(diff,.5);
  const m=shape(p,()=>new T.CylinderGeometry(1,1,1,8),'rod',c,mid.x,mid.y,mid.z);
  m.scale.set(r,diff.length(),r);m.quaternion.setFromUnitVectors(v3(0,1,0),diff.normalize());
  return m;
}
const ink=0x1b2331,ivory=0xfff4db,tan=0xf3b68c,leather=0x362a2f,pack=0x214053;
function bike(parent,col){
  const p=group(parent),wheels=[];
  for(const d of [-1,1]){
    const w=group(p,0,.346,d*.55);
    wheels.push(w);
    for(const [radius,tube,c] of [[.319,.026,ink],[.291,.01,ivory]]){
      shape(w,()=>new T.TorusGeometry(radius,tube,7,40),'tire'+radius,c,0,0,0).rotation.y=Math.PI/2;
    }
    for(let i=0;i<8;i++)rod(w,0x999da2,[0,0,0],[0,.29*Math.cos(i*.7854),.29*Math.sin(i*.7854)],.004);
    rod(p,col,[0,.345,d*.55],[0,.32,.02],.02);
    rod(p,col,[0,.345,d*.55],[0,.845,d===1?.12:-.46],.021);
  }
  rod(p,col,[0,.32,.02],[0,.87,.13],.03);
  rod(p,col,[0,.32,.02],[0,.8,-.46],.033);
  rod(p,col,[0,.74,.1],[0,.8,-.46],.027);
  rod(p,ink,[0,.81,-.46],[0,1.05,-.42],.023);
  rod(p,ink,[-.29,1.05,-.42],[.29,1.05,-.42],.022);
  box(p,leather,0,.89,.1,.2,.065,.27,.032);
  box(p,0xff4527,0,.76,.21,.105,.06,.03);
  return {p,wheels};
}

export function makeActor(scene,shirt=0xdb4b31,player=true) {
  if(player)return student(scene,bike);
  const root=group(scene),hips=group(root),body=group(hips),legs=[],arms=[];
  const cycle=player?bike(root,0xffb822):null;
  box(body,shirt,0,.29,0,.436,.61,.299,.097);
  box(body,ink,0,.045,0,.415,.1,.285,.03);
  ball(body,shirt,0,.57,.07,.25,.118,.2);
  ball(body,tan,0,.744,0,.165,.202,.17);
  ball(body,leather,0,.811,.027,.183,.181,.176);
  ball(body,leather,0,.775,.076,.17,.162,.14);
  ball(body,0x202636,0,.884,0,.193,.14,.196);
  ball(body,0x202636,0,.884,-.167,.159,.023,.165);
  box(body,ivory,0,.877,.19,.098,.022,.012,.003);
  for(const d of [-1,1]){
    ball(body,tan,d*.158,.73,0,.035,.047,.031);
    ball(body,ink,d*.068,.744,-.155,.013,.02,.01);
    const leg=group(hips,d*.104,.016,0),calf=group(leg,0,-.421,0);
    legs.push({leg,calf});
    box(leg,ink,0,-.205,0,.182,.51,.225,.067);
    box(calf,ink,0,-.155,0,.15,.396,.172,.044);
    box(calf,ivory,0,-.361,0,.134,.117,.151,.02);
    box(calf,ivory,0,-.405,-.044,.161,.119,.284,.038);
    box(calf,shirt,0,-.396,.074,.159,.039,.042);
    const arm=group(body,d*.259,.503,0),fore=group(arm,0,-.296,0);
    arms.push({arm,fore});
    box(arm,ivory,0,-.112,0,.17,.405,.185,.08);
    box(fore,ivory,0,-.118,0,.146,.339,.152,.061);
    box(fore,shirt,0,-.238,0,.147,.06,.152);
    ball(fore,tan,0,-.33,-.01,.065,.092,.064);
    if(player)box(body,pack,d*.147,.359,.013,.06,.486,.338,.028);
  }
  if(player){
    box(body,pack,0,.3,.192,.408,.507,.19,.074);
    box(body,0x305164,0,.173,.299,.32,.2,.08,.032);
    box(body,0xc28553,0,.391,.291,.093,.082,.012,.003).rotation.z=.78;
    box(body,ivory,0,.236,.341,.259,.014,.01);
    box(body,0xffc15d,.105,.209,.35,.018,.058,.01);
  }
  let phase=0;
  function animate(dt,speed,riding,jumping,lean=0){
    const moving=Math.min(1,Math.abs(speed)*.6);
    phase+=dt*(riding?speed*1.16:Math.min(12,Math.abs(speed)*2.9));
    const s=Math.sin(phase),b=jumping?.45:0;
    hips.position.y=(riding?.965:.852)+(!riding?.052*moving*Math.abs(s):0);
    body.rotation.x=riding?-.43:-moving*.105-b*.24;
    body.rotation.z=lean;body.rotation.y=riding?0:Math.cos(phase)*moving*.09;
    for(let i=0;i<2;i++){
      const f=i===0?1:-1,j=s*f;
      const {leg,calf}=legs[i],{arm,fore}=arms[i];
      leg.rotation.x=riding?.79+j*.37:.57*moving*j+.12*moving+b*(1+.7*f);
      calf.rotation.x=riding?-1.04-j*.62:-.85*moving*Math.max(0,-Math.cos(phase)*f)-b;
      arm.rotation.x=riding?1.03:-.55*moving*j-.08-.36*moving-b*.74;
      fore.rotation.x=riding?.39:.21+moving*.71+b;
    }
    if(cycle){
      cycle.p.visible=riding;
      if(riding)for(const wheel of cycle.wheels)wheel.rotation.x-=speed*dt/.35;
    }
  }
  animate(0,0,false,false);
  return {root,animate};
}
