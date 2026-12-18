// A lighting-neutral massing check of the actual campus meshes.
// The offline standard build supplies the structural model.
import {chromium} from 'playwright-core';
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
import {aerialViews as poses} from './shore-cameras.mjs';
const D=process.env.OUT||'.tmp/shore-clay';
fs.mkdirSync(D,{recursive:true});
const app=pathToFileURL(path.resolve('output/九龙湖来信.html')).href;
{
 const b=await chromium.launch({channel:'chrome',chromiumSandbox:true,args:['--enable-gpu','--use-angle=metal']});
 try{
  const p=await b.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1,offline:true});
  const problems=[];
  p.on('pageerror',e=>{console.log('Error',e.message.slice(0,200));problems.push(e.message)});
  p.on('console',m=>{if(m.type()==='error'){console.log('Error',m.text().slice(-340));problems.push(m.text())}});
  await p.goto(app+'#qa',{timeout:60000});await p.waitForFunction(()=>window.qa,null,{timeout:50000});
  await p.evaluate(async()=>{
   const {camera:cam,scene,renderer:r,state:q}=qa;
   qa.teleport(['李文正图书馆',6,119,.063]);Object.assign(q,{weather:0,hour:15.3,quality:2,cycle:false,frameLimit:30,idleSaver:false});
   document.querySelector('#hud').style.display='none';
   const update=cam.updateMatrixWorld;
   cam.updateMatrixWorld=function(force){
     if(window.view){
       const [eye,aim,up,fov]=window.view;
       qa.actor.root.visible=false;qa.peer.root.visible=false;
       cam.position.fromArray(eye);
       cam.quaternion.setFromRotationMatrix(cam.matrix.clone().lookAt(cam.position,cam.position.clone().fromArray(aim),cam.up.clone().fromArray(up)));
       cam.fov=fov;cam.near=eye[1]>160?5:.14;cam.updateProjectionMatrix();
     }
     return update.call(this,force);
   };
   window.ticks=async n=>{while(n-->0)await new Promise(r=>requestAnimationFrame(r))};
   await ticks(6);
   window.readView=async pose=>{
     const [eye,aim,up,fov]=pose;
     qa.teleport(['取景',aim[0],aim[2],Math.atan2(eye[0]-aim[0],eye[2]-aim[2])]);window.view=pose;
     q.hour=15.05;
     for(let i=0;i<12;i++){qa.foot.fromArray(eye);await ticks(1)}
     return [qa.foot.toArray(),cam.position.toArray(),r.info.render.triangles,r.info.render.calls,r.getContext().getError()];
   };
   let Lambert;
   scene.traverse(o=>{if(o.material?.isMeshLambertMaterial)Lambert=o.material.constructor});
   const palette=new Map();
   window.drawClay=()=>{
     const back=[],replace=(o,k,v)=>{const a=o[k];back.push(()=>o[k]=a);o[k]=v};
     const [eye,aim]=view;
     const sun=scene.children.find(x=>x.isDirectionalLight);
     const hemi=scene.children.find(x=>x.isHemisphereLight);
     const v=cam.position.clone(),origin=v.fromArray(eye).lerp(cam.position.clone().fromArray(aim),eye[1]/(eye[1]-aim[1]));
     const noop=()=>{};
     const mat=(m,o)=>{
       const cutout=!!m.map&&m.alphaTest>0;
       const sky=!!o.geometry.attributes.skylight;
       const lake=o.isReflector||o.name.includes('水面');
       const type=lake?0x798792:/林荫|树|冠|树篱|绿篱|银杏|植物|柳|枝|叶|草木|Grove|庭院|园艺|松|桃林|草坪|灌木/.test(o.name)?0xafaead:/校界外|校园绿地|绿地|草地|绿带|林地|地面|草皮|远景|草坡/.test(o.name)?0xc1c0be:/车道|机动车|道路|马路|路面|Road/.test(o.name)?0xaaa9a9:0xd9d7d4;
       const key=[type,sky,lake,cutout?m.map.id:'none',m.side,m.alphaTest,m.polygonOffset].join('/');
       if(palette.has(key))return palette.get(key);
       const n=new Lambert({color:type,side:m.side,fog:false,map:cutout?m.map:null,alphaTest:cutout?m.alphaTest:0,polygonOffset:m.polygonOffset,polygonOffsetFactor:m.polygonOffsetFactor,polygonOffsetUnits:m.polygonOffsetUnits});
       n.onBeforeCompile=shader=>{
          shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>','').replace('#include <map_fragment>','#ifdef USE_MAP\n diffuseColor.a*=texture2D(map,vMapUv).a;\n#endif');
          if(lake){shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>','outgoingLight=vec3(.20,.23,.25);\n#include <opaque_fragment>')}else if(sky){
            shader.vertexShader='attribute float skylight; varying float clayAO;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n clayAO=skylight;');
            shader.fragmentShader='varying float clayAO;\n'+shader.fragmentShader.replace('#include <opaque_fragment>','outgoingLight*=.42+.58*clayAO;\n#include <opaque_fragment>');
          }
       };
       n.customProgramCacheKey=()=>lake?'clay-lake':sky?'clay-a':'clay-b';
       palette.set(key,n);return n;
     };
     let count=0;
     try{
       scene.traverseVisible(o=>{
         if(o.isSprite||o.isPoints||o.isLine){replace(o,'visible',false);return}
         if(!o.isMesh||!o.material)return;
         if(!o.isReflector&&(o.material.depthWrite===false||o.material.transparent&&o.material.opacity<.41||o.material.depthTest===false||o.geometry.type==='SphereGeometry'&&o.geometry.parameters.radius>500)){replace(o,'visible',false);return}
         replace(o,'onBeforeRender',noop);replace(o,'onAfterRender',noop);
         replace(o,'material',Array.isArray(o.material)?o.material.map(m=>mat(m,o)):mat(o.material,o));
         if(o.material&&o.material.isMeshLambertMaterial&&o.geometry.attributes.position.count>28&&!o.isReflector){replace(o,'receiveShadow',true);if(!/草地|校界外|地面|岸线|水面/.test(o.name))replace(o,'castShadow',true)}count++;
       });
       replace(scene,'fog',null);replace(scene,'background',hemi.color.clone().set(0xf8f8f7));
       replace(sun,'color',hemi.color.clone().set(0xfffdf9));replace(sun,'intensity',2.03);
       replace(hemi,'color',hemi.color.clone().set(0xf2f7ff));replace(hemi,'groundColor',hemi.color.clone().set(0xa1a09b));replace(hemi,'intensity',1.13);
       const saveSun=sun.position.clone(),saveTarget=sun.target.position.clone(),sc=sun.shadow.camera,saveCam=[sc.left,sc.right,sc.top,sc.bottom,sc.near,sc.far];
       back.push(()=>{sun.position.copy(saveSun);sun.target.position.copy(saveTarget);[sc.left,sc.right,sc.top,sc.bottom,sc.near,sc.far]=saveCam;sc.updateProjectionMatrix();sun.shadow.needsUpdate=true});
       const radius=eye[1]>110?(eye[1]>250?272:445):90;
       sun.target.position.copy(origin);sun.position.copy(origin).add(cam.position.clone().set(-.87,.64,-.4).normalize().multiplyScalar(2*radius));
       Object.assign(sc,{left:-radius,right:radius,top:radius,bottom:-radius,near:1,far:4*radius});sc.updateProjectionMatrix();
       replace(sun.shadow,'normalBias',.12);replace(sun.shadow,'bias',-.00014);sun.shadow.needsUpdate=true; r.setRenderTarget(null);r.clear();r.render(scene,cam);
       return [count,r.getContext().getError(),r.domElement.toDataURL('image/jpeg',.955).split(',')[1]];
     }finally{while(back.length)back.pop()()}
   };
  });
  for(const key of ['1973','1253','1978','1987','1967','2018']){
    const met=await p.evaluate(pose=>readView(pose),poses[key]);console.log(key,JSON.stringify(met));
    await p.screenshot({path:D+'/'+key+'-game.jpg',quality:95});
    const [count,err,image]=await p.evaluate(()=>drawClay());
    fs.writeFileSync(D+'/'+key+'-mass.jpg',Buffer.from(image,'base64'));console.log(key,count,err,problems.length);
    if(err||problems.length||met[4])throw Error('GL error');
  }
 }finally{await b.close()}
}
