import {basketCourt} from './basket.js';

export const styles={practice:'投篮练习',three:'三分赛',bot:'均衡',drive:'突破',shooter:'远投'};
export const practiceKey=court=>court==='gym'?'shootGym':'shootOutdoor';

export function shootingReport(shots){
  const jumps=shots.filter(s=>s.kind==='jump'),timed=jumps.filter(s=>s.grade);
  const early=timed.filter(s=>s.grade==='early').length,late=timed.filter(s=>s.grade==='late').length;
  const contested=jumps.filter(s=>s.cover>0);
  const ratio=list=>list.length?list.filter(s=>s.made).length+' / '+list.length:'–';
  const twos=shots.filter(s=>s.points===2),threes=shots.filter(s=>s.points===3);
  const lines=[['两分命中',ratio(twos)],['三分命中',ratio(threes)]];
  if(timed.length)lines.push(['时机完美',(timed.length-early-late)+' / '+timed.length]);
  if(contested.length)lines.push(['受扰命中',ratio(contested)]);
  const tip=contested.filter(s=>!s.made&&s.cover>=2).length>=2?'投篮时对手贴得很近。试试假投后变向，拉开半步再投。':
    early>=2&&early>late?'几次出手都偏早。等投篮条进入绿区，再松开。':
    late>=2&&late>early?'几次出手都偏晚。下次进绿区就松手。':
    jumps.length&&!timed.length?'长按投篮，等到绿区再松手。轻点也能快速出手。':
    !threes.length?'下次试试从弧顶或底角投三分，留意脚下的三分线。':
    !twos.length?'试试把防守引到三分线外，再冲向篮下上篮。':
    '下次换一侧进攻，试试在不同位置找到空位。';
  return {lines,tip};
}

// The chart uses the same court dimensions and inside edges as basketPoints.
// A ring means at least one make at this spot. A cross means a miss.
function chart(canvas,shots){
  const c=canvas.getContext('2d'),{width,depth,hoopZ,cornerX,freeZ,laneWidth,three,joinZ,circle}=basketCourt;
  const half=width/2,end=depth/2;
  c.setTransform(20,0,0,20,160,150);
  c.strokeStyle='#afdacf8f';c.lineWidth=.075;c.fillStyle='#79dfcf17';
  c.fillRect(-laneWidth/2,-end,laneWidth,freeZ+end);
  c.strokeRect(-half,-end,width,depth);c.strokeRect(-laneWidth/2,-end,laneWidth,freeZ+end);
  c.beginPath();c.arc(0,freeZ,circle,0,Math.PI*2);c.stroke();
  const a=Math.acos(cornerX/three);
  c.beginPath();c.moveTo(cornerX,-end);c.lineTo(cornerX,joinZ);
  c.arc(0,hoopZ,three,a,Math.PI-a);c.lineTo(-cornerX,-end);c.stroke();
  c.beginPath();c.arc(0,end,circle,Math.PI,Math.PI*2);c.stroke();
  c.beginPath();c.strokeStyle='#fff1ca';c.lineWidth=.11;c.arc(0,hoopZ,.24,0,Math.PI*2);c.stroke();
  for(const {x,z,made} of shots){
    c.beginPath();c.lineWidth=.15;
    if(made){
      c.strokeStyle='#74f4d0';c.arc(x,z,.25,0,Math.PI*2);
    }else{
      c.strokeStyle='#ff9277';c.moveTo(x-.2,z-.2);c.lineTo(x+.2,z+.2);c.moveTo(x+.2,z-.2);c.lineTo(x-.2,z+.2);
    }
    c.stroke();
  }
}
export function showShootingReport(parent,shots){
  parent.removeAttribute('data-compare');
  parent.replaceChildren();parent.hidden=!shots?.length;
  if(parent.hidden)return;
  const {lines,tip}=shootingReport(shots);
  const canvas=document.createElement('canvas'),body=document.createElement('div');
  canvas.width=320;canvas.height=300;
  canvas.setAttribute('aria-label','本局出手位置，圆圈命中，叉号未中');
  chart(canvas,shots);
  body.innerHTML='<strong>我的投篮分布</strong>　<span>○ 命中</span>　<em>× 未中</em>'+
    '<div>'+lines.map(([name,count])=>'<span>'+name+' <b>'+count+'</b></span>').join('')+'</div>';
  const note=document.createElement('small');note.textContent=tip;
  body.append(note);parent.append(canvas,body);
}

export function compareShots(parent,charts){
  parent.replaceChildren();parent.dataset.compare='';parent.hidden=false;
  for(const [i,shots] of charts.entries()){
    const side=document.createElement('div'),sideName=i+1+'P';
    const canvas=document.createElement('canvas');
    canvas.width=320;canvas.height=300;canvas.setAttribute('aria-label',sideName+' 出手分布');
    chart(canvas,shots);
    const {lines}=shootingReport(shots);
    side.innerHTML='<strong>'+sideName+' 出手点</strong><small>○ 命中　× 未中</small>';
    side.append(canvas);
    const item=document.createElement('div');
    item.innerHTML=lines.slice(0,2).map(([name,count])=>'<span>'+name+' <b>'+count+'</b></span>').join('');
    side.append(item);parent.append(side);
  }
}
