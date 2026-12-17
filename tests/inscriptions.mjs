import {launch} from './campus-tester.mjs';
import {strict as assert} from 'node:assert';
const {p,run,next,dir}=await launch('inscriptions');
// Project the ink rectangles, including margins, through the actual camera.
const sizes=[[1536,900],[390,844],[844,390],[320,568],[568,320],[768,1024],[1024,768],[1112,645],[414,736],[592,688]];
const check=async label=>{
  for (const [width,height] of sizes){
    await p.setViewportSize({width,height});await p.waitForTimeout(130);await next();
    const bounds=await p.evaluate((label)=>{
      const a=document.getElementById('episode');
      const rect=a.getBoundingClientRect();
      const cam=qa.hall.view(qa.camera);
      if(!cam)throw Error('No camera');
      cam.updateMatrixWorld(true);
      const origin=2400,office=label==='desk';
      const [cx,cy,cz,w,h,x1,x2,y1,y2]=office?[-13.120,1.794,-2.447,3.88,1.828,43,947,9,408]:[-13.12,1.794,-2.422,3.858,1.821,270,678,108,363];
      const pts=[];
      for(const u of [x1,x2])for(const v of [y1,y2]){
         let q=cam.position.clone().set(origin+cx+w*(u/1000-.5),cy+h/2-w*v/1000,cz).project(cam);
         pts.push([Math.round((1+q.x)*innerWidth*.5),Math.round((1-q.y)*innerHeight*.5)]);
      }
      return [Math.min(...pts.map(p=>p[0])),Math.min(...pts.map(p=>p[1])),Math.max(...pts.map(p=>p[0])),Math.max(...pts.map(p=>p[1])),Math.floor(rect.left),Math.floor(rect.top),a.scrollWidth-a.clientWidth];
    },label);
    const [x1,y1,x2,y2,left,top,overflow]=bounds;
    const good=(x1>=0&&y1>=0&&x2<width&&y2<height&&(x2<left||y2<top)&&overflow<=2);
    assert(good,[label,width,height,'cover or overflow',...bounds].join(' '));
    await p.screenshot({path:dir+'/'+label+'-'+width+'.jpg',quality:93});
  }
};
await run(async()=>{
  await p.evaluate(()=>{qa.state.hour=15.5;qa.state.term.stage=1;qa.enterHall([-13.934,-.89]);qa.hall.mentor();document.getElementById('checkin').click()});
  await p.waitForSelector('#episode[open]');await next();await check('desk');
  await p.evaluate(()=>{
    document.getElementById('episode').close();
    qa.state.term.stage=3;Object.assign(qa.state.term.year,{phase:'term',index:1,booking:'ten'});qa.enterHall([-13.34,2.21]);qa.state.yaw=0;qa.state.pitch=.04;
  });
  await next();await p.waitForFunction(()=>qa.hall.action(qa.foot)==='attendance');
  await p.keyboard.press('e');await p.waitForSelector('#episode[open]');await next();
  await check('hall');
});
