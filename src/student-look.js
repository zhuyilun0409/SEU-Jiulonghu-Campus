import * as T from 'three';
import {phone} from './web-bridge.js';
import {loadPortrait} from './portrait.js';
import {paint,outline} from './student-material.js';
import {looseHair,comb} from './loose-hair.js';
import {shortCut} from './portrait-hair.js';
import {pivot} from './student-geometry.js';
import {throat} from './student-neck.js';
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
    const {body,geometry}=fit(original,name);
    o.geometry=body;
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
  let enabled=false;
  function select(value){
    enabled=value==='female';
    for(const m of male)m.visible=!enabled;
    for(const m of female)m.visible=enabled;
    if(enabled)hair.reset();
  }
  select('male');
  return {select,hair,gaze(x,y){(enabled?portrait:boy).look.set(x,y)},get female(){return enabled}};
}
