import {volumes,today,clock} from './course.js';
import {pairNote} from '../together.js';
import day from '../../assets/activity/books0.jpg';
import dusk from '../../assets/activity/books1.jpg';
import night from '../../assets/activity/books2.jpg';
const posters=[day,dusk,night];

export const set=(el,v)=>{if(el.textContent!==String(v))el.textContent=v};
export const checked=(el,v)=>{if(el.getAttribute('aria-pressed')!==String(!!v))el.setAttribute('aria-pressed',String(!!v))};
const ordinal=n=>'0'+(n+1);
function art($,mode){
 $('sbCover').dataset.mode=mode;
 const poster=posters[mode===3?today()%3:mode];
 if($('sbPoster').getAttribute('src')!==poster)$('sbPoster').src=poster;
 set($('sbChapter'),(mode===3?'今日':'第 '+ordinal(mode)+' 卷')+'　/　'+volumes[mode].name);
 set($('sbSubtitle'),volumes[mode].caption);
}
export function menu(ctx,book,launch){
 const {$,state}=ctx,online=!!ctx.network,touch=matchMedia('(pointer:coarse)').matches;
 let mode=0,info,local=false;
 const rows=volumes.slice(0,online?3:4);
 $('sbRoutes').innerHTML=rows.map((v,i)=>`<button data-sb-mode="${i}"><b>${v.name}</b><span>${v.hint}</span></button>`).join('');
 const list=[...$('sbRoutes').children];
 const hasCheck=k=>!online&&!local&&book.check?.mode===k&&(k!==3||book.check.seed===today());
 function paint(){
   const wait=info?.room?.state==='wait',join=wait&&info.side<0;
   const current=wait?info.room.options.mode:mode;
   const lock=info?.pending||info?.seated,duo=online||local,held=hasCheck(current);
   $('sbSetup').hidden=false;$('sbRecap').hidden=true;
   $('sbExit').hidden=$('sbChange').hidden=true;$('sbNew').hidden=!held;
   art($,current);
   set($('sbByline'),online?'局域网好友房　·　双人合作':local?'同屏双人　·　共同登顶':'课余活动　／　单人攀登');
   set($('sbTitle'),'云上书梯');
   for(const [i,b] of list.entries()){checked(b,current===i);b.disabled=!!(lock||wait)}
   const daily=current===3,course=volumes[current];
   const fast=daily&&book.day!==today()?0:book.fast[current];
   const help=touch?(local?'1P 用左侧，2P 用右侧。按方向和起跳，长按起跳展开纸翼。':'同时按住方向和起跳，长按起跳可以滑翔，松开收起纸翼。'):local?'1P 用 A / D 和空格，2P 用左右方向键和回车。也能分别点两侧的按键。':
     'A / D 或左右键移动，空格跳跃。长按展开纸翼，松开收翼。也能直接点屏幕按键。';
   const tip=touch?(duo?'一人站上更高的书，双方在三秒内都点「救援」，就能拉搭档上来。':'走近金色书羽收集。每四阶自动存档，点「回退」回到存档点。'):duo?(local?
    '双方在三秒内分别按 E、M，书签会把较低的一方拉上来。':
    '两个人在三秒内各按一次 E 或救援键，站在上方的人可以把搭档拉上来。'):'走到金色书羽旁收集。每四阶自动存档，按 R 或点回转箭头回到存档点。';
   $('sbCommands').innerHTML=`<p><b>起跳</b>${help}</p><p><b>${duo?'接力':'落脚'}</b>${tip}</p>`;
   set($('sbStory'),duo?'每四阶在摊开的书上会合。长按跳跃可以滑行，两个人都到顶就过关。限时 7 分钟。':
     current===0?'看到书上亮起圆环，松开所有按键就能落下。金色弹簧本跳得更高，蓝色的书会移动。':
     current===1?'掌握开合纸翼的时机，跟上蓝色横移书。收翼可以提前落下。':
     current===2?'红色折页的进度条走完后书会暂时合拢。等它重新翻开也可以继续前进。':'同一天的路线相同。到第二天会更换路线和当天的最快成绩。');
   $('sbGhost').hidden=duo||!book.ghost[current]||!fast;
   checked($('sbGhost'),book.flight);
   const stats=fast?'最快 '+clock(fast)+'　·　书羽 '+book.found[current]+' / '+[3,4,5,4][current]:'目标用时 '+course.par+' 秒';
   set($('sbNote'),info?.error||(online?(lock?'邀请已发出，等同学接受…':join?info.name+' 邀你一起攀登':'两人共用书签救援，冷却 7 秒'):
      local?pairNote(state,'ascent',true):held?'停在第 '+book.check.camp+' 阶 · 用时 '+clock(book.check.t+book.check.falls*90):stats));
   set($('sbGo'),lock?'等待同学':join?'接受邀请　→':online?'邀请好友　→':held?'继续攀登　→':'开始攀登　→');
   $('sbGo').disabled=!!lock;
 }
 list.forEach((b,i)=>b.onclick=()=>{mode=i;paint()});
 $('sbGhost').onclick=()=>{book.flight=!book.flight;paint();ctx.save()};
 return {setup(status,pair=false){
   info=status;local=pair&&!online;
   if(!online)mode=local?0:book.check?.mode??book.mode;
   paint();
 },submit(fromStart=false){
   const current=info?.room?.options.mode??mode;
   launch({mode:current},!fromStart&&hasCheck(current)?book.check:null);
 }};
}
export function recap($,g,badge,info){
 const over=g.over,win=g.reason==='top',local=g.localPair;
 art($,g.mode);
 $('sbSetup').hidden=true;$('sbRecap').hidden=false;
 set($('sbTitle'),!over?'暂歇一页':win?'书梯登顶':'本场结束');
 set($('sbByline'),local?'同屏双人　／　共同攀登':info?'局域网好友房　／　双人接力':badge?.first?'第一次登顶':badge?.better?'刷新最快用时':'云上书梯　／　'+volumes[g.mode].name);
 const falls=g.seats.reduce((v,p)=>v+p.falls,0);
 const summ=g.seats.reduce((v,p)=>v+p.saved,0);
 set($('sbScore'),clock(g.t+g.penalty)+(falls?'　含回退 '+(falls*1.5)+' 秒':'　全程无回退'));
 $('sbNumbers').innerHTML=[[g.peak+' / '+g.last,'高度进度'],[g.stamps+' / '+g.last/4,'收集书羽'],[g.team?summ:falls,g.team?'搭档救援':'回退次数'],[g.score,'得分']].map(([n,l])=>`<div><b>${n}</b>${l}</div>`).join('');
 set($('sbComment'),over?(g.team?'1P 登上 '+g.seats[0].high+' 阶，2P 登上 '+g.seats[1].high+' 阶。'+(win?'两人一起翻开了最后一页。':'两人到达摊开的书就能继续。'):
   g.stamps<g.last/4?'还有 '+(g.last/4-g.stamps)+' 枚书羽。走到书羽下方就可以收入囊中。':falls?'书羽已经集齐。再试一次不回退登顶。':'没有回退，书羽全部收齐。'):
   g.team?'摊开的书要两个人都到。上下两人先后按救援键，书签就会把搭档拉到上方。':'空格起跳，长按滑翔。回退一次计时增加 1.5 秒。');
 set($('sbNote'),info?.error||(info?(info.yes?'等同学确认…':info.requested?'同学已经准备好了':'需要双方同意才能继续'):
    local?'本机双人 · 成绩单独记录':over?badge?.better?'已更新个人最快成绩':'挑战结束':g.camp?'退出后可从第 '+g.camp+' 阶继续':'到第 4 阶可以自动存档'));
 $('sbNew').hidden=true;$('sbChange').hidden=!!info;$('sbExit').hidden=false;
 set($('sbGo'),info?.yes?'已确认':over?'再攀一次　→':'继续攀登　→');$('sbGo').disabled=!!info?.yes;
}
