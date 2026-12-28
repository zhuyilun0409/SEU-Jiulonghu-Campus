import {clock,labels,names,volumes} from './course.js';
import {set} from './desk.js';
import {glider,landing} from './model.js';
const {min,max,round,ceil}=Math;
const touch=matchMedia('(pointer:coarse)').matches;
const place=(el,x,y)=>{el.style.transform=`translate3d(${round(x)}px,${round(y)}px,0) translate(-50%,-100%)`};
function heading(g,side){
 const p=g.seats[side],a=g.pages[p.book],stop=min(g.last,g.camp+4);
 if(g.over)return '';
 if(p.return)return '回到第 '+g.camp+' 阶　·　+1.5 秒';
 if(g.team){
   const friend=g.seats[1-side];
   if(p.haul||friend.haul)return '拉住书签，等待落在同一本书上';
   if(friend.link||p.link){
     const wait=ceil(max(friend.link,p.link)/60);
     const key=g.localPair?(friend.link?'1P 按 E':'2P 按 M'):friend.link?'按 E':'等对方按 E';
     const who=g.localPair?(friend.link?'1P':'2P'):friend.link?'你':'对方';
     const respond=touch?'等'+who+'点「救援」':key+' 或点绳结响应救援';
     return (friend.link&&p.link?'一人站在更高的书上才能救援':respond)+' · '+wait+' 秒';
   }
   if(g.seats.some(s=>s.on===stop)){
     if(g.cool)return '在摊开的书上会合　·　救援冷却 '+ceil(g.cool/60)+' 秒';
     if(touch)return '两人都点「救援」，拉搭档上来';
     return g.localPair?'双方分别按 E 和 M，拉搭档上来':'两人先后按 E 或点绳结，一起到达摊开的书';
   }
 }
 if(!g.team&&p.on<0&&p.dy<66){
   const hit=landing(g,p);
   if(hit?.fits)return '落点亮起　·　松开方向和跳跃键';
   if(hit&&p.flying)return (hit.x<hit.centre?'向右':'向左')+'滑翔　·　纸翼 '+ceil(p.wings*100/glider)+'%';
 }
 if(p.flying)return '纸翼展开　·　松开落下　'+ceil(p.wings*100/glider)+'%';
 if(p.on<0)return p.wings?'长按跳跃滑行　·　松开收翼':'纸翼已用完　·　落地恢复';
 if(a.stamp&&!a.taken)return (a.stamp+a.x>p.x?'往右':'往左')+'走近金色书羽，再跳下一阶';
 if(a.kind==='fold')return '红色折页即将合上，快跳！';
 if(!a.i)return touch?'按住方向和起跳　·　长按滑翔':g.localPair?'1P　A / D ＋ 空格　　　2P　← / → ＋ 回车':'左右键移动　·　空格起跳　·　长按滑翔';
 return labels[a.kind]||'从书边起跳，长按滑翔';
}
export function display($){
 const hud=$('booksHud'),beacon=$('sbBeacon'),guide=$('sbGuide'),heads=[...$('sbNames').children];
 const [timer,found]=$('sbTimer').children,bar=$('sbSteps'),band=$('sbBand'),hint=$('sbHint');
 let peak=-1;
 function start(g,side){
   peak=-1;
   hud.dataset.pair=+!!g.localPair;
   $('sbTicks').innerHTML=g.pages.map(a=>a.i%4!==0?'':`<i style="left:${100*a.i/g.last}%"></i>`).join('');
   for(const [j,name] of heads.entries()){
     name.hidden=!g.team;
     set(name,g.localPair?j+1+'P':j===side?'我':j+1+'P');
   }
   beacon.hidden=guide.hidden=true;set(hint,'');
 }
 function update(g,side,rig,opening){
   const p=g.seats[side],stop=min(g.last,g.camp+4);
   if(g.peak!==peak){
     peak=g.peak;
     set(band,volumes[g.mode].name+'　'+peak+' / '+g.last+' 阶');
     bar.style.transform='scaleX('+peak/g.last+')';
     for(const [j,t] of [...$('sbTicks').children].entries())t.classList.toggle('passed',j*4<=g.camp);
   }
   set(timer,g.team?clock(max(0,420*60-g.t)):clock(g.t+g.penalty));
   set(found,'书羽 '+g.stamps+' / '+g.last/4);
   const camp=g.fx.find(e=>e.type==='camp'&&g.t-e.t<61);
   const text=opening?'准备起跳':camp?'第 '+g.camp+' 阶':'';
   beacon.hidden=!text;
   if(text){
     set(beacon.firstElementChild,text);
     set(beacon.lastElementChild,opening?(g.team?'一起登顶':'长按展开纸翼'):g.team?'会合成功':'已自动存档');
   }
   const view=g.localPair&&p.book>g.seats[1].book?g.seats[1]:p;
   const a=g.pages[min(stop,view.book+1)];
   const [x,y]=rig.screen(.001*a.x,.001*a.y+.19,0);
   const clear=g.seats.every(q=>q.on!==a.i&&(Math.abs(q.x-a.x)>750||Math.abs(a.y-q.y)>1860));
   guide.hidden=g.over||!clear||!!view.haul||view.book>=stop||y<85;
   if(!guide.hidden){
     place(guide,x,y);
     const label=a.kind==='safe'&&g.team?'会合':names[a.kind];
     set(guide.lastElementChild,view.book===0?'往这里跳':a.kind==='book'?'':label);
   }
   if(g.team){
     const [a,b]=g.seats;
     const overlap=Math.abs(a.x-b.x)*.001*rig.unit<39&&Math.abs(a.y-b.y)*.001*rig.unit<28;
     for(const [j,e] of heads.entries()){
       const q=g.seats[j],[x,y]=rig.screen(q.x*.001,q.y*.001+1.97,j?.42:-.28);
       place(e,x+(overlap?(j?19:-19):0),max(y,64));e.hidden=!!q.return;
     }
   }
   set(hint,heading(g,side));
 }
 return {start,update};
}
