// Isolated Mac bundle. Verify buffer sizes and persisted settings without
// treating the offscreen display clock as a performance measurement.
window.offscreenFrames=true;
(async()=>{
 const $=id=>document.getElementById(id);
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 const check=(ok,k)=>{if(!ok)throw Error(k)};
 window.nativeStage='saver-boot';
 for(let i=0;(!window.qa||$('boot'))&&i<1300;i++)await wait(55);
 const {state,renderer:r}=qa;
 const root=$('gameSettings').shadowRoot,B=$('game');
 const res={hidden:document.hidden,native:devicePixelRatio};
 const size=()=>[B.width,B.height];
 if(devicePixelRatio<2)Object.defineProperty(window,'devicePixelRatio',{value:2,configurable:true});
 $('quickKeys').click();
 root.getElementById('displayTab').click();
 const choose=(k,v)=>{
    const b=root.querySelector('[data-option="'+k+'"]'+(v===undefined?'':'[data-value="'+v+'"]'));
    check(b&&!b.disabled,k);
    b.click();
 };
 window.nativeStage='choices';
 choose('quality',2);choose('frameLimit',60);choose('adaptiveScale');choose('walkSaver');
 check(state.quality===2&&state.frameLimit===60&&!state.adaptiveScale&&state.walkSaver,'state');
 res.full=size();
 for(const n of [1080,720]){
   choose('renderCap',n);
   const pair=res['cap'+n]=size();
   check(pair[0]*pair[1]<=n*n*16/9&&state.renderCap===n,'limit');
 }
 check(res.cap720[0]<res.full[0],'no 720p change');
 await wait(220);
 const saved=JSON.parse(await webkit.messageHandlers.studentFiles.postMessage({op:'getSettings'}));
 check(saved.walkSaver&&saved.renderCap===720,'not persisted');
 window.nativeStage='restore';
 root.getElementById('defaultSettings').click();
 check(!state.walkSaver&&state.renderCap===0&&state.quality===1&&state.adaptiveScale,'reset');
 root.getElementById('closeSettings').click();
 res.restored=size();
 qa.putting.open();$('pgEnter').click();qa.putting.frame(.033,false);
 check(!r.getContext().getError(),'GL');
 res.drawn=r.info.render.triangles;
 $('pgPause').click();$('pgHome').click();
 window.nativeResult=res;
})().catch(e=>window.nativeResult={stage:window.nativeStage,error:String(e),stack:e.stack});
void 0;
