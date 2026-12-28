import {names,limit,extra} from './graph.js';
import {jobs,goal,remaining,owner,possible,lines} from './model.js';
import {address} from './record.js';
import {busIcon} from './map.js';
export const letters='QWERTYUI';
export const $=id=>document.getElementById(id);
const number=n=>String(n).padStart(2,0);
const text=(id,t)=>{if($(id).textContent!==t)$(id).textContent=t};
const vanish=(id,h)=>$(id).hidden=!!h;
const icon=i=>`<svg viewBox="-30 -19 60 39" aria-hidden="true">${busIcon(i)}</svg>`;
export function pages(phase){
 const desk=$('dbDesk');
 desk.dataset.phase=phase;
 $('dbLogo').innerHTML=icon(0);
 $('dbSheet').hidden=false;
 $('dbGuide').hidden=true;
 vanish('dbOptions',phase!=='menu');vanish('dbWork',phase!=='work');
 vanish('dbSummary',phase==='menu'||phase==='work');
 text('dbClose',phase==='work'?'Ⅱ':'×');
 $('dbClose').setAttribute('aria-label',phase==='work'?'暂停':'关闭');
}
export function preview(g,local,book,info,check){
 const m=g.mode,join=info?.room?.state==='wait'&&info.side<0,lock=!!(info?.pending||info?.seated);
 const team=info||local;
 const valid=!!check;
 const name=jobs[m];
 $('dbInfo').innerHTML=`<small>接驳线路</small><b>02　/　03</b>`;
 $('dbCards').innerHTML=`<div id="dbTicket">
   <div class="dbTime"><small>校内通行</small><b>${team?'双车':'单车'}</b></div>
   <div class="dbTrip"><strong>${m===2?'梅园 → 东门转盘 → 北门':'北门站 → 教八站 → 体育馆西'}</strong>
     <span>${team?'两人分别排车，协调候车名单':'每班选 1 至 3 组，沿途拼车'}</span>
   </div>
   <i aria-hidden="true"></i></div>`;
 vanish('dbPlayers',!!info);
 for(const e of $('dbPlayers').querySelectorAll('button'))e.setAttribute('aria-pressed',String(+e.dataset.dbPair===+local));
 $('dbJobs').innerHTML=jobs.map(([title,hint],i)=>{
   if(info&&i>2)return '';
   const saved=!info&&book.saved[address(i,local)];
   return `<button data-db-mode="${i}" aria-pressed="${i===m}" ${lock||join?'disabled':''}>
    <i>${number(i+1)}</i><span><b>${title}</b><small>${hint}</small></span><strong>${saved?'第 '+(saved.log.length+1)+' 班':i===3?'今日':'›'}</strong>
   </button>`;
 }).join('');
 const best=info?'':local?'':m===3?book.today===g.seed?'今日最佳 '+book.daily+' 分':'':book.score[m]?'最高 '+book.score[m]+' 分':'';
 const note=info?info.error||(join?'对方已选班次，加入后各自安排一辆车。':lock?'已发邀请，等待另一位调度员。':'邀请同一好友房的同学一起值班。'):
   name[2]+(best?'　'+best:'');
 text('dbBrief',note);
 vanish('dbNew',!valid||!!info);
 text('dbGo',info?join?'加入调度':lock?'等待加入':'邀请同学':valid?'继续第 '+(check.log.length+1)+' 班':'开始值班');
 $('dbGo').disabled=lock;
}

function car(g,i,local,mine){
 const b=g.buses[i],t=b.trip,ride=g.stage==='ride',can=possible(b);
 const left=limit+(b.boost?extra:0),c=lines[i];
 const title=(local?(i+1)+'P · ':g.team?(mine?'我方 · ':'同伴 · '):'')+c;
 const arr=t.path.filter((v,k)=>!k||t.tasks.some(s=>s.at===k));
 const route=arr.map(j=>names[j]).join(' → ');
 const note=t.rush?(can?'用 1 张券':'超 '+(t.cost-left)+' 段'):'余 '+b.boost+' 券';
 const live=mine&&!ride,passengers=t.people?'送 '+t.people+' 人':'待选';
 const go=ride?'在途':b.ready?(mine?'取消确认':'已确认'):!mine?'排班中':!can&&t.people?'超程':(g.team?'确认':'发车');
 return `<div class="dbCar dbCar${i} ${!can&&t.people?'dbBad':''}">
   <div class="dbData"><b>${icon(i)}${title}</b><span>${t.cost} / 8 段</span><i>${note}</i></div>
   <div class="dbPath">${route}${t.people?'':'　始发'}</div>
   <div class="dbLine"><span>${ride?'正在接送':passengers+(t.peak?' · 最多 '+t.peak+' 座':'')}</span>
    ${live&&!b.ready?`<button data-db-i="${i}" data-db-key="10" ${t.people?'':'disabled'}>撤销</button>`:''}
    <button class="dbSend" data-db-i="${i}" data-db-key="9" ${live&&can?'':'disabled'}>${go}</button>
   </div>
 </div>`;
}
export function meter(g){
 $('dbInfo').innerHTML=`<div><small>班次</small><b>${Math.min(g.turn+1,g.length)} / ${g.length}</b></div>
   <div><small>送达</small><b>${g.people} 人</b></div><div><small>积分</small><b>${g.score}</b></div>`;
}
function token(g,c,i,own,title){
 const b=g.buses[i];
 const ok=g.stage==='plan'&&!b.ready&&(own===i||own<0&&b.picks.length<3);
 return `<button data-db-i="${i}" data-db-key="${c.slot+1}" aria-pressed="${own===i}"
   aria-label="${names[c.a]}到${names[c.b]}，${c.size}人，${title}" ${ok?'':'disabled'}>${title}</button>`;
}
export function manifest(g,local,side,msg=''){
 meter(g);
 const work=$('dbWork');
 work.classList.toggle('dbDual',local);
 $('dbLeft').classList.toggle('dbTwo',g.team);
 $('dbCards').innerHTML=g.buses.map((b,i)=>car(g,i,local,local||i===side)).join('');
 $('dbQueue').innerHTML=g.slots.map((c,j)=>{
   const own=owner(g,j),urgent=c.life===1;
   const act=local?token(g,c,0,own,'1P')+token(g,c,1,own,'2P'):token(g,c,side,own,own<0?'选入':own===side?'已选':'同伴');
   return `<div class="dbSlip" data-owner="${own}" data-db-slot="${j}" data-last="${urgent}">
     <i>${j+1}${local?'<small>'+letters[j]+'</small>':''}</i>
     <b>${names[c.a]}<em>→</em>${names[c.b]}</b>
     <span>${c.size} 人</span>
     <small>${urgent?'末班':'余 '+c.life+' 班'}</small>${act}
   </div>`;
 }).join('');
 const rain=remaining(g);
 text('dbCount',rain?rain+' 组只等本班':'每车最多选 3 组');
 const last=g.closed?'，'+g.closed+' 人超时':'';
 const t=g.stage==='ride'?'车辆发出，正在接送…':g.turn===0&&g.mode===0?
   '试试让青禾车接 1、2、3 号。到教八站先下 3 人，座位就够了。':
   g.turn?'上一班送达 '+g.earned+' 人'+last+'。加班券可多走 3 段。':
   '六座校车，沿途可以下客腾座。先接末班，超出 8 段自动用券。';
 text('dbHint',msg||t);
}


export function summary(g,info){
 meter(g);
 const won=g.over;
 $('dbLeft').classList.remove('dbTwo');
 const net=Math.max(0,g.people-Math.floor(g.lost/2));
 const segments=g.buses.map((b,i)=>`<div class="dbTotal dbCar${i}">${icon(i)}
   <b>${lines[i]}</b><span>送达 ${b.carried} 人　·　余 ${b.boost} 券</span></div>`);
 $('dbCards').innerHTML=segments.join('');
 text('dbRank',jobs[g.mode][0]+'　/　'+(won?'交班单':'暂停'));
 text('dbResult',won?['值班结束','准时到站','一路顺风','满载而归'][g.stars]:'值班暂停');
 $('dbMetrics').innerHTML=`<div><small>送达</small><b>${g.people} 人</b></div>
   <div><small>超时</small><b>${g.lost} 人</b></div><div><small>合乘</small><b>${g.shared} 段</b></div>`;
 $('dbReceipt').innerHTML=[1,2,3].map(k=>
   `<div data-hit="${net>=goal(g,k)}"><b>${'★'.repeat(k)}</b>
   <span>有效送达 ${goal(g,k)} 人</span><i>${net>=goal(g,k)?'达成':'差 '+(goal(g,k)-net)+' 人'}</i></div>`).join('');
 text('dbEndNote',info?.error||(info?.yes?'已确认，等待同伴。':
   '送达减去超时人数的一半后，有效送达 '+net+' 人。'+(!won&&!info?'回校园会保留当前车单。':'')));
 text('dbStart',won?'再值一班':'继续');
 $('dbStart').disabled=!!info?.yes;
 vanish('dbChange',!!info||!won);
}
