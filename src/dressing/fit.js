import * as T from 'three';
import {outfits,restoreLook} from './catalog.js';
import {palette} from './pigment.js';
import {garment} from './tailoring.js';
import {accessory,chain} from './accessories.js';
import {pattern,enamel} from './forms.js';

// All students have the same bind skeleton. Share only *immutable* geometry.
// Never key this cache by a custom colour, slider or name.
const articles=new Map();
function article(id,create){
  if(!articles.has(id))articles.set(id,create());
  return articles.get(id);
}
const originals=restoreLook();
export function wrists(geometry){
  const keep=[],idx=geometry.index.array,p=geometry.attributes.position;
  for(let j=0;j<idx.length;j+=3){
    // The old body has a forearm stump under the loose sweatshirt.
    // Start under the cuff, before the first articulated thumb joint.
    if(Math.min(Math.abs(p.getX(idx[j])),Math.abs(p.getX(idx[j+1])),Math.abs(p.getX(idx[j+2])))>.57)
      keep.push(idx[j],idx[j+1],idx[j+2]);
  }
  const g=new T.BufferGeometry();g.setIndex(keep);
  for(const [key,attr] of Object.entries(geometry.attributes))g.setAttribute(key,attr);
  return g;
}

export function fittingRoom(avatar,parts){
  const head=avatar.getObjectByName('J_Bip_C_Head');
  const base=parts[0].meshes.find(m=>m.material?.name==='sweater'),skeleton=base.skeleton;
  const coat={value:new T.Color()};
  const enamelled=enamel(coat);
  // Keep the node and material identities stable. The teleport pass snapshots
  // meshes once, including unoccupied slots, and swaps only the material.
  function slot(name,skin){
    const empty=article('empty'+skin,()=>pattern(skin?skeleton:null).finish());
    const node=skin?new T.SkinnedMesh(empty,enamelled):new T.Mesh(empty,enamelled);
    if(skin)node.bind(skeleton,base.bindMatrix);
    node.name='造型 · '+name;node.visible=false;
    node.castShadow=true;node.frustumCulled=false;
    (skin?base.parent:head).add(node);
    return node;
  }
  const top=slot('衣装',true),neck=slot('项链',true);
  const extras={hat:slot('头饰',false),glasses:slot('眼镜',false),jewel:slot('发饰',false)};
  const variants=parts.map(({meshes,portrait,pin},i)=>{
    const paints=palette(!!i);
    paints.portrait(portrait);
    const clothes={};
    for(const mesh of meshes){
      if(!mesh.isSkinnedMesh)continue;
      const name=mesh.material.name;
      if(name==='skin')mesh.geometry=article(i+'-hands',()=>wrists(mesh.geometry));
      if(name==='skin'||!name&&!mesh.material.isMeshBasicMaterial)paints.body(mesh);
      if(name==='sweater')paints.campus(mesh);
      if(name==='trousers')paints.trousers(mesh,coat);
      if(name)clothes[name]=mesh;
      else if(mesh.material.isMeshBasicMaterial)clothes.sole=mesh;
    }
    return {clothes,paints,pin};
  });
  let wardrobe=null;
  const thighs=['L','R'].map(d=>avatar.getObjectByName('J_Bip_'+d+'_UpperLeg'));
  const dir=new T.Vector3();
  function settle(){
    if(!top.visible||!top.geometry.morphAttributes.position)return;
    for(let i=0;i<2;i++){
      dir.set(0,-1,0).applyQuaternion(thighs[i].quaternion);
      const pitch=Math.atan2(-dir.z,-dir.y);
      const lift=T.MathUtils.clamp((pitch-.135)/1.4,0,1.19);
      top.morphTargetInfluences[i]=lift;
    }
  }
  function wear(female){
    const role=female?'female':'male';
    const v=wardrobe?.[role]||originals;
    const {clothes,paints,pin}=variants[Number(female)];
    const kind=v.outfit,standard=kind==='campus';
    paints.update(v);
    coat.value.set(v.coat||outfits.find(([id])=>id===kind)[4]);
    clothes.sweater.visible=standard;
    clothes.shoes.visible=clothes.sole.visible=standard||kind==='sport'||kind==='varsity';
    if(pin)pin.visible=v.jewel==='original';
    const key=role+'-'+kind;
    top.visible=!standard;
    if(top.visible){
      const next=article(key,()=>garment(skeleton,female,kind));
      if(next!==top.geometry){top.geometry=next;top.updateMorphTargets()}
      settle();
    }
    neck.visible=v.necklace!=='none';
    if(neck.visible)neck.geometry=article(key+'-chain-'+v.necklace,
      ()=>chain(skeleton,standard?clothes.sweater.geometry:top.geometry,v.necklace,kind));
    for(const [part,node] of Object.entries(extras)){
      const id=v[part];
      node.visible=id!=='none'&&id!=='original';
      if(!node.visible)continue;
      node.scale.setScalar(female?1:.958);
      node.geometry=article(role+'-'+part+'-'+id,()=>accessory(part,id,female));
    }
  }
  return {wear,settle,dress(value,female){wardrobe=value;wear(female)}};
}
