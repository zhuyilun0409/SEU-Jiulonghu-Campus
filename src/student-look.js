import * as T from 'three';
import {phone} from './web-bridge.js';
import {fitPortrait} from './portrait-detail.js';
import {loadPortrait} from './portrait.js';
import {paint,outline} from './student-material.js';
import {looseHair,comb} from './loose-hair.js';
import {shortCut} from './portrait-hair.js';
import {pivot} from './student-geometry.js';
import {throat} from './student-neck.js';
import {fittingRoom} from './dressing/fit.js';
import scholarBytes from '../assets/portrait-female.glb.gz';
import girlBytes from '../assets/portrait-heroine.glb.gz';
import boyBytes from '../assets/portrait-male.glb.gz';
import plum from '../assets/hair-female.json';
import indigo from '../assets/hair-male.json';
import fabric from '../assets/student-jacket.json';

let scholarBase,scholarTask,studentTextures;
// Keep the original neutral face for classmates, independent of the player.
export function scholarPortrait(){
  const copy=scholarBase.clone(true);
  fitPortrait(copy,'female');
  copy.traverse(o=>{
    if(!o.morphTargetDictionary)return;
    const keys=o.morphTargetDictionary,w=o.morphTargetInfluences;
    for(const [key,amount] of [['MTH_Up',.59],['EYE_Joy',.18],['BRW_Fun',.38],['EYE_Close',.082]]){
      if(keys[key]!==undefined)w[keys[key]]=amount;
    }
  });
  return copy;
}
export async function loadLook(){
  if(!studentTextures){
    const loader=new T.TextureLoader();
    studentTextures=Promise.all([fabric,plum,indigo].map(async x=>{
      const tex=await (phone?phone.texture(loader,x):loader.loadAsync(x));
      tex.colorSpace=T.SRGBColorSpace;tex.flipY=false;tex.anisotropy=4;
      return tex;
    }));
  }
  scholarTask??=loadPortrait(scholarBytes,false,true).then(p=>{scholarBase=p.scene});
  const [girl,boy,[jacket,plumSheen,blueSheen]]=await Promise.all([
    loadPortrait(girlBytes,false,true,true),loadPortrait(boyBytes,false,true),studentTextures,scholarTask
  ]);
  return {girl,boy,faces:[...girl.faces,...boy.faces],jacket,plumSheen,blueSheen};
}

// Keep ease over the moving thighs and less fabric under the arms. Work in
// bind space once, retaining the artist's bone weights, creases and UV seams.
function giveClearance(mesh,top){
  const p=mesh.attributes.position,s=T.MathUtils.smoothstep;
  for(const j of new Set(mesh.index.array)){
    const x=p.getX(j),ax=Math.abs(x),y=p.getY(j),z=p.getZ(j);
    if(top){
      const waist=s(ax,.074,.166)*(1-s(ax,.176,.231))*s(y,.9,1.084)*(1-s(y,1.221,1.309));
      const underarm=s(ax,.209,.322)*(1-s(ax,.436,.563))*s(1.39-y,.005,.088);
      // Turn the two front panels up over the seated thigh. Leave the
      // centre, badge, drawstrings and the back length where they were.
      const fold=s(-z,.034,.124)*s(ax,0,.078)*(1-s(y,1.02,1.21))*s(y,.872,.97);
      const hem=z<0?.11*(1-s(y,.878,1.004)):0;
      p.setXYZ(j,x-Math.sign(x)*.024*waist,y+.03*underarm+.054*fold,z*(1+hem));
    }else{
      const tuck=s(y,.871,.98),front=z<0?.174*s(y,.773,.873):0;
      p.setXYZ(j,x*(1-.14*tuck),y,z*(1-front)*(1-.28*tuck));
    }
  }
}

// Share the tailored bind meshes, never a skeleton or expression.
const tailored=new WeakMap();
const studentCuts=new WeakMap();
function campusCut(base,top,female){
  if(studentCuts.has(base))return studentCuts.get(base);
  const copy=base.clone(),pos=copy.attributes.position,s=T.MathUtils.smoothstep;
  for(const j of new Set(copy.index.array)){
    const x=pos.getX(j),y=pos.getY(j),z=pos.getZ(j),u=Math.abs(x);
    if(!top){
      // Ease the waistband under a fitted blazer, above the widest hip.
      const tuck=s(y,.806,.913);
      pos.setXYZ(j,x*(1-.078*tuck),y,z*(1-.036*tuck));
      continue;
    }
    // Narrow the knit around the upper arm and wrist, preserving length
    // along the T-pose arm. Keep the hood, creases and sewn badge intact.
    const sleeve=s(u,.175,.301)*s(y,1.16,1.29);
    const loose=1-s(u,.555,.656);
    const shoulder=s(u,.088,.197)*(1-s(u,.224,.326))*s(y,1.33,1.47);
    const body=(1-s(y,1.348,1.481))*(1-sleeve);
    const front=(female?.047:.085)*body;
    const cuff=1.395-.004*s(u,.37,.595),axis=-.004-.019*s(u,.38,.617);
    const trim=(female?.234:.193)*sleeve*loose;
    const shrink=body*(female?.066:.095)+.033*shoulder;
    pos.setXYZ(j,x*(1-shrink),y-.015*shoulder-trim*(y-cuff),z-z*front-trim*(z-axis));
  }
  studentCuts.set(base,copy);
  return copy;
}
function fit(original,name){
  if(tailored.has(original))return tailored.get(original);
  let body=original;
  const geometry=original.clone(),pos=geometry.attributes.position;
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    const torso=Math.exp(-((x/.24)**2)-(((y-1.262)/.217)**2));
    const neck=Math.exp(-((x/.095)**2)-(((y-1.486)/.093)**2));
    pos.setXYZ(i,x*(1-.175*torso-.118*neck),y-.009*torso,z*(1-.079*torso-.117*neck));
  }
  if(name==='sweater'){
    // The hood should sit below the lobes, including with the chin tipped
    // down. Tailor only the player's copy. Classmates keep the bind mesh.
    const garment=original.clone(),mp=garment.attributes.position;
    for(let i=0;i<mp.count;i++){
      const x=mp.getX(i),y=mp.getY(i),z=mp.getZ(i);
      const hood=T.MathUtils.smoothstep(y,1.424,1.564)*(1-T.MathUtils.smoothstep(Math.abs(x),.119,.18));
      const shoulder=T.MathUtils.smoothstep(Math.abs(x),.103,.208)*(1-T.MathUtils.smoothstep(Math.abs(x),.218,.4));
      const cut=shoulder*T.MathUtils.smoothstep(y,1.205,1.358);
      mp.setXYZ(i,x*(1+.054*cut-.034*hood),y-.025*hood+.0075*cut,z*(1-.026*hood));
      pos.setY(i,pos.getY(i)-.018*hood);
    }
    body=garment;
  }
  if(name==='trousers')body=original.clone();
  if(name==='sweater'||name==='trousers'){
    giveClearance(body,name==='sweater');
    giveClearance(geometry,name==='sweater');
  }
  if(name==='skin'){
    const ids=geometry.index.array,keep=[];
    for(let i=0;i<ids.length;i+=3){
      if(Math.abs(pos.getX(ids[i]))<.17&&Math.max(pos.getY(ids[i]),pos.getY(ids[i+1]),pos.getY(ids[i+2]))>1.438)continue;
      keep.push(ids[i],ids[i+1],ids[i+2]);
    }
    geometry.setIndex(keep);
    // Trim the old scalp on the isolated player clone, never on the
    // learning partners' shared bind mesh.
    body=original.clone();body.setIndex(keep);
  }
  const pair={body,geometry};
  tailored.set(original,pair);
  return pair;
}

// Use a private expression rig and the same neck joint weights as the student.
// The original guest and both protagonists keep their own meshes and poses.
export function classmatePortrait(avatar){
  const remove=[],faces=[],head=avatar.getObjectByName('J_Bip_C_Head');
  let skin;
  avatar.traverse(o=>{
    if(!o.isSkinnedMesh)return;
    if(o.morphTargetInfluences||o.material.name==='hair')remove.push(o);
    if(o.material.name==='skin')skin=o;
    if(['skin','sweater','trousers','shoes'].includes(o.material.name))o.geometry=fit(o.geometry,o.material.name).geometry;
  });
  for(const o of remove)o.removeFromParent();
  throat(skin,true,skin.material);
  const portrait=scholarPortrait();head.add(portrait);
  portrait.traverse(o=>{if(o.morphTargetDictionary?.EYE_Close!==undefined)faces.push(o)});
  return faces;
}

// Both appearances ride the same skeleton. Swapping the render meshes keeps
// the gait phase, hand IK, camera, flight trails, and seat anchors intact.
export function installLook(avatar,root,{girl:portrait,boy,jacket,plumSheen,blueSheen}){
  fitPortrait(portrait.scene,'heroine');fitPortrait(boy.scene,'male');
  const male=[],female=[],clothes=[];
  const head=avatar.getObjectByName('J_Bip_C_Head');
  avatar.traverse(o=>{
    if(o.userData.maleOnly||o.isSkinnedMesh&&(o.material.name==='hair'||o.morphTargetInfluences))male.push(o);
    if(o.isSkinnedMesh&&['skin','sweater','trousers','shoes'].includes(o.material.name))clothes.push(o);
  });
  const girl=pivot(head);girl.name='松风 · 披肩长发';girl.add(portrait.scene);female.push(girl);
  boy.scene.name='松风 · 湖蓝短发';head.add(boy.scene);male.push(boy.scene);
  boy.scene.scale.setScalar(.958);
  const drop=head.getObjectByName('松风 · 耳坠');
  if(drop)boy.scene.add(drop);
  const hair=looseHair(girl,root,plumSheen);
  comb(boy.scene,shortCut,'male',blueSheen);
  for(const o of clothes){
    const name=o.material.name,original=o.geometry;
    const fitted=fit(original,name);
    const tailor=name==='sweater'||name==='trousers';
    const geometry=tailor?campusCut(fitted.geometry,name==='sweater',true):fitted.geometry;
    o.geometry=tailor?campusCut(fitted.body,name==='sweater',false):fitted.body;
    const mat=paint(o.material);if(name==='sweater')mat.map=jacket;
    if(name==='trousers')mat.color.set(0xaaa5c2);
    if(name==='shoes')mat.color.set(0xffeddf);
    if(name==='skin'){
      o.material=paint(o.material);
      male.push(throat(o,false,o.material));female.push(throat(o,true,mat));
    }
    for(const style of name==='shoes'?[mat,outline]:[mat]){
      const layer=new T.SkinnedMesh(geometry,style);layer.bind(o.skeleton,o.bindMatrix);
      layer.frustumCulled=false;layer.castShadow=style===mat;layer.name='女主角 · '+name;
      o.parent.add(layer);female.push(layer);
    }
    male.push(o);
  }
  const flower=girl.children.find(o=>o.isMesh&&!o.geometry.attributes.lockPhase);
  const fitting=fittingRoom(avatar,[
    {meshes:male,portrait:boy.scene,pin:drop},
    {meshes:female,portrait:girl,pin:flower}
  ]);
  // The two looks use the same arm lengths for the bicycle and desk IK.
  // Offset the sockets from their original rest positions once per swap.
  const sockets=['L','R'].map(side=>{
    const joint=avatar.getObjectByName('J_Bip_'+side+'_UpperArm');
    return {joint,rest:joint.position.clone()};
  });
  let enabled=false;
  function select(value){
    enabled=value==='female';
    for(const {joint,rest} of sockets){
      joint.position.copy(rest);
      joint.position.x-=Math.sign(rest.x)*(enabled?.021:.008);
      joint.position.y-=enabled?.011:.007;
    }
    for(const m of male)m.visible=!enabled;
    for(const m of female)m.visible=enabled;
    fitting.wear(enabled);
    if(enabled)hair.reset();
  }
  select('male');
  return {select,hair,settle:fitting.settle,dress:value=>fitting.dress(value,enabled),
    gaze(x,y){(enabled?portrait:boy).look.set(x,y)},get female(){return enabled}};
}
