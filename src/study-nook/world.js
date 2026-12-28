import * as T from 'three';
import {group,mesh,paint,pi} from '../range/geometry.js';
import {disposeTree} from '../lawn/props.js';
import {styles,W,D,box} from './catalog.js';
import {object,locate} from './props.js';
import {studioBackdrop} from './backdrop.js';
const {sin,cos,abs,max,min}=Math;
function patch(parent,texture,alpha=1){
 const mat=new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,opacity:alpha});
 const plate=mesh(parent,new T.PlaneGeometry(1,1),mat);
 plate.rotation.x=-pi/2;
 return plate;
}
function fit(plate,b,h){
 plate.visible=!!b;
 if(b){plate.scale.set(b.w,b.d,1);plate.position.set(b.x+b.w/2-W/2,h,b.z+b.d/2-D/2)}
}
function stripes(){
 return paint(256,256,g=>{
  g.fillStyle='#fff7cc4d';g.fillRect(0,0,256,256);
  g.strokeStyle='#fff7cc99';g.lineWidth=3;
  for(let j=0;j<528;j+=24){g.beginPath();g.moveTo(0,j);g.lineTo(j,0);g.stroke()}
  g.lineWidth=7;g.strokeStyle='#ffedb7';g.strokeRect(0,0,256,256);
 });
}
function outline(){
 return paint(128,128,g=>{
  g.fillStyle='#ffffff6c';g.fillRect(0,0,128,128);
  g.strokeStyle='#fff';g.lineWidth=8;g.strokeRect(0,0,128,128);
 });
}
export function room({renderer,state,style=0,photo,refresh}){
 const low=state.quality===0,s=styles[style],night=style===2;
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-12,12,8,-8,.08,240);
 const ray=new T.Raycaster(),surface=new T.Plane(new T.Vector3(0,1,0),0);
 const ndc=new T.Vector2(),v=new T.Vector3();
 const sunlight=new T.DirectionalLight(s.sun,night?1.47:style===1?2.72:2.22);
 sunlight.position.set(style===1?9.1:-6.83,night?9:15.8,night?8:7);
 sunlight.castShadow=true;
 sunlight.shadow.mapSize.set(low?512:1536,low?512:1536);
 Object.assign(sunlight.shadow.camera,{left:-12,right:12,top:11,bottom:-10,near:.03,far:42});
 sunlight.shadow.camera.updateProjectionMatrix();
 sunlight.shadow.normalBias=.026;sunlight.shadow.bias=-.00027;sunlight.shadow.radius=3.6;
 const ambient=new T.HemisphereLight([0xfffbed,0xfff3e3,0xb3c9ff][style],night?0xc18b91:0xe0bea8,night?1.19:1.88);
 scene.add(ambient,sunlight,sunlight.target);
 const rim=new T.DirectionalLight(night?0x89baff:0xcfdcff,night?.92:.76);
 rim.position.set(-1,4,-6);scene.add(rim);
 const decor=studioBackdrop(scene,style,low);
 const live=group(scene),objects=new Map(),select=patch(scene,outline());
 const blank=patch(scene,stripes());
 const shadow=paint(96,96,g=>{
   const dark=g.createRadialGradient(48,48,4,48,48,48);
   dark.addColorStop(0,'#161322a2');dark.addColorStop(.56,'#20151b67');dark.addColorStop(1,'#301c2400');
   g.fillStyle=dark;g.fillRect(0,0,96,96);
 });
 const views=[[.242,.673],[-.384,.722],[0,1.419],[0,.562]];
 let mode=0,zoom=1,field;
 function size(rect,w,h,view=mode,factor=zoom){
   mode=view;zoom=factor;field={rect,w,h};
   const [angle,up]=views[view];
   const at=new T.Vector3(0,view===2?.22:1.415,-.118);
   cam.position.set(sin(angle)*cos(up),sin(up),cos(angle)*cos(up)).multiplyScalar(35).add(at);
   cam.lookAt(at);cam.updateMatrixWorld();
   const projected=new T.Box3();
   for(const x of [-8.12,8.12])for(const [z,hi,lo] of [[-4.57,6.979,-1.883],[-3.72,4,-.95],[4.57,1.291,-2.37]]){
     for(const y of [hi,lo])projected.expandByPoint(v.set(x,y,z).applyMatrix4(cam.matrixWorldInverse));
   }
   const span=projected.getSize(new T.Vector3()),center=projected.getCenter(new T.Vector3());
   const unit=max(span.x/max(1,rect.width),span.y/max(1,rect.height))*1.015/factor;
   const px=rect.left+rect.width/2,py=rect.top+rect.height/2;
   const cy=center.y-min(1,(factor-1)*3)*(view===2?.16:1.21);
   cam.left=center.x-px*unit;cam.right=cam.left+w*unit;
   cam.top=cy+py*unit;cam.bottom=cam.top-h*unit;
   cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
 }
 function ensure(id){
   let pair=objects.get(id);
   if(!pair){
     const obj=object(live,id,{photo,style,refresh}),shade=patch(scene,shadow,.615);
     pair={obj,shade};objects.set(id,pair);
   }
   return pair;
 }
 function sync(game,grid=false,hint=null,clean=false){
   const active=clean?null:game.selected;
   for(const {obj,shade} of objects.values())obj.visible=shade.visible=false;
   const draw=p=>{
     const {obj,shade}=ensure(p.id);
     const a=box(p);
     obj.visible=true;locate(obj,p);
     obj.position.y=active===p?.276:0;
     shade.visible=true;shade.position.set(obj.position.x,.015,obj.position.z);
     shade.scale.set(a.w*1.34,a.d*1.37,1);
     shade.material.opacity=active===p?.262:.73;
   };
   for(const p of game.list)if(p.id!==active?.id)draw(p);
   if(active)draw(active);
   const zone=game.stage?.zone;
   fit(blank,clean?null:zone,.023);fit(select,active?box(active):null,.04);
   select.material.color.set(game.error()?0xff4a35:0x91ffbd);
   blank.material.color.set(game.inspect()?.clear?0xffec9f:0xff8978);
   decor.grid(!clean&&(grid||!!active||!!zone));
   if(!hint&&scene.getObjectByName('建议'))scene.getObjectByName('建议').visible=false;
   if(hint){
     const plate=scene.getObjectByName('建议')??patch(scene,outline());
     plate.name='建议';plate.material.color.set(0xffc243);fit(plate,box(hint),.042);
   }
   live.updateMatrixWorld(true);
 }
 function draw(){
   renderer.setRenderTarget(null);renderer.info.reset();renderer.render(scene,cam);
 }
 function xy(x,y){
   const {w,h}=field;
   ndc.set(2*x/w-1,1-2*y/h);ray.setFromCamera(ndc,cam);
   if(!ray.ray.intersectPlane(surface,v))return null;
   const u=v.x+W/2,z=v.z+D/2;
   return {x:u,z,on:u>=0&&z>=0&&u<=W&&z<=D};
 }
 function pick(x,y){
   xy(x,y);
   const list=live.children.filter(a=>a.visible);
   for(const hit of ray.intersectObjects(list,true)){
     let m=hit.object;
     while(m&&!m.userData.prop)m=m.parent;
     if(m)return m.userData.prop;
   }
   return null;
 }
 function screen(x,z,y=.1){
   const a=v.set(x-W/2,y,z-D/2).project(cam);
   return [(a.x*.5+.5)*field.w,(.5-a.y*.5)*field.h];
 }
 // Render the postcard from a fresh 3:2 viewport. Only an explicit export
 // allocates the GPU target and reads pixels back into a JPEG.
 function photoScene(game){
   const prev=field,old=renderer.getRenderTarget(),w=1536,h=1024;
   const rt=new T.WebGLRenderTarget(w,h,{samples:low?0:Math.min(4,renderer.capabilities.maxSamples||0),colorSpace:T.SRGBColorSpace});
   const c=document.createElement('canvas');c.width=w;c.height=h;
   try{
     const g=c.getContext('2d'),dst=g.createImageData(w,h),data=new Uint8Array(w*h*4);
     const last=zoom;
     size({left:48,top:33,width:w-96,height:h-66},w,h,mode,1);
     zoom=last;
     sync(game,false,null,true);
     renderer.setRenderTarget(rt);renderer.render(scene,cam);renderer.readRenderTargetPixels(rt,0,0,w,h,data);
     for(let y=0;y<h;y++)dst.data.set(data.subarray((h-1-y)*w*4,(h-y)*w*4),y*w*4);
     g.putImageData(dst,0,0);
   }finally{
     renderer.setRenderTarget(old);rt.dispose();
     size(prev.rect,prev.w,prev.h,mode,zoom);
   }
   return c.toDataURL('image/jpeg',.938);
 }
 return {draw,sync,xy,pick,screen,size,photoScene,scene,cam,
   dispose(){sunlight.shadow.dispose();disposeTree(scene);decor.dispose();shadow.dispose();objects.clear()}};
}
