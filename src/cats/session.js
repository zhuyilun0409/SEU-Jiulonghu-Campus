import template from './session.html';
import css from './style.css';
import {cats,poses,entry} from './guide.js';
import {restoreCats,countCats,renew,requests,recordShot,total} from './album.js';
import {step,cue,home,shootGame} from './model.js';
import {visit} from './field.js';
import {controls} from './controls.js';
import {company} from './roam.js';
import {icon,portrait,stars} from './art.js';

export function installCats(){
 const style=document.createElement('style');style.textContent=css;document.head.append(style);
 document.body.insertAdjacentHTML('beforeend',template);
 for(const el of document.querySelectorAll('[data-cat-icon]'))el.outerHTML=icon(el.dataset.catIcon);
}
const guides=['等它走起来','按轻唤，看它回头','耐心等它伸展前爪','等它坐定，抬爪洗脸','引来蝴蝶，等它跃起','安静等它闭眼'];
const requestText=['等它走到画面中间，再拍下步子。','轻轻唤它一声，等它歪头再拍。','安静等一会儿，留意前爪向前伸的瞬间。','等它坐下来。抬起爪子擦脸时再按快门。','先引来蝴蝶，稍稍抬高镜头，拍下跃起的一瞬。','不要轻唤。保持安静，等它闭眼打盹。'];
const show=(node,t)=>{if(node.textContent!==t)node.textContent=t};
export function catSession(ctx){
 const {$,state,pocket,sounds,save,redraw,resetInput}=ctx;
 const dialog=$('ctDesk'),hud=$('ctFinder'),out=$('ctPhoto'),hint=$('ctHint'),mark=$('ctMark');
 const book=state.catBook=restoreCats(state.catBook);
 const hands=controls($,()=>game&&!dialog.open?game:null);
 const pets=company(ctx,book,i=>open(i,true));
 const snap=document.createElement('canvas');
 let choice=null;
 let mode='book',daily=false,index=book.last,game=null,world=null,last='',saved=false;
 const records=()=>book.pages[index],task=()=>daily?requests(book.day).findIndex(r=>r.id===index):-1;
 const goal=()=>task()===-1?(choice??cats[index].wish):requests(book.day)[task()].pose;
 function modal(page){
   mode=page;hands.clear();resetInput();
   $('ctJournal').hidden=page==='photo';$('ctReview').hidden=page!=='photo';
   $('ctPaused').hidden=page!=='pause';dialog.dataset.page=page;hud.hidden=true;
   if(!dialog.open)dialog.showModal();
   if(page==='book')$('ctGo').focus({preventScroll:true});
   if(page==='photo')$('ctAgain').focus({preventScroll:true});
 }
 function render(){
   renew(book);
   const {found,stars:score}=countCats(book);
   const ids=daily?requests(book.day).map(r=>r.id):cats.map((_,i)=>i);
   if(!ids.includes(index))index=ids.find((_,j)=>!book.today[j])??ids[0];
   const p=records(),cat=cats[index],album=p.picture&&pocket.findPhoto(p.picture);
   const obj=goal(),slot=task();
   $('ctTitle').textContent='寻猫手账';$('ctTotal').textContent=found+' / 8　★ '+score;
   $('ctSummary').textContent=daily?book.today.filter(Boolean).length+' / 3　'+total(book)+' 分':book.friend<0?'两星可随行':cats[book.friend].name+' · 随行中';
   $('ctAll').setAttribute('aria-pressed',!daily);$('ctDaily').setAttribute('aria-pressed',daily);
   $('ctList').dataset.daily=String(daily);
   $('ctList').innerHTML=ids.map((i,j)=>{
     const c=cats[i],v=book.pages[i],num=daily?book.today[j]:v.stars;
     return `<button data-ct-index="${i}" aria-pressed="${i===index}" aria-label="${c.name} ${c.place} ${num}${daily?'分':'星'}">
       ${portrait(c)}<b>${c.name}</b>${daily?'<span>'+(num?num+' 分':poses[requests(book.day)[j].pose])+'</span>':stars(num)}</button>`;
   }).join('');
   const tip=daily||choice!=null?requestText[obj]:cat.hint;
   const set=$('ctSet');
   set.hidden=daily||p.stars<2;
   if(!set.hidden){
     const filled=poses.filter((_,n)=>p.bits&(1<<n)).length;
     set.innerHTML='<small>'+(filled===6?'六格已集齐':'选动作　'+filled+'/6')+'</small>'+
       poses.map((v,n)=>'<button data-ct-pose="'+n+'" data-found="'+!!(p.bits&(1<<n))+
        '" aria-pressed="'+(obj===n)+'">'+v+'</button>').join('');
   }
   $('ctCard').innerHTML=`<div class="ctWindow">${album?`<img alt="${cat.name}的照片" src="${album.url}">`:portrait(cat)}</div>
     <div><small>${cat.place}　/　${cat.coat}</small><h3>${cat.name} ${stars(p.stars)} <em>${p.best?'最高 '+p.best+' 分':''}</em></h3>
       <p><b>${poses[obj]}</b>　${tip}</p>
       <div class="ctReward">${daily?(book.today[slot]?'已完成 · 可继续刷新分数':'指定动作满 60 分完成委托'):'满 60 分可随行 · 指定动作满 82 分得三星'}</div>
     </div>`;
   const following=book.friend===index;
   $('ctFollow').disabled=p.stars<2;
   $('ctFollow').textContent=following?'结束随行':p.stars>=2?'一起逛校园':'随行 · 需两星';
   $('ctGo').textContent=(daily?'去接委托':'去拍'+cat.name)+'　→';
 }
 function open(id,shoot=false){
   if(game||dialog.open||!ctx.prepare())return;
   choice=null;daily=false;index=Number.isInteger(id)&&cats[id]?id:book.last;
   modal('book');render();
   if(shoot)start();
 }
 function release(){
   hands.clear();resetInput();out.removeAttribute('src');snap.width=snap.height=1;
   world?.dispose();world=game=null;hud.hidden=true;
   document.body.classList.remove('ctPlaying');
   if(dialog.open)dialog.close();
   ctx.resize();redraw();
 }
 function finish(){
   book.last=index;release();save();mode='book';
 }
 function back(){
   release();modal('book');render();
 }
 function start(){
   if(game||!ctx.arrive(entry(index)))return;
   book.last=index;last='';pets.clear();game=shootGame(index,goal());
   world=visit(ctx,index);
   $('ctTop').innerHTML=`<b>${cats[index].name}</b> <span>${daily?'今日委托':'目标'}　${poses[game.objective]}</span>`;
   resume();
 }
 function resume(){
   hands.clear();resetInput();mode='aim';
   if(dialog.open)dialog.close();
   out.removeAttribute('src');snap.width=snap.height=1;
   hud.hidden=false;document.body.classList.add('ctPlaying');
   $('ctHint').textContent='';redraw();
 }

 function display(g){
   const f=g.focus,r=g.report;
   mark.dataset.ok=String(r.stars);
   const a=(g.cd>0?Math.ceil(g.cd*10)/10:0);
   const cooldown=a?'  '+a.toFixed(1)+' s':'';
   const tip=guides[g.objective]+cooldown;
   show(hint,r.hint);
   show($('ctInfo'),poses[g.pose]+'　'+r.score+' 分');
   show($('ctTip'),tip);
   show($('ctZoom').querySelector('span'),g.zoom.toFixed(1)+'×');
   show($('ctLow').querySelector('span'),g.low?'站起':'蹲下');
   for(const id of ['ctCall','ctLure']){
     if($(id).disabled!==!!a)$(id).disabled=!!a;
   }
   const x=Math.round(f.x*innerWidth),y=Math.round(f.y*innerHeight);
   const key=x+'/'+y+'/'+r.stars;
   if(last!==key){
     last=key;
     const dot=$('ctDot'),left=Math.max(8,Math.min(innerWidth-8,x)),top=Math.max(8,Math.min(innerHeight-8,y));
     dot.classList.toggle('lost',x<0||x>innerWidth||y<0||y>innerHeight);
     dot.classList.toggle('ready',r.stars===3);
     dot.style.transform='translate('+left+'px,'+top+'px)';
   }
 }
 function frame(dt,fresh){
   if(!game||dialog.open)return;
   dt=fresh?0:dt;
   hands.frame(game,dt);step(game,dt);
   world.frame(game,dt);display(game);
 }
 function shoot(){
   if(!game||dialog.open)return;
   hands.clear();
   // Preserve the exact pose the user saw. There is no advance between this
   // draw and the copy, including on a non-preserved WebGL canvas.
   world.frame(game,0);
   const source=ctx.canvas;
   const scale=Math.min(1,1920/Math.max(source.width,source.height));
   snap.width=Math.round(source.width*scale);snap.height=Math.round(source.height*scale);
   snap.getContext('2d',{alpha:false}).drawImage(source,0,0,snap.width,snap.height);
   out.src=snap.toDataURL('image/jpeg',.92);
   sounds.shutter();
   const r=game.report,c=cats[index],flags=recordShot(book,index,r);
   const note=flags.complete?'今日三份委托完成　'+total(book)+' 分':flags.daily?'今日委托完成':
     flags.friend?'开启随行 · 在手账里邀请它':flags.improved?'手账纪录已更新':r.stars===3?'指定动作拍到了！':r.hint;
   $('ctTitle').textContent='本次留影';$('ctTotal').textContent=c.place;
   $('ctCaption').textContent=c.name+'　·　'+poses[r.pose];
   $('ctReceipt').innerHTML=`<div><strong>${r.score}</strong> 分　${stars(r.stars)}</div><p>${note}</p>
     <section>${[['构图',r.frame,40],['大小',r.size,30],['时机',r.timing,30]].map(([n,v,w])=>`<label>${n}<i><b style="width:${100*v/w}%"></b></i>${v}</label>`).join('')}</section>
     <small>${r.stars===3?'可以选一张放进手账，每只猫留一张。':r.stars?'想拿三星？'+requestText[game.objective]:'没拍到完整猫脸，按「找猫」重新取景。'}</small>`;
   $('ctPrint').textContent='导出照片';$('ctPrint').disabled=false;
   saved=false;$('ctKeep').disabled=!r.stars;$('ctKeep').textContent='放进相册';
   modal('photo');save();
 }
 function keep(){
   if(saved||mode!=='photo'||!game?.report.stars)return;
   const c=cats[index],r=game.report;
   saved=!!pocket.snapshot(snap,{index,caption:'寻猫手账　'+c.name+' · '+c.place+'　'+poses[r.pose]+'　'+r.score+' 分'});
   $('ctKeep').disabled=saved;$('ctKeep').textContent=saved?'已存入手账':'重试保存';
   if(saved){save();$('ctReceipt').querySelector('p').textContent='手账和校园手机相册都已更新'}
 }

 function download(){
   if(mode!=='photo'||!out.src||!game)return;
   const button=$('ctPrint');
   if(ctx.native){
     ctx.native.postMessage({type:'photo',data:out.src.split(',')[1]});
     button.textContent='已提交保存';button.disabled=true;
     return;
   }
   const a=document.createElement('a');
   a.download='九龙湖-'+cats[index].name+'-'+poses[game.report.pose]+'-'+Date.now()+'.jpg';
   a.href=out.src;a.click();
   button.textContent='再次导出';
 }
 function interact(v){
   if(!game||dialog.open||!cue(game,v))return;
   if(v===1)sounds.kitten(index,game.focus?.x??.5);
 }
 function follow(){
   if(records().stars<2)return;
   const id=book.friend=book.friend===index?-1:index;
   finish();ctx.notify(id===-1?'小猫回到原来的地方了':cats[id].name+' 来陪你啦 · 步行时按 H 可结束随行');
 }
 function page(v){choice=null;daily=v;render()}
 function select(v){choice=null;index=v;render()}
 function pause(){
   if(game&&!dialog.open){modal('pause');$('ctPaused').hidden=false;$('ctJournal').hidden=true;$('ctResume').focus()}
 }
 $('ctGo').onclick=start;$('ctFollow').onclick=follow;$('ctExit').onclick=finish;
 $('ctDaily').onclick=()=>page(true);$('ctAll').onclick=()=>page(false);
 $('ctList').onclick=e=>{const b=e.target.closest('[data-ct-index]');if(b)select(+b.dataset.ctIndex)};
 $('ctSet').onclick=e=>{
   const b=e.target.closest('[data-ct-pose]');
   if(!b||daily||records().stars<2)return;
   choice=+b.dataset.ctPose;render();$('ctGo').focus({preventScroll:true});
 };
 $('ctPrint').onclick=download;
 $('ctCall').onclick=()=>interact(1);$('ctLure').onclick=()=>interact(4);
 $('ctBack').onclick=$('ctToBook').onclick=$('ctStop').onclick=back;
 $('ctAgain').onclick=$('ctResume').onclick=resume;
 $('ctSnap').onclick=shoot;$('ctKeep').onclick=keep;
 $('ctLow').onclick=()=>{game.low=!game.low};
 $('ctCenter').onclick=()=>home(game);

 function keydown(e){
   const k=e.code;
   if(e.ctrlKey||e.altKey||e.metaKey)return false;
   if(dialog.open){
     if(k==='Escape'){
       if(!e.repeat){if(mode==='pause')resume();else if(mode==='photo')back();else finish()}
       return true;
     }
     if(mode==='book'&&k.startsWith('Arrow')){
       const ids=daily?requests(book.day).map(r=>r.id):cats.map((_,i)=>i);
       const n=ids.length,amount=k==='ArrowRight'?1:k==='ArrowLeft'?-1:(daily?1:4)*(k==='ArrowUp'?-1:1);
       select(ids[(ids.indexOf(index)+amount+n)%n]);$('ctGo').focus();
       return true;
     }
     if((k==='Enter'||k==='Space')&&(e.target===document.body||e.target===dialog)){
       if(!e.repeat)(mode==='book'?start:resume)();
       return true;
     }
     return (k==='Space'||k==='Enter')&&e.repeat;
   }
   if(e.repeat)return true;
   if(k==='Escape')pause();
   else if(['Space','Enter','KeyP','KeyJ'].includes(k))shoot();
   else if(k==='KeyE'||k==='KeyF')interact(k==='KeyE'?1:4);
   else if(k==='KeyZ')home(game);
   else if(k==='KeyC')game.low=!game.low;
   else hands.down(k);
   return true;
 }
 function keyup(e){hands.up(e.code)}
 dialog.addEventListener('cancel',e=>{e.preventDefault();if(mode==='pause')resume();else if(game)back();else finish()});
 addEventListener('blur',pause);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
 function closeUp(){const near=pets.nearby;open(near,near!=null)}
 return {dialog,open,finish,frame,keydown,keyup,pause,closeUp,pets,
  get active(){return !!game},get game(){return game},get world(){return world},get mode(){return mode}};
}
