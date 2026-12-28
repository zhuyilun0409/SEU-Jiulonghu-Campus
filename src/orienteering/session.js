import css from './style.css';
import html from './screen.html';
import {game,wrap,limit,sector,commit,restore,replay,record,bounds} from './course.js';
import {mapper} from './map.js';
import {title,report} from './paper.js';
import {today} from '../skybooks/course.js';

export function installRoute(){
 const style=document.createElement('style');style.textContent=css;document.head.append(style);
 document.body.insertAdjacentHTML('beforeend',html);
}
const degree=heading=>Math.round(wrap(heading))%360+'°';
export function routeQuest(ctx){
 const {$,state,camera,actor,peer,scene,resetInput,save,sheet}=ctx;
 const log=state.orient=restore(state.orient),dialog=$('routeQuest'),intro=$('rqSheet');
 const canvas=$('rqMap'),lens=$('rqLens'),pinButton=$('rqLock');
 const cam=camera.clone();cam.near=.078;
 const index=mapper(canvas,sheet,p=>{if(!result){pin=p;showMap()}});
 let round,question,stage='menu',pin,result,bearing,elevation,lensZoom,labels=false,tip=false,
     pointer,ask=null,stamp,returnAngle=false;
 const visible=()=>dialog.open&&(stage==='aim'||stage==='reveal'||stage==='review');
 const setPage=type=>{
   stage=dialog.dataset.view=type;intro.hidden=visible();
   if(!intro.hidden)intro.scrollTop=0;
   pointer=null;
 };
 function open(){
   if(dialog.open)return;
   if(!ctx.ready()){
     $('rqStatus').textContent='回到室外步行时可以打开校园定向。';
     return;
   }
   ctx.photo.close();resetInput();dialog.showModal();menu();
 }
 function close(){
   if(!dialog.open)return;
   dialog.close();document.body.classList.remove('rqPlaying');
   index.release();pointer=null;ask=null;resetInput();ctx.photo.open();ctx.redraw();
 }
 function menu(){
   setPage('menu');ask=null;
   const pending=log.pending,prev=log.last;
   intro.innerHTML=`<div class="rqGuide"><small>九 龙 湖　 /　 实 景 定 向</small><h2>校园定向</h2>
    <p>转身看看四周，在地图上点出你站的位置。再看左上角，转动镜头朝向同学要去的地方。</p>
    <div class="rqRule"><span><b>700</b>定位 · 相差 25 米内满分</span><span><b>300</b>指路 · 相差 8° 内满分</span></div>
    <p class="rqStatus">一局五站，随时可离开。上北下南，指的是目的地的直线方向。拖动街景或按方向键转身，点「地名」查看标注。键盘用 I J K L 移针，按住 Shift 可微调。</p>
    ${pending?`<button id="rqKeep" class="rqMain">继续${title(pending)}　·　第 ${pending.picks.length+1} 站　→</button>`:''}
    <div class="rqChoices"><button id="rqRandom" class="${pending?'':'rqMain'}">随心五站</button><button id="rqToday">每日定向 · ${log.day===today()?log.today+' 分':'今日同题'}</button></div>
    <div class="rqChoices"><input id="rqNum" aria-label="六位路线码" autocomplete="off" inputmode="numeric" maxlength="6" placeholder="试试 102776"><button id="rqJoin">按码出发</button></div>
    <div class="rqBar"><span>完成 ${log.rounds} 局　·　最高 ${log.best} 分</span>${prev?'<button id="rqPrev">上一局</button>':''}</div>
    <div id="rqExplain" role="status"></div></div>`;
   $(pending?'rqKeep':'rqRandom').focus({preventScroll:true});
 }
 function start(seed,daily=false){
   if(log.pending&&log.pending.seed===seed){resume();return}
   if(log.pending&&log.pending.picks.length){
     ask={seed,daily};
     $('rqExplain').innerHTML='有未完成的路线。开始新一局会替换它。<button id="rqReplace">替换并出发</button>';
     $('rqExplain').scrollIntoView({block:'nearest'});return;
   }
   round=game(seed,daily);record(log,round);save();station(0);
 }
 function resume(){
   round=replay(log.pending);
   if(round)station(round.turns.length);
 }
 function snap(){
   bearing=question.bearing;elevation=5;lensZoom=1;returnAngle=false;
 }
 function station(i,review=false){
   setPage(review?'review':'aim');question=round.route[i];
   result=review?round.turns[i]:null;pin=result?.pin||null;tip=false;
   snap();if(result)bearing=result.bearing;
   dialog.classList.remove('rqBig','rqFolded');document.body.classList.add('rqPlaying');
   $('rqStep').textContent=title(round)+'　/　'+(i+1)+' 站';
   $('rqScore').textContent=round.total+' 分';
   $('rqWhere').textContent='指路去 '+question.goal.name;
   const {x,z}=question.start;
   cam.position.set(x,(ctx.ground(x,z,2.1)??0)+1.68,z);stamp=ctx.time();
   lens.focus({preventScroll:true});showMap(true);
 }
 function heading(){
   $('rqBearing').textContent=sector(bearing)+' '+degree(bearing);
   $('rqNeedle').style.transform='rotate('+(-bearing)+'deg)';
   index.show({task:question,pin,heading:result?.bearing??bearing,result,labels});
   ctx.redraw();
 }
 function showMap(reset=false){
   const msg=$('rqMsg'),go=$('rqHint'),big=dialog.classList.contains('rqBig');
   $('rqFold').textContent=dialog.classList.contains('rqFolded')?'看地图':'收图';
   $('rqSize').textContent=big?'收小':'展开';
   $('rqSize').setAttribute('aria-label',big?'收起大图':'展开地图');
   $('rqTags').setAttribute('aria-pressed',String(labels));
   $('rqZoom').textContent=lensZoom>1?'广角':'望远';
   $('rqKey').innerHTML='<i></i>落针<i></i>目的地'+(result?'<i></i>实际站位':'')+'<span>↑ 北</span>';
   pinButton.disabled=!pin;
   $('rqReset').textContent=result?'原视角':'回正';
   if(result){
     const r=result;
     go.textContent=returnAngle?'我的方向':'正确朝向';
     msg.innerHTML=`<b>${question.start.name}　+${r.total}</b><span>差 ${r.dist} 米 / ${r.miss}°　应朝 ${sector(r.answer)} ${degree(r.answer)}</span><small>${question.start.tip}</small>`;
     pinButton.textContent=stage==='review'?'回到成绩单':round.turns.length===5?'查看成绩单　→':'下一站　→';
   }else{
     go.textContent=tip?'收提示':'提示';
     msg.innerHTML=tip?'线索　'+question.start.tip:pin?'转动镜头朝向'+question.goal.name+'，再提交。':'拖动画面环顾，在图上点出你站的位置。';
     pinButton.textContent=pin?'确认位置和朝向':'先点地图标位置';
   }
   if(reset)index.show({task:question,pin,heading:bearing,result,labels},true);
   heading();
 }
 function submit(){
   if(!visible())return;
   if(stage==='review'){summary();return}
   if(result){
     if(round.turns.length===5)summary();else station(round.turns.length);
     return;
   }
   if(!pin)return;
   result=commit(round,pin,bearing);if(!result)return;
   record(log,round);save();ctx.sounds.confirm();
   setPage('reveal');dialog.classList.remove('rqBig','rqFolded');showMap(true);
 }
 function summary(){
   setPage('results');index.release();
   dialog.classList.remove('rqBig','rqFolded');
   intro.innerHTML=`<div class="rqGuide"><small>校园定向　/　${title(round)}</small>
    <h2>${round.total} <em>/ 5000 分</em></h2>
    <p>点一站回看实景，对照落针和指路方向。</p>
    <div id="rqRows">${round.turns.map((r,i)=>`<button data-check="${i}"><b>${i+1}　${round.route[i].start.name}</b><span>${r.dist} 米　·　${r.miss}°</span><strong>+${r.total}</strong></button>`).join('')}</div>
    <p class="rqStatus">${round.daily?'用同一天的每日定向和朋友比一比。':'把路线码 '+round.seed+' 给朋友，就能在另一台设备玩同一组题。'}</p>
    <div class="rqChoices"><button id="rqFinish">返回定向</button><button id="rqPrint" class="rqMain">保存路线图</button></div>
    </div>`;
   $('rqFinish').focus({preventScroll:true});
 }
 function print(){
   const url=report(sheet,round).toDataURL('image/jpeg',.942);
   if(ctx.native)ctx.native.postMessage({type:'photo',data:url.split(',')[1]});
   else{
     const a=document.createElement('a');a.download='校园定向-'+round.seed+'.jpg';a.href=url;a.click();
   }
 }
 function turn(dx,dy){
   if(!visible())return;
   bearing=wrap(bearing+dx);elevation=limit(elevation+dy,-33,53);returnAngle=false;
   if(result)$('rqHint').textContent='正确朝向';heading();
 }
 function zoom(delta){
   lensZoom=limit(lensZoom+delta,1,2.65);$('rqZoom').textContent=lensZoom>1?'广角':'望远';ctx.redraw();
 }
 function fold(){
   dialog.classList.remove('rqBig');dialog.classList.toggle('rqFolded');showMap();
 }
 dialog.addEventListener('click',e=>{
   const b=e.target.closest('button');if(!b||b.disabled)return;
   if(b.dataset.check!==undefined){station(Number(b.dataset.check),true);return}
   switch(b.id){
     case 'rqClose':close();break;
     case 'rqToday':start(today(),true);break;
     case 'rqRandom':start(100000+Math.floor(Math.random()*900000));break;
     case 'rqKeep':resume();break;
     case 'rqPrev':round=replay(log.last);summary();break;
     case 'rqReplace':if(ask){const {seed,daily}=ask;log.pending=null;start(seed,daily)}break;
     case 'rqJoin':{
       const s=$('rqNum').value.trim();
       if(!/^[1-9]\d{5}$/.test(s)){
         $('rqExplain').textContent='路线码是六位数字，首位不能为零。';$('rqNum').focus();break;
       }
       start(Number(s));break;
     }
     case 'rqMore':index.zoom(1.5);break;
     case 'rqLess':index.zoom(1/1.5);break;
     case 'rqFit':index.zoom(0);break;
     case 'rqSize':dialog.classList.toggle('rqBig');showMap();break;
     case 'rqFold':fold();break;
     case 'rqTags':labels=!labels;showMap();break;
     case 'rqLock':submit();break;
     case 'rqZoom':zoom(lensZoom===1?1.2:-2);break;
     case 'rqReset':snap();showMap();break;
     case 'rqHint':
       if(result){
         returnAngle=!returnAngle;bearing=returnAngle?result.answer:result.bearing;elevation=2;
       }else tip=!tip;
       showMap();break;
     case 'rqPrint':print();break;
     case 'rqFinish':menu();break;
   }
 });
 lens.onpointerdown=e=>{
   if(e.button!==0||pointer)return;
   lens.setPointerCapture(e.pointerId);
   pointer={id:e.pointerId,x:e.clientX,y:e.clientY};
 };
 lens.onpointermove=e=>{
   if(pointer?.id!==e.pointerId)return;
   const k=105/(Math.min(innerWidth,innerHeight)*lensZoom);
   turn((pointer.x-e.clientX)*k,(e.clientY-pointer.y)*k);
   pointer.x=e.clientX;pointer.y=e.clientY;
 };
 lens.onpointerup=lens.onpointercancel=lens.onlostpointercapture=e=>{if(pointer?.id===e.pointerId)pointer=null};
 lens.onwheel=e=>{e.preventDefault();zoom(-e.deltaY*.004)};
 dialog.addEventListener('cancel',e=>{e.preventDefault();close()});
 dialog.addEventListener('keydown',e=>{
   e.stopPropagation();
   if(e.isComposing||e.metaKey||e.ctrlKey||e.altKey)return;
   if(e.code==='Escape'){e.preventDefault();if(visible()&&dialog.classList.contains('rqBig')){$('rqSize').click();return}close();return}
   if(e.target.id==='rqNum'){if(e.code==='Enter')$('rqJoin').click();return}
   if(/^(Key[A-Z]|Digit[0-9])$/.test(e.code))e.preventDefault();
   if(!visible())return;
   const k=e.shiftKey?1:5;
   const shift={KeyI:[0,-1],KeyK:[0,1],KeyJ:[-1,0],KeyL:[1,0]}[e.code];
   if(shift&&!result){
     e.preventDefault();
     const pos=pin||index.view,step=e.shiftKey?4:36;
     pin={x:limit(pos.x+shift[0]*step,bounds.x,bounds.x+bounds.w),
       z:limit(pos.z+shift[1]*step,bounds.z,bounds.z+bounds.h)};
     if(dialog.classList.contains('rqFolded'))fold();
     index.zoom(1,pin);showMap();lens.focus({preventScroll:true});return;
   }
   if(e.code==='KeyA'||e.code==='ArrowLeft')turn(-k,0);
   else if(e.code==='KeyD'||e.code==='ArrowRight')turn(k,0);
   else if(e.code==='KeyW'||e.code==='ArrowUp')turn(0,k);
   else if(e.code==='KeyS'||e.code==='ArrowDown')turn(0,-k);
   else if(e.code==='KeyM'&&!e.repeat)fold();
   else if(e.code==='KeyR'&&!e.repeat)$('rqReset').click();
   else if(e.code==='KeyZ'&&!e.repeat)$('rqZoom').click();
   else if(e.code==='KeyH'&&!e.repeat)$('rqHint').click();
   else if(e.code==='Enter'&&e.target.tagName!=='BUTTON'){if(!e.repeat)submit()}
   else return;
   e.preventDefault();
 });
 addEventListener('resize',()=>{if(visible()){index.draw();ctx.redraw()}});
 function frame(){
   if(!visible())return;
   const crowd=scene.getObjectByName('同学 · 日常');
   const objects=[actor.root,peer.root,crowd].filter(Boolean),before=objects.map(o=>o.visible);
   const {hour}=question,q=state.quality;
   cam.aspect=camera.aspect;cam.fov=limit(58/Math.min(1,cam.aspect*1.4),48,81)/lensZoom;
   cam.rotation.set(elevation*Math.PI/180,-bearing*Math.PI/180,0,'YXZ');
   cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
   try{
     objects.forEach(o=>o.visible=false);
     ctx.sky(cam,cam.position,hour,0,stamp,q,state.frameLimit,state.season,.078);
     ctx.update(cam.position,stamp,hour,[325,540,815][q],q);
     ctx.render(scene,cam,q,ctx.daylight(hour),false);
   }finally{objects.forEach((o,i)=>o.visible=before[i])}
 }
 $('photoOrient').onclick=open;
 return {open,close,frame,get active(){return visible()},get game(){return round},get bearing(){return bearing},
   get station(){return question},get view(){return index.view},get angle(){return elevation}};
}
