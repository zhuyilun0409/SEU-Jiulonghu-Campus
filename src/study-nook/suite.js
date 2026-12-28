import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {disposeTree} from '../lawn/props.js';
import {group,batch} from '../range/geometry.js';
import {styles} from './catalog.js';
import {object,locate} from './props.js';
import {face,photoPrint} from './paper.js';

export function suiteTable(scene,book,photo,refresh){
 const root=group(scene,2800-1.667,.782,1.292);
 root.rotation.y=Math.PI/2;root.scale.setScalar(.063);
 root.name='C310 · 我的书桌';
 const mat=batch();mat.box(styles[book.style].mat,0,.064,0,14.16,.125,7.16,.048);
 const surface=mat.finish(root,.01,.92,true);
 const sources=[surface.geometry],temp=new T.Group();
 for(const p of book.layouts[0]){
   const item=object(temp,p.id,{small:true,style:book.style});
   locate(item,p);item.position.y=.132;item.updateMatrixWorld();
   item.traverse(m=>{
     if(m.geometry)sources.push(m.geometry.clone().applyMatrix4(m.matrixWorld));
   });
   if(p.id==='frame'&&photo){
     const here=group(root);locate(here,p);here.position.y=.132;
     face(here,0,1.203,.218,2.461,1.642,photoPrint(photo,book.style,refresh),-.126,true);
   }
 }
 if(sources.length>1){
   surface.geometry=mergeGeometries(sources);
   surface.material.side=T.DoubleSide;
   for(const geo of sources)geo.dispose();
 }
 disposeTree(temp);
 return {root,dispose(){disposeTree(root)}};
}
