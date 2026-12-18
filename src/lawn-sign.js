import {lawnMark} from './lawn-mark.js';
import * as T from 'three';
import R from '@dimforge/rapier3d-compat';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {ink} from './calligraphy.js';
import {axis,sin,cos,signV,frameV,campusPoint} from './library-plan.js';

// The two installations sit on the grass, leaving the curved walkway free.
// Each uses one enamel mesh and a single sheet of printed artwork.
export function lawnSigns(parent,world,light,planting){
  const face=new T.MeshStandardMaterial({vertexColors:true,roughness:.34,metalness:.105});
  face.onBeforeCompile=s=>{
    s.uniforms.sun=light.day;
    s.fragmentShader='uniform float sun;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      totalEmissiveRadiance+=diffuseColor.rgb*(.057+.47*(1.-sun));
    `);
  };
  // The crest, motto and school name use traced VIS paths at their original ratios.
  const canvas=document.createElement('canvas');
  canvas.width=1024;canvas.height=512;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#fffaf0';
  ink(ctx,'东南大学校标',128,128,246,246);
  ink(ctx,'止於至善',643,128,748,216);
  ink(ctx,'东南大学',512,383,1000,242);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const print=new T.MeshStandardMaterial({map,emissiveMap:map,emissive:0x999184,roughness:.54,transparent:true,depthWrite:false});
  const white=0xf9faf4,red=0xc10e29,scarlet=0xe81634,shadow=0x7b1024;
  const rotation=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),axis);
  const marks=[];
  function piece(name,v){
    const group=new T.Group(),shapes=[],logos=[];
    group.position.z=v;group.name=name;
    parent.add(group);marks.push(group);
    function solid(x,y,z,w,h,d){
      world.createCollider(R.ColliderDesc.cuboid(w/2,h/2,d/2)
        .setTranslation(...campusPoint(x,y,v+z)).setRotation(rotation));
    }
    function add(g,x,y,z,hex){
      g.translate(x,y,z);
      const normal=g.attributes.normal,clr=new Float32Array(normal.count*3),color=new T.Color(hex);
      for(let i=0;i<normal.count;i++){
        const k=.66+.34*Math.abs(normal.getZ(i))+.13*normal.getY(i);
        clr[3*i]=color.r*k;clr[3*i+1]=color.g*k;clr[3*i+2]=color.b*k;
      }
      g.setAttribute('color',new T.BufferAttribute(clr,3));
      shapes.push(g.index?g.toNonIndexed():g);
    }
    function bar(x,y,z,w,h,d,color,rigid=false){
      add(new T.BoxGeometry(w,h,d),x,y,z,color);
      if(rigid)solid(x,y,z,w,h,d);
    }
    function label(key,x,y,z,w,back=false){
      const [left,bottom,r,t]=key==='seal'?[0,.5,.25,.5]:key==='school'?[0,0,1,.5]:[0,.5,1,.5];
      const panel=new T.PlaneGeometry(w,w*t*.5/r),uv=panel.attributes.uv;
      for(let i=0;i<uv.count;i++)uv.setXY(i,left+r*uv.getX(i),bottom+t*uv.getY(i));
      if(back)panel.rotateY(Math.PI);
      logos.push(panel.translate(x,y,z));
    }
    function finish(){
      const model=new T.Mesh(mergeGeometries(shapes),face);
      model.receiveShadow=model.castShadow=true;group.add(model);
      group.add(new T.Mesh(mergeGeometries(logos),print));
      for(const u of [-2.75,0,2.75]){
        const [x,,z]=campusPoint(u,0,v);
        planting.shade(x,z,1.53);planting.shine(x,z+.54,2.36);
      }
    }
    return {add,bar,label,solid,finish};
  }
  {
    const {add,bar,label,solid,finish}=piece('中央大草坪 · I ♥ SEU',signV);
    bar(0,.174,0,7.04,.22,.64,shadow);
    bar(0,.487,0,7.3,.584,.77,red,true);
    bar(0,.783,0,7.31,.036,.78,scarlet);
    bar(0,.22,.387,7.28,.021,.01,shadow);
    label('motto',.02,.502,.39,1.57);
    // Metric outlines of the block sculptures, with rounded enamel edges.
    // The heart and letters are solid pieces even when viewed from the rear.
    const depth=.314;
    function form(x,w,h,shape,color){
      const g=new T.ExtrudeGeometry(shape,{depth,curveSegments:13,bevelEnabled:true,bevelThickness:.024,bevelSize:.019,bevelSegments:3});
      g.scale(w,h,1);add(g,x-w/2,.815,-depth/2,color);
      solid(x,.808+h/2,0,w,h,depth+.04);
    }
    lawnMark(T,form,white,scarlet);
    label('seal',-1.775,1.666,.186,.425);
    finish();
  }
  {
    const {bar,label,finish}=piece('中央大草坪 · 南端取景框',frameV);
    // The distant aerial resolves the frame silhouette, not the small dedication.
    // Keep the aperture clear and use just the campus mark on the lower rail.
    for(const side of [-1,1]){
      bar(side*2.92,.16,0,.68,.21,1.25,shadow,true);
      bar(side*2.93,1.521,0,.367,2.91,.34,red,true);
      bar(side*2.72,1.55,0,.063,2.36,.21,scarlet);
      label('school',0,.362,side*.204,1.44,side<0);
    }
    bar(0,.355,0,5.89,.53,.395,red,true);
    bar(0,2.76,0,6.22,.48,.36,red,true);
    bar(0,2.517,0,5.51,.055,.25,scarlet);
    bar(2.701,2.538,.043,1.01,.989,.405,scarlet);
    label('seal',2.701,2.538,.251,.76);
    finish();
  }
  return (p,range)=>{
    for(const item of marks){
      const dist=Math.hypot(p.x-sin*item.position.z,p.z-cos*item.position.z,p.y-1);
      item.visible=dist<range;
      item.children[0].castShadow=dist<80;
      item.children[1].visible=dist<107;
    }
  };
}
