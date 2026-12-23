import {footsteps} from './footsteps.js';
import {outdoors} from './outdoor-sound.js';
import {volumes} from './settings/preferences.js';
const rng=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

export function campusAudio(state,foot,space,stepGround=()=>'stone',options={}){
  const waterCourt=space?.getObjectByName('月华 · 图书馆南广场')?.position;
  let landscape,step;
  let ctx,mix,wind,rain,rolling,rumble,engine;
  const levels={...volumes},channels={};
  function setVolumes(patch){
    for(const name of Object.keys(levels)){
      if(patch[name]===undefined)continue;
      levels[name]=patch[name];
      if(ctx)channels[name].gain.setTargetAtTime(levels[name]/100,ctx.currentTime,.012);
    }
  }
  setVolumes(options);
  function noise(low,high,short=false,out=channels.effectVolume){
    const node=ctx.createBufferSource(),hp=ctx.createBiquadFilter(),lp=ctx.createBiquadFilter(),vol=ctx.createGain();
    const buffer=ctx.createBuffer(1,(typeof short==='number'?short:short?.38:3)*ctx.sampleRate,ctx.sampleRate);
    const random=rng(low*157);
    const samples=buffer.getChannelData(0);
    for(let i=0;i<samples.length;i++)samples[i]=random()*2-1;
    hp.type='highpass';hp.frequency.value=low;lp.frequency.value=high;
    vol.gain.value=0;
    node.buffer=buffer;node.loop=!short;node.connect(hp).connect(lp).connect(vol).connect(out);node.start();
    return vol.gain;
  }
  const resume=()=>{
    if(!state.sound)return;
    if(!ctx){
      if(!window.AudioContext)return;
      ctx=new AudioContext();
      // Pause attenuation belongs to the mix, independent of the user's master level.
      mix=ctx.createGain();mix.gain.value=.4;
      for(const [name,level] of Object.entries(levels)){
        const channel=channels[name]=ctx.createGain();
        channel.gain.value=level/100;
        channel.connect(name==='masterVolume'?ctx.destination:mix);
      }
      mix.connect(channels.masterVolume);
      wind=noise(70,370,false,channels.ambientVolume);rain=noise(700,7600,false,channels.ambientVolume);
      rolling=noise(265,1850);rumble=noise(80,920);
      step=footsteps(ctx,channels.stepVolume,rng(1073));
      landscape=outdoors(ctx,channels.ambientVolume,state,waterCourt);
    }
    if(ctx.state==='suspended')ctx.resume().catch(()=>{});
  };
  for(const event of ['pointerdown','keydown'])window.addEventListener(event,resume,{capture:true});
  function note(frequency,level,duration,delay=0,end=frequency,out=channels.effectVolume){
    if(!ctx||!state.sound)return;
    const osc=ctx.createOscillator(),env=ctx.createGain(),t=ctx.currentTime+delay;
    osc.frequency.setValueAtTime(frequency,t);
    osc.frequency.exponentialRampToValueAtTime(end,t+duration);
    env.gain.setValueAtTime(.0001,t);env.gain.exponentialRampToValueAtTime(level,t+.004);
    env.gain.exponentialRampToValueAtTime(.0001,t+duration);
    osc.connect(env).connect(out);osc.start(t);osc.stop(t+duration+.02);
  }
  const chime=(pitch,level,duration,delay)=>note(pitch,level,duration,delay,pitch,channels.noticeVolume);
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
    bell,soundToggle,setVolumes,
    duel(e){
      if(!ctx||!state.sound)return;
      const voice={volt:617,ember:196,frost:987,veil:307,tide:131,flare:392}[e.id]||347;
      const power=e.slot===3?1.27:e.slot===0?.63:1;
      const burst=(lo,hi,duration,volume)=>{
        const a=noise(lo,hi,duration+.01),t=ctx.currentTime;
        a.setValueAtTime(volume,t);a.exponentialRampToValueAtTime(.0001,t+duration);
      };
      if(e.tag==='cast'&&e.slot){
        note(voice*.37,.065,.36,0,voice);note(voice*.74,.031,.27,.063,voice*2);
      }
      if(e.tag==='release'){
        burst(voice*.68,3900,.241,.19*power);
        note(voice*1.47,.096*power,.227,0,voice*.33);
        if(e.slot)note(voice*2.94,.053,.165,.032,voice*.86);
      }
      if(e.tag==='impact'){
        burst(190,3900,.196*power,.314*power);
        note(172,.27*power,.238*power,0,43);
        if(e.absorbed)note(1362,.083,.36,0,1857);
        if(e.interrupted){note(1500,.11,.21,0,321);note(934,.092,.16,.036,251)}
        if(e.combo>1)note(e.combo===3?1174:880,.047,.23,.043);
      }
      if(e.tag==='trait')for(let i=0;i<3;i++)note(voice*(1+i*.5),.088,.33,.052*i);
      if(e.tag==='step'||e.tag==='repel')burst(296,5600,.266,.21);
      if(e.tag==='evade')note(834,.054,.22,0,1631);
      if(e.tag==='begin')note(660,.128,.45);
      if(e.tag==='round')(e.n?[493,440,330]:[523,659,784,1046]).forEach((n,i)=>note(n,.13,.63,i*.119));
    },
    range(event,n){
      if(!state.sound||!ctx)return;
      function burst(lo,hi,duration,volume){
        const a=noise(lo,hi,duration+.015),t=ctx.currentTime;
        a.setValueAtTime(volume,t);a.exponentialRampToValueAtTime(.0001,t+duration);
      }
      if(event==='draw'){burst(800,3900,.32,.065);note(305,.012,.29,0,467)}
      if(event==='anchor'){burst(960,3860,.069,.06);note(883,.036,.081,0,737)}
      if(event==='nock'){burst(1280,6800,.082,.095);note(660,.044,.048,0,309)}
      if(event==='bow'){
        const pull=.48+.52*(n??1);
        burst(700,5600,.126,.19*pull);note(410*pull,.13*pull,.155,0,117);
        note(750*pull,.034*pull,.105,.008,269);
      }
      if(event==='pistol'){burst(315,7900,.099,.41);note(213,.26,.093,0,56);note(1660,.032,.062,.067,882)}
      if(event==='mark'){
        burst(228,1640,.13,.19);note(113,.16,.105,0,67);
        if(n>0)note(n===10?1318:660+24*n,.082,.231,.057);
        if(n===10)note(1975,.063,.29,.137);
      }
      if(event==='end')[523,659,784,n>=80?1318:1046].forEach((hz,i)=>note(hz,.096,.38,.098*i));
    },
    ignition(stop=false){
      resume();note(92,.206,.19,0,38);note(347,.062,.087,.048,110);
      if(!stop)note(287,.037,.41,.16,561);
    },
    gum(kind,amount){
      if(kind==='shoot'){
        resume();note(360,.094,.112,0,725+amount*301);note(716,.044,.136,.039,1041);
      }else if(kind==='jump'){
        note(195,.128,.218,0,618+amount*362);note(724,.053,.181,.094,1196);
      }else if(kind==='stick'){
        note(413,.083,.122,0,152);note(769,.041,.087,.032,427);
      }else{
        note(864,.093,.079,0,189);note(1220,.039,.075,.008,432);
      }
    },
    horn(){
      resume();note(375,.135,.62);note(462,.089,.57,.008);
    },
    locate(pan){
      resume();
      if(!ctx||!state.sound||!ctx.createStereoPanner){chime(784,.098,.4);return}
      const side=ctx.createStereoPanner(),gain=ctx.createGain(),osc=ctx.createOscillator(),t=ctx.currentTime;
      side.pan.value=clamp(pan,-1,1);
      osc.frequency.setValueAtTime(661,t);osc.frequency.setValueAtTime(992,t+.155);
      for(const off of [0,.155]){
        gain.gain.setValueAtTime(.001,t+off);gain.gain.linearRampToValueAtTime(.19,t+off+.012);
        gain.gain.exponentialRampToValueAtTime(.001,t+off+.151);
      }
      osc.connect(gain).connect(side).connect(channels.noticeVolume);osc.start(t);osc.stop(t+.32);
    },
    get ambience(){return landscape?.stats},
    // Offline playback test tap. Only the game's own master bus is included.
    capture(){
      if(location.hash!=='#qa'||!ctx||!ctx.createMediaStreamDestination)return;
      const destination=ctx.createMediaStreamDestination();
      channels.masterVolume.connect(destination);
      return {stream:destination.stream,close(){channels.masterVolume.disconnect(destination)}};
    },
    blink(){
      resume();note(156,.068,.21,0,523);note(660,.064,.46,.061);note(988,.055,.78,.104);
      if(!ctx||!state.sound)return;
      const t=ctx.currentTime,g=noise(540,4700,.56);
      g.linearRampToValueAtTime(.065,t+.085);g.exponentialRampToValueAtTime(.0001,t+.53);
    },
    porcelain(){note(1420,.054,.29);note(2250,.027,.21,.016);note(412,.036,.087)},
    confirm(){chime(587,.048,.18);chime(880,.054,.24,.11)},
    paper(){
      if(!ctx||!state.sound)return;
      const gain=noise(1450,5400,true),t=ctx.currentTime;
      gain.setValueAtTime(.0001,t);gain.linearRampToValueAtTime(.04,t+.09);
      gain.exponentialRampToValueAtTime(.0001,t+.34);
    },
    awaken(first){
      resume();
      const tones=first?[329.63,493.88,659.25,987.77]:[493.88,659.25];
      tones.forEach((pitch,i)=>chime(pitch,.085,1.25,i*.115));
    },
    door(enter){
      resume();note(enter?659:523,.064,.36);note(enter?988:392,.044,.51,.12);
    },
    shutter(){note(320,.16,.068,0,76);note(700,.083,.034,.066,110)},
    success(){chime(659,.13,.4);chime(988,.1,.65,.103)},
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
    touchdown(amount){
      if(!ctx||!state.sound||ctx.state!=='running')return;
      note(136,.15*amount,.19,0,46);note(87,.083*amount,.16,.045,39);
      const dust=noise(140,1280,.32),now=ctx.currentTime;
      dust.linearRampToValueAtTime(.32*amount,now+.017);
      dust.exponentialRampToValueAtTime(.0001,now+.26);
    },
    frame(dt,time,speed,grounded,paused,swim=false,landed=false,glide=0,car=null,stepSpeed=speed){
      if(!ctx||!state.sound||ctx.state!=='running')return;
      const now=ctx.currentTime;
      mix.gain.setTargetAtTime(paused?.1:.48,now,.096);
      const inside=state.academy||state.interior;
      const ice=state.season===4&&!inside;
      landscape.frame(time,paused,swim,foot,space?.userData.students);
      wind.setTargetAtTime(inside?.012:(ice?.146:.116)+.037*Math.sin(time*.58)+Math.min(.23,speed*.008)+.26*glide,now,glide>.02?.09:.38);
      rain.setTargetAtTime(state.weather===2&&state.season!==4?(inside?.014:.098):0,now,.22);
      if(car&&!engine){
        const osc=ctx.createOscillator(),gain=ctx.createGain();
        osc.type='triangle';gain.gain.value=0;osc.connect(gain).connect(channels.effectVolume);osc.start();
        engine={pitch:osc.frequency,volume:gain.gain};
      }
      if(engine){
        const power=car?clamp(car.acceleration/6,0,1):0;
        engine.pitch.setTargetAtTime(49+speed*5.4+14*power,now,.132);
        engine.volume.setTargetAtTime(car&&!paused?.015+.038*power+Math.min(speed,17)*.003:0,now,.075);
      }
      const roll=car?.095:state.skate?.094:state.bike?.052:0;
      rolling.setTargetAtTime(!paused&&grounded?roll*clamp(speed/8,0,1):0,now,.07);
      rumble.setTargetAtTime(swim&&!paused?.08+.056*Math.sin(time*4.7):0,now,.082);
      if(landed&&grounded&&!paused&&!roll&&!swim&&stepSpeed>.36){
        step(ice?'snow':stepGround(),stepSpeed);
      }
    }
  };
}
