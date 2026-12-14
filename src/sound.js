import {rng,clamp} from './world.js';

export function campusAudio(state){
  let ctx,master,wind,rain,rolling,rumble,stepPhase=0;
  function noise(low,high){
    const node=ctx.createBufferSource(),hp=ctx.createBiquadFilter(),lp=ctx.createBiquadFilter(),vol=ctx.createGain();
    const buffer=ctx.createBuffer(1,3*ctx.sampleRate,ctx.sampleRate);
    const random=rng(low*157);
    const samples=buffer.getChannelData(0);
    for(let i=0;i<samples.length;i++)samples[i]=random()*2-1;
    hp.type='highpass';hp.frequency.value=low;lp.frequency.value=high;
    vol.gain.value=0;
    node.buffer=buffer;node.loop=true;node.connect(hp).connect(lp).connect(vol).connect(master);node.start();
    return vol.gain;
  }
  const resume=()=>{
    if(!state.sound)return;
    if(!ctx){
      ctx=new AudioContext();
      master=ctx.createGain();master.gain.value=.4;master.connect(ctx.destination);
      wind=noise(70,370);rain=noise(700,7600);rolling=noise(265,1850);rumble=noise(80,920);
    }
    if(ctx.state==='suspended')ctx.resume().catch(()=>{});
  };
  for(const event of ['pointerdown','keydown'])window.addEventListener(event,resume,{capture:true});
  function note(frequency,level,duration,delay=0,end=frequency){
    if(!ctx||!state.sound)return;
    const osc=ctx.createOscillator(),env=ctx.createGain(),t=ctx.currentTime+delay;
    osc.frequency.setValueAtTime(frequency,t);
    osc.frequency.exponentialRampToValueAtTime(end,t+duration);
    env.gain.setValueAtTime(.0001,t);env.gain.exponentialRampToValueAtTime(level,t+.004);
    env.gain.exponentialRampToValueAtTime(.0001,t+duration);
    osc.connect(env).connect(master);osc.start(t);osc.stop(t+duration+.02);
  }
  function bell(){
    resume();
    for(const offset of [0,.115]){
      note(1108,.14,.78,offset);
      note(1661,.055,.45,offset);
      note(2708,.052,.3,offset);
    }
  }
  function soundToggle(value){
    state.sound=value;
    if(!value&&ctx)ctx.suspend().catch(()=>{});
    else resume();
  }
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden&&ctx)ctx.suspend().catch(()=>{});
    else if(ctx)resume();
  });
  return {
    bell,soundToggle,
    shutter(){note(320,.16,.068,0,76);note(700,.083,.034,.066,110)},
    success(){note(659,.13,.4);note(988,.1,.65,.103)},
    frame(dt,time,speed,grounded,paused){
      if(!ctx||!state.sound||ctx.state!=='running')return;
      const now=ctx.currentTime;
      master.gain.setTargetAtTime(paused?.1:.48,now,.096);
      wind.setTargetAtTime(.12+.032*Math.sin(time*.58)+speed*.008,now,.38);
      rain.setTargetAtTime(state.weather===2?.098:0,now,.22);
      rolling.setTargetAtTime(!paused&&state.bike&&grounded?.052*clamp(speed/8,0,1):0,now,.07);
      if(!grounded||paused||state.bike||speed<.5)return;
      stepPhase+=dt*(speed>4?3.72:2.22);
      if(stepPhase>=1){
        stepPhase-=1;
        note(115,.14,.1,0,48);
        rumble.cancelScheduledValues(now);
        rumble.setValueAtTime(.22,now);
        rumble.exponentialRampToValueAtTime(.0001,now+.14);
      }
    }
  };
}
