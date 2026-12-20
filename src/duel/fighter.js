import * as T from 'three';
import {student} from '../songfeng.js';
import {limb} from '../rider.js';
import {vec,pi,batch,mesh,group} from '../range/geometry.js';
import {getSchool} from './powers.js';
import {facing} from './battle.js';
import {gesture,stance} from './pose.js';

// Only the two private arena rigs can take on this material. Keep the
// underlying pose, hair and costume intact through a Veil escape.
function veil(root){
  const saved=[],clock={value:0};
  const shader=new T.MeshStandardMaterial({transparent:true,color:0x32164c});
  shader.onBeforeCompile=program=>{
    program.uniforms.shift=clock;
    program.fragmentShader='uniform float shift;\n'+program.fragmentShader.replace('#include <opaque_fragment>',`
      float rim=pow(1.-abs(dot(normalize(vViewPosition),normal)),1.74);
      float lines=.5+.5*sin(vViewPosition.y*185.-shift*23.);
      outgoingLight=mix(vec3(.052,.009,.109),vec3(.79,.34,1.),rim)+lines*vec3(.041,.015,.086);
      diffuseColor.a=.42+.39*rim+.105*lines;
      #include <opaque_fragment>`);
  };
  return (active,t)=>{
    clock.value=t;
    if(active&&!saved.length)root.traverse(o=>{
      if(!o.isMesh||o.material.side===T.BackSide)return;
      saved.push([o,o.material]);o.material=shader;
    });
    if(!active&&saved.length){
      for(const [mesh,material] of saved)mesh.material=material;
      saved.length=0;
    }
  };
}

// Small articulated bronze and enamel bracers. The luminous inlay, cuffs,
// pupil tint and tailoring all use the selected school's two colours.
function gauntlet(elbow,d,material){
  const metal=batch(),light=batch(),at=x=>[x*d,-.004,-.015];
  metal.rod(0x19324b,at(.093),at(.239),.081,.059,12);
  for(let i=0;i<3;i++){
    const x=.09+i*.068,r=.084-.009*i;
    metal.rod(0xf7be6f,at(x),at(x+.016),r,r,12);
    light.rod(0xffffff,at(x+.004),at(x+.011),r+.0019,r+.0019,12);
  }
  for(let i=0;i<6;i++){
    const a=i*pi/3,rot=[a,0,-.17*d];
    const atR=r=>[.166*d,-.004+r*Math.cos(a),-.015+r*Math.sin(a)];
    metal.box(0x31516c,...atR(.069),.113,.011,.038,0,rot);
    light.box(0xffffff,...atR(.076),.066,.004,.009,0,rot);
  }
  metal.finish(elbow,.51,.39);
  const line=light.finish(elbow);line.material.dispose();line.material=material;
}
function joints(root,hips,d,glow){
  const get=id=>root.getObjectByName('J_Bip_'+(d<0?'L_':'R_')+id);
  const upper=get('UpperArm'),forearm=get('LowerArm'),hand=get('Hand');
  const ankle=get('Foot'),foot=limb(hips,get('UpperLeg'),get('LowerLeg'),ankle);
  const arm=limb(hips,upper,forearm,hand);
  const shoulder=get('Shoulder');
  const digits=['Little','Ring','Middle','Index'].map(name=>[1,2,3].map(i=>get(name+i)));
  const thumb=get('Thumb1'),tip=get('Thumb2');
  const point=vec(),pole=vec(),quat=new T.Quaternion(),angles=new T.Euler();
  const palm=group(hand,d*.068,0,-.015);
  gauntlet(forearm,d,glow);
  const paw=vec(),shoe=vec();
  function set(f,st,preview){
    const {pose,shift,y,z,win,down,dash,thrust,breath,rise}=st;
    const front=d<0;
    const ax=d*(.241-.088*preview-.054*win-.056*down+.108*dash);
    const ay=.107+.11*dash*(d!==f.dodgeSign)+.034*down*(front?0:1);
    const az=d*(.19+.048*thrust-.132*preview-.083*win+.151*down);
    quat.setFromEuler(angles.set(-.97*down*(front?0:1),-d*(front?.09:.38),0));
    foot(point.set(ax,ay,az),pole.set(d*.37,-.12,-1),quat);
    const j=front?0:3;
    const wx=pose[j]+shift,wy=pose[j+1]+y-.919+rise+.015*breath, wz=pose[j+2]+z;
    shoulder.rotation.set(.026*d,.15*thrust*d,-d*.054+d*.15*Math.max(0,wy-1.49));
    arm(point.set(wx,wy,wz),pole.set(.66*d,-.93,.43));
    const curl=1.22-pose[7]*1.14;
    const open=T.MathUtils.smoothstep(-pose[j+2],.39,.61)*st.palm;
    hand.rotation.set(-.07*pose[7],.065*d,d*(.15*pose[7]+.99*open));
    digits.forEach(([a,b,c],i)=>{
      a.rotation.z=-d*(.77*curl+.036*(3-i));
      a.rotation.y=-d*(.071*(1.8-i))*pose[7];
      b.rotation.z=-d*curl;c.rotation.z=-d*curl*.68;
    });
    thumb.rotation.set(-.28-.32*curl,-d*.18*curl,-d*.07*curl);tip.rotation.y=-d*.24*curl;
  }
  return {set,paw,shoe,sample(){palm.getWorldPosition(paw);ankle.getWorldPosition(shoe)}};
}
export function combatant(scene,index,soft){
  const avatar=student(scene,()=>({p:new T.Group()})),root=avatar.root;
  const shade=veil(root);
  root.visible=false;
  const glow=new T.MeshBasicMaterial();
  const discs=[.9,.29,.29].map(r=>{
    const mat=new T.MeshBasicMaterial({map:soft,color:0x000518,transparent:true,opacity:.95,depthWrite:false});
    const m=mesh(scene,new T.PlaneGeometry(r*2,r*1.48),mat);
    m.rotation.x=-pi/2;return m;
  });
  let limbs,hips,spine,chest,neck,head,expression=[];
  const ready=avatar.ready.then(()=>{
    const bone=n=>root.getObjectByName('J_Bip_C_'+n);
    hips=bone('Hips');spine=bone('Spine');chest=bone('Chest');neck=bone('Neck');head=bone('Head');
    root.traverse(o=>{if(o.morphTargetDictionary?.BRW_Angry!==undefined)expression.push(o)});
    limbs=[-1,1].map(d=>joints(root,hips,d,glow));
  });
  let lastRole,lastLook,lastSchool;
  function costume(f,state,peer){
    const role=peer?(peer.female[index]?'female':'male'):index?(state.gender==='male'?'female':'male'):state.gender;
    const look=state.wardrobe[role],school=getSchool(f.id);
    if(lastSchool===school&&lastRole===role&&lastLook===look)return;
    lastSchool=school;lastRole=role;lastLook=look;
    const coat=new T.Color(school.tone).lerp(new T.Color(0x162346),.5);
    const suit={...look,hat:'none',necklace:'none',outfit:index!==(peer?.seat||0)?'sport':'varsity',
      eyes:school.color,coat:'#'+coat.getHexString()};
    avatar.dress({...state.wardrobe,[role]:suit});avatar.setGender(role);
    glow.color.set(school.color).multiplyScalar(1.52);
  }
  const palms=[vec(),vec()],center=vec(),muzzle=vec(),focus=vec(),crown=vec();
  function update(g,t,dt,preview,end,state){
    const f=g.fighters[index],other=g.fighters[1-index];
    root.visible=!(index&&preview);
    for(const m of discs)m.visible=root.visible;
    if(!f.phase||!root.visible)shade(false,t);
    if(!root.visible)return;
    costume(f,state,g.peer);
    if(f.phase)shade(true,t);
    const v=facing(f,other),motion=gesture(f,g.tick);
    const st=stance(f,t,motion,preview,end);
    const {y,z,shift,lean,tilt,yaw,dash,hit,thrust,win,down,breath,lift}=st;
    root.position.set(f.x,lift,f.z);
    root.rotation.y=Math.atan2(-v.x,-v.z)+(preview?pi-.19:0);
    avatar.animate(dt,0,false,false,0,0,false,false,false,0,true);
    hips.position.set(shift,y,z);
    hips.rotation.set(0,yaw*.32,tilt*.23);
    spine.rotation.set(lean*.61,yaw*.38,tilt*.45);
    chest.rotation.set(lean*.39,yaw*.30,tilt*.32);
    neck.rotation.set(-lean*.58,-yaw*.37,-tilt*.44);
    head.rotation.set(-lean*.28-.07-.26*down+.126*win+.14*hit+.018*breath,
      -yaw*.55+(preview?-.19:0),-tilt*.41);
    for(const l of limbs)l.set(f,st,preview);
    for(const face of expression){
      const w=face.morphTargetInfluences,k=face.morphTargetDictionary;
      w[k.BRW_Angry]=.44+.35*thrust-.31*preview-.41*win;
      w[k.BRW_Fun]=0;w[k.MTH_Up]=win*.7+preview*.34;
      w[k.MTH_A]=hit*.4+thrust*.34;
      w[k.EYE_Close]=Math.max(w[k.EYE_Close],Math.max(hit*.86,down*.95));
    }
    avatar.settle();avatar.finishHair();
    for(const [i,l] of limbs.entries()){
      l.sample();palms[i].copy(l.paw);
      discs[i+1].position.set(l.shoe.x,.011,l.shoe.z);
    }
    discs[0].position.set(f.x,.009,f.z);discs[0].material.opacity=.87-.34*dash;
    center.copy(palms[0]).lerp(palms[1],.5);
    muzzle.copy(motion?.both?center:palms[motion?.mirror?0:1]);
    chest.getWorldPosition(focus);
    head.getWorldPosition(crown);
  }
  return {ready,root,palms,muzzle,focus,crown,update};
}
