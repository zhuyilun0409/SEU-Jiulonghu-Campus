import {holes,routes,circuit} from './course.js';
import {score,standing} from './round.js';
import {leafCount,holesPlayed,holeMessage} from './records.js';

export const id2=i=>String(i+1).padStart(2,'0');
export const text=(el,s)=>{if(el.textContent!==s)el.textContent=s};
const measured=t=>Math.floor(t/60)+'.'+String(Math.floor(t*100/60)%100).padStart(2,'0')+' 秒';
const peerMode=(peer,key)=>peer?.room?.state===key;

function island(h){
 const path=(pts,c,w)=>`<polyline points="${pts.map(v=>v.join(',')).join(' ')}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linejoin="round" stroke-linecap="round"/>`;
 const tile=(x,z,w,d,c,r=0)=>`<rect x="${x}" y="${z}" width="${w}" height="${d}" fill="${c}" rx="${r}"/>`;
 const disc=(x,z,r,c)=>`<circle cx="${x}" cy="${z}" r="${r}" fill="${c}"/>`;
 const list=(v,f)=>(v||[]).map(f).join('');
 let a=tile(-4.89,-7.35,9.79,14.7,'#562e1f',.47)+tile(-5.17,-7.32,9.77,14.64,'#af5d30',.45)+
   tile(-5.25,-7.3,9.71,14.6,'#fecc75',.38)+tile(-4.94,-7,9.1,14,'url(#pgTurf)',.2);
 a+='<g transform="translate(-.39 0)">';
 a+=list(h.sand,([x,z,w,d])=>`<ellipse cx="${x}" cy="${z}" rx="${w}" ry="${d}" fill="#ffe1ac"/>`);
 for(const [x,z,r,b] of h.water||[])a+=tile(x,z,r-x,b-z,'#3ba7ba');
 for(const [x,z,r,b] of h.deck||[])a+=tile(x,z,r-x,b-z,'#deb079');
 if(h.bends){
   a+=tile(-4.5,-4.81,9,9.62,'#2699b2');
   a+=`<polygon fill="#efa583" points="${h.bends.map(([x,z])=>[x+h.half,z]).concat(h.bends.map(([x,z])=>[x-h.half,z]).reverse()).map(d=>d.join(',')).join(' ')}"/>`;
   for(const side of [-.68,.68])a+=path(h.bends.map(([x,z])=>[x+side,z]),'#a43929',.098);
 }
 for(const [x,z,u,v] of h.rails||[]){
   a+=path([[x+.103,z],[u+.103,v]],'#68372b',.351)+path([[x,z],[u,v]],'#ffda96',.283);
 }
 for(const [x,z,r] of h.posts||[])a+=disc(x,z,r,'#c45735')+disc(x,z,r*.47,'#ffe7a9');
 for(const [x,z,r] of [...h.slides||[],...h.fans||[]])a+=path([[x-r,z+.3],[x+r,z-.3]],'#c2412d',.4)+disc(x,z,.32,'#fff3bb');
 for(const [x,z] of h.portals||[])a+=disc(x,z,.77,'#ddfaff')+disc(x,z,.64,'#7760bf')+disc(x,z,.42,'#34316b');
 for(const [x,z,w,d] of h.pads||[])a+=tile(x-w/2,z-d/2,w,d,'#ffb114',.18)+path([[x-.29,z+.24],[x,z-.24],[x+.29,z+.24]],'#ffffff',.114);
 const [x,z]=h.goal,[p,q]=h.leaf;
 a+=disc(p,q,.28,'#fff3ad')+disc(p,q,.2,'#ffbb26');
 a+=disc(...h.tee,.273,'#fffaf3')+disc(x,z,.48,'#fff3b3')+disc(x,z,.39,'#193448');
 a+=path([[x,z-.22],[x-1.79,z-.22]],'#213942',.08)+`<path d="M${x-1.82} ${z-.2}l.54 -1.21 .35 1.21Z" fill="#fc562e"/>`;
 a+='</g>';
 let trees='';
 for(const [x,z,q] of [[-5.16,-6.2,1],[-5.45,-4.67,.72],[4.75,5,1.16],[4.95,3.42,.71],[3.26,-7.72,.79],[-2.36,7.77,.727]]){
   const col=h.scene==='plum'?'#ff8e9c':h.scene==='autumn'||q<1?'#ffbf45':'#81c745';
   trees+=disc(x+.24,z+.16,q,'#053e4699')+disc(x+.104,z,q,col)+disc(x-.28,z-.18,q*.61,'#fffdbc61');
 }
 return `<svg viewBox="0 0 510 383" aria-hidden="true">
  <defs><pattern id="pgTurf" width="2" height="2" patternUnits="userSpaceOnUse" patternTransform="rotate(27)">
  ${tile(0,0,2,2,'#50b97c')}${tile(0,0,1,2,'#76ca79')}</pattern></defs>
  <g transform="translate(255 195) scale(25) rotate(78)">
  ${tile(-5.33,-7.8,10.99,15.6,'#07273d46',.88)}${tile(-5.81,-8.25,11.9,16.5,'#e8fdf32b',1.09)}
  ${a}${trees}
  </g></svg>`;
}
export function selection({$,book,online,start,redraw}){
 let course=0,queued=false;
 const tabs=$('pgTabs'),list=$('pgCourses'),begin=$('pgEnter'),back=$('pgSaved');
 function draw(peer){
   const invite=peerMode(peer,'wait'),lock=!!peer&&(!!peer.room||peer.pending);
   if(peer?.room)course=peer.room.options.course;
   const part=course===3?1:course>3?2:0;
   for(const b of tabs.children){
     const k=Number(b.dataset.pgType);b.hidden=online&&k>0;b.disabled=lock;
     b.setAttribute('aria-pressed',part===k);
   }
   const keys=part===0?[0,1,2]:part===1?[3]:holes.map((_,i)=>i+4);
   list.className='pg-pick-'+part;
   list.innerHTML=keys.map(i=>{
     const set=circuit(i);
     const index=set[0],best=i<=3?book.routes[i]:book.best[index];
     const caption=part===2?holes[index].name:routes[i];
     const description=part===2?'':set.length>3?'从北门出发，逐洞保存进度':set.map(id=>holes[id].name).join('　');
     const tail=!online&&best?best+' 杆':set.reduce((s,j)=>s+holes[j].par,0)+' 标准杆';
     return `<button data-pg-course="${i}" aria-pressed="${i===course}" ${lock?'disabled':''}><span>${part===2?'<i>'+id2(index)+'</i>': ''}${caption}</span>${description?'<small>'+description+'</small>':''}<b>${part===2?(book.leaves[index]?'◆':''):!online&&best?'最佳 ':' ' }${tail}</b></button>`;
   }).join('');
   const first=circuit(course)[0],h=holes[first];
   $('pgIsland').innerHTML=island(h);
   text($('pgFirst'),id2(first)+'　'+h.name+'　·　标准杆 '+h.par);
   text($('pgTip'),h.tip);
   text($('pgCollected'),online?'双人 · 同时开球':holesPlayed(book)+' / 9 洞　银杏 '+leafCount(book));
   text($('pgPlace'),online?'好友赛':'推杆社');
   let tip=part===2?'不限时，显示完整预测线。也可以暂停后重试本洞。':'点球道瞄准，向后拖动再松手。沿途收集银杏叶，争取用更少的杆数进洞。';
   if(online)tip=peer.error||'每洞 55 秒，双方同时推杆。先比进洞数，再比总杆数和用时。球互不碰撞。';
   if(invite)tip=peer.seated?'邀请已发出，等同学加入就开球。':peer.name+' 邀你打一场。每洞 55 秒，同时开球。';
   text($('pgCopy'),tip);
   back.hidden=online||!book.pending||course!==3;
   if(!back.hidden)text(back,'继续第 '+(book.pending.done.length+1)+' 洞');
   text(begin,!online?part===2?'开始练习':!back.hidden?'从头开始':'去开球　→':
     peer.pending?'正在连接':peer.seated?'等同学加入':invite?'加入球局　→':'发起球局　→');
   begin.disabled=!!(peer?.seated||peer?.pending);
   redraw();
 }
 let active;
 const open=peer=>{active=peer;queued=false;draw(peer)};
 tabs.onclick=e=>{
   const b=e.target.closest('button');if(!b||b.disabled)return;
   queued=false;const type=+b.dataset.pgType;
   course=type===1?3:type===2?(course>3?course:4):course<3?course:0;draw(active);
 };
 list.onclick=e=>{
   const b=e.target.closest('button');if(!b||b.disabled)return;
   queued=false;course=+b.dataset.pgCourse;draw(active);
 };
 begin.onclick=()=>{
   if(!back.hidden&&!queued){queued=true;text(begin,'确认重开');text($('pgCopy'),'新巡游会从第一洞开始，首次完成一洞后替换上次进度。');return}
   start(course,false);
 };
 back.onclick=()=>start(3,true);
 return {open,choose(i){course=i}};
}

export function recap($,g,side,best,peer){
 const over=g.over,me=score(g.report[side]),rival=1-side;
 const title=over?peer?standing(g)===-1?'平分秋色':standing(g)===side?'赢下球局':'好友领先':
   g.course>=4?holeMessage(g.seats[0]):me.holes===g.order.length?'全程进洞':'巡游结束':'推杆暂停';
 text($('pgEndLabel'),(routes[g.course]||holes[g.id].name)+(peer?'　/　好友赛':g.course>=4?'　/　练习':'　/　单人')+(over&&best?'　·　新纪录':''));
 text($('pgResult'),title);
 text($('pgSummary'),(over?'进洞 '+me.holes+'/'+g.order.length+'　累计 '+me.shots+' 杆　'+
    (peer?measured(me.time):'银杏 '+me.leaves):holes[g.id].name+'　·　'+holes[g.id].tip));
 const row=(name,left,right,stat)=>`<div><span>${name}</span><span>${left}</span><span>${right}</span><span>${stat}</span></div>`;
 const item=r=>!r?'进行中':r.made?r.shots+' 杆':'未进洞';
 $('pgRows').innerHTML=row('球道',peer?'我方':'标准杆',peer?'同学':'本次',peer?'用时 / 秒':'成绩')+
   g.order.map((id,j)=>{
     const r=g.report[side][j],b=peer&&g.report[rival][j];
     if(!r&&!b)return '';
     const v=r?.made?r.shots-r.par:null;
     return row(id2(id)+'　'+holes[id].name,peer?item(r):holes[id].par,item(peer?b:r),
       peer?[r,b].map(t=>t?(t.time/60).toFixed(2):'—').join(' / '):
       (r?.leaf?'◆　':'')+(v===null?'—':v===0?'平杆':v>0?'+'+v:String(v)));
   }).join('');
 $('pgOther').hidden=!!peer;
 text($('pgContinue'),peer?.yes?'等待同学':over?'再来一局':'继续');
 $('pgContinue').disabled=!!peer?.yes;
 text($('pgOther'),!over&&g.course>=4?'重试本洞':'换球道');
 const hint=peer?peer.error||(peer.requested?peer.yes?'已确认，等待另一位同学。':'同学已确认，等你继续。':
  over?'进洞多者胜，其次看总杆数和用时。双方确认后再开一场。':'双方都点继续，就从这一杆恢复。'):
  !over?'A / D 调角度，W / S 调力度，空格出杆。V 切俯视，R 对准旗杆。':
  me.holes<g.order.length?'未进洞按 10 杆计。可在「练一洞」查看完整预测线。':
  g.course===3?'九洞巡游已完成。可在集章册里查看成绩。':'在「练一洞」寻找捷径，捡到银杏再进洞即可收集。';
 text($('pgEndHint'),hint);
}
