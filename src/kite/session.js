import {kiteStamps} from './stamp-shelf.js';
import {drawFabric,fabricPath} from './cloth.js';
import {kiteControls} from './controls.js';
import html from './session.html';
import css from './kite.css';
import {createFlight,defaultKite,drawKite,kitePatterns,kiteRing,normalizeKite,stepFlight,landKite,flightX,flightY,field,windLabel} from './model.js';

const palette=['#0d7667','#1e4e78','#e06d59','#e68d36','#f4c84f','#f5f0d0','#273b72','#573c75','#283b3b','#ffffff'];

function pointInCanvas(event,canvas){
  const rect=canvas.getBoundingClientRect();
  return [Math.max(0,Math.min(1,(event.clientX-rect.left)/rect.width)),Math.max(0,Math.min(1,(event.clientY-rect.top)/rect.height))];
}

function rounded(value){return Math.round(value*1000)/1000}

export function installKite(){
  const style=document.createElement('style');style.textContent=css;document.head.append(style);
  document.body.insertAdjacentHTML('beforeend',html);
}

export function kiteSession({$,state,save,notify,resetInput,launch3D,sounds,network=null}){
  const dialog=$('kiteSession'),editor=$('kiteEditor'),flightCanvas=$('kiteFlight'),ec=editor.getContext('2d'),fc=flightCanvas.getContext('2d');
  if(network){
    state.kiteDesign=defaultKite(['lake','swallow','ginkgo','star','swallow','lake'][network.slot]);
    dialog.querySelector('.kite-top small').textContent='好友房　·　中央大草坪';
    dialog.querySelector('.kite-canvas-note').textContent='共享款式和配色，手绘与名称仅自己可见';
    $('kiteSave').textContent='本次暂存';
    $('kiteFree').innerHTML='一起放飞<small>不限时</small>';
    $('kiteLaunch3D').innerHTML='草坪穿圈<small>个人计分</small>';
  }
  let design=normalizeKite(state.kiteDesign??defaultKite()),history=[],future=[],drawing=null,view='workshop',g=null,running=false,part='brush',pointer=-1,layer=null;
  const badges=kiteStamps({state,$,network,wear:item=>{
    if(drawing||design.stamp?.id===item?.id&&design.stamp?.tier===item?.tier)return;
    remember();
    if(item)design={...design,stamp:{id:item.id,tier:item.tier,layer:design.strokes.length}};
    else{design={...design};delete design.stamp}
    drawEditor();
    note((item?'已试印「'+item.title+'」':'已取下印章')+' · 保存或放飞时保留');
  }});
  const controls=kiteControls(flightCanvas,$('kiteBoost'),$('kiteReel'),$('kiteStick'));
  const guide=()=>matchMedia('(pointer:coarse)').matches?'在画面上拖动控制风筝，长按借风或收线。':'方向键或 WASD 操控，Shift 借风，空格收线。';
  const tabButtons=[...dialog.querySelectorAll('[data-kite-tab]')];
  const show=(next)=>{
    if(view!==next){controls.clear();badges.close()}
    view=next;dialog.dataset.view=next;
    dialog.scrollTop=0;
    for(const button of tabButtons)button.setAttribute('aria-pressed',String(button.dataset.kiteTab===next));
    $('kiteWorkshop').hidden=next!=='workshop';$('kiteFly').hidden=next!=='fly';
    if(next==='workshop')drawEditor();else drawFlight();
  };
  const note=text=>{$('kiteNotice').textContent=text;clearTimeout(note.timer);note.timer=setTimeout(()=>$('kiteNotice').textContent='',2600)};
  function drawEditor(){
    badges.show(design);
    const w=editor.width,h=editor.height;ec.clearRect(0,0,w,h);
    ec.fillStyle='#d7f3ef';ec.fillRect(0,0,w,h);
    for(let i=0;i<8;i++){ec.strokeStyle=`rgba(255,255,255,${.18-i*.015})`;ec.lineWidth=1;ec.beginPath();ec.moveTo(0,70+i*70);ec.lineTo(w,12+i*70);ec.stroke()}
    drawKite(ec,design,w,h,{scale:1.15,shadow:true,time:performance.now()});
    const length=Math.round(design.tailLength*100);
    $('kiteLength').value=length;$('kiteTailValue').textContent=length+'%';
    $('kiteUndo').disabled=!history.length;$('kiteRedo').disabled=!future.length;
    layer=null;
  }
  function remember(){
    // Finished strokes are immutable. Bound undo history without recopying
    // the entire point buffer at every pointer event.
    history.push({...design,name:$('kiteName').value.trim()||design.name});
    if(history.length>42)history.shift();future=[];
  }
  function swap(a,b){
    if(!a.length||drawing)return;
    b.push(design);design=a.pop();$('kiteName').value=design.name;
    renderPatterns();renderPalette();renderShapes();drawEditor();saveDesign(false);
  }
  function renderPatterns(){
    const body=$('kitePatterns');body.replaceChildren();
    for(const item of kitePatterns()){
      const b=document.createElement('button');b.className='kite-pattern';b.dataset.pattern=item.id;b.setAttribute('aria-pressed',String(design.pattern===item.id));
      const dot=document.createElement('i');dot.style.background=item.base;b.append(dot,item.name);b.onclick=()=>{remember();const {stamp}=design;design=defaultKite(item.id);if(stamp)design.stamp={...stamp,layer:design.strokes.length};$('kiteName').value=design.name;renderPatterns();renderShapes();renderPalette();drawEditor();saveDesign(false)};body.append(b);
    }
  }
  function renderPalette(){
    const body=$('kitePalette');body.className='kite-palette';body.replaceChildren();
    for(const button of dialog.querySelectorAll('[data-kite-part]'))button.setAttribute('aria-pressed',String(button.dataset.kitePart===part));
    for(const color of palette){
      const b=document.createElement('button');b.dataset.color=color;b.style.background=color;
      b.setAttribute('aria-label','选择颜色 '+color);b.classList.toggle('active',color===(part==='brush'?currentColor:design[part]));
      b.onclick=()=>{
        if(part==='brush')currentColor=color;
        else if(design[part]!==color){remember();design[part]=color;design.pattern='custom';renderPatterns();drawEditor();saveDesign(false)}
        renderPalette();
      };
      body.append(b);
    }
  }
  function renderShapes(){
    for(const b of dialog.querySelectorAll('[data-kite-shape]'))b.classList.toggle('active',b.dataset.kiteShape===design.shape);
  }
  let currentColor=palette[0];
  function saveDesign(message=true){
    design=normalizeKite({...design,name:$('kiteName').value.trim()||design.name});
    state.kiteDesign=design;save();
    if(message)note(network?'已暂存，离开好友房后清除':'风筝设计已保存');
    return design;
  }
  function strokePoint(event){
    // Mirror the editor's actual translate and scale in drawKite.
    const [x,y]=pointInCanvas(event,editor),size=.28*1.15*2;
    return [Math.min(1,Math.max(0,.5+(x-.5)/size)),Math.min(1,Math.max(0,.5+(y-.43)/size))];
  }
  function beginStroke(event){
    if(event.button!==0||drawing)return;
    if(design.strokes.length>=220){note('画笔已用完，可以先撤销几笔');return}
    const [x,y]=strokePoint(event);
    if(!ec.isPointInPath(fabricPath(design.shape),x,y))return;
    drawing={color:currentColor,size:Number($('kiteBrush').value),points:[[rounded(x),rounded(y)]]};
    pointer=event.pointerId;editor.setPointerCapture(pointer);
    remember();design.strokes=[...design.strokes,drawing];drawEditor();
  }
  function addStrokePoint(event){
    if(!drawing||event.pointerId!==pointer||drawing.points.length>=900)return;
    const [x,y]=strokePoint(event),last=drawing.points.at(-1);
    if(Math.hypot(x-last[0],y-last[1])<.006)return;
    drawing.points.push([rounded(x),rounded(y)]);drawEditor();
  }
  function endStroke(event){
    if(!drawing||event.pointerId!==pointer)return;
    if(drawing.points.length===1)drawing.points.push([...drawing.points[0]]);
    drawing=null;pointer=-1;design.pattern='custom';renderPatterns();saveDesign(false);
  }
  editor.onpointerdown=beginStroke;editor.onpointermove=addStrokePoint;editor.onpointerup=endStroke;editor.onpointercancel=endStroke;editor.onlostpointercapture=endStroke;
  for(const b of tabButtons)b.onclick=()=>{
    const next=b.dataset.kiteTab;
    if(next===view)return;
    if(next==='fly'){saveDesign(false);if(!g||g.finished){startFlight();return}}
    if(running)pauseFlight();
    show(next);
  };
  $('kiteBrush').oninput=e=>$('kiteBrushValue').value=e.target.value;
  for(const b of dialog.querySelectorAll('[data-kite-part]'))b.onclick=()=>{part=b.dataset.kitePart;renderPalette()};
  let dragLength=false;
  $('kiteLength').oninput=e=>{
    if(!dragLength){remember();dragLength=true}
    design.tailLength=Number(e.target.value)/100;drawEditor();
  };
  $('kiteLength').onchange=()=>{dragLength=false;saveDesign(false)};
  for(const b of dialog.querySelectorAll('[data-kite-shape]'))b.onclick=()=>{remember();design.shape=b.dataset.kiteShape;design.pattern='custom';renderShapes();renderPatterns();drawEditor();saveDesign(false)};
  $('kiteUndo').onclick=()=>swap(history,future);
  $('kiteRedo').onclick=()=>swap(future,history);
  $('kiteClear').onclick=()=>{remember();design.strokes=[];design.motif=null;delete design.stamp;design.pattern='custom';renderPatterns();drawEditor();saveDesign(false)};
  $('kiteName').onchange=()=>saveDesign(false);
  $('kiteSave').onclick=()=>saveDesign(true);
  $('kiteFlyFromWorkshop').onclick=()=>{saveDesign(false);startFlight()};
  function takeOff(free){saveDesign(false);dialog.close();launch3D?.(design,free)}
  $('kiteFree').onclick=()=>takeOff(true);
  $('kiteLaunch3D').onclick=()=>takeOff(false);
  $('kiteStart').onclick=()=>{
    if(running){pauseFlight();return}
    if(!g||g.finished)g=createFlight();
    running=true;dialog.dataset.view='flying';$('kiteStart').textContent='暂停';$('kiteEnd').disabled=false;
    $('kiteFlightHint').textContent=guide()+'用风筝中心穿圈，4 秒内连穿加分。';
    drawFlight();
  };
  $('kiteEnd').onclick=()=>{if(g&&!g.finished&&g.time>0)finishFlight()};
  $('kiteBack').onclick=()=>{if(running)pauseFlight();show('workshop')};
  $('kiteClose').onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>{running=false;controls.clear();drawing=layer=null;pointer=-1;history=[];future=[];resetInput?.()});
  function startFlight(){
    g=createFlight();running=false;controls.clear();
    $('kiteStart').textContent='开始放飞';$('kiteEnd').disabled=true;
    $('kiteFlightHint').textContent=guide()+'55 秒穿圈挑战 · 个人最佳 '+(state.kiteBest||0)+' 分';
    show('fly');
  }
  function pauseFlight(){
    running=false;dialog.dataset.view='fly';controls.clear();$('kiteStart').textContent='继续放飞';$('kiteFlightHint').textContent='已暂停，点击继续放飞。';
  }
  window.addEventListener('blur',()=>{if(dialog.open&&running)pauseFlight()});
  function finishFlight(){
    running=false;dialog.dataset.view='fly';controls.clear();
    const summary=landKite(g,state);save();
    $('kiteFlightHint').textContent=summary+' · 个人最佳 '+state.kiteBest+' 分';
    $('kiteStart').textContent='再次放飞';$('kiteEnd').disabled=true;drawFlight();
    notify?.('风筝已落地 · '+summary);
  }
  function keydown(event){
    if(!dialog.open||event.isComposing)return false;
    if(event.code==='Escape'){if(!badges.close())dialog.close();event.preventDefault();return true}
    if(view!=='fly'||event.metaKey||event.ctrlKey||event.altKey)return false;
    if(event.code==='KeyP'){if(!event.repeat)$('kiteStart').click();return true}
    return running&&controls.key(event,true);
  }
  function keyup(event){controls.key(event,false)}
  function drawFlight(){
    const w=flightCanvas.width,h=flightCanvas.height;fc.clearRect(0,0,w,h);
    const sky=fc.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#71bddc');sky.addColorStop(.7,'#e2f2d8');sky.addColorStop(1,'#609364');fc.fillStyle=sky;fc.fillRect(0,0,w,h);
    fc.fillStyle='#ffffff72';for(let i=0;i<4;i++){const x=((i*270+(g?.time||0)*8)%1300)-180;fc.beginPath();fc.ellipse(x,130+(i%2)*55,100,25,0,0,Math.PI*2);fc.ellipse(x+85,140+(i%2)*55,75,21,0,0,Math.PI*2);fc.fill()}
    fc.fillStyle='#4d8057';fc.fillRect(0,h*.75,w,h*.25);fc.fillStyle='#82b878';for(let x=0;x<w;x+=28){fc.fillRect(x,h*.73-(x%4),2,12)}
    if(g){
      const scale=w/34,projectX=x=>w/2+flightX(x)*scale,projectY=y=>h*.474-(flightY(y)-12)*scale;
      const px=projectX(g.x),py=projectY(g.y),r=field.radius*scale;
      fc.strokeStyle='#ffffffc4';fc.lineWidth=2;fc.beginPath();fc.moveTo(w*.5,h*.96);
      fc.quadraticCurveTo((w*.5+px)/2,h*.83,px,py+18);fc.stroke();
      for(let i=0;i<5;i++){
        const rx=((i*240+g.time*85*(g.wind>0?1:-1)+w*6)%w),ry=h*(.22+(i%3)*.13);
        fc.strokeStyle='#ffffff7d';fc.lineWidth=3;fc.beginPath();fc.moveTo(rx,ry);fc.lineTo(rx+32,ry-6);fc.stroke();
      }
      const [rx,ry]=kiteRing(g.ringIndex),x=projectX(rx),y=projectY(ry);
      if(!g.finished){
        fc.save();fc.translate(x,y);fc.rotate(g.time*.75);
        fc.strokeStyle='#a15c1b';fc.lineWidth=9;fc.beginPath();fc.arc(0,0,r,0,Math.PI*2);fc.stroke();
        fc.strokeStyle='#ffed97';fc.lineWidth=6;fc.shadowColor='#ffcc40';fc.shadowBlur=13;fc.stroke();
        fc.strokeStyle='#fff9d1';fc.lineWidth=3;fc.setLineDash([22,15]);fc.beginPath();fc.arc(0,0,r+10,0,Math.PI*2);fc.stroke();
        fc.restore();
      }
      if(!layer){
        layer=document.createElement('canvas');layer.width=layer.height=256;
        drawFabric(layer.getContext('2d'),design,256);
      }
      drawKite(fc,design,w,h,{texture:layer,scale:.355,cx:px,cy:py,rotation:Math.sin(g.time*.8)*.08-g.vx*.44,time:g.time*1000});
      fc.beginPath();fc.arc(px,py,5.5,0,Math.PI*2);fc.strokeStyle='#244245';fc.lineWidth=3;fc.stroke();fc.fillStyle='#fff';fc.fill();
      fc.textAlign='center';fc.fillStyle='#fff';fc.font='600 24px sans-serif';
      const recent=g.time-g.lastRing<1.35;
      fc.fillText(g.finished?'本轮 '+Math.round(g.score)+' 分　·　最高连穿 '+g.bestChain+' 次':recent?g.chain+' 连穿  +'+g.reward:'线长 '+Math.round(g.line)+' m　·　'+(g.chain?'连穿还剩 '+(4-g.time+g.lastRing).toFixed(1)+' s':'让风筝中心穿过金圈'),w/2,h-30);
      $('kiteAltitude').textContent=Math.round(g.altitude);$('kiteWind').textContent=windLabel(g.wind);
      $('kiteStability').textContent=Math.round(g.stability*100);$('kiteRings').textContent=g.rings;
      $('kiteScore').textContent=Math.round(g.score);$('kiteTime').textContent=Math.ceil(g.limit-g.time);
    }
  }
  function frame(step){
    if(!dialog.open)return;
    if(view==='workshop')return;
    if(!running||!g||g.finished)return;
    const rings=g.rings;
    stepFlight(g,controls.input(),Math.min(.1,step));
    if(g.rings>rings)sounds.kiteRing(g.chain);
    if(g.finished)finishFlight();else drawFlight();
  }
  function open(stamp){
    if(dialog.open)return;
    g=null;running=false;controls.clear();
    design=normalizeKite(state.kiteDesign??defaultKite());$('kiteName').value=design.name;history=[];future=[];dragLength=false;part='brush';renderPatterns();renderPalette();renderShapes();$('kiteBrush').value=10;$('kiteBrushValue').value=10;show('workshop');dialog.showModal();badges.open(stamp);drawEditor();
  }
  renderPatterns();renderPalette();renderShapes();
  return {open,close:()=>dialog.close(),frame,keydown,keyup,get active(){return dialog.open},get dialog(){return dialog},get design(){return design},get game(){return g}};
}
