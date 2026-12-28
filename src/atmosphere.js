import {compact} from './web-bridge.js';
import {flurries} from './season.js';
import * as T from 'three';
import {linkDaylight} from './sunlight.js';
import {lightBudget} from './light-budget.js';
import {dome} from './horizon.js';
import {collegeAt} from './taoyuan-plan.js';
const v3=(...a)=>new T.Vector3(...a);

export function daylight(hour){
  return T.MathUtils.smoothstep(Math.sin((hour-6)*Math.PI/12),-.195,.235);
}

export function outdoorAir(scene,light,rng){
  scene.fog=new T.FogExp2(0xd1e5ef,.0036);
  const sun=new T.DirectionalLight(0xffebca,2.2),hemi=new T.HemisphereLight(0xfffaff,0xd1b692,1.35);
  scene.add(hemi,sun,sun.target);
  sun.castShadow=true;
  Object.assign(sun.shadow.camera,{near:1,far:330,left:-93,right:93,top:93,bottom:-93});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.set(2048,2048);
  sun.shadow.bias=-.00026;sun.shadow.normalBias=.039;sun.shadow.radius=1.32;
  const side=v3(0,0,0),rise=v3(0,0,0),up=v3(0,1,0);
  light.season={value:0};light.snowPack={value:0};
  const flakes=flurries(scene,light,rng(20481));
  const sky=dome(scene,light);
  linkDaylight(scene,sun,light);
  const night=new T.Color(0x15274c),blue=new T.Color(0xb4d8f2),dusk=new T.Color(0xffba8b);
  const horizonBlue=new T.Color(0x677da9),pearl=new T.Color(0xffdcaf),sunrise=new T.Color(0xffc487),lilac=new T.Color(0xc7bbdd);
  const direct=v3(),moonDir=v3(.44,.52,-.78).normalize();
  const moon=new T.Color(0x7ba1ff),skyNight=new T.Color(0x7697dc),sand=new T.Color(0xf2caa2),amber=new T.Color(0xffa461);
  const streaks=new Float32Array(2700*6),rand=rng(308);
  const rainGeo=new T.BufferGeometry();
  rainGeo.setAttribute('position',new T.BufferAttribute(streaks,3));
  const rain=new T.LineSegments(rainGeo,new T.LineBasicMaterial({color:0xcbdde7,transparent:true,opacity:.42,depthWrite:false}));
  rain.frustumCulled=false;scene.add(rain);
  const drops=streaks.map(()=>rand());
  const refreshLight=lightBudget(scene,sun);
  const haze=new T.Color(0xacbdc6),arctic=new T.Color(0xe2ecf4);
  return (camera,pos,hour,weather,time,quality,rate,season=0,nearFloor=0)=>{
    if(light.season.value!==season)sun.shadow.needsUpdate=true;
    light.season.value=season;
    const frost=season===4,blizzard=frost&&weather===2;
    light.snowPack.value=frost?(blizzard?1.:.66):0.;
    flakes(blizzard,quality);
    // Recover depth precision for thin running lanes and paving in aerial views.
    // Keep the original close focus when the player walks or sits on a bench.
    const near=Math.max(nearFloor,.115+1.68*T.MathUtils.smoothstep(pos.y,42,113));
    if(camera.near!==near){camera.near=near;camera.updateProjectionMatrix()}
    const size=compact?(quality===2?1536:1024):(quality===2?3072:2048);
    if(quality&&sun.shadow.mapSize.x!==size){
      sun.shadow.mapSize.set(size,size);
      sun.shadow.map?.dispose();sun.shadow.map=null;
    }
    const a=(hour-6)*Math.PI/12,d=daylight(hour),e=Math.sin(a);
    // Two distinct palettes along a stylised east-to-west spring arc.
    const smooth=T.MathUtils.smoothstep;
    const dawn=light.sunrise.value=1-smooth(hour,10,14);
    const warm=light.golden.value=(1-smooth(e,.04,.695))*smooth(e,-.185,-.012);
    const active=smooth(e,-.006,.21);
    const skyCover=light.overcast.value=[0,.54,.91][weather];
    const slope=[.884,.849,1.053,.793,.622][season];
    const solar=light.solar.value.set(Math.cos(a),e*slope,.172+.362*e+(frost?.159*e:0.)).normalize();
    const dir=direct.copy(solar).lerp(moonDir,1-smooth(e,-.115,-.006)).normalize();
    const duskBlue=(1-d)*smooth(solar.y,-.51,-.108);
    sky.position.copy(camera.position);
    scene.fog.color.copy(blue).lerp(dusk,warm*.87).lerp(pearl,warm*dawn*.57)
      .lerp(lilac,.59*(1-active)).lerp(night,1-d).lerp(horizonBlue,duskBlue*.66);
    hemi.intensity=.53+.228*duskBlue+d*(1.011+.095*(1-active));
    hemi.color.set(0xc1dbff).lerp(lilac,warm*.55).lerp(skyNight,1-d).lerp(lilac,duskBlue*.27);
    hemi.groundColor.set(0x495e89).lerp(sand,d);
    light.beam.value=smooth(e,-.015,.122)*[1,.69,.08][weather];
    sun.shadow.radius=1.17+warm*.84+skyCover*1.55;
    // Keep the shadow map on the buildings when flying high above them.
    sun.target.position.copy(pos);sun.target.position.y=Math.min(22,pos.y);
    // Stabilize fine shadow lines on balustrades as the camera travels.
    side.crossVectors(dir,up).normalize();rise.crossVectors(side,dir);
    const half=quality===2?Math.round(57+36*smooth(pos.y,15,64)):Math.round(73+20*smooth(pos.y,8,53));
    if(sun.shadow.camera.right!==half){
      Object.assign(sun.shadow.camera,{left:-half,right:half,top:half,bottom:-half});
      sun.shadow.camera.updateProjectionMatrix();
      sun.shadow.bias=-.000113*half/57*(quality===2?1:1.34);
      sun.shadow.normalBias=.51*half*2/size;
    }
    const grid=half*2/size;
    for(const axis of [side,rise]){
      const projected=sun.target.position.dot(axis);
      sun.target.position.addScaledVector(axis,Math.round(projected/grid)*grid-projected);
    }
    sun.position.copy(sun.target.position).addScaledVector(dir,160);
    refreshLight(pos,dir,time,quality,rate,e<-.115);
    sun.color.set(0xfff2de).lerp(amber,warm).lerp(sunrise,warm*dawn*.87).lerp(moon,1-d);
    sun.intensity=.43*(1-d)+smooth(e,-.012,.127)*(3.59+.97*warm);
    sun.shadow.intensity=1.-.39*skyCover;
    light.wet.value=weather===2&&!frost?1:0;
    const altitude=T.MathUtils.smoothstep(pos.y,8,110);
    // At cruise height the camera sits above the low haze. Keep mist and
    // rain, and retain the original ground and night visibility.
    const clearAir=weather===0?.233*d*T.MathUtils.smoothstep(pos.y,74,251):0;
    scene.fog.density=[.00214,.01,.0058][weather]*(1-.47*altitude-clearAir)*(.942+.013*d);
    if(weather){
      sun.intensity*=weather===1?.48:.29;hemi.intensity*=1.19;
      scene.fog.color.lerp(haze,.77*d);
    }
    if(frost){
      sun.intensity*=blizzard?.74:.911;
      hemi.groundColor.set(0xa0afcd);
      hemi.intensity*=blizzard?1.06:.957;
      scene.fog.color.lerp(arctic,(.28+.37*weather/2)*d);
      if(blizzard)scene.fog.density*=.86-.127*altitude;
    }
    rain.visible=weather===2&&!frost;
    if(!rain.visible)return;
    const p=camera.position;
    const courtyard=Math.abs(p.x-656)<109&&Math.abs(p.z+408)<109;
    for(let i=0;i<streaks.length;i+=6){
      const y=((drops[i+1]*27-time*17-p.y)%27+27)%27-9+p.y;
      const x=((drops[i]*36+time*1.6-p.x)%36+36)%36-18+p.x;
      const z=((drops[i+2]*36-p.z)%36+36)%36-18+p.z;
      if(courtyard&&y<3.7&&collegeAt(x,z)){streaks.fill(0,i,i+6);continue}
      streaks[i]=x;streaks[i+1]=y;streaks[i+2]=z;
      streaks[i+3]=x+.035;streaks[i+4]=y-.32;streaks[i+5]=z;
    }
    rainGeo.attributes.position.needsUpdate=true;
  };
}
