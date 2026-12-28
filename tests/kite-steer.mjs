const sleep=t=>new Promise(r=>setTimeout(r,t));
export async function steer(p,ctx){
  let previous=new Set(),finger=false;
  const until=Date.now()+8500;
  const point=(x,y)=>({id:0,x:155+x*44,y:252-y*44});
  const send=(type,touchPoints)=>ctx.send('Input.dispatchTouchEvent',{type,touchPoints});
  try{
    for(;;){
      const v=await p.evaluate(()=>{
        const k=qa.kite3d,t=k.goal,g=k.game;
        return t?[t.x-g.x,t.y-g.y,g.vx,g.vy,kite3dHud.dataset.held,kiteBreak.open]:null;
      });
      if(!v||v[4]==='1')break;
      if(Date.now()>until)throw Error('Steering timeout '+JSON.stringify(v));
      if(v[5]){await p.click('#kite3dContinue');continue}
      const dx=v[0]-v[2]*.086,dy=v[1]-v[3]*.086;
      const x=Math.abs(dx)>.031?Math.sign(dx):0,y=Math.abs(dy)>.052?Math.sign(dy):0;
      if(ctx){
        if(!x&&!y){if(finger)await send('touchEnd',[]);finger=false}
        else{
          if(!finger){await send('touchStart',[point(0,0)]);finger=true}
          await send('touchMove',[point(x,y)]);
        }
      }else{
        const next=new Set([x>0?'d':x<0?'a':null,y>0?'w':y<0?'s':null].filter(Boolean));
        for(const k of previous)if(!next.has(k))await p.keyboard.up(k);
        for(const k of next)if(!previous.has(k))await p.keyboard.down(k);
        previous=next;
      }
      await sleep(45);
    }
  }finally{
    if(finger)await send('touchEnd',[]);
    for(const k of previous)await p.keyboard.up(k);
  }
}
