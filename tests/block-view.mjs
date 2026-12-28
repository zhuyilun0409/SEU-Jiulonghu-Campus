// Same live world, same frame and same shadow texture. Test the additional
// visibility pass separately from the game's existing district cropping.
import {replay} from './blink-replay.mjs';
import assert from 'node:assert/strict';
const portrait=process.argv.includes('--portrait'),full=process.argv.includes('--full');
const route=[
 ['library',6,119,.059],['lake',-189,139,.125],['bridge',-183,123,.08],
 ['walk',-240.51,83.3,.003],['lawn',18,298,.063],['gate',372.957897946,-647.48857315,3.38],
 ['court',898,-149,.035],['north',-243,-98,.01],['lab',369,-360,3.14],
 ['east',213,-104,.034],['canopy',-110,-256,1.47],['island',-48,239,-.061],
 ['northwest',-356,-396,-2.1],['social',-265,-234,-.05],['south',-42,-180,-.83],
 ['night',-189,139,.125],['hover',-189,139,.125,48]
];
await replay(portrait?{width:443,height:888}:{width:1232,height:726},async p=>{
 await p.evaluate(async()=>{
  await advance();
  const {renderer:r,scene,camera,state}=qa,gl=r.getContext(),stats=scene.userData.blockView;
  if(!stats.enabled||stats.panels<8)throw Error('No occluders '+JSON.stringify(stats));
  const sun=scene.children.find(x=>x.isDirectionalLight&&x.castShadow);
  const cur=new Uint8Array(gl.drawingBufferWidth*gl.drawingBufferHeight*4),prev=new Uint8Array(cur.length);
  const draw=(enabled,buf)=>{
    stats.enabled=enabled;sun.shadow.needsUpdate=false;r.shadowMap.needsUpdate=false;
    r.info.reset();r.render(scene,camera);
    gl.readPixels(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight,gl.RGBA,gl.UNSIGNED_BYTE,buf);
    return r.info.render.triangles;
  };
  window.verify=async function([label,x,z,angle,height],j){
    if(!j){
      if(qa.flight.active)qa.flight.stop();
      if(!qa.teleport([label,x,z,angle]))throw Error('Cannot reach '+label);
      if(height){qa.flight.toggle();qa.flight.hover();qa.foot.y=height}
    }
    const yaw=angle+[0,.28,-.40,1.15,-2.67,2.88,-1.12][j];
    Object.assign(state,{yaw,angle:yaw,pitch:(height?-.36:.055)-j*.038,hour:label==='night'||j%3===1?21.07:14.7,season:j%5,weather:j%3===2?2:0});
    for(let i=0;i<(height?21:4);i++)await advance();
    const geometry=scene.children.map(o=>o.geometry);
    const base=draw(false,prev),cut=draw(true,cur);
    let peak=0,count=0;
    for(let i=0;i<cur.length;i++)if(prev[i]!==cur[i]){count++;peak=Math.max(peak,Math.abs(prev[i]-cur[i]))}
    const restored=scene.children.every((o,i)=>o.geometry===geometry[i]);
    return {peak,count,cut,base,saved:base-cut,source:stats.triangles,changed:stats.updates,gl:gl.getError(),restored};
  };
 });
 let n=0,saved=0,positive=0,negative=0,changed=0,peak=0;
 for(const row of route){
   const gains=[];
   for(let i=0;i<(full?7:2);i++){
     const t=await p.evaluate(args=>verify(...args),[row,i]);
     n++;gains.push(t.saved);saved+=t.saved;
     if(t.saved>0)positive++;if(t.saved<0)negative++;
     if(t.count)console.log('DIFF',row[0],i,t.count,t.peak);
     changed+=t.count;peak=Math.max(peak,t.peak);
     assert.equal(t.gl,0);assert(t.restored);
   }
   console.log(row[0],gains.join('/'));
 }
 console.log({n,saved,positive,negative,changed,peak});
 assert(saved>80000);assert.equal(negative,0);assert(peak<4&&changed<25);
});
