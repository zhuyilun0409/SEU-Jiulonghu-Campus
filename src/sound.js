import {footsteps} from './footsteps.js';
import {volumes} from './settings/preferences.js';
import {galaSample,galaCue} from './gala/audio.js';
import {arenaSample,arenaCue} from './skybooks/arena/audio.js';
import {activityHit} from './activity-audio.js';
import {catSound} from './cats/audio.js';
import {pitchSound} from './football/audio.js';
import {birdSound} from './shuttle/audio.js';
import {outdoors} from './outdoor-sound.js';
import {basketSample,courtReflections} from './party/basket-audio.js';
const rng=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

// Create the device in the gesture, but keep filling long loops and
// decoding the field recordings off the input path. An offline renderer
// needs all buffers scheduled synchronously before it advances its clock.
function audioTasks(ctx){
  if(typeof ctx.startRendering==='function')return fn=>fn();
  const queue=[];
  let pending=false;
  function schedule(){
    if(pending||!queue.length||ctx.state==='closed')return;
    pending=true;
    if(window.requestIdleCallback)window.requestIdleCallback(run,{timeout:55});
    else setTimeout(run,14);
  }
  function run(){
    pending=false;
    const job=queue.shift();
    if(ctx.state==='closed')return;
    try{job()}finally{schedule()}
  }
  return job=>{queue.push(job);schedule()};
}

export function campusAudio(state,foot,space,stepGround=()=>'stone'){
  const waterCourt=space?.getObjectByName('月华 · 图书馆南广场')?.position;
  let landscape,step,steps,outputGain;
  let ctx,master,ambient,actions,cues,wind,rain,rolling,rumble,engine,prepare;
  function bus(){
    const gain=ctx.createGain();gain.connect(master);return gain;
  }
  function mix(initial=false){
    if(!ctx)return;
    for(const [node,percent] of [[outputGain,state.masterVolume],[ambient,state.ambienceLevel],[steps,state.stepVolume??volumes.stepVolume],
        [actions,state.actionLevel],[cues,state.cueLevel]]){
      const level=clamp(percent??100,0,100)/100;
      if(initial)node.gain.value=level;
      else node.gain.setTargetAtTime(level,ctx.currentTime,.016);
    }
  }
  const courtBuffers=new Map(),shortFx=new Map();
  let variant=0;
  function hit(kind,level,delay=0,pan=0){
    if(!ctx||!state.sound||ctx.state!=='running'||!state.actionLevel&&state.actionLevel!==undefined)return;
    if(!shortFx.has(kind)){
      const data=(kind.startsWith('ga-')?galaSample:kind.startsWith('ba-')?arenaSample:kind.startsWith('fc-')?pitchSound:kind.startsWith('bird')?birdSound:kind.startsWith('cat-')?catSound:activityHit)(kind,ctx.sampleRate);
      const buffer=ctx.createBuffer(1,data.length,ctx.sampleRate);
      buffer.copyToChannel(data,0);shortFx.set(kind,buffer);
    }
    const node=ctx.createBufferSource(),gain=ctx.createGain();
    node.buffer=shortFx.get(kind);node.playbackRate.value=.955+((++variant*37)%10)*.01;
    gain.gain.value=level;node.connect(gain);
    if(pan&&ctx.createStereoPanner){
      const stereo=ctx.createStereoPanner();
      stereo.pan.value=pan;gain.connect(stereo).connect(actions);
    }else gain.connect(actions);
    node.start(ctx.currentTime+delay);
  }
  function noise(low,high,short=false,output=actions){
    const vol=ctx.createGain();vol.gain.value=0;vol.connect(output);
    const start=()=>{
      const node=ctx.createBufferSource(),hp=ctx.createBiquadFilter(),lp=ctx.createBiquadFilter();
      const buffer=ctx.createBuffer(1,(typeof short==='number'?short:short?.38:3)*ctx.sampleRate,ctx.sampleRate);
      const random=rng(low*157);
      const samples=buffer.getChannelData(0);
      for(let i=0;i<samples.length;i++)samples[i]=random()*2-1;
      hp.type='highpass';hp.frequency.value=low;lp.frequency.value=high;
      node.buffer=buffer;node.loop=!short;node.connect(hp).connect(lp).connect(vol);node.start();
    };
    if(short)start();else prepare(start);
    return vol.gain;
  }
  let armed=false;
  const activate=()=>{
    if(!state.sound||document.hidden)return;
    if(!ctx){
      if(!window.AudioContext)return;
      try{ctx=new AudioContext()}catch{return}
      prepare=audioTasks(ctx);
      // Pause and focus attenuation must not overwrite the user's master volume.
      outputGain=ctx.createGain();outputGain.connect(ctx.destination);
      master=ctx.createGain();master.gain.value=armed?.4:0;master.connect(outputGain);
      ambient=bus();actions=bus();cues=bus();steps=bus();mix(true);
      wind=noise(70,370,false,ambient);rain=noise(700,7600,false,ambient);
      rolling=noise(265,1850);rumble=noise(80,920);
      step=footsteps(ctx,steps,rng(1073));
      landscape=outdoors(ctx,ambient,state,waterCourt,prepare);
    }
    if(ctx.state==='suspended'||ctx.state==='interrupted')ctx.resume().catch(()=>{});
  };
  const resume=()=>{
    if(!state.sound||document.hidden)return;
    if(!armed){armed=true;if(master)master.gain.value=.4}
    activate();
  };
  for(const event of ['pointerdown','keydown'])window.addEventListener(event,resume,{capture:true});
  function note(frequency,level,duration,delay=0,end=frequency,output=actions){
    if(!ctx||!state.sound)return;
    const osc=ctx.createOscillator(),env=ctx.createGain(),t=ctx.currentTime+delay;
    osc.frequency.setValueAtTime(frequency,t);
    osc.frequency.exponentialRampToValueAtTime(end,t+duration);
    env.gain.setValueAtTime(.0001,t);env.gain.exponentialRampToValueAtTime(level,t+.004);
    env.gain.exponentialRampToValueAtTime(.0001,t+duration);
    osc.connect(env).connect(output);osc.start(t);osc.stop(t+duration+.02);
  }
  const cue=(frequency,level,duration,delay,end)=>note(frequency,level,duration,delay,end,cues);
  const targets=new WeakMap();
  function steady(param,value,now,seconds){
    if(targets.get(param)===value)return;
    targets.set(param,value);param.setTargetAtTime(value,now,seconds);
  }
  function bell(){
    resume();
    for(const offset of [0,.115]){
      cue(1108,.14,.78,offset);
      cue(1661,.055,.45,offset);
      cue(2708,.052,.3,offset);
    }
  }
  function soundToggle(value){
    state.sound=value;
    if(!value&&ctx)ctx.suspend().catch(()=>{});
    else resume();
  }
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden&&ctx)ctx.suspend().catch(()=>{});
    else if(ctx)activate();
  });
  return {
    bell,soundToggle,mix,
    // WKWebView's first resume() can block for the device handshake.
    // Start it silently during the loading screen, after checking
    // sound settings. Keep the bus muted until a real gameplay input.
    prime(){if(!ctx)activate()},
    table(tiles,verb){
      if(!verb||verb==='不出'||verb==='不叫'||verb.includes('叫 '))return;
      hit(tiles?'tile':'card',tiles?.29:.49);
      if(tiles&&['吃','碰','暗杠','明杠','补杠'].includes(verb))hit('tile',.22,.049);
    },
    disc(kind){if(kind==='throw'||kind==='catch')hit(kind,kind==='throw'?.32:.46)},
    football(e){
      const pan=clamp(e.x*.03,-.46,.46);
      if(['shot','chip','pass','tackle','save','post','goal','block'].includes(e.kind)){
        const key=e.kind==='pass'||e.kind==='chip'?'tap':e.kind==='tackle'||e.kind==='save'||e.kind==='block'?'stop':e.kind;
        hit('fc-'+key,key==='tap'?.34:key==='goal'?.53:.57,0,pan);
      }
    },
    shuttle(e){
      // The sideline camera sees the long axis horizontally. Portrait
      // players see it along the screen, so pan across the short axis.
      const left=innerWidth<innerHeight*1.07?(e.z||0)*.14:(e.x||0)*.087;
      const pan=Math.min(.54,Math.max(-.54,left));
      if(e.kind==='rush')hit('birdAir',.52,0,pan);
      if(e.kind==='hit'){
        const hard=e.shot===2;
        hit(hard?'birdSmash':e.shot===1?'birdNet':'birdClear',hard?.78:e.clean?.61:e.serve?.26:.47,0,pan);
        if(hard)hit('birdAir',.36,0,pan);
      }
      if(e.kind==='point'&&e.reason!=='relay')hit('birdNet',.16,0,pan);
    },
    arena(e){arenaCue(hit,e)},
    gala(e){galaCue(hit,e)},
    book(event){
      if(!ctx||!state.sound||ctx.state!=='running')return;
      if(event==='feather')return cue(983,.049,.243,.004,1648);
      if(event==='spring')return note(184,.061,.23,0,716);
      if(event==='top')return cue(441,.062,.6,0,1560);
      if(event==='camp')return cue(573,.044,.31,.011,1061);
      if(event==='rope')return note(232,.043,.34,.015,898);
      if(event==='back')return note(419,.026,.274,0,125);
      if(event!=='glide'&&event!=='fold')return;
      const t=ctx.currentTime,wing=event==='glide',v=noise(wing?420:790,wing?1630:2940,wing?.25:.16);
      v.setValueAtTime(.0001,t);v.exponentialRampToValueAtTime(wing?.042:.063,t+.043);
      v.exponentialRampToValueAtTime(.0001,t+(wing?.24:.148));
    },
    post(event){
      if(!ctx||!state.sound||ctx.state!=='running')return;
      if(event==='wind')return cue(398,.055,.37,0,1189);
      if(event==='perfect')return cue(840,.047,.22,0,1390);
      if(event==='good')return note(718,.042,.12,0,862);
      if(event==='throw'){
        const t=ctx.currentTime,v=noise(715,3570,.156);
        v.setValueAtTime(.0001,t);v.exponentialRampToValueAtTime(.075,t+.031);
        v.exponentialRampToValueAtTime(.0001,t+.146);
      }
    },
    lantern(event){
      if(!ctx||!state.sound||ctx.state!=='running')return;
      // Short, event-driven transients. In particular, walking and
      // repeated skill key presses do not trigger an audio cue.
      if(event==='pick')return note(890,.027,.12,0,1590);
      if(event==='deposit')return cue(435,.061,.32,.012,1120);
      if(event==='select')return cue(919,.039,.19,0,575);
      if(event==='hurt')return note(142,.1,.25,0,37);
      if(event==='clear')return cue(415,.074,.49,0,1298);
      if(event==='down')return note(267,.067,.44,0,52);
      if(event==='rise')return cue(218,.064,.35,0,946);
      const burst=event==='burst',dash=event==='dash',slam=event==='impact'||event==='beam';
      const t=ctx.currentTime,d=burst?.47:slam?.27:dash?.19:.079;
      if(!dash&&!burst&&!slam&&event!=='arc'&&event!=='ray'&&event!=='seed')return;
      if(burst||slam)note(burst?214:122,.095,d+.06,0,41);
      const floor=dash?318:slam?70:burst?193:1120,top=dash?1850:slam?1130:burst?3130:4280;
      const v=noise(floor,top,d+.014);
      v.setValueAtTime(.0001,t);v.exponentialRampToValueAtTime(slam?.18:burst?.15:dash?.077:.033,t+d*.18);
      v.exponentialRampToValueAtTime(.0001,t+d);
    },
    putt(event){
      if(!ctx||!state.sound||ctx.state!=='running')return;
      if(event==='water'){this.touchdown(.21);return}
      if(event==='cup'){
        note(319,.078,.115,0,154);note(140,.044,.13,.079,59);
      }else if(event==='leaf')note(1150,.038,.23,0,1460);
      else if(event==='jump'||event==='in')note(228,.044,.129,0,719);
      else if(event==='bank'||event==='rim')note(382,.025,.067,0,199);
      else if(event==='putt')note(556,.052,.071,0,147);
    },
    kitchen(event){
      if(!ctx||!state.sound||ctx.state!=='running')return;
      if(event==='drop'||event==='switch'){hit('card',.36);return}
      if(event==='serve'){this.porcelain();return}
      if(event==='miss'||event==='burn'){note(287,.041,.19,0,182);return}
      if(event==='rush'||event==='end'){bell();return}
      if(event!=='flip'&&event!=='cook')return;
      const flip=event==='flip',t=ctx.currentTime,d=flip?.31:.66;
      const a=noise(flip?512:1590,flip?3240:6380,d+.03);
      a.setValueAtTime(.0001,t);
      a.exponentialRampToValueAtTime(flip?.154:.073,t+(flip?.115:.036));
      a.exponentialRampToValueAtTime(.0001,t+d);
      if(flip)note(887,.032,.11,.23,761);
    },
    angling(event){
      if(!ctx||!state.sound||ctx.state!=='running')return;
      if(event==='bite'){note(947,.095,.18,0,1420);note(1550,.05,.22,.059,1350);return}
      if(event==='guard'){note(470,.055,.102,0,290);return}
      if(!['cast','splash','strike','burst','land'].includes(event))return;
      const cast=event==='cast',heavy=event==='land',d=heavy?.53:cast?.25:.27;
      const a=noise(cast?574:219,cast?2900:4150,d+.02),t=ctx.currentTime;
      a.setValueAtTime(.0001,t);
      a.exponentialRampToValueAtTime(heavy?.24:.135,t+(cast?.1:.022));
      a.exponentialRampToValueAtTime(.0001,t+d);
      if(!cast)note(heavy?172:313,.069,.14,.043,heavy?419:571);
    },
    basket(kind,level,rate,inside){
      if(!state.sound||!ctx||ctx.state!=='running')return;
      let buffer=courtBuffers.get(kind);
      if(!buffer){
        const wave=basketSample(kind,ctx.sampleRate);
        buffer=ctx.createBuffer(1,wave.length,ctx.sampleRate);
        buffer.copyToChannel(wave,0);courtBuffers.set(kind,buffer);
      }
      const start=ctx.currentTime;
      const strike=(delay,volume)=>{
        const src=ctx.createBufferSource(),gain=ctx.createGain();
        src.buffer=buffer;src.playbackRate.value=rate;gain.gain.value=level*volume;
        src.connect(gain).connect(actions);src.start(start+delay);
      };
      strike(0,1);
      if(inside)for(const [delay,volume] of courtReflections)strike(delay,volume);
    },
    duel(e){
      if(!ctx||!state.sound)return;
      const voice={volt:617,ember:196,frost:987,veil:307,tide:131,flare:392,math:675,computer:443,
        information:513,electronics:764,physics:254,architecture:164,biology:326,materials:887}[e.id]||347;
      const power=e.slot===3?1.27:e.slot===0?.63:1;
      const burst=(lo,hi,duration,volume)=>{
        const a=noise(lo,hi,duration+.01),t=ctx.currentTime;
        a.setValueAtTime(volume,t);a.exponentialRampToValueAtTime(.0001,t+duration);
      };
      if(e.tag==='relic'){
        const duck=e.n?.53:.78;
        if(e.value&&['ember','bud','harvest'].includes(e.relic))note(382,.062*duck,.38,.012,963);
        else if(e.relic==='return'||e.relic==='echo'){
          burst(1240,4700,.082*duck,.24);note(860,.073*duck,.242,.015,312);
        }else if(e.relic!=='kite')note(1130,.044*duck,.132,.01,739);
        return;
      }
      if(e.tag==='cast'&&e.slot){
        note(voice*.37,.065,.36,0,voice);note(voice*.74,.031,.27,.063,voice*2);
      }
      if(e.tag==='release'){
        burst(voice*.68,3900,.241,.19*power);
        note(voice*1.47,.096*power,.227,0,voice*.33);
        if(e.slot)note(voice*2.94,.053,.165,.032,voice*.86);
      }
      if(e.tag==='shatter'){
        burst(1850,7300,.103,.17);
        note(1970,.041,.115,0,713);note(2480,.028,.09,.022,872);
      }
      if(e.tag==='reflect'){
        burst(710,3800,.146,.08);
        note(416,.077,.145,0,1140);note(1140,.058,.137,.111,212);
      }
      if(e.tag==='impact'){
        burst(190,3900,.196*power,.314*power);
        note(172,.27*power,.238*power,0,43);
        if(e.absorbed)note(1362,.083,.36,0,1857);
        if(e.interrupted){note(1500,.11,.21,0,321);note(934,.092,.16,.036,251)}
        if(e.combo>1)cue(e.combo===3?1174:880,.047,.23,.043);
      }
      if(e.tag==='trait')for(let i=0;i<3;i++)note(voice*(1+i*.5),.088,.33,.052*i);
      if(e.tag==='step'||e.tag==='repel')burst(296,5600,.266,.21);
      if(e.tag==='evade')cue(834,.054,.22,0,1631);
      if(e.tag==='begin')cue(660,.128,.45);
      if(e.tag==='round')(e.n?[493,440,330]:[523,659,784,1046]).forEach((n,i)=>cue(n,.13,.63,i*.119));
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
        if(n>0)cue(n===10?1318:660+24*n,.082,.231,.057);
        if(n===10)cue(1975,.063,.29,.137);
      }
      if(event==='end')[523,659,784,n>=80?1318:1046].forEach((hz,i)=>cue(hz,.096,.38,.098*i));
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
      if(!ctx||!state.sound||!ctx.createStereoPanner){cue(784,.098,.4);return}
      const side=ctx.createStereoPanner(),gain=ctx.createGain(),osc=ctx.createOscillator(),t=ctx.currentTime;
      side.pan.value=clamp(pan,-1,1);
      osc.frequency.setValueAtTime(661,t);osc.frequency.setValueAtTime(992,t+.155);
      for(const off of [0,.155]){
        gain.gain.setValueAtTime(.001,t+off);gain.gain.linearRampToValueAtTime(.19,t+off+.012);
        gain.gain.exponentialRampToValueAtTime(.001,t+off+.151);
      }
      osc.connect(gain).connect(side).connect(cues);osc.start(t);osc.stop(t+.32);
    },
    get ambience(){return landscape?.stats},
    // Offline playback test tap. Only the game's own master bus is included.
    capture(){
      if(location.hash!=='#qa'||!ctx||!ctx.createMediaStreamDestination)return;
      const destination=ctx.createMediaStreamDestination();
      outputGain.connect(destination);
      return {stream:destination.stream,close(){outputGain.disconnect(destination)}};
    },
    blink(){
      resume();note(156,.068,.21,0,523);note(660,.064,.46,.061);note(988,.055,.78,.104);
      if(!ctx||!state.sound)return;
      const t=ctx.currentTime,g=noise(540,4700,.56);
      g.linearRampToValueAtTime(.065,t+.085);g.exponentialRampToValueAtTime(.0001,t+.53);
    },
    porcelain(){note(1420,.054,.29);note(2250,.027,.21,.016);note(412,.036,.087)},
    confirm(){cue(587,.048,.18);cue(880,.054,.24,.11)},
    kiteRing(chain){
      const f=760+clamp(chain-1,0,4)*106;
      cue(f,.065,.21,0,f*1.08);
      cue(f*1.49,.036,.27,.039,f*1.56);
    },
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
    kitten(index,x){hit(index%3===0?'cat-chirp':'cat-purr',.19,.09,clamp((x-.5)*1.3,-.82,.82))},
    shutter(){note(320,.16,.068,0,76);note(700,.083,.034,.066,110)},
    success(){cue(659,.13,.4);cue(988,.1,.65,.103)},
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
    frame(dt,time,speed,grounded,paused,swim=false,landed=false,glide=0,car=null,listener=state,stepSpeed=speed){
      if(!armed||!ctx||!state.sound||ctx.state!=='running')return;
      const now=ctx.currentTime;
      steady(master.gain,paused?.1:.48,now,.096);
      const inside=listener.academy||listener.interior;
      const ice=listener.season===4&&!inside;
      landscape.frame(time,paused,swim,listener.position??foot,listener===state?space?.userData.students:null,listener);
      wind.setTargetAtTime(inside?.012:(ice?.146:.116)+.037*Math.sin(time*.58)+Math.min(.23,speed*.008)+.26*glide,now,glide>.02?.09:.38);
      steady(rain,listener.weather===2&&listener.season!==4?(inside?.014:.098):0,now,.22);
      if(car&&!engine){
        const osc=ctx.createOscillator(),gain=ctx.createGain();
        osc.type='triangle';gain.gain.value=0;osc.connect(gain).connect(actions);osc.start();
        engine={pitch:osc.frequency,volume:gain.gain};
      }
      if(engine){
        const power=car?clamp(car.acceleration/6,0,1):0;
        engine.pitch.setTargetAtTime(49+speed*5.4+14*power,now,.132);
        engine.volume.setTargetAtTime(car&&!paused?.015+.038*power+Math.min(speed,17)*.003:0,now,.075);
      }
      const roll=car?.095:listener.skate?.094:listener.bike?.052:0;
      steady(rolling,!paused&&grounded?roll*clamp(speed/8,0,1):0,now,.07);
      if(swim&&!paused)rumble.setTargetAtTime(.08+.056*Math.sin(time*4.7),now,.082);
      else if(!grounded)rumble.setTargetAtTime(0,now,.08);
      if(landed&&grounded&&!paused&&!roll&&!swim&&stepSpeed>.36&&
         state.stepVolume!==0&&state.masterVolume!==0){
        step(ice?'snow':stepGround(),stepSpeed);
      }
    }
  };
}
