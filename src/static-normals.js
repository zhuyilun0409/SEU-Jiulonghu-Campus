import {BufferAttribute,StaticDrawUsage} from 'three';

// Applied after baking the scenery and before adding characters. Unit
// vectors are read-only here. Desktop keeps 16-bit precision (error below
// 1/65534 per component). The compact site continues to use signed bytes.
export function packScenery(scene,compact){
  const packed=new WeakMap();
  const Type=compact?Int8Array:Int16Array,scale=compact?127:32767;
  let saved=0;
  function pack(a){
    const raw=a.array,data=new Type(raw.length);
    for(let i=0;i<data.length;i++){
      const x=raw[i];
      if(!(x>=-1.000001&&x<=1.000001))return null;
      data[i]=Math.round(x*scale);
    }
    saved+=raw.byteLength-data.byteLength;
    return new BufferAttribute(data,3,true);
  }
  scene.traverse(o=>{
    if(!o.geometry||o.isSkinnedMesh)return;
    const g=o.geometry,a=g.attributes.normal;
    if(!a||a.isInterleavedBufferAttribute||a.isInstancedBufferAttribute||a.itemSize!==3||
      !(a.array instanceof Float32Array)||a.count<128||a.usage!==StaticDrawUsage||
      g.morphAttributes.normal?.length||g.attributes.skinWeight)return;
    if(!packed.has(a))packed.set(a,pack(a));
    const attr=packed.get(a);
    if(attr)g.setAttribute('normal',attr);
  });
  return saved;
}
