import assert from 'node:assert/strict';
export const entrance=[[[0,68]],[[1115,76],[3115,57]],[[3160,93]]];
// Aim through the public HUD, never write to the running game's state.
// Pick the integer CSS pixel closest to the intended heading. A/D trims
// half a degree at a time on a small screen.
export async function aimAt(p,yaw,power,touch=false){
 const target=await p.evaluate(yaw=>{
   const f=qa.putting,g=f.game,s=g.seats[f.side],world=f.scene;
   const pt=world.screen(s.x,s.z),u=yaw*Math.PI/1800;
   const [dx,dz]=world.screen(s.x+Math.sin(u),s.z-Math.cos(u)).map((v,i)=>v-pt[i]);
   const r=Math.hypot(dx,dz);
   let best,err=999;
   for(let k=700;k>=20;k--){
     const x=Math.round(pt[0]+dx*k/r),y=Math.round(pt[1]+dz*k/r);
     if(x<6||x>=innerWidth-6||y<pgTop.getBoundingClientRect().bottom+2||y>pgDock.getBoundingClientRect().top-2)continue;
     const dir=world.direction(x-pt[0],y-pt[1]);
     const delta=(yaw-dir+5400)%3600-1800;
     const error=Math.abs(delta)+(delta%5?50:0);
     if(error<err&&document.elementFromPoint(x,y)===pgOverlay){best={x,y};err=error}
     if(!err)break;
   }
   return best;
 },yaw);
 assert(target);
 if(touch)await p.touchscreen.tap(target.x,target.y);else await p.mouse.click(target.x,target.y);
 let d=await p.evaluate(yaw=>(yaw-qa.putting.aim.angle+5400)%3600-1800,yaw);
 for(let i=0;i<Math.min(Math.round(Math.abs(d)/5),22);i++){
   if(touch)await p.tap(d<0?'#pgLeft':'#pgRight');
   else await p.keyboard.press(d<0?'a':'d');
 }
 await p.locator('#pgPower').fill(String(power));
 const a=await p.evaluate(()=>qa.putting.aim);
 assert.equal(a.power,power);
 assert(Math.abs((yaw-a.angle+5400)%3600-1800)<=2,JSON.stringify({a,yaw,target}));
}
export async function drive(p,yaw,power,touch){
 await p.waitForSelector('#pgStrike:enabled:visible');
 await aimAt(p,yaw,power,touch);
 const before=await p.evaluate(()=>{const f=qa.putting;return [f.game.index,f.game.seats[f.side].shots]});
 if(touch)await p.tap('#pgStrike');else await p.keyboard.press('Space');
 await p.waitForFunction(([i,shots])=>{
   const f=qa.putting,g=f.game;
   return g.index!==i||g.seats[f.side].shots>shots;
 },before);
}
