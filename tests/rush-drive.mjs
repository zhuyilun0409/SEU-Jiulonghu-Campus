// Test pilot. Read the suggested trail and send only the same discrete
// actions as the controls. Never assign a position, reward or speed.
export function followTrail(g){
  if(g.phase!=='live')return [];
  const p=g.players[0],moves=[];
  const row=g.lines.find(o=>o.d>p.d-.7);
  const d=row?row.d-p.d:Infinity;
  const t=d/Math.max(1,p.speed);
  let lane;
  if(p.glide){
    const sky=g.objects.find(o=>o.air&&!o.done&&o.d>p.d);
    lane=sky?sky.lane:row?.lane??0;
  }else if(d<=8)lane=row.lane;
  else{
    // Commit to each token until it actually reaches the body. At high
    // bike speed allow one simulation tick for steering to begin.
    const aim=p.d+p.speed*.018;
    let next=g.first;
    while(g.objects[next]&&(g.objects[next].done||g.objects[next].d<aim||
      !['badge','card','watch','wing'].includes(g.objects[next].kind)))next++;
    lane=Math.round(g.objects[next]?.lane||0);
  }
  if(p.target!==lane)moves.push(p.target<lane?'right':'left');
  if(p.glide)return moves;
  if(row?.action==='hurdle'&&t<.34&&!p.jumps&&d>1.9)moves.push('jump');
  if(row?.action==='stack'&&(t<.65&&!p.jumps||t<.34&&p.jumps===1))moves.push('jump');
  if(row?.action==='banner'&&t<.45&&!p.slide)moves.push('duck');
  return moves;
}

// Save the first watch until the coffee pickup and the first wing until
// the approach to the high stack. Later gifts are used on the next beat.
export function useGifts(g){
  const p=g.players[0],input=followTrail(g);
  if(g.phase==='live'&&p.pocket&&!p.focus&&!p.glide&&
    p.d>=(p.pocket==='watch'?293:385))input.push('use');
  return input;
}
