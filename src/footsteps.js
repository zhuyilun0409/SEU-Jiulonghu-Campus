import {walkSpeed,runSpeed,sprintSpeed} from './on-foot.js';

// Short mono samples made locally. Layer a damped heel impact, the sole
// rolling forward, and small irregular contacts for loose surfaces.
const rate=24000;
export function stepSample(kind,random,pace='walk'){
  const samples=new Float32Array(rate*.3);
  function knock(start,hz,level,decay,drop){
    const first=Math.round(start*rate);
    let phase=0;
    for(let i=first;i<samples.length;i++){
      const t=(i-first)/rate;
      phase+=2*Math.PI*hz*(1+drop*Math.exp(-t/.013))/rate;
      samples[i]+=level*Math.sin(phase)*Math.exp(-t/decay)*Math.min(1,t*800);
    }
  }
  function brush(start,lo,hi,level,attack,decay){
    const a=1-Math.exp(-2*Math.PI*lo/rate),b=1-Math.exp(-2*Math.PI*hi/rate);
    let low=0,high=0;
    const first=Math.round(start*rate);
    for(let i=first;i<samples.length;i++){
      const t=(i-first)/rate;
      if(t>attack+decay*7)break;
      const noise=random()*2-1;
      low+=a*(noise-low);high+=b*(noise-high);
      samples[i]+=(high-low)*level*(t<attack?t/attack:Math.exp((attack-t)/decay));
    }
  }
  // Walking rolls from heel to toe. A running shoe contacts the ground
  // faster and carries a heavier low-frequency impact.
  const running=pace!=='walk',sprinting=pace==='sprint';
  const toe=(sprinting?.026:running?.044:.073)+.014*random();
  const soft=kind==='grass'||kind==='sand'||kind==='snow';
  knock(0,77+random()*9,soft?.046:.086,.019,.82);
  brush(0,65,870,soft?.16:.28,.004,.021);
  if(running){
    knock(.003,65,(soft?.048:.078)*(sprinting?1:.65),.026,.58);
    brush(.002,90,1350,(soft?.12:.17)*(sprinting?1:.7),.003,.015);
  }
  if(kind==='wood'){
    knock(.001,172,.085,.036,.045);
    knock(.001,382,.039,.021,.028);
    brush(0,530,3900,.105,.001,.01);
    knock(toe,181,.041,.024,.05);
  }else if(kind==='asphalt'){
    brush(0,230,2250,.18,.005,.023);
    brush(toe,450,2900,.086,.008,.025);
    for(let i=0;i<12;i++)brush(random()*.068,900,5600,.078,.0007,.002);
  }else if(kind==='rubber'){
    knock(.004,103,.055,.023,.67);
    brush(.003,95,1170,running?.245:.204,.009,.017);
    brush(toe,240,1550,.079,.006,.013);
  }else if(soft){
    const grass=kind==='grass',snow=kind==='snow';
    brush(.004,grass?1150:260,grass?7300:snow?3600:2100,.072,.016,.042);
    brush(toe,grass?1430:430,grass?5900:snow?3200:1850,.063,.023,.032);
    for(let i=0;i<(snow?33:16);i++){
      const t=random()*(snow?.14:.11);
      brush(t,grass?1900:520,grass?8100:snow?4900:2400,
        (.04+.082*random())*(1-t*4),.0008,snow?.006:.002);
    }
  }else{
    brush(0,680,6700,.205,.001,.009);
    knock(.001,510,.035,.011,.12);
    brush(toe,380,4600,.126,.002,.013);
  }
  return samples;
}

export function footsteps(ctx,master,random){
  const cache=new Map();
  let stride=0;
  return (kind,speed)=>{
    const effort=Math.max(0,Math.min(1,(speed-walkSpeed)/(sprintSpeed-walkSpeed)));
    const pace=speed<(walkSpeed+runSpeed)/2?'walk':speed<(runSpeed+sprintSpeed)/2?'run':'sprint';
    const variant=stride++%4;
    const key=kind+pace+variant;
    if(!cache.has(key)){
      const data=stepSample(kind,random,pace);
      const buffer=ctx.createBuffer(1,data.length,rate);
      buffer.copyToChannel(data,0);cache.set(key,buffer);
    }
    const source=ctx.createBufferSource(),volume=ctx.createGain();
    source.buffer=cache.get(key);
    const side=variant%2?1:-1;
    source.playbackRate.value=.965+.064*random()+.018*side+.055*effort;
    // Leave the running mix intact and ease the weight off quieter steps.
    const drive=Math.max(0,Math.min(1,(speed-walkSpeed)/(runSpeed-walkSpeed)));
    const pressure=(.56+.44*drive)*Math.min(1,.52+.48*speed/walkSpeed);
    volume.gain.value=(.86+.09*random()+.18*effort)*pressure;
    source.connect(volume).connect(master);source.start();
  };
}
