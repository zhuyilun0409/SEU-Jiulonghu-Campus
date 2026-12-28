import * as T from 'three';
import {limb} from '../rider.js';
import {duration,ease,layup,dunk,jumper,releaseAt,shootingHand,jumpHeight,bounceHeight,fakeRise} from './basket-moves.js';

const {sin,cos,PI,abs,min,max}=Math,{lerp,clamp}=T.MathUtils;
const pulse=(t,a,b,c)=>ease(t,a,b)*(1-ease(t,b,c));
const stride=(t,points)=>{
  for(let i=2;i<points.length;i+=2){
    if(t<points[i])return lerp(points[i-1],points[i+1],ease(t,points[i-2],points[i]));
  }
  return points.at(-1);
};
// Run through the first foot, load the opposite foot, drive the same-side
// knee as the shooting hand and land with a stagger. The ankle targets stay
// in the player's frame while the simulation supplies all horizontal travel.
const leadZ=[0,.23,.17,-.339,.322,.294,.42,.345,.64,-.463,.849,-.386,1.1,-.128,1.23,-.084];
const plantZ=[0,-.17,.146,.348,.252,.139,.4,-.212,.49,.097,.708,.493,.91,.374,1.1,.119,1.23,.084];
function feet(p,d,guard,lift,reach,step){
  const {motion:m,mt:t,side}=p,lead=d===side;
  let x=(guard?.346:.212)*d,y=.121,z=d*-.085,tilt=0;
  if(m==='dunk'){
    const load=pulse(t,0,lead?.108:.235,lead?.192:dunk.plant);
    const tuck=pulse(t,dunk.lift,.764,dunk.land);
    const hang=pulse(t,.751,1.073,dunk.land);
    x=d*(.186-.092*tuck+.036*load);
    z=(lead?-.124:.086)+.154*load+tuck*(lead?.374:.517)-.238*hang;
    tilt=-tuck*(lead?.914:1.03);y+=load*.196+tuck*(lead?.192:.269);
  }else if(m==='jump'||m==='set'){
    const push=m==='jump'?ease(t,.115,.222)*(1-ease(t,.514,jumper.land+.026)):0;
    const sweep=m==='jump'?pulse(t,jumper.lift,.458,.703):0;
    x=d*(.198-.056*push);
    z=-d*(.096-.036*sweep)-.078*sweep;
    y+=.05*push+(d<0?.026:0)*sweep;
    tilt=-.438*push+.213*sweep;
  }else if(m==='layup'){
    const scale=clamp(p.stride/2.65,.49,1);
    z=stride(t,lead?leadZ:plantZ)*lerp(scale,1,ease(t,layup.lift,.64));
    x=d*(.134+.058*ease(t,.951,1.22)-.068*ease(t,.4,.65)*(1-ease(t,.94,1.11)));
    if(lead){
      const knee=ease(t,.34,.675)*(1-ease(t,.843,layup.land));
      y+=.168*pulse(t,0,.067,layup.first)+.188*pulse(t,.263,.388,.51)+knee*.445;
      tilt=-.471*pulse(t,.279,.423,.53)-.392*knee;
    }else{
      const trailing=pulse(t,.034,.211,layup.plant),trail=pulse(t,layup.lift,.749,layup.land);
      y+=trailing*.236+.184*trail;
      tilt=-.6*trailing-.809*trail;
    }
  }else if(m==='float'){
    const f=pulse(t,.091,.361,.678);
    x=d*.172;z=(lead?-1:1)*(.065+.208*f);
    y+=f*(lead?.261:.135);tilt=-f*(lead?.24:.67);
  }else if(m==='cross'||m==='slide'){
    const u=t/duration[m];
    const leadFoot=pulse(u,.043,.223,.434),trail=pulse(u,.423,.649,.986);
    x=d*(.218+.189*sin(u*PI))+.155*side*(lead?leadFoot:-trail);
    y+=.139*(lead?leadFoot:trail);z-=.126*side*d*sin(PI*u);
  }else if(m==='spin'){
    const f=pulse(t,lead?.03:.231,lead?.193:.378,lead?.36:.56);
    x=d*(.162+.066*f);z=-.075*d-.24*f;y+=f*.2;tilt=-.266*f;
  }else if(m==='back'){
    const u=t/duration.back;
    z+=side*d*.164*sin(u*PI);tilt=lift*1.45;
  }else if(guard&&!m){
    x+=.107*step;z+=d*.083*step;y+=.087*max(0,d*step);
  }else{
    x*=1-.232*reach;y+=lift*.166;tilt=-lift*.89;
    if(m==='board'||m==='block')z+=d*lift*.235;
  }
  return {x,y,z,tilt};
}

export function basketPose(model){
  const point=new T.Vector3(),pole=new T.Vector3(),orientation=new T.Quaternion(),angles=new T.Euler();
  const center=part=>model.root.getObjectByName('J_Bip_C_'+part);
  let hips,spine,chest,neck,head,limbs;
  model.ready.then(()=>{
    hips=center('Hips');spine=center('Spine');chest=center('Chest');neck=center('Neck');head=center('Head');
    limbs=[-1,1].map(d=>{
      const bone=part=>model.root.getObjectByName('J_Bip_'+(d<0?'L_':'R_')+part);
      const reset=['UpperArm','LowerArm','Hand','Shoulder'].map(part=>[bone(part),new T.Quaternion()]);
      return {d,reset,arm:limb(hips,bone('UpperArm'),bone('LowerArm'),bone('Hand')),
        leg:limb(hips,bone('UpperLeg'),bone('LowerLeg'),bone('Foot')),shoulder:bone('Shoulder'),
        digits:['Little','Ring','Middle','Index'].map(part=>[1,2,3].map(i=>bone(part+i)))};
    });
  });
  return (g,p,dt,ball)=>{
    const b=g.ball,{motion:m,mt:t,hand:h,side,beat,yaw}=p;
    const shooting=!!releaseAt[m],driving=m==='layup'||m==='float',blocking=m==='block'||m==='board';
    const defending=!p.hasBall&&!shooting&&b.mode==='held';
    const leap=jumpHeight(m,t),end=duration[m];
    model.root.rotation.y=yaw;model.root.position.y+=leap;
    model.animate(dt,p.speed,false,false,0,0,false,false,false,0,true);
    if(!limbs)return;
    const jumperPose=m==='jump'||m==='set',loaded=p.load??0;
    const rise=m==='jump'?ease(t,.081,.26)*(1-ease(t,jumper.hold,end)):
      shooting?ease(t,driving?(m==='layup'?.295:.112):.047,releaseAt[m])*(1-ease(t,releaseAt[m]+.123,end)):
      blocking?ease(t,.018,.184)*(1-ease(t,.374,end)):0;
    const fake=m==='fake'?fakeRise(t):m==='set'?ease(t,0,.201):0;
    const guard=defending&&p.speed<4.04;
    const step=sin(g.elapsed*14.2)*min(1,p.speed/2.46);
    const pivot=m==='cross'||m==='slide'||m==='back'||m==='spin';
    const cut=pivot?sin(PI*t/end):0;
    const loss=clamp(p.stun/.38,0,1);
    const plant=m==='jump'?lerp(.79*loaded,1.39,ease(t,0,.078))*(1-ease(t,.078,.203)):m==='set'?.79*ease(t,0,.22):
      m==='dunk'?1.68*pulse(t,.137,dunk.plant,.493):m==='layup'?pulse(t,.293,.425,.546):shooting||blocking?pulse(t,0,.085,.188):0;
    const landing=m==='jump'?pulse(t,.554,.692,end):shooting||blocking?pulse(t,end-.217,end-.122,end):0;
    const jump=clamp(leap*4,0,1);
    const running=!m&&p.speed>.27&&!guard;
    if(!running){
      const sink=defending?.117:.084;
      hips.position.set(.064*cut*side,.998-sink*(1-max(rise,jump))-.082*plant-.115*landing-.075*cut+(jumperPose?0:.036*fake),.032*(1-rise)+(jumperPose?.058*plant:0));
      hips.rotation.set(0,side*cut*.117,-.043*side*cut);
    }
    const turn=jumperPose?.129*max(plant,rise):side*(cut*.263+(driving?.164*rise:0));
    const lean=lerp(defending?-.321:p.boost?-.376:-.194,jumperPose?.059:-.028,rise)-(jumperPose?.126:.198)*plant-.15*landing-.12*cut-.22*loss;
    const tilt=-side*(.163*cut+.084*(driving?rise:0));
    spine.rotation.set(lean*.63,turn*.56,tilt*.52);chest.rotation.set(lean*.37,turn*.44,tilt*.48);
    neck.rotation.set(-lean*.5+.081*rise,-turn*.41,-tilt*.42);
    head.rotation.set(-lean*.42+.163*rise,-turn*.57,-tilt*.51);
    const localX=(ball.x-p.x)*cos(yaw)-(ball.z-p.z)*sin(yaw);
    const localZ=(ball.x-p.x)*sin(yaw)+(ball.z-p.z)*cos(yaw);
    const dribble=bounceHeight(beat);
    const right=shooting||m==='set'?shootingHand(p):m==='cross'||m==='spin'?(t/end>.5?side:h):h;
    for(const {d,arm,leg,shoulder,digits,reset} of limbs){
      const recover=m==='jump'?ease(t,.713,end):0;
      if(recover)for(const [joint,q] of reset)q.copy(joint.quaternion);
      if(!running){
        const {x,y,z,tilt}=feet(p,d,guard,leap,rise,step);
        orientation.setFromEuler(angles.set(tilt,-d*.127,0));
        leg(point.set(x,y,z),pole.set(d*.242,-.13,-1),orientation);
      }
      let x=.346*d,y=.97,z=-.359,pitch=-.17;
      const lead=d===right;
      if(m==='dunk'){
        const load=ease(t,0,.198),extend=ease(t,.335,.741),slam=ease(t,.745,.961),drop=ease(t,1.011,1.349);
        x=d*lerp(lerp(.406,.141,load)+.051*slam,.414,drop);
        y=lerp(.994+.946*extend-.093*slam,.95,drop);
        z=lerp(-.319+.206*extend-.124*slam,-.243,drop);
        pitch=1.364*extend-1.009*slam-.49*drop;
      }else if(jumperPose||m==='fake'){
        // Right palm under the ball, guide hand on the side. Both hands
        // follow the *rendered* ball through the gather, including LAN play.
        const jump=m==='jump',clock=jump?t:0;
        const held=jump?lerp(loaded,1,ease(t,0,.138)):m==='set'?ease(t,0,.22):fake;
        const setPoint=jump?ease(t,.081,.207):m==='fake'?fake:.15*held;
        const flick=ease(clock,.287,.397),down=ease(clock,jumper.hold,end||1);
        const attached=!jump||clock<=jumper.release;
        const bx=attached?localX:.123,by=attached?ball.y-leap:1.935,bz=attached?localZ:-.398;
        const weight=d===h?1:held;
        if(lead){
          x=lerp(.359,bx+.017,weight);
          y=lerp(1.074,clamp(by-.109-.045*setPoint+.05*(1-held),.779,1.804),weight);
          z=lerp(-.395,bz+.143-.054*setPoint,weight);
          pitch=lerp(-.139,1.49+.56*setPoint,held);
          x=lerp(x,.14,flick);y=lerp(y,1.835,flick);z=lerp(z,-.265,flick);
          pitch=lerp(pitch,-.85,ease(clock,.264,.397));
          x=lerp(x,.336,down);y=lerp(y,.974,down);z=lerp(z,-.359,down)-.115*sin(PI*down);
          pitch=lerp(pitch,-.235,down);
        }else{
          const open=ease(clock,.226,.354),relax=ease(clock,.348,.728);
          x=lerp(-.359,bx-.125,weight);
          y=lerp(1.074,clamp(by-.054,.78,1.66),weight);
          z=lerp(-.395,bz+.066,weight);
          x=lerp(lerp(x,-.234,open),-.349,relax);
          y=lerp(lerp(y,1.623,open),1.027,relax);
          z=lerp(lerp(z,-.357,open),-.283,relax);
          pitch=lerp(lerp(-.16,.74+.55*setPoint,held),-.16,relax);
        }
      }else if(driving){
        const load=ease(t,0,.174);
        const close=lead?.041:.115;
        x=lerp(lead?.417*d:.31*d,d*close+.152*right,load);
        y=lerp(lead?.935:1.069,1.155,load);z=lerp(-.239,-.31,load);
        if(t<=releaseAt[m]){
          if(lead)x=localX+.039*d;
          else x=lerp(x,localX+.139*d,load);
          y=lerp(y,clamp(ball.y-leap-.055,.778,1.763),lead?1:load);
          z=lerp(z,localZ+.081,lead?1:load);
        }
        x=lerp(x,d*(lead?.226:.337),rise);
        y=lerp(y,lead?1.92:1.015,rise);
        z=lerp(z,lead?-.226:-.274,rise);
        pitch=lerp(-.034,lead?1.31:-.084,rise);
        if(lead)pitch-=.93*pulse(t,releaseAt[m],releaseAt[m]+.121,end);
      }else if(blocking){
        x=d*lerp(.568,m==='board'?.188:.268,rise);
        y=lerp(1.219,1.937,rise);z=lerp(-.181,-.198,rise);
        pitch=1.39*rise;
        if(p.hasBall){
          x=localX+.134*d;y=clamp(ball.y-leap-.102,.813,1.943);
          z=localZ+.05;
        }
      }else if(p.hasBall){
        const weight=m==='cross'||m==='spin'?clamp(.5+d*localX*1.85,0,1):lead?1:0;
        const reach=.78+.302*(pivot?clamp((ball.y-.121)/.78,0,1):dribble);
        x=lerp(.359*d,localX,weight);
        y=lerp(1.074+.077*step,reach,weight);
        z=lerp(-.395-.08*step,localZ+.065,weight);
        pitch=-.13-.165*(1-dribble);
      }else if(defending){
        const reach=m==='reach'?pulse(t,0,.117,duration.reach):0;
        x=d*(.574-.351*reach);y=1.164+.083*sin(g.elapsed*3+d);
        z=-.292-.365*reach;pitch=.072;
      }else continue;
      shoulder.rotation.z=d*(-.047+.451*max(0,y-1.45));
      orientation.setFromEuler(angles.set(pitch,d*1.5,0));
      if(jumperPose&&lead)pole.set(.113,-1,-.39);
      else pole.set(.64*d,-.81,.39);
      arm(point.set(x,y,z),pole,orientation);
      if(recover)for(const [joint,q] of reset)joint.quaternion.slerp(q,recover);
      const curl=jumperPose?lead?.09+.253*pulse(t,.292,.408,.801)*(m==='jump'):.066:
        blocking?.046:shooting?.113:.226;
      for(const [i,[a,b,c]] of digits.entries()){
        a.rotation.z=-d*(.58*curl+.011*i);b.rotation.z=-d*curl;c.rotation.z=-d*.69*curl;
      }
    }
    model.settle();model.finishHair();
  };
}
