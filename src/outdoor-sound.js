import june from '../assets/field-pulse.json';
import canteen from '../assets/field-hall.json';
import dawnChorus from '../assets/field-birds.json';
import {passingBells} from './people/routines.js';

const tau=2*Math.PI,clamp=v=>Math.max(0,Math.min(1,v));
const gates=[[345,71],[257,13],[375,-92],[278,-119],[722,-127],[37,82]];
function stream(seed){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
}

// A small set of original, memory-resident beds. Never open the microphone,
// request samples over the network, or create a new buffer per simulation tick.
function field(ctx,out,seconds,fill,prepare,hertz=16000){
  const source=ctx.createBufferSource(),gain=ctx.createGain(),pan=ctx.createStereoPanner();
  gain.gain.value=0;source.connect(pan).connect(gain).connect(out);
  prepare(()=>{
    const buf=ctx.createBuffer(1,Math.round(seconds*hertz),hertz);
    const data=buf.getChannelData(0);
    fill(data,hertz);
    // Loop through zero amplitude, avoiding a click even on a short device buffer.
    for(let i=0;i<hertz*.018;i++){
      const k=i/(hertz*.018);data[i]*=k;data[data.length-1-i]*=k;
    }
    source.buffer=buf;source.loop=true;source.start();
  });
  let old=-1;
  return (value,side,rate=.51)=>{
    if(old===0&&value===0)return;
    const n=ctx.currentTime;
    gain.gain.setTargetAtTime(value,n,rate);
    pan.pan.setTargetAtTime(Math.max(-1,Math.min(1,side)),n,.31);old=value;
  };
}
// Decode at first user gesture. Panners stay in the graph and are updated
// at ~12 Hz. Missing codec support leaves all synthesized layers available.
function sample(ctx,bus,encoded,prepare){
  const pan=ctx.createStereoPanner(),vol=ctx.createGain();vol.gain.value=0;
  pan.connect(vol).connect(bus);
  const ready=new Promise(resolve=>prepare(async()=>{
    try{
      let data;
      if(Uint8Array.fromBase64)data=Uint8Array.fromBase64(encoded);
      else{
        const binary=atob(encoded);data=new Uint8Array(binary.length);
        for(let i=0;i<data.length;i++)data[i]=binary.charCodeAt(i);
      }
      const buffer=await ctx.decodeAudioData(data.buffer);
      if(ctx.state==='closed'){resolve(false);return}
      const source=ctx.createBufferSource();
      source.buffer=buffer;source.loop=true;
      source.connect(pan);source.start();resolve(true);
    }catch{resolve(false)}
  }));
  let old=-1;
  return {ready,mix(value,side,rate=.61){
    if(!value&&!old)return;
    const n=ctx.currentTime;old=value;
    vol.gain.setTargetAtTime(value,n,rate);
    pan.pan.setTargetAtTime(Math.max(-.93,Math.min(.93,side)),n,.38);
  }};
}
function water(samples,hz){
  const rnd=stream(3127);let low=0,mid=0;
  for(let i=0;i<samples.length;i++){
    const t=i/hz,v=rnd()*2-1;
    low+=.057*(v-low);mid+=.57*(v-mid);
    samples[i]=(.65*low+.24*(mid-low))*(.73+.15*Math.sin(2.6*t)+.085*Math.sin(5.25*t));
  }
}

export function outdoors(ctx,master,state,waterCourt,prepare=fn=>fn()){
  const random=stream(71733),bus=ctx.createGain(),stats={birds:0,passing:0,bells:0,cicadas:0,voices:0,fountain:0,azimuth:0};
  bus.connect(master);bus.gain.value=0;
  const grove=sample(ctx,bus,dawnChorus,prepare);
  const insects=sample(ctx,bus,june,prepare),voices=sample(ctx,bus,canteen,prepare);
  const ready=Promise.all([insects.ready,voices.ready,grove.ready]).then(flags=>stats.decoded=flags.filter(Boolean).length);
  const fountain=field(ctx,bus,3.9,water,prepare);
  const spatial=side=>{
    const node=ctx.createStereoPanner();node.pan.value=Math.max(-1,Math.min(1,side));node.connect(bus);return node;
  };
  function partial(out,delay,pitch,end,level,len,crest=.006,curve=0){
    const wave=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime+delay;
    const freq=wave.frequency;
    freq.setValueAtTime(pitch,t);
    if(curve)freq.exponentialRampToValueAtTime(curve,t+len*.39);
    freq.exponentialRampToValueAtTime(end,t+len);
    gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(level,t+crest);
    gain.gain.exponentialRampToValueAtTime(.00001,t+len);
    wave.connect(gain).connect(out);wave.start(t);wave.stop(t+len+.012);
  }
  function whistle(side,dawn){
    const out=spatial(side),base=1610+random()*728;
    const vol=(.0086+random()*.0061)*(.83+dawn*.47);
    const form=random();
    if(form<.39){
      for(let j=0;j<4;j++){
        const f=base*(1.03+.071*j);
        partial(out,j*.126,f,f*(j===3?.66:1.08),vol,.148,.021,f*1.35);
      }
    }else{
      partial(out,0,base*.89,base*1.58,vol,.232,.033,base*1.49);
      partial(out,.264,base*1.57,base*.927,vol*.93,.191,.024,base*1.69);
      if(form>.76)partial(out,.633,base*1.22,base*1.41,vol*.65,.208,.026,base*1.76);
    }
    stats.birds++;
  }
  function hall(side,level){
    const out=spatial(.65*side),echo=spatial(-side*.28);
    // An original five-note cadence and one diffuse return off the library.
    for(const [i,p] of [587.33,880,740,659.25,493.88].entries()){
      const start=i*.375+(i===4?.17:0);
      partial(out,start,p,p*.998,level,1.8,.018);
      partial(out,start,p*2.014,p*2,level*.27,.79);
      partial(out,start,p*3.017,p*3.016,level*.073,.36);
      partial(echo,start+.177,p,p*.992,level*.216,2.4,.051);
    }
    stats.bells++;
  }
  let last=-1,heard=-1,lastBike=-1,lastD=0,nextBike=0,nextBird=0,nextMix=0,prevHour=-1;
  let echoSide=.1;
  function frame(time,paused,swim,person,students,listener=state){
    const now=ctx.currentTime,h=listener.hour,minutes=h*60,season=listener.season;
    if(now<nextMix&&last===paused)return;
    last=paused;nextMix=now+.079;
    const inside=listener.academy||listener.interior,reduced=paused||inside||!person;
    const prev=prevHour;prevHour=minutes;
    if(reduced){
      bus.gain.setTargetAtTime(0,now,.092);
      stats.cicadas=stats.fountain=stats.voices=0;lastBike=-1;return;
    }
    const {x,y,z}=person,altitude=1-clamp((y-2)/93);
    const pan=(dx,dz)=>(Math.cos(listener.yaw)*dx-Math.sin(listener.yaw)*dz)/Math.max(2,Math.hypot(dx,dz));
    const day=clamp(Math.min((h-5.4)*1.2,(19.14-h)*1.36));
    const rain=listener.weather===2;
    const dawn=clamp(1-Math.abs(7.25-h)*.331);
    bus.gain.setTargetAtTime((swim?.62:1)*altitude,now,.26);
    const chorus=(.056+.081*dawn)*day*(rain?.097:1)*(season===4?.36:1);
    grove.mix(chorus,.57*Math.cos(z*.046-x*.017));
    const buzz=season===2&&!rain?clamp((h-7)*.33)*clamp((18.6-h)*.36)*(.82+.14*Math.sin(time*.377)):0;
    insects.mix(.044*buzz,.51*Math.sin(.029*x+.041*z));
    stats.cicadas=buzz;
    const talking=clamp((students?.people||0)/6.9);
    voices.mix(.223*Math.sqrt(talking),.25*Math.cos(x*.13+z*.064),.36);stats.voices=talking;
    const dx=(waterCourt?.x??x)-x,dz=(waterCourt?.z??z)-z,d=waterCourt?Math.hypot(dx,dz):Infinity;
    const splash=clamp((61-d)/45)**2;
    fountain(.264*splash,pan(dx,dz));stats.fountain=splash;
    if(nextBird===0)nextBird=now+.64;
    if(now>=nextBird&&day>.13&&!rain&&altitude>.27){
      whistle((random()>.5?1:-1)*(.24+.66*random()),dawn);
      nextBird=now+(3.12+random()*8.3)*(season===4?2.38:1-.54*dawn);
    }
    const cyclist=students?.passing;
    if(cyclist){
      const side=pan(cyclist.x-x,cyclist.z-z);
      const approaching=lastBike===cyclist.id&&cyclist.d<lastD-.067&&cyclist.toward>.93;
      if(approaching&&cyclist.d<9.52&&cyclist.d>2.47&&now>nextBike&&heard!==cyclist.id){
        const bell=spatial(side),strength=(1.4-cyclist.d/12)*.046;
        [0,.084].forEach(at=>{
          partial(bell,at,1391,1364,strength,.59);
          partial(bell,at,2728,2702,strength*.392,.32);
        });
        echoSide=side;stats.passing++;stats.azimuth=side;
        heard=cyclist.id;nextBike=now+7.7+random()*5.7;
      }
      lastD=cyclist.d;lastBike=cyclist.id;
    }else lastBike=-1;
    // Only continuous gameplay advances the bell. Time scrubbing and teleports
    // must not replay every skipped event.
    if(prev>0&&listener.cycle&&minutes>=prev&&minutes-prev<.77&&passingBells.some(t=>prev<t&&minutes>=t)){
      let near=Infinity;
      for(const [a,b] of gates){
        const dist=Math.hypot(a-x,b-z);
        if(dist<near){near=dist;echoSide=pan(a-x,b-z)}
      }
      if(near<397&&altitude>.06)hall(echoSide,.062*(1-clamp(near/420))**1.3);
    }
  }
  return {frame,stats,ready};
}
