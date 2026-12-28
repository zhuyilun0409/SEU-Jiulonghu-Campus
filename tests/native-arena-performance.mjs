// Real WebKit presentation timing. Don't count the two passes as two frames.
// Keep this separate from native-arena (which advances a deterministic clock).
(async()=>{
 const wait=n=>new Promise(r=>setTimeout(r,n));
 const $=id=>document.getElementById(id);
 const report={stages:[],drawn:0};
 window.nativeStage='boot';
 for(let i=0;(!window.qa||$('boot'))&&i<1500;i++)await wait(50);
 const {renderer:r,ascent:f,state}=qa,gl=r.getContext();
 for(const [id,n] of [['quality',2],['frameLimit',60]]){
   const el=$(id);el.value=String(n);el.dispatchEvent(new Event('change'));
 }
 Object.assign(report,{limit:state.frameLimit,quality:state.quality,window:[innerWidth,innerHeight,devicePixelRatio]});
 const draw=f.frame;let trace=[];
 f.frame=function(dt,fresh){
   const t=performance.now();draw(dt,fresh);
   if(!f.ready||f.phase!=='play'||document.hidden)return;
   const {calls,triangles}=r.info.render,g=f.game;
   const event=g.fx.at(-1);
   trace.push([t,g.t,performance.now()-t,calls,triangles,g.shots.length,r.domElement.width,r.domElement.height,
     g.seats.map(p=>p.item),event?.t===g.t?event.type:null]);
   report.drawn++;
 };
 const q=(l,n)=>l.slice().sort((a,b)=>a-b)[Math.floor(n*l.length)];
 const round=v=>Math.round(v*100)/100;
 for(const [mode,stage,rule] of [[1,1,0],[0,2,1],[2,0,0]]){
   window.nativeStage='battle '+mode;
   f.open();
   for(const [k,v] of Object.entries({mode,stage,rule}))document.querySelector('[data-ba-choice="'+k+'"][data-value="'+v+'"]').click();
   $('baGo').click();f.game.seats[0].bot=true;
   // A window switch pauses the real game. In this disposable QA clone
   // resume with the menu button, then start the whole sample over. Never
   // discard a slow frame within a continuous play interval.
   let restarts=0;
   const deadline=performance.now()+39500;
   trace.length=0;
   while(performance.now()<deadline){
     if(f.phase==='pause'&&!document.hidden){
       $('baGo').click();trace.length=0;restarts++;
     }
     if(f.phase==='end')break;
     if(f.phase==='play'&&!document.hidden&&trace.length>1&&trace.at(-1)[0]-trace[0][0]>=10200)break;
     await wait(140);
   }
   const n=trace.length;
   if(n<18||trace.at(-1)[0]-trace[0][0]<10000||trace.at(-1)[1]-trace[0][1]<200||gl.getError())throw Error('lost visibility or rendering '+JSON.stringify({n,hidden:document.hidden,phase:f.phase,restarts}));
   const elapsed=trace[n-1][0]-trace[0][0],dt=trace.slice(1).map((e,i)=>e[0]-trace[i][0]);
   // A long interval may be time spent waiting for the next WebKit callback.
   // Record both draws around it so a spike isn't attributed to a gun by timing alone.
   const spikes=[];
   for(let i=0;i<dt.length;i++)if(dt[i]>50){
     const before=trace[i],after=trace[i+1];
     spikes.push({ms:round(dt[i]),previousCPU:round(before[2]),nextCPU:round(after[2]),tick:before[1],
       weapons:before[8],shots:before[5],effect:before[9]});
   }
   const row={mode,stage,rule,seed:f.game.seed,spikes,restarts,frames:n,seconds:round(elapsed*.001),fps:round((n-1)*1000/elapsed),p95:round(q(dt,.95)),
      over50:dt.filter(t=>t>50).length,cpu:round(q(trace.map(a=>a[2]),.95)),max:round(Math.max(...dt)),
      peaks:[3,4,5,6,7].map(i=>Math.max(...trace.map(a=>a[i])))};
   report.stages.push(row);
   f.pause();await wait(323);
   if(f.phase!=='pause')throw Error('not paused');
   f.finish();await wait(424);
 }
 f.frame=draw;window.nativeResult=report;
})().catch(e=>window.nativeResult={error:String(e),stage:window.nativeStage,stack:e.stack});
void 0;
