// Compare two actual draws from one WebGL context. A second, uncropped
// draw includes *every* grass instance, including those behind the eye.
// Fixing matrices, lighting, shaders, time and the seed makes any missing
// blades show up as pixel differences, independent of wall clock or OS.
import './chrome-shutdown.mjs';
import assert from 'node:assert/strict';
import {replay} from './blink-replay.mjs';
import {courtPin} from '../src/library-plan.js';
await replay({width:1440,height:900},async page=>{
  await page.evaluate(async()=>{
    await advance();
    const {renderer:r,scene,camera,state}=qa,gl=r.getContext();
    const grass=scene.getObjectByName('草坪 · 风动草叶'),geom=grass.geometry;
    const seed=geom.getAttribute('seed');
    let s=3015;
    const random=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296);
    const full=new Float32Array(seed.array.length);
    for(let i=0;i<full.length/4;i++){
      const j=Math.floor(i/2);
      full[i*4]=(j*.754877666+i%2*.36+random()*.004)%1;
      full[i*4+1]=(j*.569840291+i%2*.14+random()*.004)%1;
      full[i*4+2]=random();full[i*4+3]=Math.fround(random())+(i%2)*2;
    }
    const shadow=r.shadowMap,old=scene.onBeforeRender;
    let exact=false;
    function upload(src,n){
      seed.array.set(src);seed.clearUpdateRanges();seed.needsUpdate=true;geom.instanceCount=n;
    }
    scene.onBeforeRender=function(renderer,world,eye){
      old.apply(this,arguments);
      if(exact&&eye===camera&&qa.foot.y<10){grass.visible=true;upload(full,[2540,13312,24576][state.quality])}
    };
    function pixels(){
      r.render(scene,camera);
      const a=new Uint8Array(gl.drawingBufferWidth*gl.drawingBufferHeight*4);
      gl.readPixels(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight,gl.RGBA,gl.UNSIGNED_BYTE,a);
      return a;
    }
    window.check=async function(pin,yaw,pitch,hour,season=0,altitude=0){
      if(pin&&!qa.teleport(pin))throw Error('cannot reach '+pin[0]);
      if(altitude){qa.flight.toggle();qa.flight.hover();qa.foot.y=altitude}
      Object.assign(state,{yaw,angle:yaw,pitch,hour,season,zoom:5.1});
      for(let i=0;i<(altitude?24:4);i++)await advance();
      const sh=shadow.autoUpdate;shadow.autoUpdate=false;
      const a=pixels(),saved=seed.array.slice(),n=geom.instanceCount,visible=grass.visible;
      const districts=scene.userData.districtView,trim=districts.triangles;
      exact=true;districts.enabled=false;
      const b=pixels();
      exact=false;districts.enabled=true;upload(saved,n);grass.visible=visible;shadow.autoUpdate=sh;
      let diff=0,peak=0,unlit=0;
      for(let i=0;i<a.length;i+=4){
        if(a[i]+a[i+1]+a[i+2]===0)unlit++;
        const k=Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]));
        if(k)diff++;peak=Math.max(k,peak);
      }
      return {diff,peak,gl:gl.getError(),dark:unlit/(a.length/4),n,trim};
    };
  });
  const lawn=courtPin('中央大草坪',18.5,301);
  for(const [key,point,yaw,pitch,hour,season,altitude] of [
    ['centre',lawn,.063,.13,15.7],['pan',null,.08,.138,15.7],['turn',null,1.52,-.32,17],
    ['back',null,3.14,-.28,19],['night',null,4.62,-.52,22],['snow',null,5.36,-.43,12.1,4],
    ['court',['桃园球场',898,-149,.035],.035,-.13,16.8],
    ['bridge',['湖畔',-240.51,83.3,.003],.003,-.29,15.4],
    ['north',['北门',372.957897946,-647.48857315,Math.PI+.245],3.38,-.21,14.7],
    ['air',['越过湖面',-189,139,.125],.125,-.365,14.52,0,48]
  ]){
    const report=await page.evaluate(args=>check(...args),[point,yaw,pitch,hour,season,altitude]);
    console.log(key,report);
    assert.equal(report.gl,0);
    assert(report.dark<.1);
    assert(report.diff<8&&report.peak<4,key+' lost blades');
    if(key==='centre')assert(report.n>1500&&report.n<12000);
    if(key==='air')assert(report.trim>35000);
  }
});
