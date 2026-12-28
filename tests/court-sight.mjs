// Probe the *visible* scene as well as NDC. A camera inside a tree can still
// project the shooter and rim to apparently perfect screen coordinates.
import {buildSync} from 'esbuild';
import {fileURLToPath} from 'node:url';
import {position} from '../src/party/three-point.js';
import {basketCourt} from '../src/party/basket.js';

export async function installSight(p){
  const content=buildSync({stdin:{contents:"export {Raycaster} from 'three';",
    resolveDir:fileURLToPath(new URL('..',import.meta.url))},bundle:true,globalName:'sightLib',write:false,
    format:'iife',minify:true}).outputFiles[0].text;
  await p.addScriptTag({content});
}
export async function checkSight(p){
  return p.evaluate(()=>{
    const {scene,camera:cam,actor,party,renderer}=qa,m=party.game.players[0];
    const origin=actor.root.position;
    const blockers=[];
    scene.getObjectByName('篮球场 · 1 对 1').traverseVisible(o=>{
      if(o.isMesh&&!o.isSkinnedMesh&&o.material?.opacity>.38)blockers.push(o);
    });
    const rays=new sightLib.Raycaster();
    const issues=[];
    const points=[];
    for(const [label,x,y,z] of [['feet',0,.05,0],['chest',0,1.12,0],['head',0,1.73,0],['release',0,2.3,0],
      ['basket',-m.x,3.05,party.game.contest.hoopZ-m.z]]){
      const pos=origin.clone().add(qa.foot.clone().set(x,y,z));
      const toward=pos.clone().sub(cam.position);
      // Leave room for the shooter's own hands and for the basket and net.
      rays.far=toward.length()-(label==='basket'?.72:.56);
      rays.near=cam.near;
      rays.set(cam.position,toward.normalize());
      const [touch]=rays.intersectObjects(blockers,false);
      if(touch)issues.push([label,touch.object.name||touch.object.parent.name||'mesh',+touch.distance.toFixed(1)]);
      const point=pos.project(cam);
      if(Math.max(Math.abs(point.x),Math.abs(point.y))>.973||Math.abs(point.z)>1)issues.push([label,'outside']);
      const e=document.elementFromPoint((point.x+1)*innerWidth*.5,(1-point.y)*innerHeight*.5);
      if(e?.closest('#cupActions button,#cupPause,#cupClock,#cupHud strong'))issues.push([label,'controls']);
      points.push(point.toArray().slice(0,2).map(n=>+n.toFixed(2)));
    }
    return {points,issues,meshes:blockers.length,err:renderer.getContext().getError()};
  });
}
export async function allViews(p,shot,phone){
  const failures=[];
  let tested=0;
  const sizes=phone?[[390,844],[320,568],[568,320],[844,390]]:[[1440,900],[990,994],[1024,768],[1920,810]];
  for(const [width,height] of sizes){
    await p.setViewportSize({width,height});await p.waitForTimeout(145);
    for(let j=0;j<5;j++){
      const settings=[[0,.37],[-.33,.09],[.33,1.1],[-.33,1.1],[.33,.09],[0,.37,true]];
      for(const [yaw,pitch,overview=false] of settings){
        await p.evaluate(({j,spot,yaw,pitch,overview})=>{
          const g=qa.party.game;
          Object.assign(g.players[0],spot);
          g.contest.index=j*3;
          g.left=48;
          Object.assign(qa.party.look,{yaw,pitch,overview});
          if(!yaw&&!overview)++g.round;
          return new Promise(res=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>res()))));
        },{j,spot:position(j,basketCourt.hoopZ),yaw,pitch,overview});
        if(overview)await p.waitForTimeout(490);
        const out=await checkSight(p);
        tested++;
        if(out.issues.length||!out.meshes||out.err){
          failures.push({width,height,j,yaw,pitch,overview,...out});
          if(failures.length<=12)await shot('bad'+failures.length);
        }else if(!yaw&&!overview&&(j===0||j===4))await shot('view-'+width+'-'+j);
      }
    }
  }
  console.log({tested,blocked:failures.length},JSON.stringify(failures.slice(0,5)));
  if(failures.length)console.log('DETAIL',JSON.stringify(failures));
  if(failures.length)throw new Error('Blocked line of sight');
}
