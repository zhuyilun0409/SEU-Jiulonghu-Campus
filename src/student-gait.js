import {walkSpeed,runSpeed,sprintSpeed} from './on-foot.js';
import {MathUtils,Quaternion,Vector3} from 'three';

const {lerp,smoothstep,clamp}=MathUtils;
const tau=Math.PI*2;
const wave=t=>Math.cos(t*tau);
const arc=t=>Math.sin(t*Math.PI);
const down=new Vector3(0,-1,0);
const transverse=new Vector3(1,0,0);

function cubic(a,b,va,vb,t){
  return lerp(a,b,t*t*(3-2*t))+t*(1-t)*((1-t)*va-t*vb);
}

// Both limb axes in this avatar tilt slightly in bind pose. Solve in the
// character's coordinate system so that pelvis roll doesn't slide the shoe.
function legSolver({leg,knee,foot,d}){
  const u=knee.position.length(),l=foot.position.length();
  const thigh=knee.position.clone().normalize(),shin=foot.position.clone().normalize();
  const target=new Vector3(),bend=new Vector3(),upper=new Vector3(),lower=new Vector3();
  const a=new Quaternion(),b=new Quaternion(),q=new Quaternion();
  const start=new Vector3(),axis=new Vector3(),shoe=new Quaternion();
  return (hips,x,y,forward,pitch,weight,stride=0,thighAngle=0,shinAngle=0)=>{
    upper.copy(leg.position).applyQuaternion(hips.quaternion).add(hips.position);
    target.set(x*d,y,-forward);
    if(stride>0){
      // Use the rig's segment lengths. Both angles are measured from vertical
      // so the knee can drive forward while the lower leg trails behind it.
      const dy=u*Math.cos(thighAngle)+l*Math.cos(shinAngle);
      const dz=u*Math.sin(thighAngle)+l*Math.sin(shinAngle);
      target.y=lerp(y,upper.y-dy,stride);
      target.z=lerp(-forward,upper.z-dz,stride);
    }
    q.setFromAxisAngle(down,d*.048).multiply(a.setFromAxisAngle(transverse,pitch));
    bend.set(.06*d,0,-1);
    // During a start or stop, blend the ankle path first. Interpolating
    // joint angles separately arcs the sole below the pavement.
    if(weight<.9999){
      a.multiplyQuaternions(hips.quaternion,leg.quaternion);
      b.multiplyQuaternions(a,knee.quaternion);
      shoe.multiplyQuaternions(b,foot.quaternion);
      q.slerp(shoe,1-weight);
      lower.copy(knee.position).applyQuaternion(a);
      start.copy(foot.position).applyQuaternion(b).add(lower);
      axis.copy(start).normalize();
      lower.addScaledVector(axis,-lower.dot(axis)).normalize();
      bend.lerp(lower,1-weight);
      target.lerp(start.add(upper),1-weight);
      // Ground normal in shoe space, accounting for both pitch and roll.
      axis.set(0,1,0).applyQuaternion(shoe.copy(q).invert());
      const floor=.121*axis.y+Math.max(.21*axis.z,-.041*axis.z)+.046*Math.abs(axis.x);
      target.y=Math.max(target.y,floor-.006*(1-weight));
    }
    target.sub(upper);
    const reach=target.length();
    target.normalize();
    // Ease the last few millimetres of extension to avoid a knee snap.
    const free=u+l-.012;
    const length=reach<=free?reach:free+.0115*(1-Math.exp(-(reach-free)/.0115));
    const along=(u*u+length*length-l*l)/(2*length);
    bend.addScaledVector(target,-bend.dot(target)).normalize();
    upper.copy(target).multiplyScalar(along).addScaledVector(bend,Math.sqrt(Math.max(0,u*u-along*along)));
    lower.copy(target).multiplyScalar(length).sub(upper);
    upper.normalize();lower.normalize();
    if(weight<.9999){
      // Retain the resting leg twist as the knee turns into the stride.
      a.slerp(shoe.identity(),weight);b.slerp(shoe,weight);
      a.premultiply(shoe.setFromUnitVectors(axis.copy(thigh).applyQuaternion(a),upper));
      b.premultiply(shoe.setFromUnitVectors(axis.copy(shin).applyQuaternion(b),lower));
    }else{
      a.setFromUnitVectors(thigh,upper);
      b.setFromUnitVectors(shin,lower);
    }
    const fit=smoothstep(weight,0,.12);
    leg.quaternion.slerp(shoe.copy(hips.quaternion).invert().multiply(a),fit);
    knee.quaternion.slerp(a.invert().multiply(b),fit);
    foot.quaternion.slerp(b.invert().multiply(q),fit);
  };
}

// Heel, flat sole and toe contact are measured relative to the ankle joint.
// Rotate around the current contact point rather than around the ankle.
function roll(pitch){
  const pivot=pitch>0?-.048:.21;
  return pivot*(1-Math.cos(pitch))-.121*Math.sin(pitch);
}
function sole(pitch){
  return .121*Math.cos(pitch)-(pitch>0?-.041:.21)*Math.sin(pitch);
}

// Follow the actual vertical velocity, including boosted jumps.
// Only the rig is displaced. Input, collision and airtime stay on the physics clock.
export function createJump(hips,spine,chest,neck,head,sides){
  const legs=sides.map(legSolver);
  let lead=1,drive=0,elapsed=0,downSpeed=0,settle=0,impact=0,launched=false;
  let stride=0,travel=0;
  function land(brace,pace,side,single=0){
    const w=brace*(1-.42*pace);
    hips.position.y-=.232*w;
    hips.position.z+=.092*w*(1-single);
    spine.rotation.x-=.34*w;
    chest.rotation.x-=.186*w;
    neck.rotation.x+=.238*w;
    head.rotation.x+=.132*w;
    for(const [i,{d,arm,elbow}] of sides.entries()){
      arm.rotation.z=lerp(arm.rotation.z,-d*.9,w);
      arm.rotation.x=lerp(arm.rotation.x,.47-.17*d*side,w);
      elbow.rotation.y=lerp(elbow.rotation.y,d*.69,w);
      if(single<1)legs[i](hips,.154,.123,d*side*.115,0,w*(1-single));
    }
  }
  return (dt,enabled,airborne,rise,speed,air,flight,brace,move)=>{
    if(!enabled||flight>.5){
      elapsed=impact=downSpeed=0;
      if(enabled&&brace>0)land(brace,move,1);
      return 0;
    }
    if(airborne){
      if(!elapsed){
        // Continue with the knee that was already leading at takeoff.
        lead=sides[1].leg.rotation.x>sides[0].leg.rotation.x?1:-1;
        drive=smoothstep(speed,0,sprintSpeed);
        launched=rise>0;
        stride=0;
      }
      // Shift and jump can start on the same frame. Let acceleration finish
      // during push-off, then keep the chosen pose even if Shift is released.
      if(launched&&elapsed<.16)stride=Math.max(stride,smoothstep(speed,runSpeed,sprintSpeed));
      elapsed+=dt;
      downSpeed=-rise;
      impact=0;
    }else if(elapsed){
      // Short losses of ground contact on curbs must not trigger a crouch.
      impact=smoothstep(elapsed,.1,.24)*smoothstep(downSpeed,2.2,5.9);
      elapsed=downSpeed=settle=travel=0;
    }
    const w=air*(1-flight);
    if(w>.001&&(elapsed||impact)){
      // Stepping off a ledge skips the push and knee drive.
      const v=airborne&&launched?rise:-6.6;
      const push=smoothstep(v,.5,6.6),reach=smoothstep(-v,.3,6.1);
      const tuck=1-push-reach;
      const lift=1-smoothstep(Math.abs(v-1.45),.1,5.65);
      const split=stride*tuck;
      const lean=.09+.13*drive+.13*push+.1*tuck-.09*split+.08*stride*reach;
      hips.position.y=lerp(hips.position.y,.973-.05*push-.034*tuck,w);
      hips.rotation.y=lerp(hips.rotation.y,lead*((.03+.11*drive)*tuck+.1*split),w);
      spine.rotation.x=lerp(spine.rotation.x,-lean*.63,w);
      chest.rotation.x=lerp(chest.rotation.x,-lean*.37,w);
      chest.rotation.y=lerp(chest.rotation.y,-lead*(.07+.19*drive)*lift,w);
      neck.rotation.x=lerp(neck.rotation.x,lean*.55-.075*reach,w);
      head.rotation.x=lerp(head.rotation.x,lean*.29+.066*push-.07*reach,w);
      for(const [i,{d,arm,elbow,hand}] of sides.entries()){
        const front=d===lead;
        const pitch=front?-.37*push-.28*tuck+.045*reach:-.52*push-.68*tuck-.075*reach;
        const height=sole(pitch)+tuck*(front?.19+.105*drive:.15+.062*drive)
          +(front?0:.07*reach*drive);
        const forward=front?.08+(.07+.19*drive)*tuck+.076*drive*reach:
          -.1-(.13+.16*drive)*tuck-.12*push;
        if(stride&&front){
          // Drive the knee first. The shin swings through only as we descend.
          const knee=1-smoothstep(v,1.2,6.6);
          const swing=smoothstep(-v,-1.1,3.5);
          const plant=smoothstep(-v,3.5,6.4);
          const thigh=.68+.73*knee-.89*reach;
          const shin=-.39+.23*knee+.71*swing-.49*plant;
          const toe=lerp(pitch,-.28+.17*knee+.29*swing-.16*plant,stride);
          legs[i](hips,.09,height,forward,toe,w,stride,thigh,shin);
        }else if(stride){
          // Keep the push-off leg long on the way up, then let the heel
          // recover behind the thigh instead of reaching for the ground.
          const pushOff=1-smoothstep(v,3.7,6.6);
          const fold=smoothstep(-v,-1.3,5.7);
          const thigh=-.4-.25*pushOff+.64*fold;
          const shin=thigh-.09-1.19*fold;
          const weight=w+w*(1-w)*stride*pushOff*(1-fold);
          legs[i](hips,.09,height,forward,lerp(pitch,-.9-.16*fold,stride),weight,stride,thigh,shin);
        }else legs[i](hips,.106,height,forward,pitch,w);
        // Swing up off the ground, then open the arms for balance on descent.
        const swing=(front?-1:1)*(.28+.59*drive);
        arm.rotation.x=lerp(arm.rotation.x,-.33*push+(.47+swing)*lift+(.09+.34*swing)*reach-(front?.32:.09)*split,w);
        arm.rotation.z=lerp(arm.rotation.z,-d*(1.18-.17*lift-.33*reach),w);
        elbow.rotation.y=lerp(elbow.rotation.y,d*(.44+(.39+.36*drive)*lift+.21*swing-(front?.33:0)*split),w);
        hand.rotation.z=lerp(hand.rotation.z,-d*(.12+.1*lift),w);
      }
    }
    if(impact){
      const age=settle;
      settle+=dt;
      const recovery=lerp(.31,.21,drive);
      // Start single-foot compression at contact, on the same clock as
      // the planted shoe. Counting the whole first frame over-flexes at 30 Hz.
      const loadTime=lerp(settle,age,stride);
      const compress=smoothstep(loadTime,0,.083)*(1-smoothstep(loadTime,.083,recovery));
      if(loadTime>=recovery||brace>0)impact=0;
      else{
        land((.56+.13*stride)*impact*compress,move,lead,stride);
        if(stride&&age<.16){
          // Only the leading shoe takes the load. Move its contact point
          // back by the distance travelled, then release into the next stride.
          if(age>0)travel+=speed*dt;
          const hold=stride*impact*(1-smoothstep(age,.065,.16));
          const rollOff=-.65*smoothstep(travel,.52,.84);
          for(const [i,{d}] of sides.entries()){
            if(d===lead)legs[i](hips,.077,sole(rollOff),.22-travel+roll(rollOff),rollOff,hold);
            else legs[i](hips,.09,.42+.06*compress,-.46+.22*smoothstep(age,0,.16),-1.06,hold);
          }
        }
      }
    }
    if(brace>0)land(brace,move,1);
    return elapsed>.1?lead:0;
  };
}

export function createGait(hips,spine,chest,neck,head,sides){
  const legs=sides.map(legSolver);
  let phase=.45,speed=0,swerve=0,brake=0,jog=0,lastDistance=0;
  return (dt,velocity,move,breath,turn=0,plant=0)=>{
    // Start the next stride on the shoe that reached forward in the air.
    if(plant){phase=plant>0?0:.5;lastDistance=0}
    swerve=MathUtils.damp(swerve,clamp(turn,-2.8,2.8)*move,11,dt);
    brake=MathUtils.damp(brake,clamp((speed-velocity)*.14,-.1,.146),8.9,dt);
    speed=MathUtils.damp(speed,Math.min(velocity,8.5),17,dt);
    jog=MathUtils.damp(jog,smoothstep(speed,walkSpeed+.12,runSpeed),17,dt);
    if(move<.001){
      // The right foot rests behind the left. Resume with a push from it.
      if(velocity<.04)phase=.45;
      lastDistance=0;
      return;
    }
    const sprint=clamp((speed-runSpeed)/(sprintSpeed-runSpeed),0,1);
    const scale=clamp(.48+.52*speed/walkSpeed,.5,1);
    // One cycle is two ground contacts. Advance by the distance the
    // controller actually travelled, including when it grazes a wall.
    const cadence=1.436+.096*(speed-runSpeed);
    const distance=lerp(1.56*scale,Math.max(1.56,speed/cadence),jog);
    const support=Math.min(.89+.052*sprint,lerp(.57*distance,.779+.163*sprint,jog));
    const contact=support/distance;
    // Preserve distance already travelled over the planted shoe when
    // lengthening the stride. Fade the correction as that foot releases.
    const step=phase%.5;
    const keep=1-smoothstep(step,Math.min(.325,contact),.5);
    const shift=lastDistance?step*(lastDistance/distance-1)*keep*jog:0;
    const advance=dt*velocity/distance;
    phase=(phase+clamp(advance+shift,.27*advance,dt*1.91))%1;
    lastDistance=distance;
    const reach=(.347-.134*jog+.039*sprint)*scale;
    const trail=reach-support;
    const release=.59-.101*jog-.075*sprint;
    const heel=(.246-.134*jog-.076*sprint)*scale,toe=(-.75-.115*jog-.094*sprint)*scale;
    const weight=move*scale;
    // Counter-rotate the shoulders as the opposite thigh travels forward.
    // At higher speeds the knee leads the toe by more of the swing.
    const drive=wave(phase+.029+.086*jog+.049*sprint),balance=wave(phase-contact*.47);
    const walkY=.957-.021*wave(2*(phase-.043));
    const runY=.945+.001*sprint-(.022+.009*sprint)*wave(2*(phase-.431*contact));
    hips.position.set(lerp(hips.position.x,(.032-.018*jog)*balance,move),
      lerp(hips.position.y,lerp(walkY,runY,jog),weight),lerp(hips.position.z,0,move));
    hips.rotation.y=lerp(hips.rotation.y,.103*drive,move);
    hips.rotation.z=lerp(hips.rotation.z,(.042-.016*jog)*balance,move);
    const bank=clamp(swerve*(.012+.035*jog+.023*sprint),-.162,.162);
    hips.position.x-=bank*.213;
    hips.rotation.z+=bank*.57;
    hips.position.y-=bank*bank*.43;
    const lean=-.045-.088*jog-.086*sprint+.008*breath+brake;
    spine.rotation.x=lerp(spine.rotation.x,lean*.61,move);
    chest.rotation.x=lerp(chest.rotation.x,lean*.39,move);
    spine.rotation.z=lerp(spine.rotation.z,-(.06-.026*jog)*balance+bank*.47,move);
    spine.rotation.y=lerp(spine.rotation.y,-.127*drive,move);
    chest.rotation.y=lerp(chest.rotation.y,-(.076+.051*jog)*drive,move);
    neck.rotation.x=lerp(neck.rotation.x,-.58*lean,move);
    neck.rotation.y=lerp(neck.rotation.y,.084*drive+swerve*.096,move);
    head.rotation.x=lerp(head.rotation.x,-.26*lean,move);
    head.rotation.y=lerp(head.rotation.y,(.028+.071*jog)*drive+swerve*.045,move);
    head.rotation.z-=bank*.43;

    for(let i=0;i<sides.length;i++){
      const {d,arm,elbow,hand}=sides[i];
      const t=(phase+(d<0?.5:0))%1;
      let forward,height,pitch;
      if(t<=contact){
        const u=t/contact;
        // Roll over the ball of the foot. At release the heel is already
        // rising, with no pause or reversal at the contact boundary.
        const rocker=clamp((u-release)/(1-release),0,1);
        const rockerY=cubic(0,1,0,1.25*jog,rocker);
        pitch=heel*(1-smoothstep(u,0,.21))+toe*rockerY;
        forward=reach-distance*t+roll(pitch);
        height=sole(pitch);
      }else{
        // Recover the heel under the thigh, then extend before the next landing.
        const s=(t-contact)/(1-contact),travel=distance*(1-contact);
        const back=trail+roll(toe),front=reach+roll(heel);
        const angular=toe*1.25*jog*(1-contact)/(contact*(1-release));
        const offSpeed=-travel+(.21*Math.sin(toe)-.121*Math.cos(toe))*angular;
        const pull=lerp(.15,.091-.041*sprint,jog),send=lerp(.89,.871+.031*sprint,jog);
        const rear=back+pull*offSpeed*.49,lead=front+(.057-.024*jog)*travel;
        const through=lerp((pull+send)*.5,.452,jog);
        const pass=lerp((rear+lead)*.5,-.091-.01*sprint,jog);
        const sweep=(lead-rear)*1.5/(send-pull);
        if(s<pull)forward=cubic(back,rear,pull*offSpeed,0,s/pull);
        else if(s<through)forward=cubic(rear,pass,0,sweep*(through-pull),(s-pull)/(through-pull));
        else if(s<send)forward=cubic(pass,lead,sweep*(send-through),0,(s-through)/(send-through));
        else forward=cubic(lead,front,0,-(1-send)*travel,(s-send)/(1-send));
        const curl=toe-.09*jog-.09*sprint;
        const runPitch=s<.106?cubic(toe,curl,.106*angular,0,s/.106):
          lerp(curl,heel,smoothstep(s,.106,.756));
        const walkPitch=lerp(toe,heel,smoothstep(s,.15,.84))-.14*arc(s);
        pitch=lerp(walkPitch,runPitch,jog);
        const walkLift=sole(walkPitch)+.064*scale*arc(s)**1.35*(1+.46*Math.cos(Math.PI*s));
        const base=lerp(sole(toe),sole(heel),smoothstep(s,.264,.711));
        const lift=(.134+.092*sprint)*arc(s)*(1+.334*Math.cos(Math.PI*s)+.153*wave(s));
        height=lerp(walkLift,base+lift,jog);
      }
      legs[i](hips,.068-.015*jog,height,forward,pitch,move);

      const swing=-d*drive;
      const pump=.29+.228*jog+.157*sprint;
      // The elbow opens a little on the return stroke as the hand passes
      // the hip. Keep that clearance in chest space when banking into a turn.
      const arcAngle=lerp(arm.rotation.x,(-.11+.028*jog+pump*swing)*scale,move);
      const spread=1.23-.054*jog-.029*Math.cos(3.5*(arcAngle+.55));
      arm.rotation.set(arcAngle,0,lerp(arm.rotation.z,-d*spread,move));
      elbow.rotation.y=lerp(elbow.rotation.y,d*(.29+.987*jog+.036*sprint+(.085+.144*jog)*swing),move);
      elbow.rotation.z=lerp(elbow.rotation.z,-d*(.071+.04*jog),move);
      hand.rotation.set(.026,d*.035,-d*(.08+.092*jog*move));
    }
    return phase*tau;
  };
}
