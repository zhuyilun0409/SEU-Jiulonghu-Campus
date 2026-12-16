import {outdoors} from './outdoor-sound.js';
const rng=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

export function campusAudio(state,foot,space){
  const waterCourt=!!space?.getObjectByName('月华 · 图书馆南广场');
  let landscape,snow,walkOnSnow=false;
  let ctx,master,wind,rain,rolling,rumble,stepPhase=0;
  function noise(low,high,short=false){
    const node=ctx.createBufferSource(),hp=ctx.createBiquadFilter(),lp=ctx.createBiquadFilter(),vol=ctx.createGain();
    const buffer=ctx.createBuffer(1,(typeof short==='number'?short:short?.38:3)*ctx.sampleRate,ctx.sampleRate);
    const random=rng(low*157);
    const samples=buffer.getChannelData(0);
    for(let i=0;i<samples.length;i++)samples[i]=random()*2-1;
    hp.type='highpass';hp.frequency.value=low;lp.frequency.value=high;
    vol.gain.value=0;
    node.buffer=buffer;node.loop=!short;node.connect(hp).connect(lp).connect(vol).connect(master);node.start();
    return vol.gain;
  }
  const resume=()=>{
    if(!state.sound)return;
    if(!ctx){
      if(!window.AudioContext)return;
      ctx=new AudioContext();
      master=ctx.createGain();master.gain.value=.4;master.connect(ctx.destination);
      wind=noise(70,370);rain=noise(700,7600);rolling=noise(265,1850);rumble=noise(80,920);
      snow=noise(790,4830);landscape=outdoors(ctx,master,state,waterCourt);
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
    get ambience(){return landscape?.stats},
    // Offline playback test tap. Only the game's own master bus is included.
    capture(){
      if(location.hash!=='#qa'||!ctx||!ctx.createMediaStreamDestination)return;
      const destination=ctx.createMediaStreamDestination();
      master.connect(destination);
      return {stream:destination.stream,close(){master.disconnect(destination)}};
    },
    blink(){
      resume();note(156,.068,.21,0,523);note(660,.064,.46,.061);note(988,.055,.78,.104);
      if(!ctx||!state.sound)return;
      const t=ctx.currentTime,g=noise(540,4700,.56);
      g.linearRampToValueAtTime(.065,t+.085);g.exponentialRampToValueAtTime(.0001,t+.53);
    },
    porcelain(){note(1420,.054,.29);note(2250,.027,.21,.016);note(412,.036,.087)},
    confirm(){note(587,.048,.18);note(880,.054,.24,.11)},
    paper(){
      if(!ctx||!state.sound)return;
      const gain=noise(1450,5400,true),t=ctx.currentTime;
      gain.setValueAtTime(.0001,t);gain.linearRampToValueAtTime(.04,t+.09);
      gain.exponentialRampToValueAtTime(.0001,t+.34);
    },
    awaken(first){
      resume();
      const tones=first?[329.63,493.88,659.25,987.77]:[493.88,659.25];
      tones.forEach((pitch,i)=>note(pitch,.085,1.25,i*.115));
    },
    door(enter){
      resume();note(enter?659:523,.064,.36);note(enter?988:392,.044,.51,.12);
    },
    shutter(){note(320,.16,.068,0,76);note(700,.083,.034,.066,110)},
    success(){note(659,.13,.4);note(988,.1,.65,.103)},
    splash(force=1){
      if(!ctx||!state.sound)return;
      const t=ctx.currentTime;
      const spray=(lo,hi,delay,attack,tail,level)=>{
        const g=noise(lo,hi,delay+tail+.05),start=t+delay;
        g.setValueAtTime(0,start);g.linearRampToValueAtTime(level*force,start+attack);
        g.exponentialRampToValueAtTime(.0001,start+tail);
      };
      note(163,.176*force,.43,0,48);
      spray(73,860,0,.031,.75,.81);
      spray(880,6600,.036,.064,.65+.52*force,.32);
      spray(318,3200,.223,.153,1.09,.168);
      for(let i=0;i<9;i++){
        const f=173+137*(i*7%11);
        note(f,.021*force,.11+.045*(i%2),.139+.071*i,f*1.45);
      }
    },
    frame(dt,time,speed,grounded,paused,swim=false){
      if(!ctx||!state.sound||ctx.state!=='running')return;
      const now=ctx.currentTime;
      master.gain.setTargetAtTime(paused?.1:.48,now,.096);
      const inside=state.academy||state.interior;
      const ice=state.season===4&&!inside;
      landscape.frame(time,paused,swim,foot,space?.userData.students);
      if(walkOnSnow&&!ice){snow.cancelScheduledValues(now);snow.setTargetAtTime(0,now,.047);walkOnSnow=false}
      wind.setTargetAtTime(inside?.012:(ice?.146:.116)+.037*Math.sin(time*.58)+Math.min(.23,speed*.008),now,.38);
      rain.setTargetAtTime(state.weather===2&&state.season!==4?(inside?.014:.098):0,now,.22);
      const roll=state.skate?.094:state.bike?.052:0;
      rolling.setTargetAtTime(!paused&&grounded?roll*clamp(speed/8,0,1):0,now,.07);
      if(swim&&!paused)rumble.setTargetAtTime(.08+.056*Math.sin(time*4.7),now,.082);
      else if(!grounded)rumble.setTargetAtTime(0,now,.08);
      if(!grounded||paused||roll||speed<.5){stepPhase=0;return}
      stepPhase+=dt*(speed>4?3.72:2.22);
      if(stepPhase>=1){
        stepPhase-=1;
        if(ice){
          walkOnSnow=true;snow.cancelScheduledValues(now);snow.setValueAtTime(.0001,now);
          snow.linearRampToValueAtTime(.099,now+.033);snow.exponentialRampToValueAtTime(.0001,now+.22);
        }
        note(115,ice?.069:.115,.1,0,48);
        rumble.cancelScheduledValues(now);
        rumble.setValueAtTime(.22,now);
        rumble.exponentialRampToValueAtTime(.0001,now+.14);
      }
    }
  };
}
