import {gates,strips} from './circuit.js';

// Only a completed solo run can replace the reference. Split times are
// cumulative integer milliseconds at the physical crossing of each gate.
export const splitsKey=laps=>'lap'+laps+'Splits';
export function validSplits(values,laps){
  return Array.isArray(values)&&values.length===gates.length*laps&&
    Array.from(values).every((n,i)=>Number.isSafeInteger(n)&&n>(values[i-1]||0)&&n<=laps*85000+50);
}
export function beginSplits(me,laps,records){
  const last=records[splitsKey(laps)];
  me.sectors={times:[],pads:[],previous:validSplits(last,laps)?last:null};
}
export function finishSplits(me,laps,records){
  const times=me.sectors?.times;
  if(!me.finish||!validSplits(times,laps))return false;
  records[splitsKey(laps)]=times.slice();return true;
}
const duration=(times,index)=>times[index]-(times[index-1]||0);
const seconds=ms=>(Math.abs(ms)/1000).toFixed(2)+' 秒';
function comparison(diff){
  if(Math.abs(diff)<5)return '持平';
  return (diff>0?'慢 ':'快 ')+seconds(diff);
}
export function gateMessage(me,elapsed){
  const s=me.sectors,i=me.gate-1;
  if(!s||!s.times[i]||elapsed-s.times[i]/1000>2.55)return '';
  const delta=s.previous?s.times[i]-s.previous[i]:null;
  return gates[i%gates.length].label+' · '+(delta===null?'本段 '+seconds(duration(s.times,i)):'比上次'+comparison(delta));
}
export function splitRows(me){
  const {times,pads,previous}=me.sectors;
  const rows=[];
  for(let i=0;i<times.length;i++){
    if(!times[i]||i&&!times[i-1])continue;
    const lap=Math.floor(i/gates.length),gate=i%gates.length;
    const time=duration(times,i),delta=previous?time-duration(previous,i):null;
    const strip=strips.findIndex(p=>p.d>(gates[gate-1]?.d||0)&&p.d<=gates[gate].d);
    const collected=strip<0?null:pads[lap*strips.length+strip];
    const label=(times.length>gates.length?(lap+1)+'圈 · ':'')+gates[gate].label;
    rows.push({label,time,delta,collected});
  }
  return rows;
}
export function raceReview(box,me){
  box.replaceChildren();
  const s=me.sectors,rows=s?splitRows(me):[];
  if(!rows.length)return;
  box.hidden=false;box.open=false;
  const title=document.createElement('summary');
  const missed=s.pads.filter(hit=>!hit).length;
  const lost=rows.filter(r=>r.delta>=5).sort((a,b)=>b.delta-a.delta)[0];
  title.textContent='查看分段 · 加速带 '+(s.pads.length-missed)+' / '+s.pads.length+
    (lost?' · '+lost.label+'段慢 '+seconds(lost.delta):s.previous?' · 各段均未落后':'');
  box.append(title);
  const table=document.createElement('table');
  const add=(data,style='')=>{
    const tr=table.insertRow();tr.className=style;
    for(const text of data)tr.insertCell().textContent=text;
  };
  add(['计时门','本段','对比上次','加速带'],'sectorHead');
  for(const {label,time,delta,collected} of rows){
    add([label,seconds(time),delta===null?'首轮':comparison(delta),collected==null?'—':collected?'命中':'错过'],
      delta>=5?'lost':delta<=-5?'gained':'');
  }
  box.append(table);
}
