// Force a fresh shadow map on each side, then compare every pixel of
// the color pass. This catches pieces hidden from the main camera which
// should still throw a shadow onto a visible path or facade.
import './chrome-shutdown.mjs';
import {replay} from './blink-replay.mjs';
import {courtPin} from '../src/library-plan.js';
import {bridgePin} from '../src/lake-bridge.js';
import assert from 'node:assert/strict';
const portrait=process.argv.includes('--portrait');
const motion=process.argv.includes('--motion');
await replay(portrait?{width:420,height:870}:{width:1440,height:900},async page=>{
  await page.evaluate(async()=>{
    await advance();
    const {renderer:r,scene,camera,state}=qa,gl=r.getContext(),stats=scene.userData.districtView;
    const sun=scene.children.find(x=>x.isDirectionalLight&&x.castShadow);
    if(!sun||!stats.ranges)throw Error('No shadow source or ranges');
    const current=new Uint8Array(gl.drawingBufferWidth*gl.drawingBufferHeight*4);
    const expected=new Uint8Array(current.length);
    const draw=(enabled,buf,shadow)=>{
      stats.enabled=enabled;stats.viewCut=stats.depthCut=0;
      sun.shadow.needsUpdate=shadow;r.shadowMap.needsUpdate=shadow;
      r.render(scene,camera);
      gl.readPixels(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight,gl.RGBA,gl.UNSIGNED_BYTE,buf);
    };
    window.check=async function(pin,yaw,pitch,hour,season=0,altitude=0,splash=0){
      if(pin&&!qa.teleport(pin))throw Error('Failed to reach '+pin[0]);
      if(altitude){qa.flight.toggle();qa.flight.hover();qa.foot.y=altitude}
      Object.assign(state,{yaw,angle:yaw,pitch,hour,season,zoom:5.1,cycle:false,weather:splash?2:0});
      for(let i=0;i<(altitude?24:6);i++)await advance();
      if(splash){
        const {swim,foot}=qa;
        swim.enter({x:foot.x-2,y:.2,z:foot.z-4},15,14,-28,true);
        swim.step(splash);swim.frame(.7,scene);
      }
      draw(false,expected,true);draw(true,current,true);
      const {viewCut,depthCut,streamCut}=stats;
      let peak=0,count=0,cold=0,dark=0;
      for(let i=0;i<expected.length;i+=4){
        const d=Math.max(Math.abs(expected[i]-current[i]),Math.abs(expected[i+1]-current[i+1]),Math.abs(expected[i+2]-current[i+2]));
        if(d)count++;peak=Math.max(peak,d);
        if(current[i]+current[i+1]+current[i+2]===0)dark++;
      }
      draw(true,current,false);
      for(let i=0;i<expected.length;i++)if(expected[i]!==current[i])cold++;
      if(splash)qa.swim.stop();
      return {viewCut,depthCut,streamCut,peak,count,cold,dark:dark/(expected.length/4),error:gl.getError(),ranges:stats.ranges};
    };
  });
  let total=0;
  const poses=motion?Array.from({length:30},(_,i)=>[
    'wet-'+i,i%10?null:i===10?bridgePin:i===0?['银杏',-143,78,.33]:courtPin('南岸',5,167),
    .45+i*1.49,-.02-.25*Math.sin(i*.72),8.4+(i%10)*1.37,3,0,.013+i*.0801
  ]):[
    ['lawn',courtPin('中央大草坪',18.5,301),.063,.13,15.7],
    ['courts',['桃园球场',898,-149,.035],.035,-.13,16.8],
    ['dorm',['桃园球场',908,-142,.035],2.32,-.19,14.2,4],
    ['library',courtPin('图书馆',-2,91),.013,.039,13.24],
    ['steps',null,2.34,-.15,16.15],
    ['sunset',bridgePin,bridgePin[3],-.194,17.75],
    ['pond',courtPin('喷泉',7,166),.09,-.055,9.12],
    ['lamp',null,3.34,-.09,22.4],
    ['west',['林荫',-240.51,83.3,.003],.003,-.29,15.4],
    ['gate',['北门',372.957897946,-647.48857315,Math.PI+.245],3.38,-.21,14.7],
    ['snow',null,1.28,-.21,12.12,4],
    ['air',['湖面',-189,139,.125],.125,-.365,14.52,0,48]
  ];
  for(const [k,...args] of poses){
    const x=await page.evaluate(args=>check(...args),args);
    console.log(k,JSON.stringify(x));
    assert.equal(x.error,0);assert(x.dark<.1);total+=x.viewCut+x.depthCut+(x.streamCut||0);
    assert(x.peak<4&&x.count<8&&x.cold<24,k+' lost pixels');
  }
  assert(total>100000);
  console.log('PASS',poses.length,'cameras, fresh and cached shadows, total removed',total);
});
