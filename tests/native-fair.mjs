// Used only by native-activities.zsh in its temporary signed WKWebView clone.
window.offscreenFrames=true;
(async()=>{
 const wait=n=>new Promise(r=>setTimeout(r,n)),check=(ok,n)=>{if(!ok)throw Error(n)};
 const $=id=>document.getElementById(id),stage=n=>window.nativeStage=n;
 for(let i=0;(!window.qa||$('boot'))&&i<1440;i++)await wait(48);
 const f=qa.fair,scene=qa.scene,p=qa.foot.clone(),gl=qa.renderer.getContext(),root=$('frRoot');
 const stats={drawn:0,viewport:[innerWidth,innerHeight],hidden:document.hidden,steps:[],renders:[]};
 const saved=()=>JSON.parse(campusSave()).fair;
 const button=(name,i)=>root.querySelector('[data-f="'+name+'"]'+(i===undefined?'':'[data-i="'+i+'"]'));
 function tap(name,i){
   const el=button(name,i);check(el&&!el.disabled,'unavailable '+name);
   const box=el.getBoundingClientRect(),mid=document.elementFromPoint(box.left+box.width/2,box.top+box.height/2);
   check(box.width>1&&box.height>1&&el.contains(mid),'covered '+name);
   const t=performance.now();el.click();stats.renders.push(performance.now()-t);
 }
 const until=async cb=>{for(let i=0;i<80&&!cb();i++)await wait(38);check(cb(),'did not resolve '+window.nativeStage)};
 stage('menu');f.open();check(f.active,'open');
 await wait(160);
 check(getComputedStyle(root.querySelector('.frCover i'),'::before').backgroundImage.includes('data:image/jpeg'),'atlas not attached');
 tap('club',2);tap('deck');tap('starter');tap('store');
 check(saved().decks[2].length===30,'custom deck');
 tap('drills');tap('puzzle',0);
 for(let i=0;i<6;i++){
   stage('exercise '+i);let count=0;
   while(f.phase==='live'&&count<7){
     tap('hint');check(f.state.advice,'no advice');tap('cell',f.state.advice.to);
     count++;stats.drawn++;
   }
   check(f.game.winner===0,'solve');stats.steps.push(count);
   await until(()=>root.querySelector('.frMask'));
   tap(i===5?'home':'next');
 }
 check(saved().solved===63,'marks');
 stage('pass');tap('mode',2);tap('begin');
 for(let i=0;i<2;i++){check(!button('hand',0)&&!button('swap0'),'hidden hand');tap('reveal');tap('ready')}
 if(button('reveal'))tap('reveal');
 tap('end');check(button('reveal')&&!button('hand',0),'private turn');
 tap('returnTable');tap('yes');
 stage('resume');tap('mode',0);tap('begin');tap('suggest');tap('ready');
 const rev=f.game.rev;tap('returnTable');check(saved().held.moves.length===rev,'saved');
 tap('resume');check(f.game.rev===rev,'restored');tap('returnTable');tap('close');await wait(70);
 check(!f.active&&!root.children.length&&qa.foot.distanceTo(p)<.001&&qa.actor.root.parent===scene,'campus after game');
 check(!gl.getError(),'WebGL error');
 stats.renders.sort((a,b)=>a-b);stats.count=stats.renders.length;
 stats.p95ms=stats.renders[Math.floor(stats.count*.95)];delete stats.renders;
 stats.solved=saved().solved;stats.saveBytes=JSON.stringify(saved()).length;
 window.nativeResult=stats;
})().catch(e=>window.nativeResult={error:String(e),stage:window.nativeStage,stack:e.stack});
void 0;
