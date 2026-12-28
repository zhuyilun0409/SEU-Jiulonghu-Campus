import morning from '../../assets/activity/post-morning.jpg';
import books from '../../assets/activity/post-books.jpg';
import bridge from '../../assets/activity/post-bridge.jpg';
import lake from '../../assets/activity/post.jpg';
const views=[morning,books,bridge,lake];
import {legs,speeds,itinerary,localDay,dailyLeg} from './course.js';
import {grade} from './model.js';
import {stampCount} from './book.js';

export function put(n,text){if(n.textContent!==text)n.textContent=text}
function series($,leg,mode,book){
 const l=legs[leg],s=Math.round(itinerary(leg,mode).duration/60);
 if($('pmCover').dataset.leg!==String(leg)){
   $('pmCover').dataset.leg=leg;
   $('pmCover').style.backgroundImage='url("'+views[leg]+'")';
 }
 put($('pmNo'),'NO. 0'+(leg+1)+'　/　'+l.stops.length+' 封　·　约 '+(s>=60?Math.floor(s/60)+' 分 ':'')+s%60+' 秒');
 put($('pmMark'),leg===3?'全程 '+l.to+' 米':(l.to-l.from)+' 米　　邮戳 '+(book.done[leg]||0)+' / 3');
 put($('pmPlace'),l.title);put($('pmWay'),l.hint);
}
function pages($,game){
 $('pmSetup').hidden=!!game;$('pmReport').hidden=!game;$('pmCampus').hidden=!game;
 $('pmChoose').hidden=!game||!!game.team&&!game.localPair;
}
export function postDesk($,book,lan,enter){
 let leg=book.leg,mode=lan?Math.min(1,book.mode):book.mode,team=1,info,local=false;
 const group=(id,key,list,fn)=>{
   const el=$(id);
   if(list)el.innerHTML=list.map((name,i)=>`<button data-pm-${key}="${i}">${name}</button>`).join('');
   const buttons=[...el.children];
   for(const b of buttons)b.onclick=()=>{fn(+b.getAttribute('data-pm-'+key));update()};
   return (value,lock)=>{for(const b of buttons){b.disabled=!!lock;b.setAttribute('aria-pressed',String(+b.getAttribute('data-pm-'+key)===value))}};
 };
 const tracks=group('pmLegs','leg',legs.map(l=>l.title),v=>leg=v);
 const modes=group('pmModes','mode',speeds.slice(0,lan?2:3).map(v=>v.name),v=>mode=v);
 const teams=group('pmTeam','team',null,v=>team=v);$('pmTeam').hidden=!lan;
 const current=()=>mode===2?dailyLeg(localDay()):leg;
 function update(){
   const waiting=info?.room?.state==='wait',join=waiting&&info.side<0;
   $('pmTeam').hidden=!(lan||local);
   const selected=waiting?info.room.options:{leg:current(),mode,team};
   const l=selected.leg,v=selected.mode,lock=info?.pending||info?.seated;
   pages($);series($,l,v,book);tracks(l,lock||waiting||v===2);modes(v,lock||waiting);teams(selected.team,lock||waiting);
   put($('pmOverline'),lan?'局域网　／　双人骑行':'自行车邮局　／　单人　·　邮戳 '+stampCount(book)+' / 9');put($('pmHeading'),'湖畔邮差');
   const high=v===2?(book.day===localDay()?book.bestToday:0):book.best[l+4*v];
   const tip=v?'签收件提前按住，等提示「松开」再放手。':'按 A 或 D，也能轻触两侧的方向键。';
   const how=lan?(selected.team===1?'一人命中即可送达，出手相差不超过 0.2 秒且都投中可加 100 分。':'同一条路，各自投信。分数高的赢。'):
     '正中 3 次可按空格开顺风，两封内扩大判定，命中即正中。';
   $('pmTip').innerHTML=`<p><b>${v===2?'今日邮路':'自动骑行'}</b>等圆圈收紧，向邮筒所在一侧投信。${tip}</p><p>${how}</p>`;
   put($('pmStatus'),info?.error||(lock?'等同学加入…':join?info.name+' 邀你一起骑行':lan?'各自操控自己的角色':(high?'最高 '+high+' 分　·　':'')+'每段送达七成、九成、全部各得一枚邮戳'));
   $('pmGo').disabled=!!lock;put($('pmGo'),lock?'等待同学':join?'加入投递　→':lan?'邀请同学　→':'开始投递　→');
   if(local){
     put($('pmOverline'),'同屏双人　／　共用键盘');
     put($('pmMark'),(legs[l].to-legs[l].from)+' 米');
     $('pmTip').innerHTML='<p><b>1P</b>A / D 投递，W 顺风。　<b>2P</b>← / → 投递，↑ 顺风。</p><p>'+
       (team===1?'一人投中就算送达，同时投中额外加分。':'各自投递，看谁分数更高。')+(v?'签收信要先按住再松手。':'等圆圈收紧时向对应方向投递。')+'</p>';
     put($('pmStatus'),'一人一辆车 · 可同时按键或点各自的控制区');put($('pmGo'),'一起出发　→');
   }
 }
 return {setup(next,chosen,twin=false){
   info=next;local=twin&&!lan;
   if(Number.isInteger(chosen)&&legs[chosen]){leg=chosen;if(mode===2)mode=0}
   update();
 },submit(){enter({leg:current(),mode,team:lan||local?team:0})}};
}


export function report($,g,i,book,badge,info){
 const mine=g.seats[i],b=g.seats[1-i],coop=g.team===1,total=g.mail.length;
 const hits=coop?g.delivered:mine.hits,score=coop?g.score:mine.score;
 const title=g.team===2?mine.score>b.score?'领先抵达':mine.score===b.score?'并列抵达':'送达终点':hits===total?'全程送达':'邮路完成';
 pages($,g);series($,g.leg,g.mode,book);
 put($('pmOverline'),speeds[g.mode].name+'　／　'+(coop?'默契合投':g.team?'同路竞赛':'骑行纪录'));
 put($('pmHeading'),g.over?title:'投递暂停');
 put($('pmGrade'),g.over?grade(hits,total):Math.round(g.t/g.duration*100)+'%');
 const entries=[[score,coop?'合计得分':'我的得分'],[hits+' / '+total,'成功送达'],[mine.perfect,'我的正中'],[coop?g.together:mine.longest,coop?'默契加分次数':'最长连投']];
 $('pmFigures').innerHTML=entries.map(([n,k])=>`<span><b>${n}</b>${k}</span>`).join('');
 const earned=badge?.unlocked?.map(n=>legs[n].title).join('、');
 const extra=coop?'两人都投中，出手相差不超过 0.2 秒即可加分。':b?'同学得分 '+b.score+' · 命中 '+b.hits+' 封':
   (earned?'新邮戳　'+earned:!g.over?'方向键或 A / D 控制投递，签收件提前按住，松开发信。':'累计送达 '+book.sent+' 封　·　邮戳 '+stampCount(book)+' / 9');
 put($('pmSummary'),extra);
 put($('pmStatus'),info?.error||(info?.yes?'等同学确认…':info?.requested?'同学已准备好':b?'双方确认后'+(g.over?'再次出发':'继续骑行'):badge?.best?'个人新纪录':badge?.previous?'最高 '+badge.previous+' 分':''));
 put($('pmGo'),info?.yes?'已确认':g.over?'再骑一趟　→':'继续投递　→');$('pmGo').disabled=!!info?.yes;
 if(g.localPair){
   put($('pmMark'),'同屏双人 · '+(coop?'默契合投':'同路竞赛'));
   if(g.over&&!coop)put($('pmHeading'),mine.score===b.score?'平分抵达':(mine.score>b.score?'1P':'2P')+' 获胜');
   const board=[[mine.score,'1P 得分'],[b.score,'2P 得分'],[mine.hits+' / '+total,'1P 送达'],[b.hits+' / '+total,'2P 送达']];
   $('pmFigures').innerHTML=board.map(([v,k])=>`<span><b>${v}</b>${k}</span>`).join('');
   put($('pmSummary'),coop?'共同送达 '+g.delivered+' 封 · 默契 '+g.together+' 次 · 合作得分 '+g.score:'正中次数　1P  '+mine.perfect+'　／　2P  '+b.perfect);
   if(g.over&&!coop)put($('pmGrade'),grade(Math.max(mine.hits,b.hits),total));
   put($('pmStatus'),g.over?'同屏成绩已单独记录':'1P 用 A / D 投递，2P 用左右方向键投递。');
 }
}
