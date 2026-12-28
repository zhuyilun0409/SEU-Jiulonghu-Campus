// Regenerate the local shelf sprite directly from the in-game procedural props.
// Run from the project root. No separate 3D context is needed by the in-game UI.
import '../tests/chrome-shutdown.mjs';
import {chromium} from 'playwright-core';
import {build} from 'esbuild';
import {writeFileSync} from 'node:fs';
const [dest='assets/activity/nook-items.jpg']=process.argv.slice(2);
const script=await build({stdin:{contents:`
  import * as T from 'three';
  import {object} from './src/study-nook/props.js';
  import {items} from './src/study-nook/catalog.js';
  Object.assign(window,{T,object,items});`,resolveDir:process.cwd()},
  format:'iife',bundle:true,write:false});
const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true,args:['--enable-gpu','--use-angle=metal']});
try{
 const p=await browser.newPage({offline:true,viewport:{width:1152,height:576}});
 p.on('pageerror',e=>console.log('error',String(e)));
 await p.addScriptTag({content:script.outputFiles[0].text});
 const {report,src}=await p.evaluate(()=>{
   const {T,object,items}=window;
   const w=192,h=144,report=[];
   const r=new T.WebGLRenderer({antialias:true});r.setSize(w,h);
   r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;
   const c=document.createElement('canvas');c.width=w*6;c.height=h*4;
   const g=c.getContext('2d');
   const sun=new T.DirectionalLight(0xffeed1,2.27);
   sun.position.set(-3.5,7,5);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.0005;
   const scene=new T.Scene(),cam=new T.OrthographicCamera(-4,4,3,-3,.08,50);
   scene.add(sun,new T.HemisphereLight(0xfffbf2,0xd5b7aa,2.04));
   const board=new T.Mesh(new T.PlaneGeometry(50,50),new T.MeshStandardMaterial({color:0xe2d7c8}));
   board.rotation.x=-Math.PI/2;board.receiveShadow=true;scene.add(board);
   for(const {id,i} of items){
     const model=object(scene,id),b=new T.Box3().setFromObject(model,true);
     const target=b.getCenter(new T.Vector3());
     cam.position.set(5,6.6,13).add(target);cam.lookAt(target);cam.updateMatrixWorld();
     cam.zoom=1;cam.updateProjectionMatrix();
     const frame=new T.Box3();
     model.traverse(child=>{
       if(!child.geometry)return;
       const p=new T.Vector3(),a=child.geometry.attributes.position;
       for(let j=0;j<a.count;j++)frame.expandByPoint(p.fromBufferAttribute(a,j).applyMatrix4(child.matrixWorld).project(cam));
     });
     const spread=frame.getSize(new T.Vector3()),center=frame.getCenter(new T.Vector3());
     cam.translateX(center.x*4);cam.translateY(center.y*3-.019);
     cam.zoom=1.636/Math.max(spread.x,spread.y);cam.updateProjectionMatrix();
     r.render(scene,cam);g.drawImage(r.domElement,i%6*w,(i/6|0)*h);
     const d=b.getSize(new T.Vector3());
     report.push([id,r.info.render.triangles,...d.toArray().map(n=>Number(n.toFixed(2)))]);
     scene.remove(model);
   }
   return {report,src:c.toDataURL('image/jpeg',.925).split(',')[1]};
 });
 writeFileSync(dest,Buffer.from(src,'base64'));
 console.log(JSON.stringify(report),dest,src.length);
}finally{await browser.close()}
