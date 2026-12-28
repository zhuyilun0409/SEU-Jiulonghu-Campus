import {collectedScore} from './rush.js';
import {rushLength} from './rush-route.js';
import {standingsRun} from './sprint.js';

const $=id=>document.getElementById(id);
const put=(el,s)=>{if(el.textContent!==s)el.textContent=s};
export const runnerTints=[0x65ffe1,0xffb756,0xff708b,0x81bfff,0xd1a0ff,0xbded74];
export const runnerColor=i=>'#'+runnerTints[i].toString(16).padStart(6,'0');
export const courseTitle=course=>course==='late'?'赶铃':'日常';
export const roomDescription=(course,order)=>courseTitle(course)+(course==='late'?' 87 秒':' 104 秒')+
  (order==='score'?' · 积分赛。各自收章、避障、抢准时奖励，平分看用时。':' · 竞速赛。道具各自收取，碰撞加时 1.5 秒。用时相同看积分。');
export function runPips(){
  const track=$('rushRoute').querySelector('.rushTrack');
  const nodes=[];
  let owner,shown=-1;
  return (data,p,now)=>{
    if(owner!==data){
      owner=data;shown=-1;
      for(const node of nodes)node.remove();
      nodes.length=0;
      if(data)for(const runner of data.team){
        const mark=document.createElement('span');
        mark.style.color=runnerColor(runner.seat);mark.className='rush-racer';
        if(runner.seat===data.slot)mark.classList.add('rush-self');
        track.append(mark);nodes.push(mark);
      }
    }
    if(!data||now-shown<80&&shown!==-1)return;
    shown=now;
    let position=1,total=0,nearest,delta=Infinity;
    for(const q of data.team){
      const m=nodes[q.seat];m.hidden=q.out;
      if(q.out)continue;
      total++;
      const d=Math.min(1,q.d/rushLength);
      m.style.left=(100*d).toFixed(2)+'%';
      if(q===p)continue;
      const gap=q.d-p.d;
      if(gap>.05)position++;
      if(Math.abs(gap)<Math.abs(delta)){delta=gap;nearest=q}
    }
    const alongside=Math.abs(delta)<.6;
    const gap=alongside?'并跑':Math.abs(Math.round(delta))+' m';
    put($('rushRunRank'),data.order==='score'?'已得 '+collectedScore(p)+' 分':'位置 '+position+' / '+total);
    put($('rushRunLead'),nearest?(alongside?'':delta>0?'前方 ':'身后 ')+nearest.name+' · '+gap:'');
    $('rushRunLead').style.color=nearest?runnerColor(nearest.seat):'';
  };
}
export function podium(data,limit){
  const box=$('cupStandings');
  box.replaceChildren();
  const pointsFirst=data.order==='score';
  const sorted=standingsRun(data.scores,data.order),mine=sorted.find(p=>p.i===data.slot);
  const punctual=sorted.filter(row=>row.marks[0]>0&&row.marks[0]<=limit*1000).length;
  for(const {i,rank:position,marks:[ms,points,badges,hits]} of sorted){
    const p=data.team[i],row=document.createElement('div');
    const rank=document.createElement('b'),info=document.createElement('div'),value=document.createElement('strong');
    const line=document.createElement('small'),name=document.createElement('span');
    rank.textContent=position;rank.style.color=runnerColor(i);
    name.textContent=p.name+(i===data.slot?'（我）':'');
    const time=ms?(ms/1000).toFixed(3)+' 秒':'未到达';
    line.textContent=badges+' 章 · '+(pointsFirst?time:points+' 分')+' · '+(hits?'碰撞 '+hits+' 次':'零碰撞');
    value.textContent=pointsFirst?points+' 分':time;
    row.classList.add('sprint-row');row.classList.toggle('cupMe',i===data.slot);
    info.append(name,line);row.append(rank,info,value);box.append(row);
  }
  const tied=sorted.some(r=>r.rank===mine.rank&&r!==mine);
  $('cupSummaryInfo').textContent=(tied?'并列':'')+'第 '+mine.rank+' 名　·　'+
    (punctual===sorted.length?'全员准时！':punctual+' / '+sorted.length+' 人准时')+
    (sorted.length<data.team.length?'　·　'+(data.team.length-sorted.length)+' 人中途退出':'');
}
