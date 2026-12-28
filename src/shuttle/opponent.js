// Plan from the incoming flight and the last known opponent position.
// No reading future input, moving the shuttle or changing speed limits.
export function decide(g,random){
 const a=g.seats[1],b=g.ball,op=g.seats[0],level=g.rank;
 if(g.stage==='serve')return g.age===65?(random(g)<.45?2:1):0;
 if(g.stage!=='play')return 0;
 if(!a.ai){
   const relay=g.relay;
   const d=Math.hypot(b.cx+.52-a.x,b.cz-a.z);
   const hard=b.shot===2||b.sharp&&b.crossed;
   const miss=relay?0:[.184,.069,.017][level]*(hard?1.53:.73);
   const pressure=Math.min(1,Math.max(0,(g.count-9)/32));
   const wrong=random(g)<miss+pressure*.17;
   const time=level===2?14:level===1?19:27;
   const jitter=Math.floor((random(g)-.5)*(level===2?12:26));
   const beat=wrong?b.frames+1:Math.max(6,b.contact-time+jitter);
   const high=b.cy>1.91&&a.stamina>=23;
   const smart=level===2||random(g)<[.34,.76][level];
   const smash=high&&random(g)<[.17,.48,.66][level];
   const kind=relay?(high&&random(g)<.52?2:1):smart?(smash?3:op.x< -3.7?2:op.x> -2.3?1:random(g)<.45?2:1):
     (random(g)<.52?1:random(g)<.7?2:3);
   const straight=Math.abs(b.cz)>.3?Math.sign(b.cz):-1;
   const cut=!relay&&(smart?Math.sign(op.z)===straight:random(g)<.37);
   const hurry=d/(b.contact/60)>4.52||hard&&d>2.15;
   a.ai={beat,kind,cut,burst:hurry&&!wrong&&(relay||random(g)<[.28,.69,.96][level])};
 }
 const ai=a.ai;
 if(ai.cut&&b.age>=2){ai.cut=false;return 4}
 if(ai.burst&&b.age>=Math.max(3,b.contact-33)){ai.burst=false;return 5}
 if(!a.plan&&b.age>=ai.beat)return ai.kind;
 return 0;
}
